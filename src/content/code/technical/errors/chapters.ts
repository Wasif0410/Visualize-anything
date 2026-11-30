import type { Chapter } from "../../../../types";

/** Errors mode, in order. Lesson ids match the files in this folder. */
export const chapters: Chapter[] = [
  { id: "errors", number: "01", title: "Errors", tone: "rose", lessons: ["n-plus-one", "exposed-key"] },
  { id: "warnings", number: "02", title: "Warnings", tone: "amber", lessons: ["checkout-errors"] },
];
