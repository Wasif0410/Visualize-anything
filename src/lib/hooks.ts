import { useCallback, useEffect, useState } from "react";

export type RouteMode = "learn" | "errors" | "improve";

export interface Route {
  mode: RouteMode;
  /** Absent = the mode's overview page. */
  lessonId?: string;
  /** 0-based. */
  step: number;
}

/** Route lives in the hash: #/<mode>[/<lesson-id>[/<step, 1-based>]]. Anything else is the Learn overview. */
export function parseRoute(hash: string): Route {
  const m = hash.match(/^#\/(learn|errors|improve)(?:\/([a-z0-9-]+)(?:\/(\d+))?)?\/?$/);
  if (!m) return { mode: "learn", step: 0 };
  return { mode: m[1] as RouteMode, lessonId: m[2], step: m[3] ? Math.max(0, Number(m[3]) - 1) : 0 };
}

export function hrefFor(mode: RouteMode, lessonId?: string, step = 0): string {
  return lessonId ? `#/${mode}/${lessonId}/${step + 1}` : `#/${mode}`;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const go = useCallback((mode: RouteMode, lessonId?: string, step = 0) => {
    const next = hrefFor(mode, lessonId, step);
    if (window.location.hash !== next) window.location.hash = next;
    else setRoute({ mode, lessonId, step });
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
  const [progress, setProgress] = useState<Record<string, number>>(() => read("blueprint-progress", {}));
  const mark = useCallback((lessonId: string, step: number) => {
    setProgress((p) => {
      if ((p[lessonId] ?? -1) >= step) return p;
      const next = { ...p, [lessonId]: step };
      write("blueprint-progress", next);
      return next;
    });
  }, []);
  return { progress, mark };
}

export type Theme = "light" | "dark";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = read<Theme | null>("blueprint-theme", null);
    if (saved) return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    write("blueprint-theme", theme);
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
