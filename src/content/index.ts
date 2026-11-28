import type { Lesson } from "../types";
import { chapters } from "./chapters";
import { arrange } from "../lib/arrange";

/**
 * Every file in ./lessons exports `lesson`. Vite collects them at build time,
 * so adding a lesson is: create the file, add its id to chapters.ts.
 */
const modules = import.meta.glob<{ lesson: Lesson }>("./lessons/*.ts", { eager: true });

// Every lesson goes through the tidy layout (src/lib/arrange.ts) before it is drawn.
export const lessonList: Lesson[] = Object.values(modules).map((m) => arrange(m.lesson));
export { chapters };
