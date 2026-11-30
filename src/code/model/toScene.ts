import type { IconName, Lesson, NodeStatus, SceneEdge, SceneNode, Tone } from "../../types";
import type { ModelKind } from "../../lib/modelKind";
import { faceLabelled, modelFor } from "../../lib/modelKind";
import { arrange } from "../../lib/arrange";
import type { AppEdge, AppModel, AppNode, NodeKind } from "./types";

/**
 * The automatic map maker: turns any analysed app (AppModel) into a scene the
 * isometric engine can draw, with no hand placement. Hand-written lessons tell
 * stories; this draws the whole app as it is, for the Errors overview and the
 * Improve load lab.
 *
 * Layout (floor grid, ~3.2 units per cell; `arrange` tidies it afterwards):
 *   column 0  front end   client, cdn
 *   column 1  app         server, then outside services below it
 *   column 2  data        database, cache, storage, queue
 *   row -1    operations  ci, staging, monitoring (no traffic, so off to one side)
 */

const CELL = 3.2;
/** y slots inside a column, centre first, then alternating around it. */
const STACK = [2, 1, 3, 0, 4, 5];

type Role = "front" | "app" | "data" | "external" | "ops";

const ROLE: Record<NodeKind, Role> = {
  client: "front", cdn: "front",
  server: "app",
  database: "data", cache: "data", storage: "data", queue: "data",
  external: "external",
  ci: "ops", staging: "ops", monitoring: "ops",
};

interface Look { shape: SceneNode["shape"]; icon: IconName; tone: Tone; model?: ModelKind; size?: number; fallback: string }

const LOOK: Record<NodeKind, Look> = {
  client: { shape: "laptop", icon: "user", tone: "blue", fallback: "Browser" },
  cdn: { shape: "cube", icon: "globe", tone: "lime", fallback: "CDN" },
  server: { shape: "hex", icon: "server", tone: "blue", model: "app", size: 1.2, fallback: "Server" },
  database: { shape: "cylinder", icon: "database", tone: "violet", size: 1.1, fallback: "Database" },
  cache: { shape: "hex", icon: "bolt", tone: "violet", size: 0.9, fallback: "Cache" },
  storage: { shape: "cylinder", icon: "box", tone: "violet", fallback: "Storage" },
  queue: { shape: "hex", icon: "layers", tone: "violet", size: 0.9, fallback: "Queue" },
  external: { shape: "card", icon: "cloud", tone: "teal", fallback: "Service" },
  ci: { shape: "cube", icon: "flask", tone: "lime", fallback: "CI" },
  staging: { shape: "cube", icon: "layers", tone: "amber", fallback: "Staging" },
  monitoring: { shape: "cube", icon: "chart", tone: "slate", fallback: "Monitoring" },
};

/** Text limits the engine's validator enforces (content/AUTHORING.md). */
const LIMIT = { face: { label: 12, sub: 14 }, pill: { label: 22, sub: 28 }, edge: 24 };

function fit(text: string | undefined, max: number): string | undefined {
  if (!text) return undefined;
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/** Outside services get a recognisable model from their name. */
function externalIcon(n: AppNode): IconName {
  const name = `${n.label} ${n.tech ?? ""}`.toLowerCase();
  if (/stripe|paypal|pay|billing|checkout/.test(name)) return "money";
  if (/mail|sendgrid|resend|postmark|ses\b/.test(name)) return "mail";
  if (/sms|twilio/.test(name)) return "sms";
  if (/auth|clerk|auth0|okta/.test(name)) return "shield";
  if (/openai|anthropic|gemini|llm|ai\b/.test(name)) return "sparkle";
  return "cloud";
}

export function sceneNodeFor(n: AppNode, x: number, y: number): SceneNode {
  const look = LOOK[n.kind];
  const base: SceneNode = {
    id: n.id,
    shape: look.shape,
    icon: n.kind === "external" ? externalIcon(n) : look.icon,
    tone: n.health === "missing" ? "slate" : look.tone,
    model: look.model,
    size: look.size,
    x,
    y,
    label: n.label,
    status: n.health === "missing" ? "missing" : undefined,
  };
  const limits = faceLabelled(modelFor(base)) ? LIMIT.face : LIMIT.pill;
  const label = n.label.length <= limits.label ? n.label : look.fallback;
  return { ...base, label: fit(label, limits.label)!, sublabel: fit(n.tech, limits.sub) };
}

export function sceneEdgeFor(e: AppEdge, missing: ReadonlySet<string>): SceneEdge {
  return {
    id: e.id,
    from: e.from,
    to: e.to,
    label: fit(e.label, LIMIT.edge),
    style: missing.has(e.from) || missing.has(e.to) ? "dashed" : "solid",
  };
}

/** Grid positions for every node, by role. Deterministic: same model, same map. */
export function layout(nodes: AppNode[]): Map<string, { x: number; y: number }> {
  const pos = new Map<string, { x: number; y: number }>();
  const used = new Map<number, number>(); // column → slots used
  const put = (id: string, col: number) => {
    const k = used.get(col) ?? 0;
    used.set(col, k + 1);
    const slot = STACK[k] ?? STACK.length + k;
    pos.set(id, { x: col * CELL, y: slot * CELL });
  };
  const by = (role: Role) => nodes.filter((n) => ROLE[n.kind] === role);
  for (const n of by("front")) put(n.id, 0);
  for (const n of by("app")) put(n.id, 1);
  for (const n of by("data")) put(n.id, 2);
  // Outside services sit under the app column, after the servers.
  for (const n of by("external")) put(n.id, 1);
  // Operations run along their own row, behind the app.
  by("ops").forEach((n, i) => pos.set(n.id, { x: i * CELL, y: -CELL }));
  return pos;
}

/**
 * The whole app as one single-step lesson, laid out and tidied. `status` overrides
 * each node's health (e.g. from findings or the load simulation).
 */
export function appScene(model: Pick<AppModel, "analysisId" | "repo" | "nodes" | "edges">): Lesson {
  const pos = layout(model.nodes);
  const missing = new Set(model.nodes.filter((n) => n.health === "missing").map((n) => n.id));
  const nodes = model.nodes.map((n) => sceneNodeFor(n, pos.get(n.id)!.x, pos.get(n.id)!.y));
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = model.edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to)).map((e) => sceneEdgeFor(e, missing));
  return arrange({
    id: `app-${model.analysisId}`,
    chapter: "app",
    title: model.repo.name,
    summary: `The ${model.repo.name} app, drawn from its code.`,
    minutes: 1,
    level: "Overview",
    learn: [],
    nodes,
    edges,
    steps: [{ short: "App", title: model.repo.name, tag: "overview", body: [], add: [...nodes.map((n) => n.id), ...edges.map((e) => e.id)] }],
  });
}

/** Every id in the scene, for a SceneState that shows it all. */
export function allIds(scene: Lesson): Set<string> {
  return new Set([...scene.nodes.map((n) => n.id), ...scene.edges.map((e) => e.id)]);
}

/** Base statuses straight from the model's health (ghosts stay ghosts). */
export function baseStatus(model: Pick<AppModel, "nodes">): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {};
  for (const n of model.nodes) if (n.health !== "ok") out[n.id] = n.health;
  return out;
}
