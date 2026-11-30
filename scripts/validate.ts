/**
 * Content checks for every lesson, in both profiles and both depths. Run: npm run validate
 * Fails (exit 1) on broken references, overlaps, overlong text, banned wording, and lessons that
 * don't follow their depth's shape (content/AUTHORING.md, "Two depths").
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Chapter, Lesson, Level, StepTag } from "../src/types";
import type { AppModel } from "../src/code/model/types";
import { validateLesson, viewAt } from "../src/lib/lessonState";
import { arrange, GAP } from "../src/lib/arrange";
import { faceLabelled, footprint, modelFor } from "../src/lib/modelKind";

type Depth = "overview" | "technical";
// One folder per profile, depth and mode (see src/content/index.ts). A folder that doesn't exist is skipped.
const FOLDERS = (["overview", "technical"] as const).flatMap((depth) =>
  ["general/learn", "code/learn", "code/errors", "code/improve"].map((f) => {
    const [profile, mode] = f.split("/");
    return { depth, profile, mode, path: `${profile}/${depth}/${mode}` };
  }));
const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];
/** Steps that explain the mechanism. A lesson needs at least two. */
const EXPLAIN: StepTag[] = ["how it works", "solution", "security", "partner", "quality"];
/** The technical arc's extra parts. Technical lessons need each one; overview lessons use none. */
const ARC: StepTag[] = ["case", "trade-off", "insight"];
const lessons: { lesson: Lesson; depth: Depth; mode: string; listed: boolean; name: string }[] = [];
const problems: string[] = [];
const warn: string[] = [];

for (const folder of FOLDERS) {
  const dir = join(import.meta.dirname, "..", "src", "content", folder.path);
  if (!existsSync(dir)) continue;
  const chaptersFile = join(dir, "chapters.ts");
  if (!existsSync(chaptersFile)) { problems.push(`${folder.path}: missing chapters.ts`); continue; }
  const { chapters } = (await import(pathToFileURL(chaptersFile).href)) as { chapters: Chapter[] };
  const listed = new Set(chapters.flatMap((c) => c.lessons));
  const here = new Map<string, Lesson>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && x !== "chapters.ts")) {
    const mod = (await import(pathToFileURL(join(dir, f)).href)) as { lesson?: Lesson };
    if (!mod.lesson) { problems.push(`${folder.path}/${f}: no exported \`lesson\``); continue; }
    if (`${mod.lesson.id}.ts` !== f) problems.push(`${folder.path}/${f}: lesson.id "${mod.lesson.id}" should match the file name`);
    // Ids are unique within a profile and depth (search and routing look lessons up by id).
    const twin = lessons.find((x) => x.depth === folder.depth && x.name.startsWith(`${folder.profile}/`) && x.lesson.id === mod.lesson!.id);
    if (twin) problems.push(`${folder.path}/${f}: lesson id "${mod.lesson.id}" is used twice in ${folder.profile}/${folder.depth}`);
    here.set(mod.lesson.id, mod.lesson);
    lessons.push({ lesson: arrange(mod.lesson), depth: folder.depth, mode: folder.mode, listed: listed.has(mod.lesson.id), name: `${folder.profile}/${folder.depth}/${mod.lesson.id}` });
  }
  for (const id of listed) {
    if (!here.has(id)) problems.push(`${folder.path}/chapters.ts: lists "${id}" but there is no ${folder.path}/${id}.ts`);
  }
  // Learn tabs are a ladder: in chapter order, a lesson never assumes less than the one before it.
  if (folder.mode === "learn") {
    const order = chapters.flatMap((c) => c.lessons).map((id) => here.get(id)).filter((l) => l !== undefined);
    for (let i = 1; i < order.length; i++) {
      if (LEVELS.indexOf(order[i].level) < LEVELS.indexOf(order[i - 1].level)) {
        problems.push(`${folder.path}: "${order[i].id}" (${order[i].level}) comes after "${order[i - 1].id}" (${order[i - 1].level}); order Learn lessons Beginner → Intermediate → Advanced`);
      }
    }
  }
}

// The code profile's analysis: every reference resolves, and errors and warnings point at the code.
const modelFile = join(import.meta.dirname, "..", "src", "code", "model", "data", "app-model.json");
if (existsSync(modelFile)) {
  const m = JSON.parse(readFileSync(modelFile, "utf8")) as AppModel;
  const nodes = new Set(m.nodes.map((n) => n.id)), fixes = new Set(m.fixes.map((f) => f.id)), findings = new Set(m.findings.map((f) => f.id));
  const where = "app-model.json";
  for (const e of m.edges) {
    if (!nodes.has(e.from) || !nodes.has(e.to)) problems.push(`${where}: edge ${e.id} joins unknown node(s) ${e.from} → ${e.to}`);
    if (!(e.latencyMs >= 0) || !(e.callsPerRequest >= 1)) problems.push(`${where}: edge ${e.id} needs latencyMs ≥ 0 and callsPerRequest ≥ 1`);
  }
  for (const n of m.nodes) if (n.health !== "missing" && n.files.length === 0 && n.kind !== "client" && n.kind !== "external") warn.push(`${where}: node ${n.id} cites no files`);
  for (const f of m.findings) {
    if (!nodes.has(f.nodeId)) problems.push(`${where}: finding ${f.id} is on unknown node ${f.nodeId}`);
    if (f.fixId && !fixes.has(f.fixId)) problems.push(`${where}: finding ${f.id} names unknown fix ${f.fixId}`);
    if (f.type !== "improvement" && !f.evidence) problems.push(`${where}: ${f.type} ${f.id} needs evidence (file, line, snippet)`);
    if (!f.lesson.howToFix.trim()) problems.push(`${where}: finding ${f.id} needs lesson.howToFix (the fix prompt is built from it)`);
  }
  for (const x of m.fixes) {
    if (!findings.has(x.findingId)) problems.push(`${where}: fix ${x.id} is for unknown finding ${x.findingId}`);
    for (const p of x.after.nodes ?? []) if (!nodes.has(p.id)) problems.push(`${where}: fix ${x.id} patches unknown node ${p.id}`);
  }
}

// Every fact carries its source: lessons may only state what FACTS.md (or the code) backs up.
const factsFile = join(import.meta.dirname, "..", "content", "FACTS.md");
if (existsSync(factsFile)) {
  readFileSync(factsFile, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (/^- /.test(line) && !line.startsWith("- (planned)") && !/source:/i.test(line)) problems.push(`content/FACTS.md:${i + 1}: a fact without "(source: …)"`);
  });
}

// Words that overclaim. Edit the list for your domain.
const BANNED = /\b(recommend\w*|advice|advise\w*|guarantee\w*|best rate|optimal|always the cheapest|never fails|100% secure|unhackable)\b/i;


for (const { lesson: l, depth, listed, name } of lessons) {
  problems.push(...validateLesson(l).map((p) => `${depth}/${p}`));
  if (!listed) problems.push(`${name}: not listed in its folder's chapters.ts`);
  if (l.steps.length < 7 || l.steps.length > 12) problems.push(`${name}: ${l.steps.length} steps (want 7–12)`);
  if (l.learn.length < 3 || l.learn.length > 5) problems.push(`${name}: ${l.learn.length} learn items (want 3–5)`);
  if (l.summary.length > 140) problems.push(`${name}: summary is ${l.summary.length} chars (max 140)`);

  const solids = l.nodes.filter((n) => n.shape !== "zone");
  for (const n of solids) {
    const faceLabel = faceLabelled(modelFor(n));
    if (faceLabel && n.label.length > 12) problems.push(`${name}: node ${n.id} label "${n.label}" > 12 chars (it sits on the shape's front face)`);
    if (faceLabel && (n.sublabel?.length ?? 0) > 14) problems.push(`${name}: node ${n.id} sublabel "${n.sublabel}" > 14 chars`);
    if (!faceLabel && n.label.length > 22) problems.push(`${name}: node ${n.id} label > 22 chars`);
    if ((n.sublabel?.length ?? 0) > 28) problems.push(`${name}: node ${n.id} sublabel > 28 chars`);
  }
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    // Footprints must keep at least most of the layout gap between them (room for links and name pills).
    const fa = footprint(a), fb = footprint(b);
    const gx = Math.abs(a.x - b.x) - (fa.w + fb.w) / 2, gy = Math.abs(a.y - b.y) - (fa.d + fb.d) / 2;
    if (Math.max(gx, gy) < GAP * 0.9) problems.push(`${name}: nodes ${a.id} and ${b.id} too close (gap ${Math.max(gx, gy).toFixed(2)})`);
  }
  for (const e of l.edges) if ((e.label?.length ?? 0) > 24) problems.push(`${name}: edge ${e.id} label > 24 chars`);

  l.steps.forEach((s, i) => {
    const where = `${name} step ${i + 1}`;
    if (s.short.length > 14) problems.push(`${where}: short "${s.short}" > 14 chars`);
    if (s.title.length > 48) problems.push(`${where}: title > 48 chars`);
    if (s.body.length < 1 || s.body.length > 2) problems.push(`${where}: ${s.body.length} paragraphs (want 1–2)`);
    s.body.forEach((p, k) => p.length > 240 && problems.push(`${where}: paragraph ${k + 1} is ${p.length} chars (max 240)`));
    // One idea at a time: a step introduces at most one new thing on the floor (zones don't count).
    const solidIds = new Set(l.nodes.filter((n) => n.shape !== "zone").map((n) => n.id));
    const before = i === 0 ? new Set<string>() : viewAt(l, i - 1).visible;
    const fresh = (s.add ?? []).filter((id) => solidIds.has(id) && !before.has(id));
    if (fresh.length > 1) problems.push(`${where}: adds ${fresh.length} new nodes (${fresh.join(", ")}); introduce one at a time`);
    if (s.callout && s.callout.text.length > 170) problems.push(`${where}: callout > 170 chars`);
    if (s.deeper) {
      const d = s.deeper;
      if (!d.text?.length && !d.code?.length) problems.push(`${where}: "deeper" is empty`);
      if ((d.text?.length ?? 0) > 2) problems.push(`${where}: deeper has ${d.text!.length} paragraphs (max 2)`);
      d.text?.forEach((p, k) => p.length > 320 && problems.push(`${where}: deeper paragraph ${k + 1} is ${p.length} chars (max 320)`));
      if ((d.code?.length ?? 0) > 2) problems.push(`${where}: deeper has ${d.code!.length} code blocks (max 2)`);
      d.code?.forEach((b, k) => {
        const lines = b.code.split("\n");
        if (!b.label.trim()) problems.push(`${where}: deeper code block ${k + 1} needs a label`);
        if (b.label.length > 60) problems.push(`${where}: deeper code label ${k + 1} > 60 chars`);
        if (lines.length > 12) problems.push(`${where}: deeper code block ${k + 1} has ${lines.length} lines (max 12)`);
        lines.forEach((x, n) => x.length > 100 && problems.push(`${where}: deeper code block ${k + 1} line ${n + 1} is ${x.length} chars (max 100)`));
      });
    }
    const text = [s.title, ...s.body, s.callout?.text ?? "", ...(s.changes ?? []), ...(s.deeper?.text ?? [])].join(" ");
    const m = text.match(BANNED);
    if (m) problems.push(`${where}: wording "${m[0]}" (overclaims; see BANNED in scripts/validate.ts)`);
    if (i > 0 && !s.add && !s.focus && !s.flows && !s.badges && !s.metrics && !s.status) warn.push(`${where}: changes nothing in the scene`);
  });
  // The lesson's shape (content/AUTHORING.md, "Two depths"). Both depths open with the situation, explain
  // it in two or more steps and close with a recap that ticks every learn item.
  const tags = l.steps.map((s) => s.tag);
  const count = (t: StepTag) => tags.filter((x) => x === t).length;
  if (tags[0] !== "problem" && tags[0] !== "overview") problems.push(`${name}: open with a "problem" or "overview" step (step 1 is "${tags[0]}")`);
  if (tags.at(-1) !== "recap") problems.push(`${name}: end with a "recap" step`);
  if (count("recap") > 1) problems.push(`${name}: only the last step is a "recap"`);
  if (tags.filter((t) => EXPLAIN.includes(t)).length < 2) problems.push(`${name}: needs at least 2 steps that explain how it works (${EXPLAIN.join(", ")})`);
  const ticked = viewAt(l, l.steps.length - 1).ticks;
  l.learn.forEach((item, k) => !ticked.has(k) && problems.push(`${name}: learn item ${k + 1} ("${item}") is never ticked`));
  const deep = l.steps.filter((s) => s.deeper).length;
  if (depth === "technical") {
    // The arc: what makes a lesson teach rather than just describe.
    for (const t of ARC) if (count(t) < 1) problems.push(`${name}: needs a "${t}" step (see "The arc" in content/AUTHORING.md)`);
    if (deep < 1) problems.push(`${name}: give at least one step an "Under the hood" section (step.deeper)`);
  } else {
    // Overview stays a plain story: no case / trade-off / insight steps, no Under the hood.
    for (const t of ARC) if (count(t) > 0) problems.push(`${name}: "${t}" steps belong to technical tours; an overview tells the story plainly`);
    if (deep > 0) problems.push(`${name}: overview lessons have no "Under the hood" sections (step.deeper)`);
  }
  // Label overlaps are resolved live in the scene (src/svg/Scene.tsx), so they are not checked here.
  if (!l.steps.some((s) => s.flows?.length)) warn.push(`${name}: no animated flows at all`);
}

// Code profile: every finding has its lesson, and every lesson's finding exists. Errors and warnings
// each get an Errors lesson; each improvement (a missing production piece) gets an Improve lesson.
if (existsSync(modelFile)) {
  const m = JSON.parse(readFileSync(modelFile, "utf8")) as AppModel;
  const known = new Set(m.findings.map((f) => f.id));
  const findingIds = (l: Lesson) => [l.findingId, ...l.steps.map((st) => st.findingId)].filter((id): id is string => Boolean(id));
  for (const depth of ["overview", "technical"] as const) {
    const code = lessons.filter((x) => x.name.startsWith(`code/${depth}/`));
    if (!code.length) continue;
    const covered = (mode: string) => new Set(code.filter((x) => x.mode === mode).flatMap((x) => findingIds(x.lesson)));
    const errors = covered("errors"), improve = covered("improve");
    for (const f of m.findings) {
      if (f.type !== "improvement" && !errors.has(f.id)) problems.push(`code/${depth}/errors: no lesson for ${f.type} ${f.id} (set findingId on its lesson)`);
      if (f.type === "improvement" && !improve.has(f.id)) problems.push(`code/${depth}/improve: no lesson for improvement ${f.id} (set findingId on its lesson)`);
    }
    for (const x of code) for (const id of findingIds(x.lesson)) if (!known.has(id)) problems.push(`${x.name}: findingId "${id}" isn't in app-model.json`);
  }
}

for (const w of warn) console.warn(`warn  ${w}`);
for (const p of problems) console.error(`error ${p}`);
console.log(`\n${lessons.length} lesson(s), ${problems.length} error(s), ${warn.length} warning(s)`);
if (problems.length) process.exitCode = 1;
