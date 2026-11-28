import type { SceneNode } from "../types";
import { modelFor, SIZE, type ModelKind } from "../lib/modelKind";
import { P, r2 } from "./iso";
import { Defs } from "./prims";
import { Model } from "./models";

/**
 * Model gallery (#/gallery): every model kind, large, on its own tile, so each
 * one can be checked by eye. Open #/gallery/<kind> to see one kind at 3x.
 */

/** A sample node per kind, using the same shape + icon the lessons use. */
export const SAMPLES: Record<ModelKind, SceneNode> = {
  desk: { id: "desk", shape: "laptop", x: 0, y: 0, label: "You", sublabel: "a customer", icon: "user", tone: "blue" },
  phone: { id: "phone", shape: "phone", x: 0, y: 0, label: "Phone", icon: "phone", tone: "violet" },
  website: { id: "website", shape: "cube", x: 0, y: 0, label: "Website", icon: "globe", tone: "blue" },
  dashboard: { id: "dashboard", shape: "card", x: 0, y: 0, label: "Dashboard", icon: "chart", tone: "teal" },
  container: { id: "container", shape: "cube", x: 0, y: 0, label: "Container", icon: "box", tone: "blue" },
  papers: { id: "papers", shape: "cube", x: 0, y: 0, label: "Documents", icon: "doc", tone: "slate" },
  checks: { id: "checks", shape: "cube", x: 0, y: 0, label: "Tests", icon: "flask", tone: "green" },
  shield: { id: "shield", shape: "card", x: 0, y: 0, label: "Security", icon: "shield", tone: "green" },
  bank: { id: "bank", shape: "card", x: 0, y: 0, label: "Bank", icon: "bank", tone: "amber" },
  vault: { id: "vault", shape: "cylinder", x: 0, y: 0, label: "Vault", icon: "bank", tone: "amber" },
  coins: { id: "coins", shape: "cylinder", x: 0, y: 0, label: "Balance", icon: "money", tone: "lime" },
  creditcard: { id: "creditcard", shape: "card", x: 0, y: 0, label: "Card", icon: "money", tone: "violet" },
  ledger: { id: "ledger", shape: "cylinder", x: 0, y: 0, label: "Ledger", icon: "receipt", tone: "amber" },
  cabinet: { id: "cabinet", shape: "cylinder", x: 0, y: 0, label: "Audit log", icon: "eye", tone: "slate" },
  database: { id: "database", shape: "cylinder", x: 0, y: 0, label: "Database", icon: "database", tone: "violet" },
  envelope: { id: "envelope", shape: "card", x: 0, y: 0, label: "Email", icon: "mail", tone: "rose" },
  bubble: { id: "bubble", shape: "card", x: 0, y: 0, label: "SMS", icon: "sms", tone: "rose" },
  cloud: { id: "cloud", shape: "card", x: 0, y: 0, label: "Cloud", icon: "cloud", tone: "blue" },
  key: { id: "key", shape: "card", x: 0, y: 0, label: "Keys", icon: "key", tone: "amber" },
  receipt: { id: "receipt", shape: "card", x: 0, y: 0, label: "Receipt", icon: "receipt", tone: "lime" },
  chip: { id: "chip", shape: "card", x: 0, y: 0, label: "Worker", icon: "bolt", tone: "violet" },
  sign: { id: "sign", shape: "card", x: 0, y: 0, label: "Partner", icon: "link", tone: "teal" },
  server: { id: "server", shape: "hex", x: 0, y: 0, label: "Server", icon: "server", tone: "blue" },
  app: { id: "app", shape: "hex", model: "app", x: 0, y: 0, label: "App", sublabel: "on server", icon: "server", tone: "blue" },
  module: { id: "module", shape: "hex", x: 0, y: 0, label: "Auth", sublabel: "sign-in", icon: "lock", tone: "green" },
};

function Tile({ kind, scale }: { kind: ModelKind; scale: number }) {
  const n = SAMPLES[kind];
  const s = SIZE[kind];
  // Frame: footprint diamond plus height, with room around it.
  const hw = s.w / 2 + 0.3, hd = s.d / 2 + 0.3;
  const x0 = P(-hw, hd).x, x1 = P(hw, -hd).x, y0 = P(-hw, -hd).y - s.h - 14, y1 = P(hw, hd).y + 14;
  const w = x1 - x0, h = y1 - y0;
  return (
    <figure className="gal-tile" data-kind={kind} data-mapped={modelFor(n) === kind ? "yes" : "NO"}>
      <svg width={r2(w * scale)} height={r2(h * scale)} viewBox={`${r2(x0)} ${r2(y0)} ${r2(w)} ${r2(h)}`} className="gal-svg">
        <Defs />
        <Model n={n} />
      </svg>
      <figcaption><strong>{kind}</strong><span>{n.shape} + {n.icon}</span></figcaption>
    </figure>
  );
}

export function Gallery({ only }: { only?: string }) {
  const kinds = (Object.keys(SAMPLES) as ModelKind[]).filter((k) => !only || k === only);
  return (
    <div className="gallery">
      <header>
        <h1>Model gallery</h1>
        <p>Every model the lessons use, drawn with the reference technique. <a href="#/gallery">all</a> · open <code>#/gallery/&lt;kind&gt;</code> for one at 3x.</p>
      </header>
      <div className="gal-grid">
        {kinds.map((k) => <Tile key={k} kind={k} scale={only ? 3 : 1.15} />)}
      </div>
    </div>
  );
}
