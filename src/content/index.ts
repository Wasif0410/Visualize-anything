import type { Chapter, Lesson } from "../types";
import { arrange } from "../lib/arrange";

/**
 * Hand-written lessons, per profile and per mode:
 *   src/content/general/learn/          general profile (Learn only)
 *   src/content/code/{learn,errors,improve}/   code profile
 * Every file in a folder (except chapters.ts) exports `lesson`; chapters.ts lists the order.
 * Adding a lesson is: create the file, add its id to that folder's chapters.ts, run `npm run validate`.
 * A profile you don't use can be deleted: missing folders simply load nothing.
 */
export type Mode = "learn" | "errors" | "improve";

/** The modes each profile shows, in tab order. */
export const MODES: readonly Mode[] = __PROFILE__ === "code" ? ["learn", "errors", "improve"] : ["learn"];

export interface ModeContent { chapters: Chapter[]; lessons: Map<string, Lesson>; order: string[] }

type LessonMods = Record<string, { lesson: Lesson }>;
type ChapterMods = Record<string, { chapters: Chapter[] }>;

// import.meta.glob needs literal patterns, so each folder is listed once here.
const lessonMods: Record<string, LessonMods> = __PROFILE__ === "code"
  ? {
    learn: import.meta.glob<{ lesson: Lesson }>(["./code/learn/*.ts", "!./code/learn/chapters.ts"], { eager: true }),
    errors: import.meta.glob<{ lesson: Lesson }>(["./code/errors/*.ts", "!./code/errors/chapters.ts"], { eager: true }),
    improve: import.meta.glob<{ lesson: Lesson }>(["./code/improve/*.ts", "!./code/improve/chapters.ts"], { eager: true }),
  }
  : { learn: import.meta.glob<{ lesson: Lesson }>(["./general/learn/*.ts", "!./general/learn/chapters.ts"], { eager: true }) };

const chapterMods: Record<string, ChapterMods> = __PROFILE__ === "code"
  ? {
    learn: import.meta.glob<{ chapters: Chapter[] }>("./code/learn/chapters.ts", { eager: true }),
    errors: import.meta.glob<{ chapters: Chapter[] }>("./code/errors/chapters.ts", { eager: true }),
    improve: import.meta.glob<{ chapters: Chapter[] }>("./code/improve/chapters.ts", { eager: true }),
  }
  : { learn: import.meta.glob<{ chapters: Chapter[] }>("./general/learn/chapters.ts", { eager: true }) };

function build(mode: Mode): ModeContent {
  const chapters = Object.values(chapterMods[mode] ?? {})[0]?.chapters ?? [];
  // Every lesson goes through the tidy layout (src/lib/arrange.ts) before it is drawn.
  const lessons = new Map(Object.values(lessonMods[mode] ?? {}).map((m) => [m.lesson.id, arrange(m.lesson)]));
  const order = chapters.flatMap((c) => c.lessons.filter((id) => lessons.has(id)));
  return { chapters, lessons, order };
}

export const content: Record<Mode, ModeContent> = {
  learn: build("learn"),
  errors: build("errors"),
  improve: build("improve"),
};

/** Which mode a lesson belongs to (lesson ids are unique within a profile; the validator checks). */
export function modeOfLesson(id: string): Mode | undefined {
  return MODES.find((m) => content[m].lessons.has(id));
}

export const allLessons: Lesson[] = MODES.flatMap((m) => [...content[m].lessons.values()]);
