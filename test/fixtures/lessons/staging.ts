import type { Lesson } from "../../../src/types";

/**
 * Improve 3. Staging (finding f-no-staging): today every experiment happens on the live app and its
 * real data; a preview deploy per pull request, with its own test database, is where changes land first.
 * Facts: lib/db.ts, lib/supabase.ts, app/products/page.tsx, app-model.json, content/FACTS.md (Concepts).
 * Layout (grid units): shoppers → live app → database along the front row; the developer at the
 * back, the staging box between them and the live app, its test database beside it.
 */
export const lesson: Lesson = {
  id: "staging",
  chapter: "ship-safely",
  title: "Staging",
  summary: "Why every change should land on a private copy of the app with its own test data first, and why fast rollback matters just as much.",
  minutes: 7,
  level: "Beginner",
  findingId: "f-no-staging",
  learn: [
    "Why trying changes on the live app is risky",
    "How preview deploys and a test database work",
    "Why staging that drifts from production misleads",
    "Keeping live keys and real data out of staging",
    "Why fast rollback matters as much as staging",
  ],
  metrics: [
    { key: "where", label: "Changes tried on", icon: "flask" },
    { key: "data", label: "Data at risk", icon: "database" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 0, y: 0, label: "Shoppers", sublabel: "real users", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "live shop", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 6.4, y: 0, size: 1.1, label: "Postgres", sublabel: "real data", icon: "database", tone: "violet" },
    { id: "ghost-staging", shape: "cube", x: 3.2, y: 3.2, label: "Staging", sublabel: "private copy", icon: "layers", tone: "amber", status: "missing" },
    { id: "test-db", shape: "cylinder", x: 6.4, y: 3.2, size: 0.85, label: "Test DB", sublabel: "seed data", icon: "database", tone: "amber" },
    { id: "dev", shape: "laptop", x: 3.2, y: 6.4, label: "Developer", sublabel: "tries a change", icon: "user", tone: "violet" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "shop" },
    { id: "e-server-db", from: "server", to: "db", label: "products, prices" },
    { id: "e-dev-server", from: "dev", to: "server", label: "try it live", style: "dashed", oneWay: true },
    { id: "e-dev-staging", from: "dev", to: "ghost-staging", label: "preview deploy", oneWay: true },
    { id: "e-staging-testdb", from: "ghost-staging", to: "test-db", label: "test data only" },
    { id: "e-staging-server", from: "ghost-staging", to: "server", label: "promote when ready", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Every experiment happens live",
      tag: "problem",
      body: [
        "ShopFast runs in exactly one place: the live shop. There is no **staging environment**, so the first time a change runs on a real deploy, it runs in front of shoppers.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Some problems only appear on a real deploy: the build, the settings, the database. You want a place where they can appear without anyone watching." },
      add: ["server"],
      metrics: { where: "live app" },
    },
    {
      short: "Shoppers",
      title: "Real shoppers are on it",
      tag: "today",
      body: [
        "Shoppers browse products and check out on this same app, all day. Whatever is deployed is what they get.",
      ],
      add: ["client", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 2, speed: 2.2 }],
    },
    {
      short: "Real data",
      title: "And so is the only database",
      tag: "today",
      body: [
        "Products and prices live in **Supabase Postgres**. `lib/db.ts:4` connects using `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`. There is one database and no separate copy for testing.",
      ],
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 2, speed: 2 }],
      metrics: { data: "real" },
    },
    {
      short: "Case",
      title: "Case: a migration meets real data",
      tag: "case",
      body: [
        "A **migration** is SQL that changes the database's structure. Say one adds a cents column but, by a slip, multiplies the existing `amount` instead. Run straight on production, every price is now 100 times too high.",
        "Code can be redeployed in a minute. Damaged data can't.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "A $20 item now shows $2,000 to every shopper, and the old prices are gone unless there is a backup to restore." },
      add: ["dev", "e-dev-server"],
      focus: ["dev", "server", "db", "e-dev-server", "e-server-db"],
      flows: [
        { edge: "e-dev-server", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-server-db", kind: "request", count: 2, speed: 1.8 },
      ],
      status: { server: "warning", db: "critical" },
      badges: { db: "prices × 100" },
      ticks: [0],
      deeper: {
        text: ["On a preview with its own database, the same slip shows up as a silly price on a private URL. You fix the SQL and run it again on fresh test data. Nobody outside the team ever sees it."],
        code: [{ label: "Example · a migration with a slip", code: "alter table prices add column amount_cents integer;\nupdate prices set amount = amount * 100;  -- meant amount_cents" }],
      },
    },
    {
      short: "Preview",
      title: "A preview deploy for every pull request",
      tag: "how it works",
      body: [
        "A **preview deployment** is a private copy of the app built from one pull request, with its own URL. Hosts such as Vercel create one automatically for each pull request.",
        "Same code, same build as production. You click through the change before anyone merges it.",
      ],
      add: ["ghost-staging", "e-dev-staging"],
      focus: ["dev", "ghost-staging", "e-dev-staging"],
      flows: [{ edge: "e-dev-staging", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "ok", db: "ok" },
      badges: { "ghost-staging": "preview URL" },
      metrics: { where: "preview URL" },
    },
    {
      short: "Test data",
      title: "Its own database, with test data",
      tag: "how it works",
      body: [
        "A preview that talks to the real database is just production at another URL. Give it its own **test database**, filled with **seed data**: made-up products and prices.",
        "Supabase **branching** creates a separate database per pull request, starting empty, so the migration runs there first.",
      ],
      add: ["test-db", "e-staging-testdb"],
      focus: ["ghost-staging", "test-db", "e-staging-testdb"],
      flows: [{ edge: "e-staging-testdb", kind: "request", count: 2, speed: 2 }],
      badges: { "test-db": "fake prices" },
      metrics: { data: "test copy" },
      ticks: [1],
      deeper: {
        text: ["Each environment gets its own variables. On a host such as Vercel, set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` once for Preview and once for Production. The same line of code then reaches a different database depending on where it runs."],
        code: [{ label: "Before · lib/db.ts:4", code: "export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!)" }],
      },
    },
    {
      short: "Promote",
      title: "Promote only what worked on staging",
      tag: "solution",
      body: [
        "Now a change lands on its preview first. Once it works there, it is merged and goes to production. Experiments stay inside the team.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The card beside the lesson has a **Fix prompt** that gives your agent the steps: preview deploys per pull request, each with its own test database." },
      changes: ["Every pull request gets a private preview", "The live app only gets changes that worked on staging"],
      add: ["e-staging-server"],
      remove: ["e-dev-server"],
      focus: ["dev", "ghost-staging", "server", "e-dev-staging", "e-staging-server"],
      flows: [
        { edge: "e-dev-staging", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-staging-server", kind: "secure", count: 1, speed: 2.4 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      status: { "ghost-staging": "ok" },
      metrics: { where: "staging first" },
    },
    {
      short: "Drift",
      title: "The price: cost, and staging that drifts",
      tag: "trade-off",
      body: [
        "Every preview is another running app and database: more cost, more to clean up.",
        "Worse is **drift**: staging that no longer matches production. A different Postgres version, a missing variable, ten fake products instead of thousands. Green on staging, broken live.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Keep them alike: the same kind and version of database, the same settings. Only the data and the keys should differ." },
      focus: ["ghost-staging", "test-db", "server", "db"],
      flows: [{ edge: "e-staging-testdb", kind: "request", count: 1, speed: 2.4 }],
      status: { "ghost-staging": "warning" },
      badges: { "ghost-staging": "drifted?", "test-db": "10 products" },
      ticks: [2],
    },
    {
      short: "Keys",
      title: "Live keys must stay out of staging",
      tag: "security",
      body: [
        "Staging needs its own keys and never real customer data. ShopFast has a catch: `lib/supabase.ts` writes the live project's URL and key into the code itself.",
        "So even on a preview, the browser code would write to the real database (`app/products/page.tsx:15`). Moving them into per-environment variables makes a preview truly separate.",
      ],
      focus: ["ghost-staging", "db", "test-db"],
      status: { "ghost-staging": "warning", db: "warning" },
      badges: { db: "previews too", "ghost-staging": "live URL!" },
      metrics: { data: "real (via code)" },
      ticks: [3],
      deeper: {
        text: ["The exposed-key lesson moves this key to the server for security. The same fix serves staging: once the URL and key come from environment variables, each environment points at its own project."],
        code: [{ label: "Before · lib/supabase.ts:3", code: "const URL = 'https://shopfast.supabase.co'\n\nconst supabase = createClient(URL, 'sb_secret_9f2c...')" }],
      },
    },
    {
      short: "Rollback",
      title: "Staging catches a lot; rollback the rest",
      tag: "insight",
      body: [
        "Tests check code. Staging checks the whole deploy: build, settings, migration, the page in a real browser. But some bugs only appear under real traffic.",
        "So make going back fast too. **Blue-green** keeps the old version running beside the new one, so switching back takes seconds.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Plan the undo before the deploy. Code rolls back in seconds; data doesn't, which is why migrations get the most rehearsal on staging." },
      focus: ["ghost-staging", "server", "e-staging-server"],
      flows: [{ edge: "e-staging-server", kind: "secure", count: 1, speed: 2.2 }],
      status: { "ghost-staging": "ok", db: "ok" },
      badges: { server: "old + new" },
      metrics: { data: "test copy" },
      ticks: [4],
      deeper: {
        text: ["On Vercel, **Instant Rollback** points the production domain back at a previous build, which is blue-green in practice: the old version is still there. It does not undo database changes, so a bad migration still needs its own fix."],
      },
    },
    {
      short: "Recap",
      title: "Recap: rehearse, then go live",
      tag: "recap",
      body: [
        "Without staging, every experiment runs on the live app and its only database. With it, each pull request gets a preview and its own test database, and only what works there is promoted.",
        "Keep staging close to production, keep live keys out of it, and keep a fast way back.",
      ],
      focus: [],
      flows: [
        { edge: "e-dev-staging", kind: "event", count: 1, speed: 2.4 },
        { edge: "e-staging-server", kind: "secure", count: 1, speed: 2.4 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      badges: { "ghost-staging": "staging first" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
