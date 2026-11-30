import type { Lesson } from "../../../../types";

/**
 * Error: the secret Supabase key in browser code (finding f-exposed-key, fix fix-env).
 * Facts: lib/supabase.ts, lib/db.ts, app/products/page.tsx, app-model.json and content/FACTS.md (Concepts).
 * The key in the sample repo is fake and cut short (`sb_secret_9f2c...`); nothing here implies a real key.
 * Layout (grid units): the visitor on the left, the server at the back,
 * the database on the right, the attacker at the front, git history at the back left (added by the insight).
 */
export const lesson: Lesson = {
  id: "exposed-key",
  chapter: "errors",
  title: "A secret key in the browser",
  summary: "The products page ships a secret database key to every visitor. Anyone can copy it and read or delete your data.",
  minutes: 7,
  level: "Beginner",
  findingId: "f-exposed-key",
  learn: [
    "Why anything shipped to the browser is public",
    "Secret vs publishable keys, and row level security",
    "What someone can do with the leaked key",
    "The fix, and what rotating a leaked key costs",
    "Why deleting the line isn't enough",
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
    { id: "git", shape: "cube", size: 0.85, x: 2, y: 3, label: "Git history", sublabel: "every commit", icon: "doc", tone: "slate" },
  ],
  edges: [
    { id: "e-client-db", from: "client", to: "db", label: "insert buy_click" },
    { id: "e-server-db", from: "server", to: "db", label: "key from env" },
    { id: "e-attacker-client", from: "attacker", to: "client", label: "copy the key", style: "dashed", oneWay: true },
    { id: "e-attacker-db", from: "attacker", to: "db", label: "read / delete data", oneWay: true },
    { id: "e-client-server", from: "client", to: "server", label: "privileged work" },
    { id: "e-attacker-git", from: "attacker", to: "git", label: "search old commits", style: "dashed", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "A secret key ships to every visitor",
      tag: "problem",
      body: [
        "ShopFast's **products page** holds a key that unlocks the whole database. Every visitor's browser downloads it.",
        "Nothing looks broken. The shop works, the page loads, and the key sits in plain sight. This lesson shows how it got there and what it takes to undo.",
      ],
      callout: { kind: "key", title: "Key idea", text: "If code runs in the browser, every line of it is public. Secrets belong only on machines you control." },
      add: ["client"],
    },
    {
      short: "Bundle",
      title: "Browser code is downloaded, so it's public",
      tag: "how it works",
      body: [
        "`app/products/page.tsx` starts with `'use client'`. That makes it a **client component**: Next.js packs it, and every file it imports, into a **JavaScript bundle**, the files the browser downloads and runs.",
        "Anything in a bundle can be read by whoever downloads it. Shortening names or minifying the code doesn't hide a string.",
      ],
      focus: ["client"],
      badges: { client: "'use client'" },
      ticks: [0],
      deeper: {
        text: ["Line 1 marks the boundary between server and browser code. Line 3 imports `lib/supabase.ts`, so that whole file, key included, goes into the browser bundle along with the page."],
        code: [{ label: "Before · app/products/page.tsx:1", code: "'use client'\nimport { useEffect, useState } from 'react'\nimport supabase from '@/lib/supabase'" }],
      },
    },
    {
      short: "The line",
      title: "The page logs clicks with the secret key",
      tag: "how it works",
      body: [
        "When someone clicks **Buy**, the page writes a `buy_click` row straight into Supabase (`page.tsx:15`). The client it uses is built at `lib/supabase.ts:5` with a **secret key**, `sb_secret_…`.",
        "So the secret key travels inside the bundle to every visitor.",
      ],
      callout: { kind: "watch", title: "Why it matters", text: "A secret key works like a master password for the database. Whoever holds it can read, change or delete anything." },
      add: ["db", "e-client-db"],
      focus: ["client", "db", "e-client-db"],
      flows: [{ edge: "e-client-db", kind: "event", count: 1 }],
      badges: { client: "sb_secret_…" },
      status: { client: "critical" },
      metrics: { key: "secret" },
      deeper: {
        text: ["The project address sits two lines above the key, so the bundle carries both halves of what anyone needs to connect. The key in this sample repo is fake and cut short; a real one would be the full string."],
        code: [
          { label: "Before · lib/supabase.ts:3", code: "const URL = 'https://shopfast.supabase.co'\n\nconst supabase = createClient(URL, 'sb_secret_9f2c...')" },
          { label: "Before · app/products/page.tsx:14", code: "  async function buy(priceId: string) {\n    await supabase.from('events').insert({ type: 'buy_click', priceId })" },
        ],
      },
    },
    {
      short: "Two keys",
      title: "Two kinds of key: publishable and secret",
      tag: "security",
      body: [
        "Supabase gives each project two kinds of key. The **publishable key** (`sb_publishable_…`, the newer name for the **anon** key) is made for browsers and is limited by **row level security**.",
        "**Row level security** (RLS) is a set of rules per table saying which rows a visitor may read or write. The **secret key** skips those rules entirely.",
      ],
      callout: { kind: "key", title: "Key idea", text: "The publishable key is safe to show because RLS decides what it can do. The secret key is dangerous because nothing does." },
      focus: ["client", "db", "e-client-db"],
      badges: { db: "RLS skipped", client: "sb_secret_…" },
      metrics: { data: "unguarded" },
      ticks: [1],
      deeper: {
        text: [
          "Each key maps to a Postgres role. The publishable key acts as `anon`, so every query is checked against the table's RLS policies. The secret key acts as `service_role`, which has the `BYPASSRLS` attribute: policies never apply to it.",
        ],
      },
    },
    {
      short: "Server",
      title: "The server already keeps its key secret",
      tag: "how it works",
      body: [
        "The API routes use `lib/db.ts`, which reads its key from the **environment variable** `SUPABASE_SERVICE_KEY`: a value set on the server when it starts, not written in the code.",
        "Route handlers only run on the server, so visitors never see that key. Only the browser file gets it wrong.",
      ],
      add: ["server", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [
        { edge: "e-server-db", kind: "secure", count: 1 },
        { edge: "e-server-db", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { server: "lib/db.ts", db: "env key" },
    },
    {
      short: "Copy",
      title: "Case: copying the key takes a minute",
      tag: "case",
      body: [
        "Someone opens the shop, presses F12 for the browser's **developer tools**, and searches the downloaded scripts for `sb_secret_`. The key and the project address come up together.",
        "No break-in, no password guessing. The site handed the key over.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "You can't see who downloaded the page, so you can't know who has the key. Once it has shipped, treat it as copied." },
      add: ["attacker", "e-attacker-client"],
      focus: ["attacker", "client", "e-attacker-client"],
      flows: [{ edge: "e-attacker-client", kind: "request", count: 1, speed: 2.4 }],
      badges: { attacker: "copies key", client: "sb_secret_…" },
    },
    {
      short: "Damage",
      title: "With it, every table is open",
      tag: "security",
      body: [
        "Supabase serves each table over a web API at the project's address. With the secret key, RLS is skipped, so a short script can read every product, price and event, or delete them.",
        "Delete the prices and the shop has nothing to sell.",
      ],
      add: ["e-attacker-db"],
      focus: ["attacker", "db", "e-attacker-db"],
      flows: [{ edge: "e-attacker-db", kind: "request", count: 3, speed: 1.8 }],
      badges: { db: "wide open", attacker: "full access" },
      status: { db: "critical" },
      metrics: { data: "exposed" },
      ticks: [2],
      deeper: {
        text: [
          "Supabase's docs say a secret key sent from a browser gets `401 Unauthorized`: it checks the `User-Agent` header. So the page's own insert may well fail. That doesn't protect you: a script sets any `User-Agent` it likes.",
        ],
      },
    },
    {
      short: "Fix",
      title: "Fix: publishable key in the browser",
      tag: "solution",
      body: [
        "The browser client switches to the **publishable key**, read from `.env`. A table policy lets visitors insert a `buy_click` row and nothing else. The secret key stays in the server's environment only.",
        "A copied key is now worth what RLS allows: one kind of insert.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to change `lib/supabase.ts` and `.gitignore`, and to add `.env.example`." },
      changes: ["Browser uses the publishable key from `.env`", "Secret key lives only in the server's environment", "`.env` ignored by git; `.env.example` lists the names"],
      remove: ["e-attacker-db"],
      focus: ["client", "server", "db", "e-client-db", "e-server-db"],
      flows: [
        { edge: "e-client-db", kind: "event", count: 1 },
        { edge: "e-server-db", kind: "secure", count: 1 },
      ],
      badges: { client: "publishable", server: ".env", db: "RLS on" },
      status: { client: "ok", db: "ok" },
      metrics: { key: "public only", data: "guarded" },
      deeper: {
        text: ["Next.js only puts variables that start with `NEXT_PUBLIC_` into the browser bundle. That prefix is right for the publishable key and wrong for the secret one: add it and the secret ships again."],
        code: [
          { label: "After (suggested) · lib/supabase.ts", code: "import { createClient } from '@supabase/supabase-js'\n\nconst supabase = createClient(\n  process.env.NEXT_PUBLIC_SUPABASE_URL!,\n  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,\n)\n\nexport default supabase" },
          { label: "After (suggested) · SQL policy", code: "alter table events enable row level security;\n\ncreate policy \"visitors log buy clicks\" on events\n  for insert to anon\n  with check (type = 'buy_click');" },
        ],
      },
    },
    {
      short: "The price",
      title: "The price: rotate the key, move the work",
      tag: "trade-off",
      body: [
        "The old key already shipped, so it must be **rotated**: create a new secret key, then delete the old one. Anything still using the old key stops working the moment it's deleted.",
        "And the browser loses its master key. Anything that needs more than RLS allows goes through an API route: an extra trip of about 40 ms, and server code you write and protect.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "With RLS on, a table with no policy refuses the publishable key. Write the policy before you switch keys, or the click log silently stops." },
      add: ["e-client-server"],
      focus: ["client", "server", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1 },
        { edge: "e-server-db", kind: "secure", count: 1 },
      ],
      badges: { db: "new key", server: "does the work" },
      ticks: [3],
      deeper: {
        text: [
          "Order matters. 1: create the new secret key. 2: put it everywhere the old one was used, such as `SUPABASE_SERVICE_KEY` if `lib/db.ts` used the same key, and redeploy. 3: delete the old key. Done in that order, nothing goes down.",
        ],
      },
    },
    {
      short: "Git",
      title: "Deleting the line isn't enough",
      tag: "insight",
      body: [
        "Git keeps every past version of every file. Delete the line and commit, and the key still sits in the history, in every clone and every fork.",
        "So **rotate first**: a dead key is useless wherever it was copied. Then turn on **secret scanning**, which checks pushed code for key patterns and flags them.",
      ],
      callout: { kind: "key", title: "Rule of thumb", text: "A leaked secret is fixed when it stops working, not when it stops being visible. Rotate, then clean up." },
      add: ["git", "e-attacker-git"],
      focus: ["attacker", "git", "e-attacker-git"],
      flows: [{ edge: "e-attacker-git", kind: "request", count: 1, speed: 2.4 }],
      badges: { git: "key still here", attacker: "old key: dead" },
      ticks: [4],
      deeper: {
        text: [
          "Rewriting history (with a tool such as `git filter-repo`) removes the key from your copy, but forks and old clones keep it. GitHub's own guide says to revoke or rotate the secret as the first step, and that rotating may be enough on its own.",
        ],
      },
    },
    {
      short: "Recap",
      title: "Recap: secrets stay where you control them",
      tag: "recap",
      body: [
        "`'use client'` put `lib/supabase.ts` in the browser bundle, and line 5 carried a **secret key** that skips **row level security**. Anyone could copy it and read or delete every table.",
        "Use the publishable key and an RLS policy in the browser, keep the secret in the server's environment, and rotate the old key first. **Fix prompt** hands the change to your agent.",
      ],
      focus: [],
      flows: [
        { edge: "e-client-db", kind: "event", count: 1, speed: 2.4 },
        { edge: "e-server-db", kind: "secure", count: 1, speed: 2.4 },
      ],
      badges: { client: "publishable", server: ".env", git: "old key: dead" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
