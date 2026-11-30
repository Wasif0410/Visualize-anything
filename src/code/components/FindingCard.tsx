import type { Finding } from "../model/types";
import { useCode } from "../store";
import { isResolved } from "../model/derive";
import { formatMs, formatUsers } from "../model/simulate";
import { FixPromptButton, PreviewToggle } from "./FixActions";
import "./code.css";

const TYPE_LABEL = { error: "Error", warning: "Warning", improvement: "Improvement" } as const;

/**
 * One finding: what's wrong (or missing), where in the code, the numbers, and how to fix it
 * (a prompt for the user's AI agent, plus a preview of the fix on the map when there is one).
 * `compact` drops the lesson text, for lists.
 */
export function FindingCard({ finding, compact = false, lessonHref, selected = false, onSelect }: {
  finding: Finding;
  compact?: boolean;
  /** Link to the step-by-step lesson about this finding, if there is one. */
  lessonHref?: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { fixStatus, fixById } = useCode();
  const resolved = isResolved(finding, fixStatus);
  const fix = fixById(finding.fixId);

  return (
    <article
      className={`finding finding--${finding.type}${resolved ? " finding--resolved" : ""}${selected ? " finding--selected" : ""}`}
      aria-labelledby={`finding-${finding.id}`}
    >
      <header className="finding__head">
        <span className={`finding__type finding__type--${resolved ? "resolved" : finding.type}`}>{resolved ? "Fix previewed" : TYPE_LABEL[finding.type]}</span>
        <span className="finding__sev">{finding.severity} · {finding.category}</span>
      </header>
      <h3 className="finding__title" id={`finding-${finding.id}`}>
        {onSelect ? <button className="finding__select" onClick={onSelect} aria-pressed={selected}>{finding.title}</button> : finding.title}
      </h3>

      {!compact && <p className="finding__text">{finding.lesson.whyItMatters}</p>}

      {finding.evidence && (
        <figure className="finding__code">
          <figcaption><code>{finding.evidence.file}:{finding.evidence.line}</code></figcaption>
          {!compact && (
            <pre><code>{finding.evidence.snippet.split("\n").map((line, i) => (
              <span key={i} className="finding__line"><i aria-hidden="true">{finding.evidence!.line + i}</i>{line}{"\n"}</span>
            ))}</code></pre>
          )}
        </figure>
      )}

      {finding.impact && (
        <p className="finding__impact">
          Page load at {formatUsers(finding.impact.atUsers)} users: <s>{formatMs(finding.impact.before)}</s> → <strong>{formatMs(finding.impact.after)}</strong> <small>(estimate)</small>
        </p>
      )}

      {!compact && <p className="finding__fix"><strong>How to fix:</strong> {finding.lesson.howToFix}</p>}
      {!compact && fix && <p className="finding__files">Changes {fix.filesChanged.map((f) => <code key={f}>{f}</code>)}</p>}

      <footer className="finding__actions">
        <FixPromptButton finding={finding} compact={compact} />
        {fix && <PreviewToggle fixId={fix.id} compact={compact} />}
        {lessonHref && <a className="finding__lesson" href={lessonHref}>Step-by-step lesson →</a>}
      </footer>
    </article>
  );
}
