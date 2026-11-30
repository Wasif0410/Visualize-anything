import type { Chapter } from "../../../../types";

/**
 * Learn mode, in order. Lesson ids match the files in this folder.
 * The chapters mirror the demo app's folders: the whole repo, then `app/`
 * (pages and API routes), then `lib/` (the database clients).
 */
export const chapters: Chapter[] = [
  { id: "app", number: "01", title: "The app", tone: "blue", lessons: ["your-app"] },
  { id: "pages-api", number: "02", title: "Pages & API", tone: "lime", lessons: ["product-page", "checkout"] },
  { id: "data", number: "03", title: "Data", tone: "violet", lessons: ["data-layer"] },
];
