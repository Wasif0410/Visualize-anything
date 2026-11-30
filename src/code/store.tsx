import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AppModel, Fix, FixStatus } from "./model/types";
import data from "./model/data/app-model.json";
import { withFixes } from "./model/applyFix";
import { isApplied } from "./model/derive";

/**
 * Code-profile state: the analysed app (src/code/model/data/app-model.json), which
 * fixes are previewed on the map, and the simulated user count. `model` has every
 * previewed fix patched in, so views just draw it. Nothing here changes the repo:
 * fixes happen in the user's own AI agent, from the prompt in FixPrompt.
 */
export interface CodeState {
  /** The analysis as it is now, with previewed fixes patched in. */
  model: AppModel;
  /** The analysis before any fix, for before/after comparisons. */
  original: AppModel;
  fixStatus: Record<string, FixStatus>;
  /** Show (or stop showing) the app with this fix in. */
  setPreview: (fixId: string, on: boolean) => void;
  users: number;
  setUsers: (users: number) => void;
  fixById: (id: string | undefined) => Fix | undefined;
}

const Ctx = createContext<CodeState | null>(null);

export const USERS_MIN = 10;
export const USERS_MAX = 100_000;
export const clampUsers = (u: number) => Math.min(USERS_MAX, Math.max(USERS_MIN, Math.round(u)));

const ANALYSIS = data as AppModel;

export function CodeProvider({ children, model: given }: { children: ReactNode; model?: AppModel }) {
  const original = given ?? ANALYSIS;
  const [previewed, setPreviewed] = useState<ReadonlySet<string>>(new Set());
  const [users, setUsersRaw] = useState(USERS_MIN);

  const setPreview = useCallback((fixId: string, on: boolean) => {
    setPreviewed((cur) => {
      if (cur.has(fixId) === on) return cur;
      const next = new Set(cur);
      if (on) next.add(fixId); else next.delete(fixId);
      return next;
    });
  }, []);
  const setUsers = useCallback((u: number) => setUsersRaw(clampUsers(u)), []);

  // The patched model only changes when a preview changes, not on every slider move.
  const derived = useMemo(() => {
    const fixStatus = Object.fromEntries(original.fixes.map((f) => [f.id, previewed.has(f.id) ? "previewing" : "available"])) as Record<string, FixStatus>;
    const applied = new Set(original.fixes.filter((f) => isApplied(fixStatus[f.id])).map((f) => f.id));
    return { fixStatus, model: withFixes(original, applied) };
  }, [original, previewed]);

  const value = useMemo<CodeState>(() => ({
    ...derived,
    original,
    setPreview,
    users,
    setUsers,
    fixById: (id) => (id ? original.fixes.find((f) => f.id === id) : undefined),
  }), [derived, original, setPreview, users, setUsers]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCode(): CodeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCode must be used inside <CodeProvider>");
  return v;
}
