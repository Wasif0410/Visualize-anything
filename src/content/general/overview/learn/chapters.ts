import type { Chapter } from "../../../../types";

/** The tour, in order. Lesson ids match files in ./lessons. */
export const chapters: Chapter[] = [
  { id: "foundations", number: "01", title: "Foundations", tone: "blue", lessons: ["big-picture", "inside-the-app"] },
  { id: "shipping", number: "02", title: "Shipping", tone: "lime", lessons: ["how-code-ships"] },
];
