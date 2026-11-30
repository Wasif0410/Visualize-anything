import type { Lesson } from "../../../../types";

/**
 * Warning: checkout has no error handling (finding f-checkout-errors).
 * Facts: content/FACTS.md ("How checkout works", "Problems").
 * Layout (grid units): the customer on the left, the server in the middle,
 * Stripe on the right.
 */
export const lesson: Lesson = {
  id: "checkout-errors",
  chapter: "warnings",
  title: "Checkout with no plan B",
  summary: "If Stripe fails during checkout, the route crashes and the customer gets an error page with no way to retry.",
  minutes: 3,
  level: "Beginner",
  findingId: "f-checkout-errors",
  learn: [
    "How a Buy click becomes a Stripe payment page",
    "The exact line with no error handling",
    "What the customer sees when Stripe fails",
    "How try/catch turns a crash into a clear message",
  ],
  metrics: [
    { key: "stripe", label: "Stripe call", icon: "money" },
    { key: "fail", label: "If Stripe fails", icon: "flag" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 2, y: 9, label: "Browser", sublabel: "customer at Buy", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 7, y: 6, label: "Next.js", sublabel: "/api/checkout", icon: "server", tone: "blue" },
    { id: "stripe", shape: "card", x: 12, y: 3, label: "Stripe", sublabel: "payments", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "POST /api/checkout" },
    { id: "e-server-stripe", from: "server", to: "stripe", label: "create checkout session" },
  ],
  steps: [
    {
      short: "Problem",
      title: "What happens when a payment call fails?",
      tag: "problem",
      body: [
        "A customer has picked a product and clicks **Buy**. This is the moment your shop earns money.",
        "Most of the time it works. This lesson is about the times it doesn't.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every call to another service can fail. **Error handling** is the code that decides what happens then, instead of crashing." },
      add: ["client"],
    },
    {
      short: "Checkout",
      title: "Buy asks your server to start checkout",
      tag: "how it works",
      body: [
        "The Buy button calls `POST /api/checkout` on your Next.js server, with the item the customer picked.",
      ],
      add: ["server", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 1 }],
    },
    {
      short: "Stripe",
      title: "The server asks Stripe for a payment page",
      tag: "partner",
      body: [
        "The route creates a **Stripe Checkout session**, about 300 ms. Stripe hands back the address of its own payment page.",
      ],
      add: ["stripe", "e-server-stripe"],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", kind: "secure", count: 1 },
        { edge: "e-server-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      metrics: { stripe: "~300 ms" },
    },
    {
      short: "Happy path",
      title: "When it works, the customer goes to Stripe",
      tag: "how it works",
      body: [
        "The route returns that address and the browser sends the customer to Stripe's payment page to pay.",
      ],
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", dir: "back", kind: "response", count: 1, speed: 1.8 },
        { edge: "e-client-server", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      badges: { client: "to Stripe" },
      ticks: [0],
    },
    {
      short: "The line",
      title: "The Stripe call has no safety net",
      tag: "problem",
      body: [
        "In `app/api/checkout/route.ts:10`, the route awaits `stripe.checkout.sessions.create(…)` with **no try/catch** around it.",
        "If that one call fails, nothing catches it.",
      ],
      focus: ["server", "stripe", "e-server-stripe"],
      badges: { server: "route.ts:10" },
      status: { server: "warning" },
      ticks: [1],
    },
    {
      short: "Failure",
      title: "When Stripe fails, the customer hits a wall",
      tag: "problem",
      body: [
        "If Stripe is slow or rejects the request, the route **throws**. The customer gets an error page, with no message and no way to retry.",
        "They wanted to pay, and the shop showed them a dead end.",
      ],
      callout: { kind: "watch", title: "What users feel", text: "An error page at the exact moment they tried to pay: no message, no retry button, no payment." },
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", dir: "back", kind: "event", count: 2, speed: 1.6 },
        { edge: "e-client-server", dir: "back", kind: "event", count: 1, speed: 1.6 },
      ],
      badges: { stripe: "fails", server: "throws", client: "error page" },
      status: { client: "critical" },
      metrics: { fail: "error page" },
      ticks: [2],
    },
    {
      short: "Fix",
      title: "Fix: catch the failure and say so",
      tag: "solution",
      body: [
        "Wrap the Stripe call in **try/catch**. On failure, return a clear error the page can show, and log it so you can see it.",
        "The customer gets a message and can try again. Press **Fix prompt** and paste it into your AI agent: it makes this change for you to review.",
      ],
      changes: ["try/catch around the Stripe call", "Clear error returned to the page, failure logged"],
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", dir: "back", kind: "event", count: 1, speed: 2 },
        { edge: "e-client-server", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { server: "try / catch", client: "can retry" },
      status: { server: "ok", client: "ok" },
      metrics: { fail: "clear message" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: plan for the call that fails",
      tag: "recap",
      body: [
        "Checkout depends on one Stripe call at `app/api/checkout/route.ts:10`, with no error handling. When it fails, the customer hits an error page.",
        "A try/catch turns that crash into a clear message and a logged failure.",
      ],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.2 },
        { edge: "e-server-stripe", kind: "secure", count: 1, speed: 2.2 },
      ],
      badges: { server: "try / catch" },
      ticks: [0, 1, 2, 3],
    },
  ],
};
