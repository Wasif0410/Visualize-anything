import type { SceneNode } from "../types";

/**
 * Which model draws a node. One recognisable model per kind of thing, picked
 * from the node's shape + icon, or set directly with `model`.
 */
export type ModelKind =
  | "desk" | "phone" | "website" | "dashboard" | "container" | "papers" | "checks" | "shield" | "bank"
  | "vault" | "coins" | "creditcard" | "ledger" | "cabinet" | "database" | "envelope" | "bubble" | "cloud"
  | "key" | "receipt" | "chip" | "sign" | "server" | "module" | "app";

export function modelFor(n: SceneNode): ModelKind {
  if (n.model) return n.model;
  const icon = n.icon;
  switch (n.shape) {
    case "laptop": return "desk";
    case "phone": return "phone";
    case "cylinder":
      if (icon === "bank") return "vault";
      if (icon === "money") return "coins";
      if (icon === "receipt") return "ledger";
      if (icon === "eye") return "cabinet";
      if (icon === "doc") return "papers";
      return "database";
    case "card":
      if (icon === "bank") return "bank";
      if (icon === "mail") return "envelope";
      if (icon === "sms") return "bubble";
      if (icon === "shield") return "shield";
      if (icon === "chart") return "dashboard";
      if (icon === "cloud") return "cloud";
      if (icon === "key") return "key";
      if (icon === "receipt") return "receipt";
      if (icon === "money") return "creditcard";
      if (icon === "bolt" || icon === "sparkle") return "chip";
      return "sign";
    case "cube":
      if (icon === "globe") return "website";
      if (icon === "chart") return "dashboard";
      if (icon === "doc") return "papers";
      if (icon === "flask") return "checks";
      if (icon === "shield") return "shield";
      if (icon === "server") return "server";
      return "container";
    case "hex":
      if (icon === "server") return "server";
      if (icon === "shield") return "shield";
      if (icon === "chart") return "dashboard";
      if (icon === "flask" || icon === "code") return "checks";
      if (icon === "key") return "key";
      return "module";
    case "zone": return "module";
  }
}

/** Size facts every model shares with the renderer: footprint (cells) and height (px). */
export interface ModelSize { w: number; d: number; h: number }

export const SIZE: Record<ModelKind, ModelSize> = {
  desk: { w: 1.5, d: 1.5, h: 96 },
  phone: { w: 1.1, d: 1.1, h: 70 },
  website: { w: 1.4, d: 1.4, h: 100 },
  dashboard: { w: 1.4, d: 1.4, h: 100 },
  container: { w: 1.2, d: 1.6, h: 58 },
  papers: { w: 1.2, d: 1.2, h: 30 },
  checks: { w: 1.2, d: 1.2, h: 92 },
  shield: { w: 1.2, d: 1.2, h: 96 },
  bank: { w: 1.3, d: 1.3, h: 92 },
  vault: { w: 1.1, d: 1.1, h: 76 },
  coins: { w: 1.2, d: 1.2, h: 50 },
  creditcard: { w: 1.2, d: 1.2, h: 78 },
  ledger: { w: 1.2, d: 1.2, h: 36 },
  cabinet: { w: 1.0, d: 1.0, h: 84 },
  database: { w: 1.2, d: 1.2, h: 66 },
  envelope: { w: 1.2, d: 1.2, h: 74 },
  bubble: { w: 1.2, d: 1.2, h: 84 },
  cloud: { w: 1.2, d: 1.2, h: 76 },
  key: { w: 1.2, d: 1.2, h: 76 },
  receipt: { w: 1.2, d: 1.2, h: 84 },
  chip: { w: 1.1, d: 1.1, h: 34 },
  sign: { w: 1.1, d: 1.1, h: 92 },
  server: { w: 1.0, d: 1.0, h: 96 },
  module: { w: 1.0, d: 1.0, h: 46 },
  app: { w: 1.6, d: 1.6, h: 70 },
};

/** A node's footprint on the floor (cells), with its size multiplier applied. */
export function footprint(n: SceneNode): ModelSize {
  const s = SIZE[modelFor(n)], k = n.size ?? 1;
  return { w: s.w * k, d: s.d * k, h: s.h * k };
}

/** Models that print their name on the front face; the rest get a pill. */
export const faceLabelled = (k: ModelKind) => k === "module" || k === "app";
