import type { Lesson } from "../../../../types";

/**
 * Example lesson 3. How a code change reaches the live shop: the code host, continuous
 * integration, the container image, the deploy, the monitor (golden signals) and the alert,
 * then a change that passes every test and still breaks checkout, the safeguards
 * (blue-green, staging), what they cost, and why small frequent changes are safer.
 * Facts: content/FACTS.md (Shipping) and its Concepts section.
 * Layout (grid units): a U-shape. The top row runs developer → code host →
 * tests; the bottom row comes back: container → server → monitor.
 */
export const lesson: Lesson = {
  id: "how-code-ships",
  chapter: "shipping",
  title: "How Code Ships",
  summary: "Follow one change from a laptop to the live shop, see one slip past every test, and learn how teams undo it fast.",
  minutes: 7,
  level: "Intermediate",
  learn: [
    "Why every change runs the tests first",
    "What a container image is, and why one image ships everywhere",
    "How problems on the live shop get noticed",
    "Why a change can pass every test and still break, and how to undo it",
    "Why small, frequent changes are safer than big ones",
  ],
  metrics: [
    { key: "code", label: "Code", icon: "branch" },
    { key: "tests", label: "Tests", icon: "flask" },
    { key: "live", label: "Live", icon: "rocket" },
    { key: "errors", label: "Errors", icon: "bell" },
  ],
  nodes: [
    { id: "dev", shape: "laptop", x: 0, y: 0, label: "Developer", sublabel: "makes a change", icon: "user", tone: "violet" },
    { id: "repo", shape: "card", x: 3.2, y: 0, label: "Code host", sublabel: "history, reviews", icon: "branch", tone: "teal" },
    { id: "tests", shape: "cube", x: 6.4, y: 0, label: "Tests", sublabel: "automatic", icon: "flask", tone: "green" },
    { id: "image", shape: "cube", x: 6.4, y: 3.2, label: "Container", sublabel: "the packaged app", icon: "box", tone: "blue" },
    { id: "server", shape: "cube", x: 3.2, y: 3.2, size: 1.15, label: "Server", sublabel: "the live shop", icon: "server", tone: "blue" },
    { id: "monitor", shape: "cube", x: 0, y: 3.2, label: "Monitor", sublabel: "logs, errors", icon: "chart", tone: "amber" },
  ],
  edges: [
    { id: "dev-repo", from: "dev", to: "repo", label: "push", oneWay: true },
    { id: "repo-tests", from: "repo", to: "tests", label: "run the tests", oneWay: true },
    { id: "tests-image", from: "tests", to: "image", label: "build", oneWay: true },
    { id: "image-server", from: "image", to: "server", label: "deploy", oneWay: true },
    { id: "server-monitor", from: "server", to: "monitor", label: "logs", oneWay: true },
    { id: "monitor-dev", from: "monitor", to: "dev", label: "alert", style: "dashed", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Changing a live shop safely",
      tag: "problem",
      body: [
        "Readers are buying books right now. A developer has fixed a bug and wants it live, without breaking checkout for anyone.",
        "Every change is a small risk. This lesson follows one change through the stages that catch problems early, and the one that catches them late.",
      ],
      callout: { kind: "key", title: "Key idea", text: "A good pipeline doesn't make changes risk-free. It makes each one small, checked and easy to undo." },
      add: ["dev"],
    },
    {
      short: "Code host",
      title: "The change goes to the code host",
      tag: "how it works",
      body: [
        "The developer **pushes** the change to the **code host**, which keeps every version of the code. A teammate can review the change before it goes further.",
        "Because every version is kept, any change can be compared, traced back to its author, and undone.",
      ],
      add: ["repo", "dev-repo"],
      focus: ["dev", "repo", "dev-repo"],
      flows: [{ edge: "dev-repo", kind: "event", count: 1, speed: 2.4 }],
      metrics: { code: "pushed" },
    },
    {
      short: "Tests",
      title: "The tests run on every change",
      tag: "quality",
      body: [
        "Every change runs the automated **tests** before it is built and deployed. This is **continuous integration**: build and test on every change, so a problem shows up while the change is still small.",
        "If a test fails, the change stops here and never reaches readers.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Machines check every change the same way, every time. People review the idea; tests catch the slips." },
      add: ["tests", "repo-tests"],
      focus: ["repo", "tests", "repo-tests"],
      flows: [{ edge: "repo-tests", kind: "request", count: 2 }],
      badges: { tests: "all pass" },
      metrics: { tests: "passing" },
      ticks: [0],
      deeper: {
        text: [
          "The pipeline is a config file kept in the code itself, so the checks are versioned with the code they check. A failing step marks the change as failed, and the steps after it don't run.",
        ],
        code: [{ label: "Example config (GitHub Actions)", code: "on: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm ci\n      - run: npm test" }],
      },
    },
    {
      short: "Container",
      title: "The app is packed into a container",
      tag: "how it works",
      body: [
        "Passing code is built into a **container image**: the app plus everything it needs to run, sealed in one package.",
        "The same image runs the same way on a laptop, in testing and on the live server, so \"it worked on my machine\" surprises become much rarer.",
      ],
      add: ["image", "tests-image"],
      focus: ["tests", "image", "tests-image"],
      flows: [{ edge: "tests-image", kind: "event", count: 1, speed: 2.2 }],
      ticks: [1],
      deeper: {
        text: [
          "The image is built once, and that exact image is deployed. Settings that differ between places, such as keys and addresses, are not baked in. They're passed in as **environment variables** when the container starts.",
        ],
        code: [{ label: "Example Dockerfile", code: "FROM node:24-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nCMD [\"node\", \"server.js\"]" }],
      },
    },
    {
      short: "Deploy",
      title: "The container goes live",
      tag: "how it works",
      body: [
        "The image is **deployed** to the **server**, where the live shop runs. Readers get the fix on their next request.",
        "It's the exact image built from the tested code. Nothing is rebuilt along the way, so what was checked is what runs.",
      ],
      add: ["server", "image-server"],
      focus: ["image", "server", "image-server"],
      flows: [{ edge: "image-server", kind: "event", count: 1, speed: 2.4 }],
      metrics: { live: "updated" },
      ticks: [1],
    },
    {
      short: "Monitor",
      title: "The monitor watches the live shop",
      tag: "quality",
      body: [
        "The server sends its **logs** and errors to a **monitor**. A common way to read it is the four **golden signals**: latency (how slow), traffic (how busy), errors (how often requests fail) and saturation (how full).",
      ],
      callout: { kind: "good", title: "Good to know", text: "Each signal answers a different question. Fast pages with a rising error rate is still a bad day for readers." },
      add: ["monitor", "server-monitor"],
      focus: ["server", "monitor", "server-monitor"],
      flows: [{ edge: "server-monitor", kind: "event", count: 2, speed: 2 }],
      metrics: { errors: "normal" },
      ticks: [2],
    },
    {
      short: "Alert",
      title: "Problems come back as alerts",
      tag: "quality",
      body: [
        "When something readers feel goes wrong, the monitor **alerts** the team, and the loop starts again with a fix.",
        "Alerts work best on **symptoms** readers feel, like failed checkouts, rather than on every internal cause. When alerts fire too often, people start to skim or ignore them.",
      ],
      add: ["monitor-dev"],
      focus: ["monitor", "dev", "monitor-dev"],
      flows: [{ edge: "monitor-dev", kind: "event", count: 1, speed: 2.6 }],
      ticks: [2],
    },
    {
      short: "Case",
      title: "Case: every test passes, checkout breaks",
      tag: "case",
      body: [
        "The change reads a new setting. The tests supply their own value, so they pass. Nobody adds the setting to the live server, so after the deploy every checkout fails.",
        "The monitor spots the errors and alerts the team. But a code fix has to travel the whole loop again, and until it does, nobody can pay.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Tests check what someone thought to test, in the place they ran. Settings that differ between places are a classic gap." },
      focus: ["server", "monitor", "dev", "server-monitor", "monitor-dev"],
      flows: [
        { edge: "server-monitor", kind: "event", count: 3, speed: 1.6 },
        { edge: "monitor-dev", kind: "event", count: 1, speed: 2 },
      ],
      badges: { server: "setting missing", monitor: "errors up", tests: "all pass" },
      status: { server: "critical" },
      metrics: { live: "broken", errors: "high" },
      ticks: [3],
    },
    {
      short: "Fix",
      title: "Fix: switch back fast, rehearse first",
      tag: "solution",
      body: [
        "With **blue-green deployment**, the old version keeps running beside the new one. Traffic moves to the new one; if it breaks, traffic moves straight back, with nothing rebuilt.",
        "A **staging** copy, an extra deploy set up like the live shop, catches this kind of gap before readers do: deploy there first, then promote the same image.",
      ],
      changes: ["Undo becomes a switch, not a rebuild", "Each image is tried on staging before going live"],
      focus: ["image", "server", "image-server", "monitor"],
      flows: [{ edge: "image-server", kind: "event", count: 1, speed: 2.2 }],
      badges: { server: "switched back" },
      status: { server: "ok" },
      metrics: { live: "old version", errors: "normal" },
      ticks: [3],
      deeper: {
        text: [
          "Blue and green are two copies of the live setup. One serves readers; the new image goes to the other and is checked there. A router then points traffic at it. Undo means pointing the router back, so recovery takes a switch, not a pipeline run.",
        ],
        code: [{ label: "Example (illustrative)", code: "router -> green (new image)   serving readers\n          blue  (old image)   still running\n\non errors: router -> blue     # undo, nothing rebuilt" }],
      },
    },
    {
      short: "The price",
      title: "The price: time, and two of everything",
      tag: "trade-off",
      body: [
        "Every stage adds waiting. A one-line fix still runs every test and every build before it reaches readers. That is the cost of checking every change the same way.",
        "Blue-green means running two copies, and both must work with the same database. A change to the database's structure has to suit the old and the new version at once.",
      ],
      callout: { kind: "good", title: "Good to know", text: "That is why database changes are often shipped separately from the code, in steps that both versions can live with." },
      focus: ["repo", "tests", "image", "server", "repo-tests", "tests-image", "image-server"],
      badges: { tests: "adds time", server: "2 copies" },
    },
    {
      short: "Small",
      title: "Small changes, shipped often, are safer",
      tag: "insight",
      body: [
        "After a bad deploy, the instinct is to ship less often, in bigger batches, to be careful. That tends to backfire: a big release has more that can break, and it's harder to tell which change did it.",
        "Continuous integration bets the other way: many small changes, each tested and easy to undo. Rule of thumb: make undo fast before you make shipping fast.",
      ],
      callout: { kind: "key", title: "Key idea", text: "The size of a change is the risk you control. Smaller changes mean smaller failures and quicker answers to \"what broke?\"" },
      focus: ["dev", "repo", "tests", "dev-repo", "repo-tests"],
      flows: [
        { edge: "dev-repo", kind: "event", count: 3, speed: 1.6 },
        { edge: "repo-tests", kind: "request", count: 3, speed: 1.6 },
      ],
      badges: { dev: "small change" },
      metrics: { live: "updated" },
      ticks: [4],
    },
    {
      short: "Recap",
      title: "Recap: the whole loop",
      tag: "recap",
      body: [
        "A change is **pushed** to the code host, **tested** automatically, built once into a **container image** and **deployed**. The **monitor** watches the golden signals and **alerts** the team.",
        "Tests miss what nobody tested, like a missing setting, so fast undo (**blue-green**) and a **staging** copy back them up. Small, frequent changes keep each failure small.",
      ],
      focus: [],
      flows: [
        { edge: "dev-repo", kind: "event", count: 1 },
        { edge: "repo-tests", kind: "request", count: 1 },
        { edge: "tests-image", kind: "event", count: 1 },
        { edge: "image-server", kind: "event", count: 1 },
        { edge: "server-monitor", kind: "event", count: 1 },
      ],
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
