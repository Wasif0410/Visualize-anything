import { site } from "./site.config";
import { useCallback, useEffect, useMemo, useState } from "react";
import { chapters, lessonList } from "./content";
import { LessonView } from "./components/LessonView";
import { CourseTree, Search, TopBar } from "./components/Chrome";
import { useHashRoute, useProgress, useReducedMotion, useTheme } from "./lib/hooks";
import { validateLesson } from "./lib/lessonState";
import { Gallery } from "./svg/Gallery";

export function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const gallery = hash.match(/^#\/gallery(?:\/([a-z]+))?/);
  if (gallery) return <Gallery only={gallery[1]} />;
  return <Tour />;
}

function Tour() {
  const lessons = useMemo(() => new Map(lessonList.map((l) => [l.id, l])), []);
  const order = useMemo(() => chapters.flatMap((c) => c.lessons.filter((id) => lessons.has(id))), [lessons]);
  const first = order[0];
  const { lessonId, step, go } = useHashRoute(first);
  const { progress, mark } = useProgress();
  const { theme, toggle } = useTheme();
  const reducedMotion = useReducedMotion();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  const lesson = lessons.get(lessonId) ?? lessons.get(first)!;
  const stepIndex = Math.min(step, lesson.steps.length - 1);
  const chapter = chapters.find((c) => c.lessons.includes(lesson.id))!;
  const nextId = order[order.indexOf(lesson.id) + 1];

  useEffect(() => {
    if (import.meta.env.DEV) {
      const problems = lessonList.flatMap(validateLesson);
      if (problems.length) console.warn(`[content] ${problems.length} problem(s):\n${problems.join("\n")}`);
    }
  }, []);
  useEffect(() => { mark(lesson.id, stepIndex); }, [lesson.id, stepIndex, mark]);
  useEffect(() => { document.title = `${lesson.title} · ${site.title}`; }, [lesson.title]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const onStep = useCallback((s: number) => go(lesson.id, s), [go, lesson.id]);
  const onNextLesson = useCallback(() => go(nextId ?? first, 0), [go, nextId, first]);
  const closeMenu = useCallback(() => setMenu(false), []);

  return (
    <div className="app">
      <a className="skip" href="#lesson-title">Skip to lesson</a>
      <TopBar onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} theme={theme} onTheme={toggle} />
      <div className="body">
        <CourseTree chapters={chapters} lessons={lessons} currentId={lesson.id} progress={progress} open={menu} onClose={closeMenu} />
        <main>
          <LessonView
            key={lesson.id}
            lesson={lesson}
            chapter={chapter}
            lessonIndexInChapter={chapter.lessons.indexOf(lesson.id)}
            step={stepIndex}
            onStep={onStep}
            hasNext={Boolean(nextId)}
            onNextLesson={onNextLesson}
            reducedMotion={reducedMotion}
          />
        </main>
      </div>
      {search && (
        <Search chapters={chapters} lessons={lessons} onClose={() => setSearch(false)} onPick={(id, s) => { setSearch(false); go(id, s); }} />
      )}
    </div>
  );
}
