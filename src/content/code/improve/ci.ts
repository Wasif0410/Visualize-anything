import type { Lesson } from "../../../types";

/**
 * Improve 2. Continuous integration: today a change goes straight to the live app;
 * with CI, a robot installs, lints, type-checks and builds every pull request first.
 * Layout (grid units): developer at the back, the live app in the middle, shoppers
 * at the front; the CI box sits between the developer and the live app.
 */
export const lesson: Lesson = {
  id: "ci",
  chapter: "ship-safely",
  title: "Automatic Tests (CI)",
  summary: "Why every change should pass automatic checks before it reaches shoppers, and what a CI workflow adds to ShopFast.",
  minutes: 4,
  level: "Overview",
  findingId: "f-no-ci",
  learn: [
    "Why changes need a check before going live",
    "What CI runs on every pull request",
    "How a failing check stops a bad change",
    "What the CI fix adds to the repo",
  ],
  metrics: [
    { key: "checks", label: "Checks per PR", icon: "flask" },
    { key: "risk", label: "Broken change", icon: "flag" },
  ],
  nodes: [
    { id: "dev", shape: "laptop", x: 0, y: 3.2, label: "Developer", sublabel: "makes a change", icon: "user", tone: "violet" },
    { id: "ghost-ci", shape: "cube", x: 3.2, y: 3.2, label: "Automatic tests", sublabel: "CI", icon: "flask", tone: "lime", status: "missing" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "live shop", icon: "server", tone: "blue" },
    { id: "client", shape: "laptop", x: 6.4, y: 0, label: "Shoppers", sublabel: "real users", icon: "user", tone: "blue" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "shop" },
    { id: "e-dev-server", from: "dev", to: "server", label: "merge and ship", style: "dashed", oneWay: true },
    { id: "e-dev-ci", from: "dev", to: "ghost-ci", label: "pull request", oneWay: true },
    { id: "e-ci-server", from: "ghost-ci", to: "server", label: "only if green", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Nothing checks a change",
      tag: "problem",
      body: [
        "ShopFast has no `.github/workflows/` folder: no automatic checks run when the code changes.",
      ],
      add: ["server"],
      metrics: { checks: "none" },
    },
    {
      short: "Shoppers",
      title: "Real shoppers use the live app",
      tag: "today",
      body: [
        "Every product page and every checkout runs on this one live app. Whatever is merged is what shoppers get.",
      ],
      add: ["client", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 2, speed: 2.2 }],
    },
    {
      short: "Straight in",
      title: "A change goes straight to users",
      tag: "problem",
      body: [
        "Today a developer's change goes from their laptop to the live app with no check in between.",
        "One typo that breaks the build reaches every shopper at once.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "People reviewing code catch ideas, not every slip. A missing bracket can look fine in review." },
      add: ["dev", "e-dev-server"],
      focus: ["dev", "server", "e-dev-server"],
      flows: [{ edge: "e-dev-server", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "critical" },
      badges: { server: "broken build" },
      metrics: { risk: "reaches users" },
      ticks: [0],
    },
    {
      short: "CI",
      title: "Principle: a robot checks every change",
      tag: "how it works",
      body: [
        "**CI (continuous integration)** runs checks automatically every time code changes, before the change is merged.",
        "The change goes to a **pull request** first, and the checks run there.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Machines check every change the same way, every time. People review the idea; CI catches the slips." },
      add: ["ghost-ci", "e-dev-ci"],
      focus: ["dev", "ghost-ci", "e-dev-ci"],
      flows: [{ edge: "e-dev-ci", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "ok" },
    },
    {
      short: "4 checks",
      title: "Install, lint, type-check, build",
      tag: "quality",
      body: [
        "The workflow **installs** the packages, **lints** the code for common mistakes, **type-checks** it, and **builds** the app to prove it still compiles.",
      ],
      focus: ["ghost-ci"],
      badges: { "ghost-ci": "4 checks" },
      metrics: { checks: "4" },
      ticks: [1],
    },
    {
      short: "Red stops",
      title: "A red check stops the merge",
      tag: "quality",
      body: [
        "If any check fails, the pull request turns red and the change waits. Only a green change moves on to the live app.",
      ],
      callout: { kind: "good", title: "Good to know", text: "The developer sees the failure on their own change, before any shopper does." },
      add: ["e-ci-server"],
      focus: ["ghost-ci", "server", "e-ci-server"],
      flows: [{ edge: "e-ci-server", kind: "secure", count: 1, speed: 2.4 }],
      metrics: { risk: "stopped at PR" },
      ticks: [2],
    },
    {
      short: "Fixed",
      title: "The CI box becomes real",
      tag: "solution",
      body: [
        "Apply the fix and Blueprint opens a pull request that adds `.github/workflows/ci.yml`. From then on, every pull request runs the four checks.",
      ],
      changes: ["Added `.github/workflows/ci.yml`", "Changes reach the live app only through a green pull request"],
      remove: ["e-dev-server"],
      flows: [
        { edge: "e-dev-ci", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-ci-server", kind: "secure", count: 1, speed: 2.2 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      status: { "ghost-ci": "ok" },
      badges: { "ghost-ci": "green" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: check before you ship",
      tag: "overview",
      body: [
        "Without CI, a broken change goes straight to shoppers. With CI, a robot installs, lints, type-checks and builds every pull request, and red stops it.",
      ],
      focus: [],
      flows: [{ edge: "e-dev-ci", kind: "event", count: 1, speed: 2.4 }],
      ticks: [0, 1, 2, 3],
    },
  ],
};
