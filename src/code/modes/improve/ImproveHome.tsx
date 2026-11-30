import { useId, useMemo, useState } from "react";
import { useCode } from "../../store";
import { simulate, formatMs, formatUsers, type SimResult } from "../../model/simulate";
import { applyFixPatch } from "../../model/applyFix";
import { findingsOf } from "../../model/derive";
import { allIds, appScene } from "../../model/toScene";
import type { AppModel, Fix } from "../../model/types";
import { FindingCard } from "../../components/FindingCard";
import { FixPromptButton, PreviewToggle } from "../../components/FixActions";
import { content } from "../../../content";
import { hrefFor, useReducedMotion } from "../../../lib/hooks";
import { Icon } from "../../../scene/icons";
import { Scene, type SceneState } from "../../../svg/Scene";
import {
  PRESETS, SLIDER_STEPS, compact, describeLoad, exact, formatSlowdown, percent,
  sceneBadges, sceneFlows, sceneStatus, sliderToUsers, usersToSlider, type LoadStory,
} from "./load";
import "./improve.css";

/**
 * Improve overview: the load lab. The whole app on one map, coloured by a load
 * simulation (src/code/model/simulate.ts). Drag the users slider
 * and watch the bottleneck turn red; preview the cache fix and
 * watch it go green again.
 */

/** The fix the before/after card compares (batch the query + cache). */
const CACHE_FIX = "fix-cache";
/** Stable across renders so the dots keep flowing while the slider moves. */
const RUN_KEY = "improve-load-lab";
const NO_FRESH: Set<string> = new Set();
const NO_FOCUS: Set<string> = new Set();

/** Improve lesson per finding id, so each finding card can link to its lesson. */
const LESSON_BY_FINDING = new Map(
  [...content.improve.lessons.values()].flatMap((l) => (l.findingId ? [[l.findingId, l.id] as const] : [])),
);

export function ImproveHome() {
  const { model, original, users, setUsers, fixStatus, fixById } = useCode();
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(true);

  const scene = useMemo(() => appScene(model), [model]);
  const shown = useMemo(() => allIds(scene), [scene]);
  const sim = useMemo(() => simulate(model, users), [model, users]);
  const state = useMemo<SceneState>(() => ({
    visible: shown,
    focus: NO_FOCUS,
    flows: sceneFlows(model, sim, shown),
    badges: sceneBadges(model, sim, shown),
    status: sceneStatus(sim),
  }), [model, sim, shown]);

  const story = useMemo(() => describeLoad(model, sim), [model, sim]);
  const findings = useMemo(() => findingsOf(model, ["improvement"], fixStatus), [model, fixStatus]);
  const cacheFix = fixById(CACHE_FIX);
  const bottleneckLabel = sim.bottleneck ? model.nodes.find((n) => n.id === sim.bottleneck)?.label : undefined;

  return (
    <div className="lab">
      <section className="lab__main" aria-labelledby="lab-title">
        <header className="lab__head">
          <h1 className="lesson-title" id="lab-title">Load lab</h1>
          <p className="lesson-sub">
            What happens to {model.repo.name} as more people use it? Change the number of users and watch the map.
          </p>
        </header>

        <LoadControls users={users} setUsers={setUsers} sim={sim} bottleneck={bottleneckLabel} />

        <div className={`lab__stage${playing ? "" : " paused"}`}>
          <div className="lab__stage-top">
            <button
              type="button"
              className="ctrl-btn"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={!playing}
              aria-label={playing ? "Pause the traffic animation" : "Play the traffic animation"}
            >
              {playing ? <PauseGlyph /> : <PlayGlyph />}<span aria-hidden="true">{playing ? "Pause" : "Play"}</span>
            </button>
          </div>
          <div className="scene-box">
            <Scene lesson={scene} state={state} fresh={NO_FRESH} playing={playing} runKey={RUN_KEY} reducedMotion={reducedMotion} />
          </div>
          <ul className="lab__legend" aria-label="Legend">
            <li><i className="lab__swatch lab__swatch--ok" aria-hidden="true" />healthy</li>
            <li><i className="lab__swatch lab__swatch--warning" aria-hidden="true" />busy</li>
            <li><i className="lab__swatch lab__swatch--critical" aria-hidden="true" />overloaded</li>
            <li><i className="lab__swatch lab__swatch--missing" aria-hidden="true" />missing</li>
          </ul>
        </div>
      </section>

      <aside className="lab__side" aria-label="What the numbers mean">
        <LoadExplainer story={story} sim={sim} />
        {cacheFix && <BeforeAfter original={original} fix={cacheFix} users={users} />}
        {findings.length > 0 && (
          <section className="lab__findings" aria-labelledby="lab-findings-title">
            <h2 className="lab__h2" id="lab-findings-title">What to add</h2>
            {findings.map((f) => {
              const lessonId = LESSON_BY_FINDING.get(f.id);
              return <FindingCard key={f.id} finding={f} compact lessonHref={lessonId ? hrefFor("improve", lessonId) : undefined} />;
            })}
          </section>
        )}
      </aside>
    </div>
  );
}

function LoadControls({ users, setUsers, sim, bottleneck }: {
  users: number;
  setUsers: (u: number) => void;
  sim: SimResult;
  bottleneck?: string;
}) {
  const sliderId = useId();
  const hintId = useId();
  const page = formatMs(sim.p50Ms);
  return (
    <div className="lab__controls">
      <dl className="lab__metrics">
        <Metric icon="users" label="Users" value={exact(users)} />
        <Metric icon="bolt" label="Requests/s" value={exact(sim.rps)} />
        <Metric icon="clock" label="Page load (p50)" value={page} note="estimate" tone={sim.bottleneck ? "bad" : "good"} />
        <Metric icon="flag" label="Bottleneck" value={bottleneck ?? "None"} tone={bottleneck ? "bad" : undefined} />
      </dl>

      <div className="lab__slider">
        <label className="lab__label" htmlFor={sliderId}>Simulated users</label>
        <input
          id={sliderId}
          className="lab__range"
          type="range"
          min={0}
          max={SLIDER_STEPS}
          step={1}
          value={usersToSlider(users)}
          onChange={(e) => setUsers(sliderToUsers(Number(e.currentTarget.value)))}
          aria-valuetext={`${formatUsers(users)} users, page load ${page}`}
          aria-describedby={hintId}
        />
        <div className="lab__presets" role="group" aria-label="Quick picks">
          {PRESETS.map((p) => (
            <button key={p} type="button" className="lab__preset" aria-pressed={users === p} onClick={() => setUsers(p)}>
              {formatUsers(p)}
            </button>
          ))}
        </div>
        <p className="lab__hint" id={hintId}>
          Logarithmic scale. About 10% of users are active each second.
        </p>
      </div>
    </div>
  );
}

function Metric({ icon, label, value, note, tone }: {
  icon: "users" | "bolt" | "clock" | "flag";
  label: string;
  value: string;
  note?: string;
  tone?: "good" | "bad";
}) {
  return (
    <div className={`metric lab__metric${tone ? ` lab__metric--${tone}` : ""}`}>
      <dt className="metric__label"><Icon name={icon} size={11} />{label}</dt>
      <dd className="metric__value">{value}{note && <small className="lab__note"> {note}</small>}</dd>
    </div>
  );
}

const STATE_TAG: Record<LoadStory["state"], string> = { healthy: "Healthy", busy: "Getting busy", overloaded: "Overloaded" };

function LoadExplainer({ story, sim }: { story: LoadStory; sim: SimResult }) {
  const { state, node, nodeSim, hotEdge } = story;
  const page = <strong>{formatMs(sim.p50Ms)}</strong>;
  return (
    <section className={`lab-card lab-card--${state}`} aria-labelledby="lab-state-title">
      <div className="lab-card__head">
        <span className="lab-card__kicker">Right now</span>
        <span className={`lab-state lab-state--${state}`}>{STATE_TAG[state]}</span>
      </div>
      {!node || !nodeSim ? (
        <>
          <h2 className="lab-card__title" id="lab-state-title">No traffic to simulate</h2>
          <p>This analysis has no parts with a known capacity yet.</p>
        </>
      ) : state === "overloaded" ? (
        <>
          <h2 className="lab-card__title" id="lab-state-title">{node.label} is overloaded</h2>
          <p>
            It gets <strong>{exact(nodeSim.load)} calls a second</strong> but handles about {exact(node.capacityRps)} before
            it slows down. Calls queue up and each takes about {formatSlowdown(nodeSim.slowdown)} longer than when it is idle.
          </p>
          {hotEdge && hotEdge.callsPerRequest > 1 && (
            <p>Why so many? Every page view makes <strong>{hotEdge.callsPerRequest} calls</strong> to it ({hotEdge.label}).</p>
          )}
          <p>A page now takes about {page} to load.</p>
        </>
      ) : state === "busy" ? (
        <>
          <h2 className="lab-card__title" id="lab-state-title">{node.label} is getting busy</h2>
          <p>
            It is at <strong>{percent(nodeSim.util)}</strong> of what it can handle ({compact(nodeSim.load)} of {compact(node.capacityRps)} calls
            a second), so each call already takes {formatSlowdown(nodeSim.slowdown)} longer.
          </p>
          <p>A page takes about {page} to load. Add more users to see where it breaks.</p>
        </>
      ) : (
        <>
          <h2 className="lab-card__title" id="lab-state-title">Everything is healthy</h2>
          <p>
            {exact(sim.rps)} requests a second. The busiest part, {node.label}, is at {percent(nodeSim.util)} of what it can handle.
          </p>
          <p>A page takes about {page} to load.</p>
        </>
      )}
      <p className="lab-card__fine">Estimate from a simple queueing model, not a measurement.</p>
    </section>
  );
}

function BeforeAfter({ original, fix, users }: { original: AppModel; fix: Fix; users: number }) {
  // Compare against the analysis before any fix, so the card reads the same with the preview on or off.
  const fixed = useMemo(() => applyFixPatch(original, fix), [original, fix]);
  const before = simulate(original, users).p50Ms;
  const after = simulate(fixed, users).p50Ms;
  const ratio = after > 0 ? before / after : 0;
  const widthOf = (ms: number) => `${Math.max(2, Math.min(100, (ms / Math.max(before, after, 1)) * 100))}%`;
  const finding = original.findings.find((f) => f.id === fix.findingId);

  return (
    <section className="lab-card" aria-labelledby="lab-fix-title">
      <div className="lab-card__head">
        <span className="lab-card__kicker">Before / after</span>
        <span className="lab-card__at">at {formatUsers(users)} users</span>
      </div>
      <h2 className="lab-card__title" id="lab-fix-title">{fix.title}</h2>
      <dl className="lab-bars">
        <div className="lab-bars__row">
          <dt>Today</dt>
          <dd><span className="lab-bars__bar lab-bars__bar--before" style={{ width: widthOf(before) }} aria-hidden="true" /><span className="lab-bars__value">{formatMs(before)}</span></dd>
        </div>
        <div className="lab-bars__row">
          <dt>With the fix</dt>
          <dd><span className="lab-bars__bar lab-bars__bar--after" style={{ width: widthOf(after) }} aria-hidden="true" /><span className="lab-bars__value">{formatMs(after)}</span></dd>
        </div>
      </dl>
      <p className="lab-card__fine">
        Page load (p50), estimate.{ratio >= 1.5 ? ` About ${Math.round(ratio)}× faster.` : ""} {fix.summary}
      </p>
      <div className="lab-card__actions">
        {finding && <FixPromptButton finding={finding} />}
        <PreviewToggle fixId={fix.id} />
      </div>
    </section>
  );
}

function PauseGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /><rect x="8.2" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /></svg>;
}

function PlayGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.6v8.8l7.4-4.4z" fill="currentColor" /></svg>;
}
