import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Chapter, Deeper, Lesson, Step, StepTag } from "../types";
import { Scene } from "../svg/Scene";
import { Icon } from "../scene/icons";
import { viewAt } from "../lib/lessonState";
import { RichText } from "./RichText";

interface Props {
  lesson: Lesson;
  chapter: Chapter;
  lessonIndexInChapter: number;
  step: number;
  onStep: (step: number) => void;
  hasNext: boolean;
  onNextLesson: () => void;
  reducedMotion: boolean;
  /** Extra panel under "You'll learn" (e.g. the finding and its fix). */
  aside?: ReactNode;
}

const TAG_CLASS: Record<StepTag, string> = {
  overview: "overview", problem: "problem", "how it works": "how", solution: "solution", security: "security",
  partner: "partner", quality: "quality", case: "case", "trade-off": "tradeoff", insight: "insight",
  today: "today", planned: "planned", recap: "recap",
};
const TAG_LABEL: Record<StepTag, string> = {
  overview: "overview", problem: "problem", "how it works": "technique", solution: "solution", security: "security",
  partner: "partner", quality: "quality", case: "case", "trade-off": "trade-off", insight: "insight",
  today: "today", planned: "planned", recap: "recap",
};
/** Whether "Under the hood" starts open: remembered per browser, so engineers who open it once keep it open. */
const DEEPER_KEY = "va:deeper-open";
function readDeeperOpen(): boolean {
  try { return localStorage.getItem(DEEPER_KEY) === "1"; } catch { return false; }
}
function saveDeeperOpen(open: boolean) {
  try { localStorage.setItem(DEEPER_KEY, open ? "1" : "0"); } catch { /* storage blocked: still works for this visit */ }
}
const LEGEND = { request: "request", response: "response", secure: "secure", event: "event" } as const;

export function LessonView({ lesson, chapter, lessonIndexInChapter, step, onStep, hasNext, onNextLesson, reducedMotion, aside }: Props) {
  const [playing, setPlaying] = useState(true);
  // Phones zoom in on each step; Fit shows the whole diagram instead (desktop ignores it).
  const [fit, setFit] = useState(false);
  const [replay, setReplay] = useState(0);
  const [deeperOpen, setDeeperOpen] = useState(readDeeperOpen);
  const toggleDeeper = (open: boolean) => { setDeeperOpen(open); saveDeeperOpen(open); };
  const view = useMemo(() => viewAt(lesson, step), [lesson, step]);
  const prev = useMemo(() => (step > 0 ? viewAt(lesson, step - 1).visible : new Set<string>()), [lesson, step]);
  const fresh = useMemo(() => new Set([...view.visible].filter((id) => !prev.has(id))), [view, prev]);
  const current = lesson.steps[step];
  const total = lesson.steps.length;
  const isLast = step === total - 1;

  // ← → step, R replay, Space pause. Ignored while typing.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); if (!isLast) onStep(step + 1); else if (hasNext) onNextLesson(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); if (step > 0) onStep(step - 1); }
      else if (e.key === "r" || e.key === "R") { setReplay((n) => n + 1); setPlaying(true); }
      else if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [step, isLast, hasNext, onStep, onNextLesson]);

  const legendKinds = useMemo(() => {
    const kinds = new Set<string>();
    lesson.steps.forEach((s) => s.flows?.forEach((f) => kinds.add(f.kind ?? "request")));
    return (["request", "response", "secure", "event"] as const).filter((k) => kinds.has(k));
  }, [lesson]);

  return (
    <div className="lesson">
      <section className="main-card" aria-labelledby="lesson-title">
        <header className="lesson-head">
          <div className="crumbs">
            <span>{chapter.number}. {chapter.title}</span><span>/</span><span>Lesson {lessonIndexInChapter + 1} of {chapter.lessons.length}</span>
          </div>
          <div className="title-row">
            <h1 className="lesson-title" id="lesson-title">{lesson.title}</h1>
            <div className="meta">
              <span className="meta-pill meta-pill--time"><Icon name="clock" size={12} />{lesson.minutes} min</span>
              <span className="meta-pill meta-pill--level"><Icon name="chart" size={12} />{lesson.level}</span>
              <span className="meta-pill meta-pill--steps"><Icon name="layers" size={12} />{total} steps</span>
            </div>
          </div>
          <p className="lesson-sub">{lesson.summary}</p>
        </header>

        <div className={`stage${playing ? "" : " paused"}`}>
          <div className="stage__top">
            {lesson.metrics && lesson.metrics.length > 0 && (
              <div className="metrics">
                {lesson.metrics.map((m) => {
                  const value = view.metrics[m.key];
                  return (
                    <div key={m.key} className={`metric${view.freshMetrics.has(m.key) ? " metric--fresh" : ""}`}>
                      <div className="metric__label">{m.icon && <Icon name={m.icon} size={11} />}{m.label}</div>
                      <div className="metric__value" key={`${m.key}-${value ?? ""}`}>{value ?? "—"}</div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="controls">
              <button className="ctrl-btn" onClick={() => { setReplay((n) => n + 1); setPlaying(true); }} title="Replay (R)">
                <Icon name="swap" size={13} /><span>Replay</span>
              </button>
              <button className="ctrl-btn" onClick={() => setPlaying((p) => !p)} title="Pause (Space)" aria-pressed={!playing}>
                {playing ? <PauseGlyph /> : <PlayGlyph />}<span>{playing ? "Pause" : "Play"}</span>
              </button>
              <button className="ctrl-btn ctrl-btn--fit" onClick={() => setFit((f) => !f)} title="Show the whole diagram" aria-pressed={fit}>
                <Icon name="layers" size={13} /><span>{fit ? "Zoom" : "Fit"}</span>
              </button>
            </div>
          </div>
          <div className="scene-box">
            <Scene lesson={lesson} state={view} fresh={fresh} playing={playing} runKey={`${lesson.id}-${step}-${replay}`} reducedMotion={reducedMotion} fit={fit} />
          </div>
          {legendKinds.length > 0 && (
            <div className="legend" aria-label="Legend">
              {legendKinds.map((k) => <span key={k}><i style={{ background: `var(--dot-${k})` }} />{LEGEND[k]}</span>)}
            </div>
          )}
        </div>

        <nav className="stepper" aria-label="Steps in this lesson">
          <div className="stepper__head"><strong>IN THIS LESSON</strong><span>Step {step + 1} of {total}</span></div>
          <div className="stepper__track">
            <span className="stepper__line" style={{ left: `${50 / total}%`, right: `${50 / total}%` }} aria-hidden="true" />
            <span className="stepper__fill" style={{ left: `${50 / total}%`, width: `${(step / total) * 100}%` }} aria-hidden="true" />
            {lesson.steps.map((s, i) => (
              <button
                key={i}
                aria-current={i === step ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${s.short}`}
                className={`step-dot${i < step ? " step-dot--done" : ""}${i === step ? " step-dot--current" : ""}`}
                onClick={() => onStep(i)}
              >
                <span className="step-dot__n">{i + 1}</span>
                <span className="step-dot__label">{s.short}</span>
              </button>
            ))}
          </div>
        </nav>
      </section>

      <aside className="side">
        <StepPanel
          key={`${lesson.id}-${step}`}
          step={current}
          index={step}
          total={total}
          nextLabel={isLast ? (hasNext ? "Next lesson" : "Start over") : lesson.steps[step + 1].short}
          onBack={() => step > 0 && onStep(step - 1)}
          onNext={() => (isLast ? onNextLesson() : onStep(step + 1))}
          deeperOpen={deeperOpen}
          onDeeper={toggleDeeper}
        />
        <section className="learn" aria-labelledby="learn-title">
          <h2 id="learn-title">You'll learn</h2>
          <ul>
            {lesson.learn.map((item, i) => (
              <li key={i} className={view.ticks.has(i) ? "done" : ""}>
                <span className="check" aria-hidden="true">{view.ticks.has(i) && <Icon name="check" size={11} strokeWidth={3} />}</span>
                <span>{item}<span className="sr-only">{view.ticks.has(i) ? " (covered)" : ""}</span></span>
              </li>
            ))}
          </ul>
        </section>
        {aside}
      </aside>
    </div>
  );
}

function StepPanel({ step, index, total, nextLabel, onBack, onNext, deeperOpen, onDeeper }: {
  step: Step; index: number; total: number; nextLabel: string; onBack: () => void; onNext: () => void;
  deeperOpen: boolean; onDeeper: (open: boolean) => void;
}) {
  return (
    <section className="panel" aria-live="polite">
      <div className="panel__head">
        <span className="panel__count">STEP {index + 1} / {total}</span>
        <span className={`tag tag--${TAG_CLASS[step.tag]}`}>{TAG_LABEL[step.tag]}</span>
      </div>
      <div className="panel__body panel-anim">
        <h2 className="panel__title">{step.title}</h2>
        {step.body.map((p, i) => <p key={i}><RichText text={p} /></p>)}
        {step.callout && (
          <div className={`callout callout--${step.callout.kind}`}>
            <span className="callout__icon"><Icon name={step.callout.kind === "key" ? "sparkle" : step.callout.kind === "good" ? "check" : "eye"} size={14} /></span>
            <div>
              <div className="callout__title">{step.callout.kind === "key" ? "Key idea" : step.callout.title}</div>
              <div className="callout__text"><RichText text={step.callout.text} /></div>
            </div>
          </div>
        )}
        {step.changes && step.changes.length > 0 && (
          <div className="changes">
            <div className="changes__title">What changed</div>
            <ul>{step.changes.map((c, i) => <li key={i}><RichText text={c} /></li>)}</ul>
          </div>
        )}
        {step.deeper && <UnderTheHood deeper={step.deeper} open={deeperOpen} onToggle={onDeeper} />}
      </div>
      <div className="panel__nav">
        <button className="btn" onClick={onBack} disabled={index === 0}>← Back</button>
        <button className="btn btn--next" onClick={onNext}><span>Next: {nextLabel}</span><span aria-hidden="true">→</span></button>
      </div>
      <div className="keys" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause</div>
    </section>
  );
}

/** The optional technical layer of a step: the exact mechanism, the code, the numbers. */
function UnderTheHood({ deeper, open, onToggle }: { deeper: Deeper; open: boolean; onToggle: (open: boolean) => void }) {
  return (
    <details className="deeper" open={open} onToggle={(e) => { const now = e.currentTarget.open; if (now !== open) onToggle(now); }}>
      <summary><Icon name="code" size={13} /><span>Under the hood</span></summary>
      <div className="deeper__body">
        {deeper.text?.map((p, i) => <p key={i}><RichText text={p} /></p>)}
        {deeper.code?.map((b, i) => (
          <figure key={i} className="deeper__code">
            <figcaption>{b.label}</figcaption>
            <pre><code>{b.code}</code></pre>
          </figure>
        ))}
      </div>
    </details>
  );
}

function PauseGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /><rect x="8.2" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /></svg>;
}
function PlayGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5l7 4.5l-7 4.5z" fill="currentColor" /></svg>;
}
