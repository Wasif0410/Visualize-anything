/**
 * Number check for every lesson. Run: npm run numbers (part of npm run verify).
 * - error: a written sum that doesn't add up ("50 × 4 ms = 2,000 ms").
 * - warn: a number that isn't in content/FACTS.md, app-model.json or the plan (PLAN.md, plan/*.md)
 *   and isn't part of a checked sum. Each one is either a real fact to add, with its source, or a
 *   mistake to fix. Whole numbers up to 10 are left out (step counts, "two databases").
 * The logic is in src/lib/numbers.ts.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Lesson } from "../src/types";
import { checkArithmetic, numbersIn } from "../src/lib/numbers";

// The tour folder: this one, or another given as the first argument.
const root = process.argv[2] ?? join(import.meta.dirname, "..");

// Every number the sources state.
const sourceText: string[] = [];
const read = (f: string) => existsSync(f) && sourceText.push(readFileSync(f, "utf8"));
read(join(root, "content", "FACTS.md"));
read(join(root, "PLAN.md"));
read(join(root, "src", "code", "model", "data", "app-model.json"));
const planDir = join(root, "plan");
if (existsSync(planDir)) for (const f of readdirSync(planDir).filter((x) => x.endsWith(".md"))) read(join(planDir, f));
const known = new Set<number>();
const key = (v: number) => Math.round(v * 1e6) / 1e6;
for (const t of sourceText) {
  // Plain scan here: sources quote code and JSON, so nothing is skipped.
  for (const m of t.matchAll(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g)) {
    const v = Number(m[0].replace(/,/g, ""));
    for (const f of [1, 100, 0.01, 1000, 0.001]) known.add(key(v * f));
  }
}

let errors = 0, warnings = 0, lessons = 0;
for (const depth of ["overview", "technical"]) {
  for (const f of ["general/learn", "code/learn", "code/errors", "code/improve"]) {
    const dir = join(root, "src", "content", ...f.split("/").slice(0, 1), depth, f.split("/")[1]);
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((x) => x.endsWith(".ts") && x !== "chapters.ts")) {
      const mod = (await import(pathToFileURL(join(dir, file)).href)) as { lesson?: Lesson };
      const lesson = mod.lesson;
      if (!lesson) continue; // npm run validate reports it
      lessons++;
      const name = `${f.split("/")[0]}/${depth}/${f.split("/")[1]}/${lesson.id}`;
      const texts: { where: string; text: string }[] = [
        { where: "summary", text: lesson.summary },
        ...lesson.learn.map((text) => ({ where: "learn", text })),
      ];
      lesson.steps.forEach((s, i) => {
        const where = `step ${i + 1}`;
        for (const text of [s.title, ...s.body, ...(s.changes ?? []), ...(s.deeper?.text ?? []), ...Object.values(s.badges ?? {}), ...Object.values(s.metrics ?? {})]) texts.push({ where, text });
        if (s.callout) texts.push({ where, text: `${s.callout.title}. ${s.callout.text}` });
      });

      const unsourced = new Map<string, Set<string>>();
      for (const { where, text } of texts) {
        for (const p of checkArithmetic(text)) {
          errors++;
          console.error(`error ${name} ${where}: "${p.text}" — the numbers before "=" make ${+p.got.toFixed(4)}, not ${p.expected}`);
        }
        // Numbers inside a written sum are checked above; the rest should come from the sources.
        const inSums = new Set(text.split(/\s(?:=|≈)\s/).length > 1 ? numbersIn(text).map((n) => key(n.v)) : []);
        for (const n of numbersIn(text)) {
          if (Number.isInteger(n.v) && n.v <= 10 && !n.raw.endsWith("%")) continue;
          if (known.has(key(n.v)) || inSums.has(key(n.v))) continue;
          const set = unsourced.get(where) ?? new Set<string>();
          set.add(n.raw);
          unsourced.set(where, set);
        }
      }
      for (const [where, raws] of unsourced) {
        warnings++;
        console.warn(`warn  ${name} ${where}: ${[...raws].join(", ")} not in FACTS.md, app-model.json or the plan`);
      }
    }
  }
}

console.log(`numbers: ${lessons} lesson(s), ${errors} sum(s) that don't add up, ${warnings} step(s) with numbers not in the sources`);
if (errors) process.exit(1);
