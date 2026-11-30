import type { Lesson } from "../../../../types";

/**
 * Learn 03 (mirrors `lib/db.ts` + `lib/supabase.ts`). Where the data lives and
 * the two database clients: browser code vs server code, the server client
 * with keys from environment variables, then the browser client that ships
 * with the products page. The judgement on the browser key is left to Errors.
 * Layout (grid units): the server row at the back (server, its client, the
 * environment variables), the browser row at the front (shopper, browser
 * client), the database in front, where both rows meet.
 */
export const lesson: Lesson = {
  id: "data-layer",
  chapter: "data",
  title: "Where the Data Lives",
  summary: "ShopFast's database and the two clients that reach it: one on the server, one shipped to the browser.",
  minutes: 4,
  level: "Beginner",
  learn: [
    "Where ShopFast keeps its products and prices",
    "Browser code versus server code",
    "How the server's database client gets its keys",
    "What the browser's database client does and carries",
  ],
  metrics: [
    { key: "db", label: "Database", icon: "database" },
    { key: "clients", label: "DB clients", icon: "link" },
    { key: "serverKey", label: "Server key", icon: "lock" },
    { key: "browserKey", label: "Browser key", icon: "key" },
  ],
  nodes: [
    { id: "db", shape: "cylinder", size: 1.15, x: 9.6, y: 6.4, label: "Database", sublabel: "Supabase Postgres", icon: "database", tone: "violet" },
    { id: "browser-zone", shape: "zone", x: 1.6, y: 9.6, w: 6.4, h: 3.2, label: "In the browser", tone: "lime" },
    { id: "client", shape: "laptop", x: 0, y: 9.6, label: "Shopper", sublabel: "products page", icon: "user", tone: "blue" },
    { id: "browser-client", shape: "hex", size: 0.9, x: 3.2, y: 9.6, label: "supabase.ts", sublabel: "browser client", icon: "database", tone: "violet" },
    { id: "server-zone", shape: "zone", x: 4.8, y: 1.6, w: 6.4, h: 6.4, label: "On the server", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 3.2, label: "Server", sublabel: "API routes", icon: "server", tone: "blue" },
    { id: "db-client", shape: "hex", size: 0.9, x: 6.4, y: 3.2, label: "db.ts", sublabel: "server client", icon: "database", tone: "violet" },
    { id: "env", shape: "hex", size: 0.8, x: 6.4, y: 0, label: "Environment variables", sublabel: "keys, server only", icon: "key", tone: "green" },
  ],
  edges: [
    { id: "client-server", from: "client", to: "server", label: "GET /api/products" },
    { id: "server-dbclient", from: "server", to: "db-client", label: "uses" },
    { id: "dbclient-db", from: "db-client", to: "db", label: "queries" },
    { id: "env-dbclient", from: "env", to: "db-client", label: "URL and key", oneWay: true },
    { id: "client-browserclient", from: "client", to: "browser-client", label: "ships with the page", oneWay: true },
    { id: "browserclient-db", from: "browser-client", to: "db", label: "buy_click events", style: "dashed", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Where does the data live?",
      tag: "problem",
      body: [
        "ShopFast's products and prices live in one **database**: **Supabase Postgres**. Two different pieces of code talk to it.",
        "To see why that matters, we first need to know where code runs.",
      ],
      callout: { kind: "key", title: "Key idea", text: "This lesson mirrors two files, `lib/db.ts` and `lib/supabase.ts`: the two ways ShopFast connects to its database." },
      add: ["db"],
      metrics: { db: "Supabase", clients: "0" },
      ticks: [0],
    },
    {
      short: "Browser",
      title: "Code that runs in the browser",
      tag: "how it works",
      body: [
        "**Browser code** is sent to the shopper and runs on their own computer. The products page is browser code.",
        "Anything sent to the browser can be opened and read by whoever is using it.",
      ],
      add: ["browser-zone", "client"],
      focus: ["client", "browser-zone"],
      badges: { client: "can read it" },
    },
    {
      short: "Server",
      title: "Code that runs on the server",
      tag: "how it works",
      body: [
        "**Server code** runs on ShopFast's own machine. Shoppers never receive it; they only get its answers. ShopFast's API routes are server code.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Browser code is public, server code is private. That's why secrets, like database keys, belong on the server." },
      add: ["server-zone", "server", "client-server"],
      focus: ["client", "server", "client-server", "browser-zone", "server-zone"],
      flows: [
        { edge: "client-server", kind: "request", count: 1 },
        { edge: "client-server", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      ticks: [1],
    },
    {
      short: "Server client",
      title: "The server's database client",
      tag: "how it works",
      body: [
        "The API routes reach the database through `lib/db.ts`, a **database client**: a small helper that knows the database's address and how to talk to it.",
        "Only server code uses it.",
      ],
      add: ["db-client", "server-dbclient", "dbclient-db"],
      focus: ["server", "db-client", "db", "server-dbclient", "dbclient-db", "server-zone"],
      flows: [
        { edge: "server-dbclient", kind: "request", count: 1, speed: 1.6 },
        { edge: "dbclient-db", kind: "request", count: 2, speed: 1.8 },
        { edge: "dbclient-db", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      metrics: { clients: "1" },
    },
    {
      short: "Keys",
      title: "Its keys come from environment variables",
      tag: "security",
      body: [
        "To connect, the client needs the database's address and a key. `lib/db.ts` reads both from **environment variables**: settings kept on the server, outside the code.",
        "So the key isn't written anywhere in the file.",
      ],
      callout: { kind: "good", title: "Good to know", text: "With keys in environment variables, sharing or publishing the code doesn't share the key." },
      add: ["env", "env-dbclient"],
      focus: ["env", "db-client", "env-dbclient", "server-zone"],
      flows: [{ edge: "env-dbclient", kind: "secure", count: 1, speed: 2 }],
      metrics: { serverKey: "env variables" },
      ticks: [2],
    },
    {
      short: "Server path",
      title: "A page view, the server way",
      tag: "how it works",
      body: [
        "When the products page needs data, it asks the server, and the server queries the database through `lib/db.ts`. The browser never sees the server's key.",
        "This is the path lesson 02 followed, 51 calls and all.",
      ],
      focus: ["client", "server", "db-client", "db", "client-server", "server-dbclient", "dbclient-db", "browser-zone", "server-zone"],
      flows: [
        { edge: "client-server", kind: "request", count: 1, speed: 2 },
        { edge: "server-dbclient", kind: "request", count: 1, speed: 1.6 },
        { edge: "dbclient-db", kind: "request", count: 3, speed: 1.5 },
        { edge: "client-server", dir: "back", kind: "response", count: 1, speed: 2.4 },
      ],
      badges: { "dbclient-db": "51 calls" },
    },
    {
      short: "Browser client",
      title: "The browser's database client",
      tag: "how it works",
      body: [
        "`lib/supabase.ts` is a second database client. The products page imports it, so it **ships to the browser**: it is sent to the shopper along with the page.",
        "The page uses it to log `buy_click` events straight into the database.",
      ],
      add: ["browser-client", "client-browserclient", "browserclient-db"],
      focus: ["client", "browser-client", "db", "client-browserclient", "browserclient-db", "browser-zone"],
      flows: [
        { edge: "client-browserclient", kind: "request", count: 1, speed: 1.8 },
        { edge: "browserclient-db", kind: "event", count: 1, speed: 2.2 },
      ],
      metrics: { clients: "2" },
    },
    {
      short: "Its key",
      title: "A key written into the code",
      tag: "security",
      body: [
        "Unlike `lib/db.ts`, this client has its key written straight into the file (`lib/supabase.ts:5`). It is a secret Supabase key, starting `sb_secret_`.",
        "Because the file ships to the browser, that key travels with the page.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Code sent to the browser can be read by whoever uses it. Errors mode explains why this key matters and how to move it." },
      focus: ["client", "browser-client", "client-browserclient", "browser-zone"],
      badges: { "browser-client": "sb_secret_…" },
      metrics: { browserKey: "in the code" },
      ticks: [3],
    },
    {
      short: "Side by side",
      title: "Two clients, side by side",
      tag: "how it works",
      body: [
        "Both clients reach the same database. `lib/db.ts` runs on the server, with keys from environment variables. `lib/supabase.ts` runs in the browser, with its key in the code.",
      ],
      focus: ["db-client", "browser-client", "db", "env", "dbclient-db", "browserclient-db", "env-dbclient", "server-zone", "browser-zone"],
      flows: [
        { edge: "dbclient-db", kind: "request", count: 2, speed: 1.8 },
        { edge: "browserclient-db", kind: "event", count: 1, speed: 2.2 },
      ],
      badges: { "db-client": "server only", "browser-client": "in the browser" },
    },
    {
      short: "Recap",
      title: "Where the data lives",
      tag: "recap",
      body: [
        "Products and prices live in **Supabase Postgres**. The server reaches it through `lib/db.ts`, keyed by environment variables; the browser through `lib/supabase.ts`, whose key ships with the page.",
        "That's the whole of ShopFast. Errors mode picks up from here.",
      ],
      flows: [
        { edge: "client-server", kind: "request", count: 1 },
        { edge: "dbclient-db", kind: "request", count: 1, speed: 1.8 },
        { edge: "env-dbclient", kind: "secure", count: 1 },
        { edge: "browserclient-db", kind: "event", count: 1 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
