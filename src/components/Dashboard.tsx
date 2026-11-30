import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { site } from "../site.config";
import { allLessons, content, MODES, modeOfLesson, type Mode } from "../content";
import { LessonView } from "./LessonView";
import { CourseTree, Search, TopBar, type ModeTab } from "./Chrome";
import { hrefFor, useProgress, useReducedMotion, useRoute, useTheme } from "../lib/hooks";
import { validateLesson } from "../lib/lessonState";
import type { Chapter, Lesson } from "../types";

/**
 * The tour shell both profiles share: top bar with one tab per mode, the lesson
 * tree, and the lesson (or a mode's overview page). The code profile plugs in
 * its extras through props (src/code/CodeApp.tsx); the general profile uses none.
 */

export const MODE_META: Record<Mode, { label: string; icon: ModeTab["icon"]; tree: string; home?: string }> = {
  learn: { label: "Learn", icon: "doc", tree: __PROFILE__ === "code" ? "Your app" : "Lessons" },
  errors: { label: "Errors", icon: "flag", tree: "Errors & warnings", home: "Health check" },
  improve: { label: "Improve", icon: "rocket", tree: "System design", home: "Load lab" },
};

export interface DashboardExtras {
  /** Open-issue badge on a mode's tab. */
  tabCount?: (mode: Mode) => { count: number; tone: NonNullable<ModeTab["countTone"]> } | undefined;
  /** A mode's overview page, shown when no lesson is open (Errors health check, Improve load lab). */
  overview?: (mode: Mode) => ReactNode;
  /** Extra panel beside a lesson step (the finding it is about). */
  aside?: (lesson: Lesson, step: number) => ReactNode;
  /** The analysed repo, shown in the top bar. */
  repo?: { name: string; url: string };
  /** True when the data is a bundled sample, not a real analysis. */
  sample?: boolean;
}

export function Dashboard({ extras = {} }: { extras?: DashboardExtras }) {
  const route = useRoute();
  // A mode this profile doesn't have falls back to Learn.
  const mode: Mode = MODES.includes(route.mode) ? route.mode : "learn";
  const lessonId = mode === route.mode ? route.lessonId : undefined;
  const { step, go } = route;
  const { progress, mark } = useProgress();
  const { theme, toggle } = useTheme();
  const reducedMotion = useReducedMotion();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  const modeContent = content[mode];
  // A mode without an overview page opens on its first lesson.
  const overviewPage = !lessonId ? extras.overview?.(mode) : undefined;
  const activeId = lessonId ?? (overviewPage ? undefined : modeContent.order[0]);
  const lesson = activeId ? modeContent.lessons.get(activeId) : undefined;

  useEffect(() => {
    if (import.meta.env.DEV) {
      const problems = allLessons.flatMap(validateLesson);
      if (problems.length) console.warn(`[content] ${problems.length} problem(s):\n${problems.join("\n")}`);
    }
  }, []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  useEffect(() => {
    const page = lesson?.title ?? MODE_META[mode].home ?? MODE_META[mode].label;
    document.title = `${page} · ${site.title}`;
  }, [lesson, mode]);

  const tabs: ModeTab[] = MODES.map((m) => {
    const c = extras.tabCount?.(m);
    return { id: m, label: MODE_META[m].label, icon: MODE_META[m].icon, href: hrefFor(m), active: m === mode, count: c?.count, countTone: c?.tone };
  });

  const searchLessons = useMemo(() => new Map(allLessons.map((l) => [l.id, l])), []);
  const searchChapters = useMemo(() => MODES.flatMap((m) => content[m].chapters), []);
  const closeMenu = useCallback(() => setMenu(false), []);
  const hasHome = Boolean(extras.overview && MODE_META[mode].home);

  return (
    <div className="app">
      {/* A button, not href="#main": the hash is the router. */}
      <button type="button" className="skip" onClick={() => document.getElementById("main")?.focus()}>Skip to content</button>
      <TopBar
        onMenu={() => setMenu(true)}
        onSearch={() => setSearch(true)}
        theme={theme}
        onTheme={toggle}
        tabs={tabs}
        repo={extras.repo}
        sample={extras.sample}
      />
      <div className="body">
        <CourseTree
          title={MODE_META[mode].tree}
          chapters={modeContent.chapters}
          lessons={modeContent.lessons}
          currentId={lesson?.id ?? ""}
          progress={progress}
          open={menu}
          onClose={closeMenu}
          hrefFor={(id) => hrefFor(mode, id)}
          home={hasHome ? { label: MODE_META[mode].home!, href: hrefFor(mode), active: !lesson } : undefined}
        />
        <main id="main" tabIndex={-1}>
          {lesson ? (
            <LessonPage key={`${mode}-${lesson.id}`} mode={mode} lesson={lesson} step={step} onGo={go} mark={mark} reducedMotion={reducedMotion} aside={extras.aside} />
          ) : overviewPage ?? <NotFound mode={mode} empty={!lessonId} />}
        </main>
      </div>
      {search && (
        <Search
          chapters={searchChapters}
          lessons={searchLessons}
          onClose={() => setSearch(false)}
          onPick={(id, s) => { setSearch(false); go(modeOfLesson(id) ?? "learn", id, s); }}
        />
      )}
    </div>
  );
}

function LessonPage({ mode, lesson, step, onGo, mark, reducedMotion, aside }: {
  mode: Mode;
  lesson: Lesson;
  step: number;
  onGo: (mode: Mode, lessonId?: string, step?: number) => void;
  mark: (lessonId: string, step: number) => void;
  reducedMotion: boolean;
  aside?: DashboardExtras["aside"];
}) {
  const { chapters, order } = content[mode];
  const stepIndex = Math.min(step, lesson.steps.length - 1);
  const chapter: Chapter = chapters.find((c) => c.lessons.includes(lesson.id)) ?? { id: mode, number: "", title: MODE_META[mode].label, tone: "blue", lessons: [lesson.id] };
  const nextId = order[order.indexOf(lesson.id) + 1];

  useEffect(() => { mark(lesson.id, stepIndex); }, [lesson.id, stepIndex, mark]);
  const onStep = useCallback((s: number) => onGo(mode, lesson.id, s), [onGo, mode, lesson.id]);
  // After the last lesson in a mode, go back to its overview (or its first lesson when it has none).
  const onNextLesson = useCallback(() => onGo(mode, nextId ?? (MODE_META[mode].home ? undefined : order[0]), 0), [onGo, mode, nextId, order]);

  return (
    <LessonView
      lesson={lesson}
      chapter={chapter}
      lessonIndexInChapter={Math.max(0, chapter.lessons.indexOf(lesson.id))}
      step={stepIndex}
      onStep={onStep}
      hasNext={Boolean(nextId)}
      onNextLesson={onNextLesson}
      reducedMotion={reducedMotion}
      aside={aside?.(lesson, stepIndex)}
    />
  );
}

function NotFound({ mode, empty = false }: { mode: Mode; empty?: boolean }) {
  return (
    <section className="mode-placeholder">
      <h1>{empty ? "No lessons yet" : "Lesson not found"}</h1>
      <p>{empty ? "Lessons will appear here once they are written." : "That lesson doesn't exist (any more)."}</p>
      <a className="btn" href={hrefFor(mode === "learn" ? "learn" : mode)}>Back to {MODE_META[mode].label}</a>
    </section>
  );
}
