import { useEffect, useMemo, useRef, useState } from "react";
import type { Chapter, IconName, Lesson, Tone } from "../types";
import { Icon } from "../scene/icons";
import { site } from "../site.config";

export interface ModeTab { id: string; label: string; icon: IconName; href: string; active: boolean; count?: number; countTone?: "error" | "warning" | "improvement" }

export function TopBar({ onMenu, onSearch, theme, onTheme, tabs, repo, sample }: {
  onMenu: () => void;
  onSearch: () => void;
  theme: "light" | "dark";
  onTheme: () => void;
  tabs: ModeTab[];
  /** The analysed repo, shown next to the tabs. */
  repo?: { name: string; url: string };
  /** True when the data is the bundled sample, not a real analysis. */
  sample?: boolean;
}) {
  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open the lesson list">
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      <a className="brand" href="#/" aria-label={`${site.title}, home`}>
        <span className="brand__mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 64 64"><polygon points="32,12 52,22 52,40 32,50 12,40 12,22" fill="#a9c5e8" /><polygon points="32,32 52,22 52,40 32,50" fill="#93b4dc" /><polygon points="32,12 52,22 32,32 12,22" fill="#dfebf9" /><polygon points="32,12 52,22 52,40 32,50 12,40 12,22" fill="none" stroke="#f4ebe0" strokeWidth="3.4" strokeLinejoin="round" /><circle cx="49" cy="49" r="7" fill="#f3b47f" stroke="#f4ebe0" strokeWidth="3" /></svg>
        </span>
        <span className="brand__name">{site.name} <em>{site.accent}</em></span>
      </a>
      <nav className="tabs" aria-label="Modes">
        {tabs.map((t) => (
          <a
            key={t.id}
            className={`tab${t.active ? " tab--active" : ""}`}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            aria-label={t.count ? `${t.label}, ${t.count} open` : t.label}
          >
            <Icon name={t.icon} size={15} /><span className="tab__label">{t.label}</span>
            {t.count !== undefined && t.count > 0 && <span className={`tab__count tab__count--${t.countTone ?? "improvement"}`} aria-hidden="true">{t.count}</span>}
          </a>
        ))}
      </nav>
      {repo && (
        <a className="repo-pill" href={repo.url} target="_blank" rel="noreferrer" title="Open the repository on GitHub">
          <Icon name="branch" size={13} /><span>{repo.name}</span><span className="sr-only"> (opens GitHub in a new tab)</span>
          {sample && <small>sample data</small>}
        </a>
      )}
      <div className="topbar__spacer" />
      <button className="search-btn" onClick={onSearch} aria-label="Search lessons">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <span>Search lessons &amp; concepts…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button className="icon-btn" onClick={onTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
        {theme === "dark" ? (
          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>
        )}
      </button>
      {site.credit && <div className="credit">
        <span className="credit__mark" aria-hidden="true">{site.creditMark}</span>
        <span><small>built by</small><strong>{site.credit}</strong></span>
      </div>}
    </header>
  );
}

const FOLDER: Record<Tone, string> = {
  blue: "#d6a56a", violet: "#8a63d2", teal: "#2a9d8f", green: "#3fa456", lime: "#8c9a3c", amber: "#e07b39", rose: "#d04e6a", slate: "#5f6b80",
};

function Folder({ tone, open }: { tone: Tone; open: boolean }) {
  const c = FOLDER[tone];
  return (
    <svg width="18" height="15" viewBox="0 0 20 16" aria-hidden="true">
      <path d="M1.5 3.2A1.7 1.7 0 0 1 3.2 1.5h4.2l1.8 2h7.6a1.7 1.7 0 0 1 1.7 1.7v7.6a1.7 1.7 0 0 1-1.7 1.7H3.2a1.7 1.7 0 0 1-1.7-1.7z" fill={c} opacity={open ? 0.75 : 1} />
      {open && <path d="M3 6.5h15l-1.6 7.3H1.6z" fill={c} />}
    </svg>
  );
}

function FileGlyph() {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true">
      <path d="M2 1h5l3 3v8.5a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5V1.5A.5.5 0 0 1 2 1z" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M7 1v3h3" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

/** The course as a file tree: chapters are folders, lessons are files. Always visible on wide screens. */
export function CourseTree({ chapters, lessons, currentId, progress, open, onClose, title = "Course", hrefFor = (id) => `#/${id}/1`, home }: {
  chapters: Chapter[];
  /** Heading above the tree. */
  title?: string;
  /** Link for a lesson. */
  hrefFor?: (lessonId: string) => string;
  /** An overview page listed above the chapters (e.g. the Errors health check). */
  home?: { label: string; href: string; active: boolean };
  lessons: Map<string, Lesson>;
  currentId: string;
  progress: Record<string, number>;
  /** Small screens only: the tree is a drawer. */
  open: boolean;
  onClose: () => void;
}) {
  const currentChapter = chapters.find((c) => c.lessons.includes(currentId))?.id;
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(currentChapter ? [currentChapter] : []));
  useEffect(() => {
    if (currentChapter) setExpanded((s) => (s.has(currentChapter) ? s : new Set([...s, currentChapter])));
  }, [currentChapter]);
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, onClose]);

  const done = (id: string) => {
    const l = lessons.get(id);
    return l ? (progress[id] ?? -1) >= l.steps.length - 1 : false;
  };
  const total = chapters.reduce((n, c) => n + c.lessons.length, 0);
  const finished = chapters.reduce((n, c) => n + c.lessons.filter(done).length, 0);

  return (
    <>
      {open && <div className="scrim course-scrim" onClick={onClose} />}
      <aside className={`course${open ? "" : " course--closed"}`} aria-label="Course">
        <div className="course__head">
          <svg width="18" height="15" viewBox="0 0 20 16" aria-hidden="true"><path d="M1.5 3.2A1.7 1.7 0 0 1 3.2 1.5h4.2l1.8 2h7.6a1.7 1.7 0 0 1 1.7 1.7v7.6a1.7 1.7 0 0 1-1.7 1.7H3.2a1.7 1.7 0 0 1-1.7-1.7z" fill="var(--ink)" /></svg>
          <h2>{title}</h2>
          <span className="course__count">{total} lessons</span>
          <button className="icon-btn course__close" onClick={onClose} aria-label="Close the course">
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="course__tree">
          {home && (
            <a className={`lesson-row course__home${home.active ? " lesson-row--current" : ""}`} href={home.href} onClick={onClose} aria-current={home.active ? "page" : undefined}>
              <Icon name="map" size={13} /><span>{home.label}</span>
            </a>
          )}
          {chapters.length === 0 && !home && <p className="course__empty">No lessons yet.</p>}
          {chapters.map((c) => {
            const isOpen = expanded.has(c.id);
            return (
              <div key={c.id}>
                <button
                  className="chapter__row"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded((s) => { const n = new Set(s); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })}
                >
                  <svg className="chapter__chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5L6.5 5L3 8.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <Folder tone={c.tone} open={isOpen} />
                  <span>{c.number}. {c.title}</span>
                  <span className="chapter__count">{c.lessons.filter(done).length}/{c.lessons.length}</span>
                </button>
                {isOpen && (
                  <div className="lessons">
                    {c.lessons.map((id) => {
                      const l = lessons.get(id);
                      if (!l) return null;
                      const current = id === currentId;
                      return (
                        <a key={id} className={`lesson-row${current ? " lesson-row--current" : ""}`} href={hrefFor(id)} onClick={onClose} aria-current={current ? "page" : undefined}>
                          <FileGlyph />
                          <span>{l.title}</span>
                          {done(id) && !current && <span className="lesson-row__done"><Icon name="check" size={12} strokeWidth={2.6} /></span>}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="progress-card">
          <div style={{ flex: 1 }}>
            PROGRESS <span>· {finished} / {total}</span>
            <div className="progress-bar"><i style={{ width: `${total ? (finished / total) * 100 : 0}%` }} /></div>
          </div>
        </div>
      </aside>
    </>
  );
}

interface Hit { lessonId: string; step: number; kicker: string; title: string }

export function Search({ chapters, lessons, onPick, onClose }: {
  chapters: Chapter[];
  lessons: Map<string, Lesson>;
  onPick: (lessonId: string, step: number) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const index = useMemo(() => {
    const out: (Hit & { hay: string })[] = [];
    for (const c of chapters) for (const id of c.lessons) {
      const l = lessons.get(id);
      if (!l) continue;
      out.push({ lessonId: id, step: 0, kicker: `${c.number}. ${c.title}`, title: l.title, hay: `${l.title} ${l.summary} ${l.learn.join(" ")}`.toLowerCase() });
      l.steps.forEach((s, i) => out.push({ lessonId: id, step: i, kicker: `${l.title} · step ${i + 1}`, title: s.title, hay: `${s.title} ${s.short} ${s.body.join(" ")}`.toLowerCase() }));
    }
    return out;
  }, [chapters, lessons]);

  const hits = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return index.filter((h) => h.step === 0).slice(0, 14);
    const words = term.split(/\s+/);
    return index.filter((h) => words.every((w) => h.hay.includes(w))).slice(0, 20);
  }, [q, index]);

  useEffect(() => setSel(0), [q]);

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="search-modal" role="dialog" aria-modal="true" aria-label="Search">
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={site.searchHint}
          aria-label="Search lessons and steps"
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            else if (e.key === "Enter" && hits[sel]) onPick(hits[sel].lessonId, hits[sel].step);
          }}
        />
        <div className="search-results" role="listbox">
          {hits.length === 0 && <div className="search-empty">Nothing matches “{q}”.</div>}
          {hits.map((h, i) => (
            <button key={`${h.lessonId}-${h.step}-${i}`} className="search-item" role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => onPick(h.lessonId, h.step)}>
              <div className="search-item__k">{h.kicker}</div>
              <div className="search-item__t">{h.title}</div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
