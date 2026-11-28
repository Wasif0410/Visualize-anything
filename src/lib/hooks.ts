import { useCallback, useEffect, useState } from "react";

/** Route lives in the hash: #/<lesson-id>/<step number, 1-based>. */
export function useHashRoute(defaultLesson: string) {
  const parse = useCallback(() => {
    const m = window.location.hash.match(/^#\/([a-z0-9-]+)(?:\/(\d+))?/);
    return { lessonId: m?.[1] ?? defaultLesson, step: m?.[2] ? Math.max(0, Number(m[2]) - 1) : 0 };
  }, [defaultLesson]);
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [parse]);
  const go = useCallback((lessonId: string, step = 0) => {
    const next = `#/${lessonId}/${step + 1}`;
    if (window.location.hash !== next) window.location.hash = next;
    else setRoute({ lessonId, step });
  }, []);
  return { ...route, go };
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode): progress just isn't remembered */
  }
}

/** Highest step reached per lesson, remembered in this browser only. */
export function useProgress() {
  const [progress, setProgress] = useState<Record<string, number>>(() => read("apx-tour-progress", {}));
  const mark = useCallback((lessonId: string, step: number) => {
    setProgress((p) => {
      if ((p[lessonId] ?? -1) >= step) return p;
      const next = { ...p, [lessonId]: step };
      write("apx-tour-progress", next);
      return next;
    });
  }, []);
  return { progress, mark };
}

export type Theme = "light" | "dark";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = read<Theme | null>("apx-tour-theme", null);
    if (saved) return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    write("apx-tour-theme", theme);
  }, [theme]);
  return { theme, toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")) };
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
