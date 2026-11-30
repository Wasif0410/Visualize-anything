/**
 * Content checks for every lesson, in both profiles. Run: npm run validate
 * Fails (exit 1) on broken references, overlaps, overlong text and banned wording.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Chapter, Lesson } from "../src/types";
import { validateLesson, viewAt } from "../src/lib/lessonState";
import { arrange, GAP } from "../src/lib/arrange";
import { faceLabelled, footprint, modelFor } from "../src/lib/modelKind";

// One folder per profile and mode (see src/content/index.ts). A folder that doesn't exist is skipped.
const FOLDERS = ["general/learn", "code/learn", "code/errors", "code/improve"] as const;
const lessons: Lesson[] = [];
const chapterIds = new Set<string>();
const problems: string[] = [];
const warn: string[] = [];

for (const folder of FOLDERS) {
  const dir = join(import.meta.dirname, "..", "src", "content", folder);
  if (!existsSync(dir)) continue;
  const profile = folder.split("/")[0];
  const chaptersFile = join(dir, "chapters.ts");
  if (!existsSync(chaptersFile)) { problems.push(`${folder}: missing chapters.ts`); continue; }
  const { chapters } = (await import(pathToFileURL(chaptersFile).href)) as { chapters: Chapter[] };
  const here = new Set<string>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && x !== "chapters.ts")) {
    const mod = (await import(pathToFileURL(join(dir, f)).href)) as { lesson?: Lesson };
    if (!mod.lesson) { problems.push(`${folder}/${f}: no exported \`lesson\``); continue; }
    if (`${mod.lesson.id}.ts` !== f) problems.push(`${folder}/${f}: lesson.id "${mod.lesson.id}" should match the file name`);
    // Ids are unique within a profile (search and routing look lessons up by id).
    const key = `${profile}:${mod.lesson.id}`;
    if (chapterIds.has(`seen:${key}`)) problems.push(`${folder}/${f}: lesson id "${mod.lesson.id}" is used twice in the ${profile} profile`);
    chapterIds.add(`seen:${key}`);
    here.add(mod.lesson.id);
    lessons.push(arrange(mod.lesson));
  }
  for (const c of chapters) for (const id of c.lessons) {
    chapterIds.add(id);
    if (!here.has(id)) problems.push(`${folder}/chapters.ts: lists "${id}" but there is no ${folder}/${id}.ts`);
  }
}

// Words that overclaim. Edit the list for your domain.
const BANNED = /\b(recommend\w*|advice|advise\w*|guarantee\w*|best rate|optimal|always the cheapest|never fails|100% secure|unhackable)\b/i;


for (const l of lessons) {
  problems.push(...validateLesson(l));
  if (!chapterIds.has(l.id)) problems.push(`${l.id}: not listed in its folder's chapters.ts`);
  if (l.steps.length < 7 || l.steps.length > 12) problems.push(`${l.id}: ${l.steps.length} steps (want 7–12)`);
  if (l.learn.length < 3 || l.learn.length > 5) problems.push(`${l.id}: ${l.learn.length} learn items (want 3–5)`);
  if (l.summary.length > 140) problems.push(`${l.id}: summary is ${l.summary.length} chars (max 140)`);

  const solids = l.nodes.filter((n) => n.shape !== "zone");
  for (const n of solids) {
    const faceLabel = faceLabelled(modelFor(n));
    if (faceLabel && n.label.length > 12) problems.push(`${l.id}: node ${n.id} label "${n.label}" > 12 chars (it sits on the shape's front face)`);
    if (faceLabel && (n.sublabel?.length ?? 0) > 14) problems.push(`${l.id}: node ${n.id} sublabel "${n.sublabel}" > 14 chars`);
    if (!faceLabel && n.label.length > 22) problems.push(`${l.id}: node ${n.id} label > 22 chars`);
    if ((n.sublabel?.length ?? 0) > 28) problems.push(`${l.id}: node ${n.id} sublabel > 28 chars`);
  }
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    // Footprints must keep at least most of the layout gap between them (room for links and name pills).
    const fa = footprint(a), fb = footprint(b);
    const gx = Math.abs(a.x - b.x) - (fa.w + fb.w) / 2, gy = Math.abs(a.y - b.y) - (fa.d + fb.d) / 2;
    if (Math.max(gx, gy) < GAP * 0.9) problems.push(`${l.id}: nodes ${a.id} and ${b.id} too close (gap ${Math.max(gx, gy).toFixed(2)})`);
  }
  for (const e of l.edges) if ((e.label?.length ?? 0) > 24) problems.push(`${l.id}: edge ${e.id} label > 24 chars`);

  l.steps.forEach((s, i) => {
    const where = `${l.id} step ${i + 1}`;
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
    if (s.callout && s.callout.text.length > 200) problems.push(`${where}: callout > 200 chars`);
    const text = [s.title, ...s.body, s.callout?.text ?? "", ...(s.changes ?? [])].join(" ");
    const m = text.match(BANNED);
    if (m) problems.push(`${where}: wording "${m[0]}" (overclaims; see BANNED in scripts/validate.ts)`);
    if (i > 0 && !s.add && !s.focus && !s.flows && !s.badges && !s.metrics && !s.status) warn.push(`${where}: changes nothing in the scene`);
  });
  // Label overlaps are resolved live in the scene (src/svg/Scene.tsx), so they are not checked here.
  if (!l.steps.some((s) => s.flows?.length)) warn.push(`${l.id}: no animated flows at all`);
}

for (const w of warn) console.warn(`warn  ${w}`);
for (const p of problems) console.error(`error ${p}`);
console.log(`\n${lessons.length} lesson(s), ${problems.length} error(s), ${warn.length} warning(s)`);
if (problems.length) process.exitCode = 1;
