import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AppModel } from "../src/code/model/types";
import { formatMs, formatUsers, healthFor, simulate } from "../src/code/model/simulate";
import { applyFixPatch, withFixes } from "../src/code/model/applyFix";
import { errorStatus, findingsOf, isResolved, openCounts } from "../src/code/model/derive";
import { appScene, layout } from "../src/code/model/toScene";
import { buildFixPrompt } from "../src/code/model/fixPrompt";
import { validateLesson } from "../src/lib/lessonState";

const model = JSON.parse(readFileSync(join(import.meta.dirname, "../src/code/model/data/app-model.json"), "utf8")) as AppModel;
const fix = (id: string) => model.fixes.find((f) => f.id === id)!;

test("simulate matches the worked example in contract.md (10,000 users)", () => {
  const r = simulate(model, 10_000);
  assert.equal(r.rps, 1000);
  assert.equal(Math.round(r.edges["e-client-server"].latencyMs), 80);
  assert.equal(Math.round(r.edges["e-server-db"].latencyMs), 4000);
  assert.equal(Math.round(r.p50Ms), 4080);
  assert.equal(r.nodes.db.health, "critical");
  assert.equal(r.nodes.server.health, "ok");
  assert.equal(r.bottleneck, "db");
});

test("after fix-cache the page loads in about 90 ms and the database is healthy", () => {
  const r = simulate(applyFixPatch(model, fix("fix-cache")), 10_000);
  assert.equal(Math.round(r.p50Ms), 90);
  assert.equal(r.nodes.db.health, "ok");
  assert.equal(r.nodes["ghost-cache"].health, "ok");
  assert.equal(r.bottleneck, undefined);
});

test("simulate is calm at 10 users and treats bad input as zero users", () => {
  const calm = simulate(model, 10);
  assert.ok(Object.values(calm.nodes).every((n) => n.health === "ok" || n.health === "missing"));
  assert.equal(simulate(model, Number.NaN).rps, 0);
  assert.equal(simulate(model, -5).rps, 0);
});

test("ghost nodes take no load and stay missing", () => {
  const r = simulate(model, 100_000);
  assert.equal(r.nodes["ghost-ci"].health, "missing");
  assert.equal(r.nodes["ghost-ci"].util, 0);
});

test("bottleneck is the node furthest past capacity, even when several are capped", () => {
  const r = simulate(model, 100_000);
  assert.equal(r.nodes.server.util, 0.95);
  assert.equal(r.nodes.stripe.util, 0.95);
  assert.equal(r.bottleneck, "db");
});

test("healthFor thresholds", () => {
  assert.equal(healthFor(0.59), "ok");
  assert.equal(healthFor(0.6), "warning");
  assert.equal(healthFor(0.85), "critical");
});

test("formatters", () => {
  assert.equal(formatMs(89.6), "90 ms");
  assert.equal(formatMs(4080), "4.1 s");
  assert.equal(formatMs(19_000), "19 s");
  assert.equal(formatUsers(10), "10");
  assert.equal(formatUsers(1200), "1.2k");
  assert.equal(formatUsers(100_000), "100k");
});

test("applyFixPatch merges by id, appends new edges once and never mutates", () => {
  const before = JSON.stringify(model);
  const once = applyFixPatch(model, fix("fix-cache"));
  const twice = applyFixPatch(once, fix("fix-cache"));
  assert.equal(JSON.stringify(model), before);
  assert.equal(once.nodes.find((n) => n.id === "ghost-cache")!.health, "ok");
  assert.equal(once.edges.find((e) => e.id === "e-server-db")!.callsPerRequest, 1);
  assert.equal(twice.edges.filter((e) => e.id === "e-server-cache").length, 1);
  assert.equal(withFixes(model, new Set()).edges.length, model.edges.length);
});

test("every finding has a type, and fixes point at real findings", () => {
  const ids = new Set(model.findings.map((f) => f.id));
  for (const f of model.findings) assert.ok(["error", "warning", "improvement"].includes(f.type), f.id);
  for (const f of model.fixes) assert.ok(ids.has(f.findingId), f.id);
  for (const f of model.findings) if (f.fixId) assert.ok(model.fixes.some((x) => x.id === f.fixId), f.id);
});

test("errorStatus: open errors are critical, warnings amber, fixed nodes ok, ghosts untouched", () => {
  const open = errorStatus(model, {});
  assert.equal(open.db, "critical");
  assert.equal(open.client, "critical");
  assert.equal(open.server, "warning");
  assert.equal(open["ghost-ci"], "missing");
  const fixed = errorStatus(model, { "fix-env": "previewing", "fix-cache": "previewing" });
  assert.equal(fixed.client, "ok");
  assert.equal(fixed.db, "ok");
  assert.equal(fixed.server, "warning");
  const allClear = errorStatus(model, { "fix-env": "previewing", "fix-cache": "previewing", "fix-checkout": "previewing" });
  assert.equal(allClear.server, "ok");
  assert.deepEqual(openCounts(model, { "fix-env": "previewing", "fix-cache": "previewing", "fix-checkout": "previewing" }), { errors: 0, warnings: 0, improvements: 3 });
});

test("findingsOf sorts open before resolved, then by severity; openCounts counts open only", () => {
  const errs = findingsOf(model, ["error", "warning"], { "fix-env": "previewing" });
  assert.deepEqual(errs.map((f) => f.id), ["f-n-plus-one", "f-checkout-errors", "f-exposed-key"]);
  assert.ok(isResolved(errs[2], { "fix-env": "previewing" }));
  assert.deepEqual(openCounts(model, {}), { errors: 2, warnings: 1, improvements: 4 });
});

test("appScene draws every node and edge, passes the engine's checks, and is deterministic", () => {
  const scene = appScene(model);
  assert.equal(scene.nodes.length, model.nodes.length);
  assert.equal(scene.edges.length, model.edges.length);
  assert.deepEqual(validateLesson(scene), []);
  assert.equal(scene.nodes.find((n) => n.id === "ghost-cache")!.status, "missing");
  assert.deepEqual(appScene(model), scene);
  const pos = layout(model.nodes);
  assert.equal(new Set([...pos.values()].map((p) => `${p.x},${p.y}`)).size, pos.size, "no two nodes share a cell");
});

test("every finding's evidence matches the sample codebase line for line", () => {
  // The repo the analysis describes: TOUR_REPO_DIR=/path/to/repo npm test, or the bundled sample shop
  // (also at github.com/Wasif0410/shopfast-demo).
  const root = process.env.TOUR_REPO_DIR ?? join(import.meta.dirname, "fixtures/shopfast-demo");
  for (const f of model.findings) {
    if (!f.evidence) continue;
    const lines = readFileSync(join(root, f.evidence.file), "utf8").split("\n");
    const snippet = f.evidence.snippet.split("\n");
    snippet.forEach((s, i) => assert.equal(lines[f.evidence!.line - 1 + i], s, `${f.id}: ${f.evidence!.file}:${f.evidence!.line + i}`));
  }
  for (const n of model.nodes) for (const file of n.files) assert.doesNotThrow(() => readFileSync(join(root, file)), `${n.id} cites missing ${file}`);
});

test("buildFixPrompt: every finding gets a prompt with the repo, the problem, where it is and how to check it", () => {
  for (const f of model.findings) {
    const fix = model.fixes.find((x) => x.id === f.fixId);
    const p = buildFixPrompt(model, f, fix);
    assert.ok(p.includes(model.repo.url), `${f.id}: names the repo`);
    assert.ok(p.includes(f.title), `${f.id}: names the problem`);
    assert.ok(p.includes(f.lesson.whyItMatters), `${f.id}: says why it matters`);
    assert.ok(p.includes("## Check it worked"), `${f.id}: says how to check`);
    assert.ok(p.includes("Don't push or open the pull request until I say so."), `${f.id}: leaves the PR to the user`);
    if (f.evidence) {
      assert.ok(p.includes(`\`${f.evidence.file}:${f.evidence.line}\``), `${f.id}: points at file:line`);
      assert.ok(p.includes(f.evidence.snippet), `${f.id}: quotes the code`);
    }
    for (const file of fix?.filesChanged ?? []) assert.ok(p.includes(`\`${file}\``), `${f.id}: lists ${file}`);
  }
});

test("buildFixPrompt: with a fix it states the change and the estimated impact", () => {
  const f = model.findings.find((x) => x.id === "f-n-plus-one")!;
  const p = buildFixPrompt(model, f, fix(f.fixId!));
  assert.ok(p.includes(fix(f.fixId!).summary));
  assert.ok(p.includes(formatMs(f.impact!.before)) && p.includes(formatMs(f.impact!.after)));
});
