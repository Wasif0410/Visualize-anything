/** Dev aid: list every link with the directions its dots travel, to check arrowheads. Run: npx tsx scripts/audit-links.ts */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Lesson } from "../src/types";
const dir = join(import.meta.dirname, "..", "src", "content", "lessons");
for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
  const l = ((await import(pathToFileURL(join(dir, f)).href)) as { lesson: Lesson }).lesson;
  console.log(`\n== ${l.id}`);
  for (const e of l.edges) {
    const dirs = new Set<string>();
    for (const s of l.steps) for (const fl of s.flows ?? []) if (fl.edge === e.id) dirs.add(fl.dir === "back" ? "back" : "fwd");
    console.log(`  ${e.id.padEnd(18)} ${e.from} -> ${e.to}  "${e.label ?? ""}"  flows:[${[...dirs].join(",")}]${e.oneWay ? " oneWay" : ""}${e.style ? " " + e.style : ""}`);
  }
}
