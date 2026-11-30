import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AppModel, Fix } from "./model/types";
import data from "./model/data/app-model.json";

/**
 * Code-profile state: the analysed app (src/code/model/data/app-model.json) and the
 * simulated user count for the load lab. Nothing here changes the repo: fixes happen
 * in the user's own AI agent, from the prompt in FixActions.
 */
export interface CodeState {
  model: AppModel;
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
  const model = given ?? ANALYSIS;
  const [users, setUsersRaw] = useState(USERS_MIN);
  const setUsers = useCallback((u: number) => setUsersRaw(clampUsers(u)), []);

  const value = useMemo<CodeState>(() => ({
    model,
    users,
    setUsers,
    fixById: (id) => (id ? model.fixes.find((f) => f.id === id) : undefined),
  }), [model, users, setUsers]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCode(): CodeState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCode must be used inside <CodeProvider>");
  return v;
}
