import { useCode } from "../store";

/**
 * Apply-a-fix button with its whole life cycle: available → applying → PR opened.
 * In sample-data mode there is no real pull request, and the label says so.
 */
export function FixButton({ fixId, compact = false }: { fixId: string; compact?: boolean }) {
  const { fixes, applyFix, fixById, source } = useCode();
  const fix = fixById(fixId);
  const state = fixes[fixId];
  if (!fix || !state) return null;
  const cls = `fix-btn${compact ? " fix-btn--compact" : ""}`;

  switch (state.status) {
    case "applying":
      return (
        <button className={`${cls} fix-btn--busy`} disabled aria-live="polite">
          <span className="fix-btn__spin" aria-hidden="true" />Opening pull request…
        </button>
      );
    case "pr_open":
    case "merged": {
      const label = state.status === "merged" ? "Merged" : "PR opened";
      return state.prUrl ? (
        <a className={`${cls} fix-btn--done`} href={state.prUrl} target="_blank" rel="noreferrer">
          ✓ {label} <span aria-hidden="true">↗</span><span className="sr-only"> (opens GitHub in a new tab)</span>
        </a>
      ) : (
        <span className={`${cls} fix-btn--done`} role="status">✓ {label}{source === "mock" ? " (sample)" : ""}</span>
      );
    }
    case "failed":
      return (
        <span className="fix-btn__failed">
          <button className={cls} onClick={() => void applyFix(fixId)}>Retry fix</button>
          <small role="alert">{state.error ?? "The fix didn't go through."}</small>
        </span>
      );
    default:
      return (
        <button className={`${cls} fix-btn--go`} onClick={() => void applyFix(fixId)} title={fix.summary}>
          Apply fix <span aria-hidden="true">→</span>
        </button>
      );
  }
}
