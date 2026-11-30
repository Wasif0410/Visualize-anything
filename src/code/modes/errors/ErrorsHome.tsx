import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NodeStatus } from "../../../types";
import type { AppNode, Finding } from "../../model/types";
import { useCode } from "../../store";
import { countFindings, errorStatus, findingsOf } from "../../model/derive";
import { allIds, appScene } from "../../model/toScene";
import { content } from "../../../content";
import { FindingCard } from "../../components/FindingCard";
import { RichText } from "../../../components/RichText";
import { Icon } from "../../../scene/icons";
import { hrefFor, useReducedMotion } from "../../../lib/hooks";
import { Scene, type SceneState } from "../../../svg/Scene";
import { ambientFlows, countsLine, issueBadges, plural } from "./health";
import "./errors.css";

/** Scene inputs that never change: nothing is "new" on the overview, and nothing is dimmed. */
const NO_FRESH = new Set<string>();
const NO_FOCUS = new Set<string>();

/** Finding id → the Errors lesson that walks through it. Lessons are static, so this is built once. */
const LESSON_FOR_FINDING = new Map(
  [...content.errors.lessons.values()].flatMap((l) => (l.findingId ? [[l.findingId, l.id] as const] : [])),
);

const LEGEND: { status: NodeStatus; label: string }[] = [
  { status: "critical", label: "Error" },
  { status: "warning", label: "Warning" },
  { status: "missing", label: "Missing" },
];

/**
 * Errors overview ("Health check"): the whole app as a map, coloured by its errors
 * and warnings, beside the list of findings with their fix prompts. Click a part of the map (or
 * a filter chip) to see only its findings; "Show all" clears it.
 */
export function ErrorsHome() {
  const { model } = useCode();
  const reducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>();
  const [playing, setPlaying] = useState(true);
  const [fit, setFit] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const scene = useMemo(() => appScene(model), [model]);
  const findings = useMemo(() => findingsOf(model, ["error", "warning"]), [model]);
  const counts = countFindings(model);
  const allClear = counts.errors + counts.warnings === 0;

  const state = useMemo<SceneState>(() => ({
    visible: allIds(scene),
    focus: NO_FOCUS,
    flows: ambientFlows(model),
    badges: issueBadges(findings),
    status: errorStatus(model),
  }), [scene, model, findings]);

  const nodeById = useMemo(() => new Map(model.nodes.map((n) => [n.id, n])), [model]);
  // A selection only counts while that part is still on the map.
  const selected = selectedId && nodeById.has(selectedId) ? nodeById.get(selectedId) : undefined;
  const shown = selected ? findings.filter((f) => f.nodeId === selected.id) : findings;

  // Parts of the app that have findings, in the order their first finding appears (worst first).
  const filters = useMemo(() => {
    const out: { node: AppNode; open: number }[] = [];
    for (const f of findings) {
      const node = nodeById.get(f.nodeId);
      if (!node) continue;
      let entry = out.find((e) => e.node.id === node.id);
      if (!entry) { entry = { node, open: 0 }; out.push(entry); }
      entry.open += 1;
    }
    return out;
  }, [findings, nodeById]);

  const select = useCallback((id: string | undefined) => {
    setSelectedId((cur) => (id === undefined || cur === id ? undefined : id));
  }, []);

  // Bring the filtered list into view (on narrow screens it sits below the map).
  useEffect(() => {
    if (!selectedId) return;
    listRef.current?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
  }, [selectedId, reducedMotion]);

  // Escape clears the selection, unless the user is typing somewhere.
  useEffect(() => {
    if (!selectedId) return;
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "Escape") setSelectedId(undefined);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [selectedId]);

  const repo = model.repo.name;
  const summary = allClear ? `No errors or warnings in ${repo}` : `${countsLine(counts.errors, counts.warnings)} in ${repo}`;

  return (
    <div className="health">
      <section className="health__map" aria-labelledby="health-title">
        <header className="health__head">
          <div className="health__crumbs"><span>Errors</span><span aria-hidden="true">/</span><span>{repo}</span></div>
          <h1 className="lesson-title" id="health-title">Health check</h1>
          <p className={`health__summary${allClear ? " health__summary--clear" : ""}`}>
            <span className="health__dot" data-tone={allClear ? "ok" : counts.errors ? "critical" : "warning"} aria-hidden="true" />
            {summary}
          </p>
          {model.overview && <p className="lesson-sub health__overview">{model.overview}</p>}
        </header>

        <div className={`stage${playing ? "" : " paused"}`}>
          <div className="stage__top">
            <div className="controls">
              <button className="ctrl-btn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the traffic animation" : "Play the traffic animation"}>
                {playing ? <PauseGlyph /> : <PlayGlyph />}<span aria-hidden="true">{playing ? "Pause" : "Play"}</span>
              </button>
              <button className="ctrl-btn ctrl-btn--fit" onClick={() => setFit((f) => !f)} title="Show the whole diagram" aria-pressed={fit}>
                <Icon name="layers" size={13} /><span>{fit ? "Zoom" : "Fit"}</span>
              </button>
            </div>
          </div>
          <div className="scene-box">
            <Scene
              lesson={scene}
              state={state}
              fresh={NO_FRESH}
              playing={playing}
              runKey={scene.id}
              reducedMotion={reducedMotion}
              onNodeClick={select}
              selected={selected?.id}
              fit={fit}
            />
          </div>
        </div>

        <ul className="health-legend" aria-label="Map legend">
          {LEGEND.map((l) => (
            <li key={l.status}><i className="health-swatch" data-tone={l.status} aria-hidden="true" />{l.label}</li>
          ))}
          <li className="health-legend__hint">Select a part of the map to see its issues.</li>
        </ul>
      </section>

      <aside className="health__side" aria-labelledby="issues-title">
        <section className="health-panel">
          <div className="health-panel__head">
            <h2 id="issues-title">Errors &amp; warnings</h2>
            {selected && <button className="btn health-panel__all" onClick={() => select(undefined)}>Show all</button>}
          </div>

          {filters.length > 0 && (
            <div className="health-filters" role="group" aria-label="Filter by part of the app">
              <button className="health-chip" aria-pressed={!selected} onClick={() => select(undefined)}>
                All <span className="health-chip__n">{findings.length}</span>
              </button>
              {filters.map(({ node, open }) => (
                <button
                  key={node.id}
                  className="health-chip"
                  aria-pressed={selected?.id === node.id}
                  onClick={() => select(node.id)}
                  aria-label={`${node.label}: ${open ? plural(open, "open issue") : "all fixed"}`}
                >
                  <i className="health-swatch" data-tone={open ? state.status?.[node.id] ?? "warning" : "ok"} aria-hidden="true" />
                  {node.label}
                  <span className="health-chip__n">{open || "✓"}</span>
                </button>
              ))}
            </div>
          )}

          <p className="health-panel__status" role="status">
            {selected
              ? `${selected.label}: ${shown.length ? plural(shown.length, "finding") : "no errors or warnings"}`
              : allClear ? "No errors or warnings found." : `${plural(counts.errors + counts.warnings, "finding")}, worst first.`}
          </p>
        </section>

        {allClear && !selected && <AllClear repo={repo} />}

        {selected && <NodeNote node={selected} />}

        <div className="health__list" ref={listRef}>
          {shown.map((f) => (
            <IssueCard key={f.id} finding={f} expanded={selected?.id === f.nodeId} onSelect={() => select(f.nodeId)} />
          ))}
        </div>
      </aside>
    </div>
  );
}

function IssueCard({ finding, expanded, onSelect }: { finding: Finding; expanded: boolean; onSelect: () => void }) {
  const lessonId = LESSON_FOR_FINDING.get(finding.id);
  return (
    <FindingCard
      finding={finding}
      compact={!expanded}
      selected={expanded}
      onSelect={onSelect}
      lessonHref={lessonId ? hrefFor("errors", lessonId) : undefined}
    />
  );
}

function AllClear({ repo }: { repo: string }) {
  return (
    <section className="health-clear" aria-labelledby="all-clear-title">
      <span className="health-clear__icon" aria-hidden="true"><Icon name="check" size={18} strokeWidth={3} /></span>
      <div>
        <h3 id="all-clear-title">All clear</h3>
        <p>
          No errors or warnings found in {repo}.{" "}
          Next, see what to add in <a href={hrefFor("improve")}>Improve</a>.
        </p>
      </div>
    </section>
  );
}

function NodeNote({ node }: { node: AppNode }) {
  return (
    <section className="health-node" aria-label={`About ${node.label}`}>
      <h3>{node.label}{node.tech && <span>{node.tech}</span>}</h3>
      {node.description && <p><RichText text={node.description} /></p>}
      {node.files.length > 0 && <p className="health-node__files">{node.files.map((f) => <code key={f}>{f}</code>)}</p>}
    </section>
  );
}

function PauseGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><rect x="3" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /><rect x="8.2" y="2.5" width="2.8" height="9" rx="1" fill="currentColor" /></svg>;
}
function PlayGlyph() {
  return <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M4 2.5l7 4.5l-7 4.5z" fill="currentColor" /></svg>;
}
