import type { ModelKind } from "./lib/modelKind";

/**
 * Content schema. Every lesson is plain data: a set of nodes and edges on an
 * isometric floor, and a list of steps that reveal, highlight and animate them.
 * The engine (scene + panel + stepper) renders any lesson that fits this shape.
 */

export type Tone = "blue" | "lime" | "violet" | "amber" | "green" | "rose" | "teal" | "slate";

export type IconName =
  | "globe" | "laptop" | "phone" | "server" | "database" | "lock" | "key" | "shield"
  | "money" | "bank" | "mail" | "sms" | "chart" | "sparkle" | "doc" | "check"
  | "eye" | "bolt" | "users" | "user" | "link" | "gear" | "flask" | "rocket"
  | "branch" | "cloud" | "box" | "layers" | "clock" | "flag" | "receipt" | "swap"
  | "bell" | "code" | "map" | "scale";

export type NodeShape =
  /** A device on a slab (the customer's computer). */
  | "laptop"
  /** A phone on a slab. */
  | "phone"
  /** Hexagonal prism: a service or module. Label sits on the top face. */
  | "hex"
  /** Box: a server, container or machine. Label sits on the top face. */
  | "cube"
  /** Cylinder: a database or store. */
  | "cylinder"
  /** Flat card on a low slab: an outside partner (a payments provider, an email service...). */
  | "card"
  /** Flat outlined area that groups other nodes ("The app container"). */
  | "zone";

export interface SceneNode {
  id: string;
  shape: NodeShape;
  /** Grid position of the footprint centre. One unit ≈ one floor tile. */
  x: number;
  y: number;
  label: string;
  /** Second line, smaller (e.g. "resolver", "React"). */
  sublabel?: string;
  icon?: IconName;
  tone?: Tone;
  /** zone only: size in grid units. */
  w?: number;
  h?: number;
  /** Prism height multiplier (hex/cube/cylinder). Default 1. */
  height?: number;
  /**
   * Size multiplier: shows importance (the app big, a helper small). Default 1.
   * The layout gives bigger models more room.
   */
  size?: number;
  /** zone only, set by the layout: ids of the nodes inside it (the zone hugs the ones shown). */
  members?: string[];
  /** Pick the model directly instead of from shape + icon (e.g. "app" for the main application itself). */
  model?: ModelKind;
  /** Starting status; steps can change it with `Step.status`. */
  status?: NodeStatus;
}

/**
 * How a node is doing. Drawn as a coloured plate under the model; "missing" draws the
 * model as a faded ghost box (a production piece the app doesn't have yet). Absent = normal.
 */
export type NodeStatus = "ok" | "warning" | "critical" | "missing";

export type EdgeStyle = "dashed" | "solid" | "dotted";

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  style?: EdgeStyle;
  /** Traffic only goes from `from` to `to` (nothing comes back): one arrowhead, at `to`. */
  oneWay?: boolean;
}

export type FlowKind = "request" | "response" | "secure" | "event";

export interface Flow {
  edge: string;
  /** "back" runs from `to` to `from`. */
  dir?: "fwd" | "back";
  kind?: FlowKind;
  /** Number of dots travelling at once (1–4). */
  count?: number;
  /** Seconds for one trip. Default 2.2. */
  speed?: number;
}

/**
 * What a step does in the lesson's arc (shown as the pill above its title). Every lesson needs,
 * in some order: an opening `problem` or `overview`, at least two steps that explain the mechanism
 * (`how it works`, `solution`, `security`, `partner`, `quality`), a `case` (a concrete way it goes
 * wrong), a `trade-off` (what the solution costs), an `insight` (what experienced engineers know),
 * and a closing `recap`. `npm run validate` checks it; content/AUTHORING.md explains it.
 */
export type StepTag =
  | "overview" | "problem" | "how it works" | "solution" | "security" | "partner" | "quality"
  | "case" | "trade-off" | "insight" | "today" | "planned" | "recap";

export interface Callout {
  kind: "key" | "good" | "watch";
  title: string;
  text: string;
}

export interface Step {
  /** Short label under the stepper dot (1–3 words). */
  short: string;
  title: string;
  tag: StepTag;
  /** Paragraphs. Supports **bold** and `code`. */
  body: string[];
  callout?: Callout;
  /** "What changed" bullets shown under the body. */
  changes?: string[];
  /** Node or edge ids revealed at this step (stay visible afterwards). */
  add?: string[];
  /** Node or edge ids hidden from this step on. */
  remove?: string[];
  /** Highlight these; everything else visible is dimmed. Empty/absent = no dimming. */
  focus?: string[];
  /** Dots travelling along edges during this step. */
  flows?: Flow[];
  /** Small pill badges on nodes or edges: id → text. Replaces the previous step's badges. */
  badges?: Record<string, string>;
  /** Metric bar values set at this step (persist until changed). */
  metrics?: Record<string, string>;
  /** Indexes into lesson.learn that become ticked at this step. */
  ticks?: number[];
  /** Node statuses set at this step (persist until changed, like metrics). */
  status?: Record<string, NodeStatus>;
  /** Code profile: the finding (src/code/model/types.ts) this step is about, if any. */
  findingId?: string;
  /** Optional "Under the hood" section for engineers: the exact mechanism, code or numbers. Closed by default. */
  deeper?: Deeper;
}

/** The technical layer of a step. Readers who skip it still follow the lesson. */
export interface Deeper {
  /** 1–2 short paragraphs. Supports **bold** and `code`. */
  text?: string[];
  /** Up to two code, query or config blocks, e.g. before and after a fix. */
  code?: CodeBlock[];
}

export interface CodeBlock {
  /**
   * Shown above the block. Code profile: when the block quotes the repo, write `Before · path/to/file.ts:7`
   * (the tests check the quote line for line); for code you wrote, say so: `After (suggested)`.
   */
  label: string;
  /** The code itself, at most 12 lines of at most 100 characters (a quote may need a long line; the block scrolls). */
  code: string;
}

export interface MetricSlot {
  key: string;
  label: string;
  icon?: IconName;
}

/** How much the lesson assumes. Within a Learn chapter list, levels only go up (a ladder). */
export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface Lesson {
  id: string;
  chapter: string;
  title: string;
  summary: string;
  minutes: number;
  level: Level;
  learn: string[];
  metrics?: MetricSlot[];
  nodes: SceneNode[];
  edges: SceneEdge[];
  steps: Step[];
  /** Errors / Improve lessons: the finding the whole lesson is about (shows its fix card). */
  findingId?: string;
}

export interface Chapter {
  id: string;
  number: string;
  title: string;
  tone: Tone;
  lessons: string[];
}
