/**
 * Layout check for every step of every lesson, at desktop and phone size. Run: npm run layout
 * (part of npm run verify). The checks are in src/svg/layoutCheck.ts; this loads the lessons
 * and prints one line per problem, merging repeats over consecutive steps. Fails (exit 1) on errors.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Lesson } from "../src/types";
import type { AppModel } from "../src/code/model/types";
import { arrange } from "../src/lib/arrange";
import { allIds, appScene } from "../src/code/model/toScene";
import { checkScene, stepsOf, type Problem, type StepInput } from "../src/svg/layoutCheck";

const scenes: { name: string; lesson: Lesson; steps: StepInput[] }[] = [];
for (const depth of ["overview", "technical"]) {
  for (const f of ["general/learn", "code/learn", "code/errors", "code/improve"]) {
    const [profile, mode] = f.split("/");
    const dir = join(import.meta.dirname, "..", "src", "content", profile, depth, mode);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((x) => x.endsWith(".ts") && x !== "chapters.ts")) {
      const mod = (await import(pathToFileURL(join(dir, file)).href)) as { lesson?: Lesson };
      if (!mod.lesson) continue; // npm run validate reports it
      const lesson = arrange(mod.lesson);
      scenes.push({ name: `${profile}/${depth}/${mode}/${lesson.id}`, lesson, steps: stepsOf(lesson) });
    }
  }
}
// The code profile's Errors and Improve maps: the whole app at once.
const modelFile = join(import.meta.dirname, "..", "src", "code", "model", "data", "app-model.json");
if (existsSync(modelFile)) {
  const lesson = appScene(JSON.parse(readFileSync(modelFile, "utf8")) as AppModel);
  scenes.push({ name: "code/app-map", lesson, steps: [{ state: { visible: allIds(lesson), focus: new Set(), flows: [], badges: {} }, fresh: new Set() }] });
}

const span = (s: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(i === j ? `${s[i]}` : `${s[i]}-${s[j]}`);
    i = j;
  }
  return out.join(",");
};

let errors = 0, warnings = 0, hidden = 0, swipe = 0, steps = 0;
for (const { name, lesson, steps: input } of scenes) {
  const { problems, hiddenLabels, swipeSteps } = checkScene(lesson, input);
  hidden += hiddenLabels;
  swipe += swipeSteps;
  steps += input.length;
  const groups = new Map<string, { p: Problem; steps: number[] }>();
  for (const p of problems) {
    const k = `${p.size}|${p.text}`;
    const g = groups.get(k);
    if (g) g.steps.push(p.step); else groups.set(k, { p, steps: [p.step] });
  }
  for (const { p, steps: at } of groups.values()) {
    const line = `${name} step ${span(at)}${p.size === "-" ? "" : ` (${p.size})`}: ${p.text}`;
    if (p.error) { errors++; console.error(`error ${line}`); } else { warnings++; console.warn(`warn  ${line}`); }
  }
}
console.log(`\nlayout: ${scenes.length} scene(s), ${steps} step(s) × desktop + phone, ${errors} error(s), ${warnings} warning(s)${hidden ? `, ${hidden} link label(s) left out for lack of room (by design)` : ""}${swipe ? `, ${swipe} phone step(s) zoomed in, where the reader swipes to see all of the step` : ""}`);
if (errors) process.exitCode = 1;
