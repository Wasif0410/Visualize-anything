import type { Lesson } from "../../../types";

/**
 * Improve 4. Error monitoring: today the team hears about a failure when a customer
 * complains; with monitoring, crashes are recorded and an alert goes out first.
 * Layout (grid units): shoppers → live app → Stripe along the front row; the
 * developer behind the shoppers, the monitoring box behind the app.
 */
export const lesson: Lesson = {
  id: "monitoring",
  chapter: "operate",
  title: "Error Monitoring",
  summary: "Why you should hear about a crash before your customers tell you, and what error monitoring adds to ShopFast.",
  minutes: 4,
  level: "Overview",
  findingId: "f-no-monitoring",
  learn: [
    "How failures are noticed today",
    "What error monitoring records",
    "Why an alert beats a complaint",
    "Where monitoring sits on your map",
  ],
  metrics: [
    { key: "who", label: "Who notices", icon: "eye" },
    { key: "record", label: "Error record", icon: "doc" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 0, y: 0, label: "Shoppers", sublabel: "real users", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "live shop", icon: "server", tone: "blue" },
    { id: "stripe", shape: "card", x: 6.4, y: 0, label: "Stripe", sublabel: "payments", icon: "money", tone: "teal" },
    { id: "dev", shape: "laptop", x: 0, y: 3.2, label: "Developer", sublabel: "the team", icon: "user", tone: "violet" },
    { id: "ghost-monitoring", shape: "cube", x: 3.2, y: 3.2, label: "Error monitoring", sublabel: "crashes, slow requests", icon: "chart", tone: "slate", status: "missing" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "POST /api/checkout" },
    { id: "e-server-stripe", from: "server", to: "stripe", label: "create checkout session" },
    { id: "e-client-dev", from: "client", to: "dev", label: "complaint", style: "dashed", oneWay: true },
    { id: "e-server-monitoring", from: "server", to: "ghost-monitoring", label: "errors, timings", oneWay: true },
    { id: "e-monitoring-dev", from: "ghost-monitoring", to: "dev", label: "alert", style: "dashed", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "You hear about errors last",
      tag: "problem",
      body: [
        "ShopFast has no **error monitoring**. Today you only find out something is broken when a user complains.",
      ],
      add: ["server"],
      metrics: { who: "a customer", record: "none" },
    },
    {
      short: "Checkout",
      title: "A shopper clicks Buy",
      tag: "today",
      body: [
        "The Buy button calls `POST /api/checkout` on the server. That is the moment that earns the shop money.",
      ],
      add: ["client", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 1, speed: 2.2 }],
    },
    {
      short: "Stripe",
      title: "Checkout depends on Stripe",
      tag: "partner",
      body: [
        "The route creates a **Stripe Checkout session** (`app/api/checkout/route.ts:10`, about 300 ms) and sends the shopper to Stripe's payment page.",
      ],
      add: ["stripe", "e-server-stripe"],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [{ edge: "e-server-stripe", kind: "secure", count: 1, speed: 2.4 }],
    },
    {
      short: "Failure",
      title: "When Stripe fails, the shopper sees an error",
      tag: "problem",
      body: [
        "There is no try/catch around that call. If Stripe fails, the route throws and the customer gets an error page.",
        "Nothing records it. The only signal is the customer, if they bother to complain.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "An error nobody reports stays invisible. The shopper leaves, and the team never learns why." },
      add: ["dev", "e-client-dev"],
      focus: ["client", "server", "dev", "e-client-dev"],
      flows: [{ edge: "e-client-dev", kind: "event", count: 1, speed: 2.6 }],
      status: { server: "critical" },
      badges: { server: "error page" },
      ticks: [0],
    },
    {
      short: "Monitoring",
      title: "Principle: the app reports its own errors",
      tag: "how it works",
      body: [
        "**Error monitoring** records crashes and slow requests from real users: what failed, where in the code, and how often.",
        "A small **SDK** (a library you add to the app) sends each error to the monitoring service as it happens.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Don't wait to be told. Make the app tell you, with the details you need to fix it." },
      add: ["ghost-monitoring", "e-server-monitoring"],
      focus: ["server", "ghost-monitoring", "e-server-monitoring"],
      flows: [{ edge: "e-server-monitoring", kind: "event", count: 1, speed: 2.2 }],
      metrics: { record: "every error" },
      ticks: [1],
    },
    {
      short: "Alert",
      title: "An alert when the error rate jumps",
      tag: "quality",
      body: [
        "An **alert** fires when the error rate jumps, so the team hears about a checkout failure from the system, not from a customer.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Alert on a jump, not on every single error. One odd failure is noise; a spike means something broke." },
      add: ["e-monitoring-dev"],
      focus: ["ghost-monitoring", "dev", "e-monitoring-dev"],
      flows: [{ edge: "e-monitoring-dev", kind: "event", count: 1, speed: 2.2 }],
      badges: { "ghost-monitoring": "errors jump" },
      metrics: { who: "the team" },
      ticks: [2],
    },
    {
      short: "In place",
      title: "The monitoring box becomes real",
      tag: "solution",
      body: [
        "With monitoring in place, the checkout failure shows up on a dashboard with its file and line, and the team gets an alert.",
        "There's no map preview for this one. **Fix prompt** on the card beside the lesson gives your agent the steps.",
      ],
      changes: ["Errors and slow requests are recorded", "The team gets an alert instead of a complaint"],
      remove: ["e-client-dev"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.2 },
        { edge: "e-server-monitoring", kind: "event", count: 2, speed: 2 },
        { edge: "e-monitoring-dev", kind: "event", count: 1, speed: 2.2 },
      ],
      status: { "ghost-monitoring": "ok", server: "ok" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: hear it first",
      tag: "overview",
      body: [
        "Without monitoring, a failed checkout is invisible until someone complains. With it, every error is recorded and a jump in errors sends an alert.",
      ],
      focus: [],
      flows: [{ edge: "e-server-monitoring", kind: "event", count: 1, speed: 2.4 }],
      ticks: [0, 1, 2, 3],
    },
  ],
};
