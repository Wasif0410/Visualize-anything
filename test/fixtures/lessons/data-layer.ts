import type { Lesson } from "../../../src/types";

/**
 * Learn 03 (mirrors `lib/db.ts` + `lib/supabase.ts`). One database, two doors: the
 * `'use client'` boundary that decides what ships to the browser, the server client keyed
 * from environment variables, the browser client with a secret key written in. The case is
 * a visitor copying that key (finding f-exposed-key, covered in depth by the Errors tab);
 * the fix is the publishable key plus row level security; the trade-off is access rules in
 * two places; the insight is least privilege on the server too.
 * Facts: app/products/page.tsx:1-15, lib/db.ts:4, lib/supabase.ts:5, app-model.json.
 * Concepts: content/FACTS.md (Supabase keys and RLS, environment variables, rotation).
 * Layout (grid units): the server row at the back (server, its client, the environment
 * variables), the browser row at the front (shopper, browser client), the database in
 * front, where both rows meet.
 */
export const lesson: Lesson = {
  id: "data-layer",
  chapter: "data",
  title: "Where the Data Lives",
  summary: "One database, two doors: the server's client, the browser's client, and what each key lets its holder do.",
  minutes: 7,
  level: "Intermediate",
  learn: [
    "Where ShopFast keeps its data, and the two clients that reach it",
    "How `'use client'` decides what ships to the browser",
    "Why a secret key in browser code is public",
    "How a publishable key and row level security split the work",
    "Why least privilege applies to the server too",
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
      title: "One database, two doors",
      tag: "problem",
      body: [
        "ShopFast keeps products, prices and click events in one **Supabase Postgres** database. Two files connect to it: `lib/db.ts` and `lib/supabase.ts`.",
        "Where each one runs, and which key it carries, decides who can do what to your data.",
      ],
      callout: { kind: "key", title: "Key idea", text: "A database key is a permission slip. The question isn't only \"is it secret?\" but \"what can whoever holds it do?\"" },
      add: ["db"],
      metrics: { db: "Supabase", clients: "0" },
    },
    {
      short: "Browser",
      title: "Code that ships to the browser",
      tag: "how it works",
      body: [
        "`app/products/page.tsx` starts with `'use client'`. That marks a **boundary**: the file, and every file it imports, is bundled into JavaScript and sent to the shopper's browser.",
        "Anything in that bundle can be read by whoever uses the page, with the browser's developer tools.",
      ],
      add: ["browser-zone", "client"],
      focus: ["client", "browser-zone"],
      badges: { client: "reads bundle" },
      ticks: [1],
      deeper: {
        text: ["Line 3 imports `lib/supabase.ts`, so that file crosses the boundary too. Where a file sits (`lib/`) doesn't decide where it runs; who imports it does."],
        code: [{ label: "Before · app/products/page.tsx:1", code: "'use client'\nimport { useEffect, useState } from 'react'\nimport supabase from '@/lib/supabase'" }],
      },
    },
    {
      short: "Server",
      title: "Code that stays on the server",
      tag: "how it works",
      body: [
        "**Route handlers** like `app/api/products/route.ts` run only on the server. The browser sends a request and gets an answer; it never receives the code.",
        "That makes the server the one place a secret can stay secret.",
      ],
      add: ["server-zone", "server", "client-server"],
      focus: ["client", "server", "client-server", "browser-zone", "server-zone"],
      flows: [
        { edge: "client-server", kind: "request", count: 1 },
        { edge: "client-server", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
    },
    {
      short: "Server client",
      title: "The server's client: lib/db.ts",
      tag: "how it works",
      body: [
        "The routes import `db` from `lib/db.ts`, a **database client**: an object that knows the database's address and sends it queries. It connects with `SUPABASE_SERVICE_KEY`.",
        "Its name marks it as a service key, the kind that bypasses **row level security** (RLS), the database's per-row access rules, and can read and change every table.",
      ],
      add: ["db-client", "server-dbclient", "dbclient-db"],
      focus: ["server", "db-client", "db", "server-dbclient", "dbclient-db", "server-zone"],
      flows: [
        { edge: "server-dbclient", kind: "request", count: 1, speed: 1.6 },
        { edge: "dbclient-db", kind: "request", count: 2, speed: 1.8 },
        { edge: "dbclient-db", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      badges: { "db-client": "full access" },
      metrics: { clients: "1" },
    },
    {
      short: "Env vars",
      title: "Its key comes from the environment",
      tag: "security",
      body: [
        "`lib/db.ts:4` reads the URL and key from `process.env`: **environment variables**, settings handed to the server when it starts, outside the code. Sharing the code doesn't share the key.",
        "Next.js only copies variables named `NEXT_PUBLIC_…` into browser code, so these two stay on the server.",
      ],
      add: ["env", "env-dbclient"],
      focus: ["env", "db-client", "env-dbclient", "server-zone"],
      flows: [{ edge: "env-dbclient", kind: "secure", count: 1, speed: 2 }],
      metrics: { serverKey: "env variable" },
      deeper: {
        text: ["Line 4 is `createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)`. Variables without the `NEXT_PUBLIC_` prefix exist only in Node.js, so even if browser code imported this file by mistake, the key would not be in the bundle."],
      },
    },
    {
      short: "Browser client",
      title: "The browser's client: lib/supabase.ts",
      tag: "how it works",
      body: [
        "The products page imports a second client from `lib/supabase.ts` and uses it on line 15 to insert `buy_click` events straight from the browser. No server hop, no extra route.",
        "Its key isn't read from the environment. It is written into the file.",
      ],
      add: ["browser-client", "client-browserclient", "browserclient-db"],
      focus: ["client", "browser-client", "db", "client-browserclient", "browserclient-db", "browser-zone"],
      flows: [
        { edge: "client-browserclient", kind: "request", count: 1, speed: 1.8 },
        { edge: "browserclient-db", kind: "event", count: 1, speed: 2.2 },
      ],
      metrics: { clients: "2" },
      ticks: [0],
      deeper: {
        text: ["Line 5 is a plain string, so the bundler copies it into the browser's JavaScript as it is. The `sb_secret_` prefix marks a Supabase **secret** key, the kind Supabase says to use only in backend code."],
        code: [{ label: "Before · lib/supabase.ts:1", code: "import { createClient } from '@supabase/supabase-js'\n\nconst URL = 'https://shopfast.supabase.co'\n\nconst supabase = createClient(URL, 'sb_secret_9f2c...')\n\nexport default supabase" }],
      },
    },
    {
      short: "Key copied",
      title: "Case: a visitor copies the key",
      tag: "case",
      body: [
        "A curious visitor opens developer tools, finds `sb_secret_…` in the bundle and builds their own client with it. A secret key bypasses RLS, so they can read, change or delete any row: prices, products, events.",
        "Deleting the line isn't enough on its own: a leaked key stays usable until it is **rotated**.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "The Errors tab walks through this finding and its Fix prompt. The design lesson: the browser was holding the server's power." },
      findingId: "f-exposed-key",
      focus: ["client", "browser-client", "db", "client-browserclient", "browserclient-db", "browser-zone"],
      flows: [{ edge: "browserclient-db", kind: "request", count: 3, speed: 1.6 }],
      badges: { "browser-client": "sb_secret_…", db: "any row" },
      status: { db: "critical" },
      metrics: { browserKey: "in the bundle" },
      ticks: [2],
    },
    {
      short: "Publishable",
      title: "The intended split: public key plus RLS",
      tag: "solution",
      body: [
        "Supabase is built for two keys. The browser gets the **publishable** key (formerly **anon**), which is safe to ship because RLS policies limit it. The secret key stays on the server.",
        "Here, one policy would let the browser insert `buy_click` rows into `events` and do nothing else.",
      ],
      focus: ["browser-client", "db", "browserclient-db", "browser-zone"],
      flows: [{ edge: "browserclient-db", kind: "event", count: 1, speed: 2.2 }],
      badges: { "browser-client": "public key", db: "RLS on" },
      status: { db: "ok" },
      metrics: { browserKey: "public + RLS" },
      ticks: [3],
      deeper: {
        code: [
          { label: "After (suggested) · SQL", code: "alter table events enable row level security;\n\ncreate policy \"browser can log clicks\"\n  on events for insert to anon\n  with check (type = 'buy_click');" },
          { label: "After (suggested) · lib/supabase.ts", code: "const supabase = createClient(\n  process.env.NEXT_PUBLIC_SUPABASE_URL!,\n  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,\n)" },
        ],
      },
    },
    {
      short: "Trade-off",
      title: "The price: two doors need two rulebooks",
      tag: "trade-off",
      body: [
        "With two doors, access rules live in two places: route code on the server and SQL policies in the database. Supabase's docs warn that a table without RLS is open to any role granted access to it.",
        "The other option is one door: send clicks through a server route. One set of rules, but an extra hop and more server work per click.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Even with the right policy, anyone holding the public key can insert fake `buy_click` rows. Data the browser writes is a claim, not a fact." },
      focus: ["browser-client", "db-client", "db", "browserclient-db", "dbclient-db", "browser-zone", "server-zone"],
      flows: [
        { edge: "browserclient-db", kind: "event", count: 1, speed: 2.2 },
        { edge: "dbclient-db", kind: "request", count: 1, speed: 1.8 },
      ],
      badges: { "browser-client": "SQL policies", "db-client": "route code" },
    },
    {
      short: "Least power",
      title: "The server's key is all-powerful too",
      tag: "insight",
      body: [
        "Moving the secret to the server fixes the leak, not the power. `SUPABASE_SERVICE_KEY` still bypasses RLS, so in every route the code is the only guard: one careless query can touch any row.",
        "The principle is **least privilege**: give each piece the least access that does its job, on the server as well as in the browser.",
      ],
      callout: { kind: "key", title: "Rule of thumb", text: "A key in the browser is public, whatever its name. A key on the server is only as safe as the code that uses it." },
      focus: ["server", "db-client", "env", "db", "server-dbclient", "dbclient-db", "env-dbclient", "server-zone"],
      flows: [{ edge: "dbclient-db", kind: "request", count: 2, speed: 1.8 }],
      badges: { "db-client": "full access" },
      status: { "db-client": "warning" },
      metrics: { serverKey: "env, full access" },
      ticks: [4],
      deeper: {
        text: ["ShopFast's routes only read products and prices. Access limited to reading those tables would do the same job, and then a bug in a route, or a leaked server key, could expose far less."],
      },
    },
    {
      short: "Recap",
      title: "Recap: two doors, two keys",
      tag: "recap",
      body: [
        "Products, prices and events live in **Supabase Postgres**. The server reaches it through `lib/db.ts`, keyed from environment variables; the browser through `lib/supabase.ts`, which ships a secret key in the bundle.",
        "The fix is a publishable key plus **RLS** in the browser, and the least access each piece needs on the server. The Errors tab picks up from here.",
      ],
      focus: [],
      flows: [
        { edge: "client-server", kind: "request", count: 1 },
        { edge: "dbclient-db", kind: "request", count: 1, speed: 1.8 },
        { edge: "env-dbclient", kind: "secure", count: 1 },
        { edge: "browserclient-db", kind: "event", count: 1 },
      ],
      badges: { "db-client": "server door", "browser-client": "browser door" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
