import type { Lesson } from "../../../../types";

/**
 * Improve 2. Continuous integration (finding f-no-ci): today a change goes straight to the live app;
 * with CI, every pull request is installed, linted, type-checked, built and tested first.
 * Facts: package.json (scripts), app/products/page.tsx (the untyped fetch), app-model.json,
 * content/FACTS.md (Concepts). GitHub billing and branch protection: see the report for sources.
 * Layout (grid units): developer at the back, the live app in the middle, shoppers
 * at the front; the CI box sits between the developer and the live app.
 */
export const lesson: Lesson = {
  id: "ci",
  chapter: "ship-safely",
  title: "Automatic Tests (CI)",
  summary: "What continuous integration runs on every pull request, what it costs, and why a green check only proves what was checked.",
  minutes: 7,
  level: "Beginner",
  findingId: "f-no-ci",
  learn: [
    "Why a change needs checks before it ships",
    "What CI runs on every pull request",
    "How a red check blocks a bad change",
    "What CI costs, and why flaky tests hurt",
    "Why CI is only as good as its checks",
  ],
  metrics: [
    { key: "checks", label: "Checks per PR", icon: "flask" },
    { key: "risk", label: "Broken change", icon: "flag" },
  ],
  nodes: [
    { id: "dev", shape: "laptop", x: 0, y: 3.2, label: "Developer", sublabel: "makes a change", icon: "user", tone: "violet" },
    { id: "ghost-ci", shape: "cube", x: 3.2, y: 3.2, label: "CI", sublabel: "automatic tests", icon: "flask", tone: "lime", status: "missing" },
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
      title: "Nothing checks a change before it ships",
      tag: "problem",
      body: [
        "ShopFast has no `.github/workflows/` folder, so nothing runs automatically when the code changes.",
        "Its `package.json` has three scripts: `dev`, `build` and `start` (`package.json:5`). No lint, no type-check, no tests.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every change is a small bet that nothing else broke. Checks turn the bet into evidence, before shoppers see the result." },
      add: ["server"],
      metrics: { checks: "none" },
    },
    {
      short: "Today",
      title: "From laptop to the live shop in one step",
      tag: "today",
      body: [
        "Today a change is merged into `main` and goes live with nothing in between. A reviewer may read it, but nobody has run it.",
        "Whatever lands on `main` is what shoppers get.",
      ],
      add: ["dev", "e-dev-server"],
      focus: ["dev", "server", "e-dev-server"],
      flows: [{ edge: "e-dev-server", kind: "event", count: 1, speed: 2.2 }],
      metrics: { risk: "reaches users" },
    },
    {
      short: "Case",
      title: "Case: product names vanish",
      tag: "case",
      body: [
        "Say a change renames `name` to `title` in the products API. The page still reads `p.name` (`app/products/page.tsx:26`), so every product shows up without a name.",
        "It reads fine in review and nothing runs it, so it goes live. The first person to notice is a shopper.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Reviewers judge the idea of a change. They can't run every page in their head, so slips like this get through." },
      add: ["client", "e-client-server"],
      focus: ["client", "server", "dev", "e-client-server", "e-dev-server"],
      flows: [
        { edge: "e-dev-server", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-client-server", dir: "back", kind: "response", count: 2, speed: 2 },
      ],
      status: { server: "critical" },
      badges: { client: "names missing", server: "broken page" },
      ticks: [0],
      deeper: {
        text: ["The page parses the response with `r.json()`, which TypeScript types as `any`. So its `Product` type (line 5) is a promise the compiler can't check against the API. A type-check passes; only a test that runs the code catches the mismatch."],
        code: [{ label: "Before · app/products/page.tsx:10", code: "  useEffect(() => {\n    fetch('/api/products').then((r) => r.json()).then(setProducts)\n  }, [])" }],
      },
    },
    {
      short: "CI",
      title: "CI: a fresh machine checks every change",
      tag: "how it works",
      body: [
        "**Continuous integration (CI)** runs the same checks automatically on every change. The change goes up as a **pull request** (a proposed change waiting to be merged), and a clean machine checks it there.",
        "If a check fails, the pull request shows a red cross and the author sees it first.",
      ],
      add: ["ghost-ci", "e-dev-ci"],
      focus: ["dev", "ghost-ci", "e-dev-ci"],
      flows: [{ edge: "e-dev-ci", kind: "event", count: 1, speed: 2.2 }],
      status: { server: "ok" },
      badges: { "ghost-ci": "every PR" },
    },
    {
      short: "5 checks",
      title: "What runs on every pull request",
      tag: "quality",
      body: [
        "1. **Install** the exact package versions. 2. **Lint**: scan for common mistakes. 3. **Type-check**: confirm the types fit. 4. **Test**: run code that checks behaviour. 5. **Build** the app as production would.",
        "Each is a command that fails loudly. Fast checks go first, so a typo fails in seconds.",
      ],
      focus: ["ghost-ci"],
      badges: { "ghost-ci": "5 checks" },
      metrics: { checks: "5" },
      ticks: [1],
      deeper: {
        text: [
          "`npm ci` installs exactly what `package-lock.json` lists, and stops if it's missing or out of date, so CI tests the versions you ship.",
          "ShopFast first needs `lint`, `typecheck` and `test` scripts in `package.json`; today it has only `dev`, `build` and `start`.",
        ],
        code: [{ label: "Example · .github/workflows/ci.yml", code: "on: pull_request\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with: { node-version: 22, cache: npm }\n      - run: npm ci\n      - run: npm run lint\n      - run: npm run typecheck\n      - run: npm test && npm run build" }],
      },
    },
    {
      short: "Required",
      title: "Make a red check block the merge",
      tag: "solution",
      body: [
        "On its own, CI only reports. **Branch protection** on `main` makes the checks **required**: GitHub won't merge a pull request until they pass.",
        "Now the only road to shoppers runs through a green check.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to add `.github/workflows/ci.yml`. Turning on branch protection is a repo setting you switch on yourself." },
      changes: ["Added `.github/workflows/ci.yml`", "Changes reach `main` only through a green pull request"],
      add: ["e-ci-server"],
      remove: ["e-dev-server"],
      focus: ["dev", "ghost-ci", "server", "e-dev-ci", "e-ci-server"],
      flows: [
        { edge: "e-dev-ci", kind: "event", count: 1, speed: 2.2 },
        { edge: "e-ci-server", kind: "secure", count: 1, speed: 2.4 },
      ],
      status: { "ghost-ci": "ok" },
      badges: { "ghost-ci": "required" },
      metrics: { risk: "stopped at PR" },
      ticks: [2],
    },
    {
      short: "Minutes",
      title: "The price: machine minutes and waiting",
      tag: "trade-off",
      body: [
        "Every run uses machine time. On GitHub, standard runners are free for public repos; private repos draw from a monthly allowance, then pay per minute.",
        "And every pull request waits for its checks. A few minutes goes unnoticed. Half an hour, and people bundle changes to wait less, which defeats the point.",
      ],
      focus: ["dev", "ghost-ci", "e-dev-ci"],
      flows: [{ edge: "e-dev-ci", kind: "event", count: 2, speed: 2.6 }],
      badges: { "ghost-ci": "costs minutes" },
      deeper: {
        text: ["Prices change, so check GitHub's billing docs for the current allowance and per-minute rate. The bigger cost is usually people: a 15-minute check run 20 times a day is five hours of waiting, every day."],
      },
    },
    {
      short: "Flaky",
      title: "Flaky tests teach people to ignore red",
      tag: "trade-off",
      body: [
        "A **flaky test** passes or fails at random, for example because it depends on timing or the network. After a few false alarms, people rerun until green and stop reading failures.",
        "Then a real failure gets rerun too. Move flaky tests to a separate suite and fix them fast.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Trust is CI's whole value. A check people expect to fail randomly protects nobody, and drags the reliable checks down with it." },
      focus: ["ghost-ci", "e-dev-ci"],
      flows: [{ edge: "e-dev-ci", kind: "event", count: 3, speed: 1.8 }],
      status: { "ghost-ci": "warning" },
      badges: { "ghost-ci": "red again?" },
      ticks: [3],
    },
    {
      short: "Insight",
      title: "CI is only as good as its checks",
      tag: "insight",
      body: [
        "A green check proves only what was checked. The renamed field passes lint, type-check and build; only a test that calls `/api/products` and reads `name` catches it.",
        "Rule of thumb: **small, frequent changes**. A 20-line pull request that fails points straight at the cause. A 2,000-line one starts a hunt.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every bug that slips through marks a missing check. Add the test that would have caught it, and CI gets stronger with each one." },
      focus: ["ghost-ci", "server", "client", "e-ci-server", "e-client-server"],
      flows: [
        { edge: "e-ci-server", kind: "secure", count: 1, speed: 2.4 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      status: { "ghost-ci": "ok" },
      badges: { "ghost-ci": "checks only" },
      ticks: [4],
      deeper: {
        text: ["This test calls the route handler directly. It needs a database with test data, which is what the staging lesson sets up."],
        code: [{ label: "Example · test/products.test.ts", code: "test('every product has a name and a price', async () => {\n  const res = await GET()\n  const products = await res.json()\n  for (const p of products) {\n    assert.ok(p.name)\n    assert.ok(p.price)\n  }\n})" }],
      },
    },
    {
      short: "Recap",
      title: "Recap: check every change, then ship",
      tag: "recap",
      body: [
        "Without CI, a broken change goes straight to shoppers. With it, every pull request is installed, linted, type-checked, tested and built, and branch protection makes red block the merge.",
        "It costs minutes and waiting, and flaky tests erode trust. Keep changes small, and add a check for every bug that gets through.",
      ],
      focus: [],
      flows: [
        { edge: "e-dev-ci", kind: "event", count: 1, speed: 2.4 },
        { edge: "e-ci-server", kind: "secure", count: 1, speed: 2.4 },
        { edge: "e-client-server", kind: "request", count: 2, speed: 2.2 },
      ],
      badges: { "ghost-ci": "green" },
      metrics: { risk: "stopped at PR" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
