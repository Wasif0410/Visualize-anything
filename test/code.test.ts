import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { AppModel } from "../src/code/model/types";
import type { Lesson } from "../src/types";
import { formatMs, formatUsers, healthFor, simulate } from "../src/code/model/simulate";
import { applyFixPatch } from "../src/code/model/applyFix";
import { countFindings, errorStatus, findingsOf } from "../src/code/model/derive";
import { appScene, layout } from "../src/code/model/toScene";
import { buildFixPrompt } from "../src/code/model/fixPrompt";
import { validateLesson } from "../src/lib/lessonState";

/** Splits text into lines, ignoring Windows line endings (a CRLF checkout of the analysed repo must still match). */
const linesOf = (text: string) => text.split(/\r?\n/);

/** Mismatches between a quote and the file it claims to come from, starting at a 1-based line. */
function quoteMismatches(root: string, file: string, line: number, quote: string): string[] {
  const lines = linesOf(readFileSync(join(root, file), "utf8"));
  return linesOf(quote).flatMap((q, k) =>
    lines[line - 1 + k] === q ? [] : [`${file}:${line + k}: expected ${JSON.stringify(q)}, found ${JSON.stringify(lines[line - 1 + k])}`]);
}

/** The tour's own analysis: the content tests below run on whatever the tour describes. */
const model = JSON.parse(readFileSync(join(import.meta.dirname, "../src/code/model/data/app-model.json"), "utf8")) as AppModel;
/**
 * A frozen copy of the bundled ShopFast analysis. The engine tests (simulation, fixes, sorting) use it,
 * so they keep their exact numbers when a tour replaces app-model.json: never edit them for a new tour.
 */
const sample = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/sample-app-model.json"), "utf8")) as AppModel;
const fix = (id: string) => sample.fixes.find((f) => f.id === id)!;

test("simulate matches the worked example in contract.md (10,000 users)", () => {
  const r = simulate(sample, 10_000);
  assert.equal(r.rps, 1000);
  assert.equal(Math.round(r.edges["e-client-server"].latencyMs), 80);
  assert.equal(Math.round(r.edges["e-server-db"].latencyMs), 4000);
  assert.equal(Math.round(r.p50Ms), 4080);
  assert.equal(r.nodes.db.health, "critical");
  assert.equal(r.nodes.server.health, "ok");
  assert.equal(r.bottleneck, "db");
});

test("after fix-cache the page loads in about 90 ms and the database is healthy", () => {
  const r = simulate(applyFixPatch(sample, fix("fix-cache")), 10_000);
  assert.equal(Math.round(r.p50Ms), 90);
  assert.equal(r.nodes.db.health, "ok");
  assert.equal(r.nodes["ghost-cache"].health, "ok");
  assert.equal(r.bottleneck, undefined);
});

test("simulate is calm at 10 users and treats bad input as zero users", () => {
  const calm = simulate(sample, 10);
  assert.ok(Object.values(calm.nodes).every((n) => n.health === "ok" || n.health === "missing"));
  assert.equal(simulate(sample, Number.NaN).rps, 0);
  assert.equal(simulate(sample, -5).rps, 0);
});

test("ghost nodes take no load and stay missing", () => {
  const r = simulate(sample, 100_000);
  assert.equal(r.nodes["ghost-ci"].health, "missing");
  assert.equal(r.nodes["ghost-ci"].util, 0);
});

test("bottleneck is the node furthest past capacity, even when several are capped", () => {
  const r = simulate(sample, 100_000);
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
  const before = JSON.stringify(sample);
  const once = applyFixPatch(sample, fix("fix-cache"));
  const twice = applyFixPatch(once, fix("fix-cache"));
  assert.equal(JSON.stringify(sample), before);
  assert.equal(once.nodes.find((n) => n.id === "ghost-cache")!.health, "ok");
  assert.equal(once.edges.find((e) => e.id === "e-server-db")!.callsPerRequest, 1);
  assert.equal(twice.edges.filter((e) => e.id === "e-server-cache").length, 1);
});

test("every finding has a type, and fixes point at real findings", () => {
  const ids = new Set(model.findings.map((f) => f.id));
  for (const f of model.findings) assert.ok(["error", "warning", "improvement"].includes(f.type), f.id);
  for (const f of model.fixes) assert.ok(ids.has(f.findingId), f.id);
  for (const f of model.findings) if (f.fixId) assert.ok(model.fixes.some((x) => x.id === f.fixId), f.id);
});

test("errorStatus: errors are critical, warnings amber, ghosts untouched, clean nodes uncoloured", () => {
  const status = errorStatus(sample);
  assert.equal(status.db, "critical");
  assert.equal(status.client, "critical");
  assert.equal(status.server, "warning");
  assert.equal(status["ghost-ci"], "missing");
  assert.equal(status.stripe, undefined);
});

test("findingsOf sorts worst first, keeping the sample's order; countFindings counts each type", () => {
  const errs = findingsOf(sample, ["error", "warning"]);
  assert.deepEqual(errs.map((f) => f.severity), [...errs].map((f) => f.severity).sort((a, b) => ({ high: 0, medium: 1, low: 2 })[a] - ({ high: 0, medium: 1, low: 2 })[b]));
  assert.deepEqual(errs.map((f) => f.id), ["f-n-plus-one", "f-exposed-key", "f-checkout-errors"]);
  assert.deepEqual(countFindings(sample), { errors: 2, warnings: 1, improvements: 4 });
});

test("appScene draws every node and edge, passes the engine's checks, and is deterministic", () => {
  const scene = appScene(model);
  assert.equal(scene.nodes.length, model.nodes.length);
  assert.equal(scene.edges.length, model.edges.length);
  assert.deepEqual(validateLesson(scene), []);
  for (const n of model.nodes) if (n.health === "missing") assert.equal(scene.nodes.find((s) => s.id === n.id)!.status, "missing", n.id);
  assert.deepEqual(appScene(model), scene);
  const pos = layout(model.nodes);
  assert.equal(new Set([...pos.values()].map((p) => `${p.x},${p.y}`)).size, pos.size, "no two nodes share a cell");
});

/**
 * The repo the analysis describes: TOUR_REPO_DIR=/path/to/repo npm test, or the bundled sample shop
 * (also at github.com/Wasif0410/shopfast-demo) while the tour still shows the sample. A new tour run
 * without TOUR_REPO_DIR skips the repo checks instead of failing them against the sample shop.
 */
const repoRoot = process.env.TOUR_REPO_DIR ?? (model.repo.sample ? join(import.meta.dirname, "fixtures/shopfast-demo") : null);
const needsRepo = { skip: repoRoot ? false : "run TOUR_REPO_DIR=<path to the analysed repo> npm test to check quotes against it" };

test("every finding's evidence matches the analysed repo line for line", needsRepo, () => {
  const root = repoRoot!;
  for (const f of model.findings) {
    if (!f.evidence) continue;
    assert.deepEqual(quoteMismatches(root, f.evidence.file, f.evidence.line, f.evidence.snippet), [], f.id);
  }
  for (const n of model.nodes) for (const file of n.files) assert.ok(existsSync(join(root, file)), `${n.id} cites missing ${file}`);
});

test("every 'Under the hood' block that quotes the repo (label with file:line) matches it line for line", needsRepo, async () => {
  const root = repoRoot!;
  const dir = join(import.meta.dirname, "../src/content/code");
  // Every folder of code lessons, at either depth: src/content/code/<depth>/<mode>/.
  const folders = existsSync(dir)
    ? readdirSync(dir).flatMap((depth) => readdirSync(join(dir, depth)).map((mode) => join(dir, depth, mode)))
    : [];
  let quotes = 0;
  for (const folder of folders) {
    for (const file of readdirSync(folder).filter((f) => f.endsWith(".ts") && f !== "chapters.ts")) {
      const { lesson } = (await import(pathToFileURL(join(folder, file)).href)) as { lesson: Lesson };
      for (const [i, s] of lesson.steps.entries()) for (const b of s.deeper?.code ?? []) {
        const ref = b.label.match(/([\w./-]+\.[a-z]+):(\d+)/);
        if (!ref) continue;
        quotes++;
        assert.deepEqual(quoteMismatches(root, ref[1], Number(ref[2]), b.code), [], `${lesson.id} step ${i + 1}`);
      }
    }
  }
  // The bundled sample's technical lessons quote ShopFast; a user's own tour may not quote at all.
  if (model.repo.sample && existsSync(join(dir, "technical"))) assert.ok(quotes > 0, "the sample lessons quote the repo at least once");
});

test("every file:line a lesson mentions exists in the repo, and the line is inside the file", needsRepo, async () => {
  const root = repoRoot!;
  // Every file in the repo, to resolve a short mention like `page.tsx:27` when only one file has that name.
  const files: string[] = [];
  const walk = (dir: string, rel: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === ".git") continue;
      if (e.isDirectory()) walk(join(dir, e.name), `${rel}${e.name}/`);
      else files.push(`${rel}${e.name}`);
    }
  };
  walk(root, "");
  const resolveRef = (ref: string) => {
    if (ref.includes("/")) return ref;
    const hits = files.filter((f) => f === ref || f.endsWith(`/${ref}`));
    return hits.length === 1 ? hits[0] : null;
  };
  const dir = join(import.meta.dirname, "../src/content/code");
  const folders = existsSync(dir)
    ? readdirSync(dir).flatMap((depth) => readdirSync(join(dir, depth)).map((mode) => join(dir, depth, mode)))
    : [];
  for (const folder of folders) {
    for (const file of readdirSync(folder).filter((f) => f.endsWith(".ts") && f !== "chapters.ts")) {
      const { lesson } = (await import(pathToFileURL(join(folder, file)).href)) as { lesson: Lesson };
      for (const [i, s] of lesson.steps.entries()) {
        const text = [s.title, ...s.body, s.callout?.text ?? "", ...(s.changes ?? []), ...(s.deeper?.text ?? [])].join(" ");
        for (const [, ref, line] of text.matchAll(/`([\w.@/-]+\.[a-z]{2,4}):(\d+)(?:-\d+)?`/g)) {
          const path = resolveRef(ref);
          if (!path) continue; // a bare name that several files share (or none): too vague to check
          const where = `${lesson.id} step ${i + 1}: \`${ref}:${line}\``;
          assert.ok(existsSync(join(root, path)), `${where} names a file that isn't in the repo`);
          const n = linesOf(readFileSync(join(root, path), "utf8")).length;
          assert.ok(Number(line) >= 1 && Number(line) <= n, `${where} is past the end of the file (${n} lines)`);
        }
      }
    }
  }
});

test("quotes still match when the analysed repo was checked out with Windows (CRLF) line endings", () => {
  const crlf = mkdtempSync(join(tmpdir(), "tour-crlf-"));
  try {
    for (const f of sample.findings) {
      if (!f.evidence) continue;
      const src = readFileSync(join(import.meta.dirname, "fixtures/shopfast-demo", f.evidence.file), "utf8");
      mkdirSync(dirname(join(crlf, f.evidence.file)), { recursive: true });
      writeFileSync(join(crlf, f.evidence.file), src.replace(/\r?\n/g, "\r\n"));
      assert.deepEqual(quoteMismatches(crlf, f.evidence.file, f.evidence.line, f.evidence.snippet), [], f.id);
      assert.deepEqual(quoteMismatches(crlf, f.evidence.file, f.evidence.line, f.evidence.snippet.replace(/\n/g, "\r\n")), [], `${f.id} (CRLF quote)`);
    }
    // A real difference is still caught.
    const f = sample.findings.find((x) => x.evidence)!;
    assert.equal(quoteMismatches(crlf, f.evidence!.file, f.evidence!.line, `${f.evidence!.snippet}x`).length, 1);
  } finally {
    rmSync(crlf, { recursive: true, force: true });
  }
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
  const f = sample.findings.find((x) => x.id === "f-n-plus-one")!;
  const p = buildFixPrompt(sample, f, fix(f.fixId!));
  assert.ok(p.includes(fix(f.fixId!).summary));
  assert.ok(p.includes(formatMs(f.impact!.before)) && p.includes(formatMs(f.impact!.after)));
});
