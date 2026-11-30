import type { Chapter, Lesson } from "../types";
import { arrange } from "../lib/arrange";

/**
 * Hand-written lessons, per profile, depth and mode:
 *   src/content/general/{overview,technical}/learn/                 general profile (Learn only)
 *   src/content/code/{overview,technical}/{learn,errors,improve}/   code profile
 * The build loads one profile (VITE_PROFILE) at one depth (VITE_DEPTH); the rest is left out.
 * Every file in a folder (except chapters.ts) exports `lesson`; chapters.ts lists the order.
 * Adding a lesson is: create the file, add its id to that folder's chapters.ts, run `npm run validate`.
 * A profile or depth you don't use can be deleted: missing folders simply load nothing.
 */
export type Mode = "learn" | "errors" | "improve";

/** The modes each profile shows, in tab order. */
export const MODES: readonly Mode[] = __PROFILE__ === "code" ? ["learn", "errors", "improve"] : ["learn"];

export interface ModeContent { chapters: Chapter[]; lessons: Map<string, Lesson>; order: string[] }

type LessonMods = Record<string, { lesson: Lesson }>;
type ChapterMods = Record<string, { chapters: Chapter[] }>;
type Lessons = { lesson: Lesson };
type Chapters = { chapters: Chapter[] };

// import.meta.glob needs literal patterns, so each folder is listed once here. The profile and depth
// are build-time constants, so only the active branch (and its lessons) ends up in the bundle.
function lessonModules(): Record<string, LessonMods> {
  if (__PROFILE__ === "code") {
    return __DEPTH__ === "overview"
      ? {
        learn: import.meta.glob<Lessons>(["./code/overview/learn/*.ts", "!./code/overview/learn/chapters.ts"], { eager: true }),
        errors: import.meta.glob<Lessons>(["./code/overview/errors/*.ts", "!./code/overview/errors/chapters.ts"], { eager: true }),
        improve: import.meta.glob<Lessons>(["./code/overview/improve/*.ts", "!./code/overview/improve/chapters.ts"], { eager: true }),
      }
      : {
        learn: import.meta.glob<Lessons>(["./code/technical/learn/*.ts", "!./code/technical/learn/chapters.ts"], { eager: true }),
        errors: import.meta.glob<Lessons>(["./code/technical/errors/*.ts", "!./code/technical/errors/chapters.ts"], { eager: true }),
        improve: import.meta.glob<Lessons>(["./code/technical/improve/*.ts", "!./code/technical/improve/chapters.ts"], { eager: true }),
      };
  }
  return __DEPTH__ === "overview"
    ? { learn: import.meta.glob<Lessons>(["./general/overview/learn/*.ts", "!./general/overview/learn/chapters.ts"], { eager: true }) }
    : { learn: import.meta.glob<Lessons>(["./general/technical/learn/*.ts", "!./general/technical/learn/chapters.ts"], { eager: true }) };
}

function chapterModules(): Record<string, ChapterMods> {
  if (__PROFILE__ === "code") {
    return __DEPTH__ === "overview"
      ? {
        learn: import.meta.glob<Chapters>("./code/overview/learn/chapters.ts", { eager: true }),
        errors: import.meta.glob<Chapters>("./code/overview/errors/chapters.ts", { eager: true }),
        improve: import.meta.glob<Chapters>("./code/overview/improve/chapters.ts", { eager: true }),
      }
      : {
        learn: import.meta.glob<Chapters>("./code/technical/learn/chapters.ts", { eager: true }),
        errors: import.meta.glob<Chapters>("./code/technical/errors/chapters.ts", { eager: true }),
        improve: import.meta.glob<Chapters>("./code/technical/improve/chapters.ts", { eager: true }),
      };
  }
  return __DEPTH__ === "overview"
    ? { learn: import.meta.glob<Chapters>("./general/overview/learn/chapters.ts", { eager: true }) }
    : { learn: import.meta.glob<Chapters>("./general/technical/learn/chapters.ts", { eager: true }) };
}

const lessonMods = lessonModules();
const chapterMods = chapterModules();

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

/** Which mode a lesson belongs to (lesson ids are unique within a profile and depth; the validator checks). */
export function modeOfLesson(id: string): Mode | undefined {
  return MODES.find((m) => content[m].lessons.has(id));
}

export const allLessons: Lesson[] = MODES.flatMap((m) => [...content[m].lessons.values()]);
