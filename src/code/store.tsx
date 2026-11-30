import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppModel, Fix, FixStatus } from "./model/types";
import { createApi, type CodeApi } from "./api";
import { withFixes } from "./model/applyFix";
import { isApplied } from "./model/derive";

/**
 * App-wide analysis state: the model, each fix's status, and the simulated user count.
 * `model` already has every applied fix patched in, so views just draw it.
 */
export interface FixState { status: FixStatus; prUrl?: string; error?: string }

export interface CodeState {
  source: CodeApi["source"];
  /** The analysis as it is now, with applied fixes patched in. */
  model: AppModel;
  /** The analysis before any fix, for before/after comparisons. */
  original: AppModel;
  fixes: Record<string, FixState>;
  fixStatus: Record<string, FixStatus>;
  applyFix: (fixId: string) => Promise<void>;
  /** Undo a sample fix (mock data only), so a demo can be run again. */
  resetFixes: () => void;
  users: number;
  setUsers: (users: number) => void;
  fixById: (id: string | undefined) => Fix | undefined;
}

const Ctx = createContext<CodeState | null>(null);

export const USERS_MIN = 10;
export const USERS_MAX = 100_000;
export const clampUsers = (u: number) => Math.min(USERS_MAX, Math.max(USERS_MIN, Math.round(u)));

type Load = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; model: AppModel };

export function CodeProvider({ children, api: given }: { children: ReactNode; api?: CodeApi }) {
  const api = useMemo(() => given ?? createApi(), [given]);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [fixes, setFixes] = useState<Record<string, FixState>>({});
  const [users, setUsersRaw] = useState(USERS_MIN);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const ac = new AbortController();
    setLoad({ state: "loading" });
    api.loadModel(ac.signal).then(
      (model) => {
        setLoad({ state: "ready", model });
        setFixes(Object.fromEntries(model.fixes.map((f) => [f.id, { status: f.status, prUrl: f.prUrl }])));
      },
      (err: unknown) => { if (!ac.signal.aborted) setLoad({ state: "error", message: err instanceof Error ? err.message : String(err) }); },
    );
    return () => { mounted.current = false; ac.abort(); };
  }, [api, attempt]);

  // Read the latest statuses synchronously, so a double click can't start the same fix twice.
  const fixesRef = useRef(fixes);
  fixesRef.current = fixes;

  const applyFix = useCallback(async (fixId: string) => {
    const cur = fixesRef.current[fixId]?.status;
    if (cur === undefined || cur === "applying" || isApplied(cur)) return;
    fixesRef.current = { ...fixesRef.current, [fixId]: { status: "applying" } };
    setFixes(fixesRef.current);
    try {
      const res = await api.applyFix(fixId);
      if (mounted.current) setFixes((f) => ({ ...f, [fixId]: { status: res.status, prUrl: res.prUrl } }));
    } catch (err) {
      if (mounted.current) setFixes((f) => ({ ...f, [fixId]: { status: "failed", error: err instanceof Error ? err.message : String(err) } }));
    }
  }, [api]);

  const setUsers = useCallback((u: number) => setUsersRaw(clampUsers(u)), []);

  // The patched model only changes when the analysis or a fix changes, not on every slider move.
  const derived = useMemo(() => {
    if (load.state !== "ready") return null;
    const fixStatus = Object.fromEntries(Object.entries(fixes).map(([id, s]) => [id, s.status])) as Record<string, FixStatus>;
    const applied = new Set(Object.keys(fixStatus).filter((id) => isApplied(fixStatus[id])));
    return { original: load.model, fixStatus, model: withFixes(load.model, applied) };
  }, [load, fixes]);

  const value = useMemo<CodeState | null>(() => {
    if (!derived) return null;
    const { original } = derived;
    return {
      source: api.source,
      ...derived,
      fixes,
      applyFix,
      resetFixes: () => setFixes(Object.fromEntries(original.fixes.map((f) => [f.id, { status: f.status, prUrl: f.prUrl }]))),
      users,
      setUsers,
      fixById: (id) => (id ? original.fixes.find((f) => f.id === id) : undefined),
    };
  }, [derived, fixes, users, api.source, applyFix, setUsers]);

  if (load.state === "loading") return <div className="boot" role="status">Loading the analysis…</div>;
  if (load.state === "error") {
    return (
      <div className="boot boot--error" role="alert">
        <strong>Couldn't load the analysis.</strong>
        <span>{load.message}</span>
        <button className="btn" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCode(): CodeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCode must be used inside <CodeProvider>");
  return v;
}
