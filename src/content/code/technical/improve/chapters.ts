import type { Chapter } from "../../../../types";

/** Improve mode, in order. Lesson ids match the files in this folder. */
export const chapters: Chapter[] = [
  { id: "scale", number: "01", title: "Scale", tone: "violet", lessons: ["caching"] },
  { id: "ship-safely", number: "02", title: "Ship safely", tone: "lime", lessons: ["ci", "staging"] },
  { id: "operate", number: "03", title: "Operate", tone: "slate", lessons: ["monitoring"] },
];
