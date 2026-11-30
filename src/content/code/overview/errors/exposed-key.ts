import type { Lesson } from "../../../../types";

/**
 * Error: the secret Supabase key in browser code (finding f-exposed-key).
 * Facts: content/FACTS.md ("What the app is", "How checkout works", "Problems").
 * Layout (grid units): the visitor on the left, the server at the back,
 * the database on the right, anyone-with-dev-tools at the front.
 */
export const lesson: Lesson = {
  id: "exposed-key",
  chapter: "errors",
  title: "A secret key in the browser",
  summary: "The products page ships a secret database key to every visitor. Anyone can copy it and read or delete your data.",
  minutes: 4,
  level: "Beginner",
  findingId: "f-exposed-key",
  learn: [
    "Why code in the browser is public",
    "The exact line that leaks the key",
    "What someone could do with it",
    "How keeping the secret on the server fixes it",
  ],
  metrics: [
    { key: "key", label: "Key in browser", icon: "key" },
    { key: "data", label: "Your data", icon: "database" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 2, y: 9, label: "Browser", sublabel: "/products page", icon: "user", tone: "blue" },
    { id: "db", shape: "cylinder", x: 12, y: 3, label: "Supabase", sublabel: "Postgres", icon: "database", tone: "violet" },
    { id: "server", shape: "hex", model: "app", x: 7, y: 1, label: "Next.js", sublabel: "API routes", icon: "server", tone: "blue" },
    { id: "attacker", shape: "laptop", x: 12, y: 10, label: "Anyone", sublabel: "with dev tools open", icon: "flag", tone: "rose" },
  ],
  edges: [
    { id: "e-client-db", from: "client", to: "db", label: "insert buy_click" },
    { id: "e-server-db", from: "server", to: "db", label: "key from env" },
    { id: "e-attacker-client", from: "attacker", to: "client", label: "copy the key", style: "dashed", oneWay: true },
    { id: "e-attacker-db", from: "attacker", to: "db", label: "read / delete data", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Everything in the browser is public",
      tag: "problem",
      body: [
        "The products page runs in the **visitor's browser**. To run it, the browser downloads its code, so anyone can read that code.",
        "That's fine for buttons and layout. It's a problem for anything secret.",
      ],
      callout: { kind: "key", title: "Key idea", text: "If code ships to the browser, treat every line of it as public. Secrets belong on the server only." },
      add: ["client"],
    },
    {
      short: "Buy click",
      title: "The page talks to the database directly",
      tag: "how it works",
      body: [
        "When someone clicks **Buy**, the page logs a `buy_click` event straight into Supabase, using the client in `lib/supabase.ts`.",
        "To talk to the database, that client needs a key.",
      ],
      add: ["db", "e-client-db"],
      focus: ["client", "db", "e-client-db"],
      flows: [{ edge: "e-client-db", kind: "event", count: 1 }],
      metrics: { data: "safe" },
    },
    {
      short: "The line",
      title: "The key it uses is the secret one",
      tag: "problem",
      body: [
        "`lib/supabase.ts:5` creates the client with a **secret key** (`sb_secret_…`). The products page imports that file, so the key ships to every visitor.",
      ],
      callout: { kind: "watch", title: "Why it matters", text: "A **secret key** is a password for your database. Whoever holds it can read or delete all your data." },
      focus: ["client", "db", "e-client-db"],
      badges: { client: "sb_secret_…" },
      status: { client: "critical" },
      metrics: { key: "secret" },
      ticks: [0, 1],
    },
    {
      short: "Server",
      title: "The server already does it right",
      tag: "how it works",
      body: [
        "Your API routes use `lib/db.ts`, which reads its keys from **environment variables** on the server. Visitors never see them.",
        "Only the browser client gets it wrong.",
      ],
      add: ["server", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [
        { edge: "e-server-db", kind: "secure", count: 1 },
        { edge: "e-server-db", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { server: "lib/db.ts" },
    },
    {
      short: "Copy",
      title: "Anyone can copy the key",
      tag: "security",
      body: [
        "Open the site, open the browser's **developer tools**, and the key is there in the downloaded code. No hacking skills needed.",
      ],
      add: ["attacker", "e-attacker-client"],
      focus: ["attacker", "client", "e-attacker-client"],
      flows: [{ edge: "e-attacker-client", kind: "request", count: 1, speed: 2.4 }],
      badges: { attacker: "copies key", client: "sb_secret_…" },
    },
    {
      short: "Damage",
      title: "With it, they can read or delete your data",
      tag: "problem",
      body: [
        "With the secret key, they can talk to your database directly and read or delete everything in it, including your products and prices.",
        "Delete the prices, and your shop has nothing to sell.",
      ],
      add: ["e-attacker-db"],
      focus: ["attacker", "db", "e-attacker-db"],
      flows: [{ edge: "e-attacker-db", kind: "request", count: 3, speed: 1.8 }],
      badges: { db: "wide open" },
      status: { db: "critical" },
      metrics: { data: "exposed" },
      ticks: [2],
    },
    {
      short: "Fix",
      title: "Fix: keep the secret on the server",
      tag: "solution",
      body: [
        "Move the secret key into `.env`, read only on the server. The browser gets the public **anon key** instead.",
        "The copied key is now just a public key. The secret one never leaves your server.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to change `lib/supabase.ts` and `.gitignore`, and to add `.env.example`." },
      changes: ["Secret key moved to `.env` (server only)", "Browser uses the public anon key"],
      remove: ["e-attacker-db"],
      focus: ["client", "server", "db", "e-client-db", "e-server-db"],
      flows: [
        { edge: "e-client-db", kind: "event", count: 1 },
        { edge: "e-server-db", kind: "secure", count: 1 },
      ],
      badges: { client: "anon key", server: ".env" },
      status: { client: "ok", db: "ok" },
      metrics: { key: "public only", data: "safe" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: secrets stay on the server",
      tag: "recap",
      body: [
        "Browser code is public. `lib/supabase.ts:5` put a secret key there, so anyone could copy it and reach all your data.",
        "Keep secrets in `.env` on the server and use the public key in the browser. **Fix prompt** hands this to your agent.",
      ],
      flows: [
        { edge: "e-client-db", kind: "event", count: 1, speed: 2.4 },
        { edge: "e-server-db", kind: "secure", count: 1, speed: 2.4 },
      ],
      badges: { client: "anon key", server: ".env" },
      ticks: [0, 1, 2, 3],
    },
  ],
};
