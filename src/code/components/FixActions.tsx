import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Finding } from "../model/types";
import { buildFixPrompt } from "../model/fixPrompt";
import { useCode } from "../store";

/**
 * The two things a user can do with a finding:
 * - Fix prompt: opens a popup with a ready-made prompt to paste into their own AI agent.
 * - Preview: shows the map as it would be with the fix in (a simulation; nothing changes).
 */

export function FixPromptButton({ finding, compact = false }: { finding: Finding; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`fix-btn fix-btn--go${compact ? " fix-btn--compact" : ""}`} onClick={() => setOpen(true)} aria-haspopup="dialog">
        Fix prompt <span aria-hidden="true">→</span>
      </button>
      {open && <FixPromptDialog finding={finding} onClose={() => setOpen(false)} />}
    </>
  );
}

export function PreviewToggle({ fixId, compact = false }: { fixId: string; compact?: boolean }) {
  const { fixStatus, setPreview, fixById } = useCode();
  const fix = fixById(fixId);
  if (!fix) return null;
  const on = fixStatus[fixId] === "previewing";
  return (
    <button
      type="button"
      className={`fix-btn${on ? " fix-btn--done" : ""}${compact ? " fix-btn--compact" : ""}`}
      aria-pressed={on}
      onClick={() => setPreview(fixId, !on)}
      title={on ? "Show the app as it is today" : `Show the map with this fix in: ${fix.summary}`}
    >
      {on ? "✓ Previewing fix" : "Preview on map"}
    </button>
  );
}

type CopyState = "idle" | "copied" | "failed";

function FixPromptDialog({ finding, onClose }: { finding: Finding; onClose: () => void }) {
  const { original, fixById } = useCode();
  const ref = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [copy, setCopy] = useState<CopyState>("idle");
  // Built from the analysis before any preview, so the prompt describes the code as it really is.
  const prompt = useMemo(() => buildFixPrompt(original, finding, fixById(finding.fixId)), [original, finding, fixById]);

  // A native modal dialog: the browser traps focus, closes it on Esc, makes the page behind inert,
  // and puts focus back on the button that opened it. No cleanup: calling close() there would fire
  // `close` (and onClose) during React's dev double-mount; unmounting removes the dialog anyway.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // Start on the main action, so Enter copies straight away.
    copyRef.current?.focus();
  }, []);

  useEffect(() => {
    if (copy === "idle") return;
    const t = window.setTimeout(() => setCopy("idle"), 2400);
    return () => window.clearTimeout(t);
  }, [copy]);

  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopy("copied");
    } catch {
      // Clipboard API blocked (e.g. no permission): select the text so Ctrl+C works.
      textRef.current?.focus();
      textRef.current?.select();
      setCopy("failed");
    }
  };

  return (
    <dialog
      ref={ref}
      className="fixprompt"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
    >
      <div className="fixprompt__inner">
        <header className="fixprompt__head">
          <div>
            <span className={`finding__type finding__type--${finding.type}`}>{finding.type}</span>
            <h2 id={titleId} className="fixprompt__title">Fix with your AI agent</h2>
            <p className="fixprompt__lead">Copy this prompt into Claude Code, Codex, Cursor or any coding agent opened on your repo. It explains the problem, where it is and how to check the fix. You review the change before anything is pushed.</p>
          </div>
          <button type="button" className="icon-btn fixprompt__close" onClick={() => ref.current?.close()} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
          </button>
        </header>
        <label className="sr-only" htmlFor={`${titleId}-text`}>Prompt for “{finding.title}”</label>
        <textarea id={`${titleId}-text`} ref={textRef} className="fixprompt__text" value={prompt} readOnly spellCheck={false} rows={16} />
        <footer className="fixprompt__foot">
          <span className="fixprompt__status" role="status">
            {copy === "copied" ? "Copied. Paste it into your agent." : copy === "failed" ? "Couldn't copy automatically. The text is selected: press Ctrl+C." : ""}
          </span>
          <button type="button" className="fix-btn" onClick={() => ref.current?.close()}>Close</button>
          <button type="button" ref={copyRef} className="fix-btn fix-btn--go" onClick={() => void doCopy()}>
            {copy === "copied" ? "✓ Copied" : "Copy prompt"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
