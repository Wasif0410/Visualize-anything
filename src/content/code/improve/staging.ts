import type { Lesson } from "../../../types";

/**
 * Improve 3. Staging: today every experiment happens on the live app and its real
 * data; a staging environment is a private copy to try changes on first.
 * Layout (grid units): shoppers → live app → database along the front row; the
 * developer at the back, with the staging box between them and the live app.
 */
export const lesson: Lesson = {
  id: "staging",
  chapter: "ship-safely",
  title: "Staging",
  summary: "Why changes need a private copy of the app to land on first, before real shoppers and real data see them.",
  minutes: 4,
  level: "Overview",
  findingId: "f-no-staging",
  learn: [
    "Why trying changes on the live app is risky",
    "What a staging environment is",
    "Why staging gets its own test data",
    "How a change moves from staging to live",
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
    { id: "dev", shape: "laptop", x: 3.2, y: 6.4, label: "Developer", sublabel: "tries a change", icon: "user", tone: "violet" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "shop" },
    { id: "e-server-db", from: "server", to: "db", label: "products, prices" },
    { id: "e-dev-server", from: "dev", to: "server", label: "try it live", style: "dashed", oneWay: true },
    { id: "e-dev-staging", from: "dev", to: "ghost-staging", label: "preview deploy", oneWay: true },
    { id: "e-staging-server", from: "ghost-staging", to: "server", label: "promote when ready", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Every experiment happens live",
      tag: "problem",
      body: [
        "ShopFast has one place the app runs: the live shop. There is no **staging environment**, so there is nowhere else to try a change.",
      ],
      add: ["server"],
      metrics: { where: "live app" },
    },
    {
      short: "Shoppers",
      title: "Real shoppers are on it",
      tag: "today",
      body: [
        "Shoppers browse products and check out on this same app, all day.",
      ],
      add: ["client", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 2, speed: 2.2 }],
    },
    {
      short: "Real data",
      title: "And so is the real data",
      tag: "today",
      body: [
        "Products and prices live in **Supabase Postgres**. The live app uses this one database: there is no separate copy for testing.",
      ],
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 2, speed: 2 }],
      metrics: { data: "real" },
    },
    {
      short: "Risk",
      title: "Trying a change means trying it on users",
      tag: "problem",
      body: [
        "To see a change working, a developer has to ship it to the live app. If it misbehaves, shoppers find out first, and real data takes the hit.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Some bugs only show up with a real deploy: settings, environment variables, the build. Those need a real place to land." },
      add: ["dev", "e-dev-server"],
      focus: ["dev", "server", "db", "e-dev-server"],
      flows: [{ edge: "e-dev-server", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "warning", db: "warning" },
      badges: { server: "untested" },
      ticks: [0],
    },
    {
      short: "Staging",
      title: "Principle: a private copy of the app",
      tag: "how it works",
      body: [
        "A **staging environment** is a private copy of your app where you try changes before real users see them.",
        "Same code, same build, same settings. Only the team can reach it.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Rehearse on a copy. If something breaks on staging, nobody outside the team notices." },
      add: ["ghost-staging", "e-dev-staging"],
      focus: ["dev", "ghost-staging", "e-dev-staging"],
      flows: [{ edge: "e-dev-staging", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "ok", db: "ok" },
      ticks: [1],
    },
    {
      short: "Test data",
      title: "Its own URL, its own test database",
      tag: "quality",
      body: [
        "A common setup deploys **every pull request to a preview URL** with its **own test database**. You click through the change; real products and prices are never touched.",
      ],
      focus: ["ghost-staging"],
      badges: { "ghost-staging": "preview URL" },
      metrics: { data: "test copy" },
      ticks: [2],
    },
    {
      short: "Promote",
      title: "The staging box becomes real",
      tag: "solution",
      body: [
        "With staging in place, a change lands on the preview first. Once it looks right there, it is promoted to the live app.",
        "There's no map preview for this one. **Fix prompt** on the card beside the lesson gives your agent the steps.",
      ],
      changes: ["Every pull request gets a private preview", "The live app only gets changes that worked on staging"],
      add: ["e-staging-server"],
      remove: ["e-dev-server"],
      flows: [
        { edge: "e-dev-staging", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-staging-server", kind: "secure", count: 1, speed: 2.4 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      status: { "ghost-staging": "ok" },
      metrics: { where: "staging first" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: rehearse, then go live",
      tag: "overview",
      body: [
        "Without staging, every experiment happens on the live app. With it, changes land on a private copy with test data first, then get promoted.",
      ],
      focus: [],
      flows: [{ edge: "e-dev-staging", kind: "event", count: 1, speed: 2.4 }],
      ticks: [0, 1, 2, 3],
    },
  ],
};
