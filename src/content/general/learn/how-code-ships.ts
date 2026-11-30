import type { Lesson } from "../../../types";

/**
 * Example lesson 3. How a code change reaches the live shop, one stage per
 * step: the developer, the code host, the tests, the container, the server,
 * the monitor, and the loop back when something breaks.
 * Layout (grid units): a U-shape. The top row runs developer → code host →
 * tests; the bottom row comes back: container → server → monitor.
 */
export const lesson: Lesson = {
  id: "how-code-ships",
  chapter: "shipping",
  title: "How Code Ships",
  summary: "Follow one code change from a developer's laptop to the live shop, and see how problems find their way back.",
  minutes: 4,
  level: "Inside",
  learn: [
    "Where code is kept and reviewed",
    "Why every change runs the tests first",
    "What a container is and why we ship one",
    "How problems on the live server get noticed",
  ],
  metrics: [
    { key: "code", label: "Code", icon: "branch" },
    { key: "tests", label: "Tests", icon: "flask" },
    { key: "live", label: "Live", icon: "rocket" },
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
        "Readers are buying books right now. A developer wants to fix a bug without breaking checkout for anyone.",
        "Each step adds one stage the change passes through on its way to the live shop.",
      ],
      add: ["dev"],
    },
    {
      short: "Code host",
      title: "The change goes to the code host",
      tag: "how it works",
      body: [
        "The developer **pushes** the change to the **code host**, which keeps every version of the code and lets a teammate review it.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Because every version is kept, a bad change can be undone in minutes." },
      add: ["repo", "dev-repo"],
      focus: ["dev", "repo", "dev-repo"],
      flows: [{ edge: "dev-repo", kind: "event", count: 1, speed: 2.4 }],
      metrics: { code: "reviewed" },
      ticks: [0],
    },
    {
      short: "Tests",
      title: "The tests run on every change",
      tag: "quality",
      body: [
        "Before anything ships, the **tests** run automatically: hundreds of small checks that the shop still works.",
        "If one fails, the change stops here.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Machines check every change the same way, every time. People review the idea; tests catch the slips." },
      add: ["tests", "repo-tests"],
      focus: ["repo", "tests", "repo-tests"],
      flows: [{ edge: "repo-tests", kind: "request", count: 2 }],
      badges: { tests: "all pass" },
      metrics: { tests: "passing" },
      ticks: [1],
    },
    {
      short: "Container",
      title: "The app is packed into a container",
      tag: "how it works",
      body: [
        "Passing code is packed into a **container**: the app plus everything it needs to run, sealed in one box.",
        "The same box runs on a laptop and on the server, so there are no surprises.",
      ],
      add: ["image", "tests-image"],
      focus: ["tests", "image", "tests-image"],
      flows: [{ edge: "tests-image", kind: "event", count: 1, speed: 2.2 }],
      ticks: [2],
    },
    {
      short: "Server",
      title: "The container goes live",
      tag: "how it works",
      body: [
        "The container is **deployed** to the **server**, where the live shop runs. Readers get the fix on their next click.",
      ],
      add: ["server", "image-server"],
      focus: ["image", "server", "image-server"],
      flows: [{ edge: "image-server", kind: "event", count: 1, speed: 2.4 }],
      metrics: { live: "updated" },
      ticks: [2],
    },
    {
      short: "Monitor",
      title: "The monitor watches the live shop",
      tag: "quality",
      body: [
        "The server sends its **logs** and errors to a **monitor**, a dashboard that shows how the shop is doing right now.",
      ],
      add: ["monitor", "server-monitor"],
      focus: ["server", "monitor", "server-monitor"],
      flows: [{ edge: "server-monitor", kind: "event", count: 2, speed: 2 }],
      ticks: [3],
    },
    {
      short: "Alert",
      title: "Problems come back to the developer",
      tag: "quality",
      body: [
        "If errors jump, the monitor **alerts** the developer, and the loop starts again with a new fix.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "An alert nobody reads is no alert. Send it where the team already looks." },
      add: ["monitor-dev"],
      focus: ["monitor", "dev", "monitor-dev"],
      flows: [{ edge: "monitor-dev", kind: "event", count: 1, speed: 2.6 }],
      badges: { monitor: "errors up" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "The whole loop",
      tag: "overview",
      body: [
        "**Push** to the code host, run the **tests**, pack a **container**, **deploy** it, **watch** it, and loop back when something breaks.",
      ],
      flows: [
        { edge: "dev-repo", kind: "event", count: 1 },
        { edge: "repo-tests", kind: "request", count: 1 },
        { edge: "tests-image", kind: "event", count: 1 },
        { edge: "image-server", kind: "event", count: 1 },
        { edge: "server-monitor", kind: "event", count: 1 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
