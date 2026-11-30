import type { Lesson } from "../../../../types";

/**
 * Improve 4. Error monitoring and alerts (finding f-no-monitoring; ties to f-checkout-errors).
 * Today the team hears about a failure when a customer complains; with monitoring, failures are
 * recorded, the four golden signals are watched, and an alert fires on what users feel.
 * Facts: app/api/checkout/route.ts, app/products/page.tsx, package.json, app-model.json,
 * content/FACTS.md (Concepts). Next.js onRequestError: see the report for the source.
 * Layout (grid units): shoppers → live app → Stripe along the front row; the
 * developer behind the shoppers, the monitoring box behind the app.
 */
export const lesson: Lesson = {
  id: "monitoring",
  chapter: "operate",
  title: "Error Monitoring",
  summary: "How to hear about a broken checkout before customers tell you: error capture, the four golden signals, and alerts worth waking up for.",
  minutes: 8,
  level: "Intermediate",
  findingId: "f-no-monitoring",
  learn: [
    "How ShopFast's failures are noticed today",
    "What error monitoring captures, and how",
    "The four golden signals of a healthy app",
    "Why too many alerts is as bad as none",
    "Alert on what users feel, not every cause",
  ],
  metrics: [
    { key: "who", label: "Who notices", icon: "eye" },
    { key: "lag", label: "Time to notice", icon: "clock" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 0, y: 0, label: "Shoppers", sublabel: "real users", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "live shop", icon: "server", tone: "blue" },
    { id: "stripe", shape: "card", x: 6.4, y: 0, label: "Stripe", sublabel: "payments", icon: "money", tone: "teal" },
    { id: "dev", shape: "laptop", x: 0, y: 3.2, label: "Developer", sublabel: "the team", icon: "user", tone: "violet" },
    { id: "ghost-monitoring", shape: "cube", x: 3.2, y: 3.2, label: "Monitoring", sublabel: "errors, signals", icon: "chart", tone: "slate", status: "missing" },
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
        "ShopFast records nothing about how it is doing in production: no error log, no dashboard, no alert.",
        "Today the only sign that something broke is a customer saying so.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Tests and staging catch problems before a deploy. Monitoring catches the ones that only happen live, with real shoppers and real partners." },
      add: ["server"],
      metrics: { who: "a customer", lag: "unknown" },
    },
    {
      short: "Buy",
      title: "A shopper clicks Buy",
      tag: "today",
      body: [
        "The Buy button calls `POST /api/checkout` (`app/products/page.tsx:16`). This is the moment the shop earns money, and the one that most needs watching.",
      ],
      add: ["client", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 1, speed: 2.2 }],
    },
    {
      short: "Stripe",
      title: "Checkout depends on Stripe, unguarded",
      tag: "partner",
      body: [
        "The route asks **Stripe** for a checkout session (`app/api/checkout/route.ts:10`, about 300 ms) with no try/catch. If Stripe errors or times out, the route throws.",
        "The page then reads a `url` from that failed response (`page.tsx:17`), so the click most likely just does nothing.",
      ],
      add: ["stripe", "e-server-stripe"],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [{ edge: "e-server-stripe", kind: "secure", count: 1, speed: 2.4 }],
      findingId: "f-checkout-errors",
      deeper: {
        text: ["Nothing catches the throw, so Next.js answers with a generic server error. The page calls `res.json()` on it and reads `.url`; that fails in the browser, inside a click handler, where only the developer console sees it."],
        code: [{ label: "Before · app/api/checkout/route.ts:10", code: "  const session = await stripe.checkout.sessions.create({ line_items, mode: 'payment' })\n  return Response.json({ url: session.url })" }],
      },
    },
    {
      short: "2 a.m.",
      title: "Case: checkout breaks at 2 a.m.",
      tag: "case",
      body: [
        "Say Stripe starts rejecting ShopFast's calls at 2 a.m., for example because the secret key was rotated but `STRIPE_SECRET_KEY` wasn't updated. Every Buy click fails. Nothing records it.",
        "At 9 a.m. an email arrives: \"your Buy button doesn't work\". Seven hours of sales are gone.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Many shoppers who hit an error just leave. A complaint arrives late, if at all, and says little about what broke." },
      add: ["dev", "e-client-dev"],
      focus: ["client", "server", "stripe", "dev", "e-client-dev", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", kind: "secure", count: 2, speed: 1.8 },
        { edge: "e-client-dev", kind: "event", count: 1, speed: 2.8 },
      ],
      status: { server: "critical" },
      badges: { server: "checkout fails", dev: "9 a.m. email" },
      metrics: { who: "a customer", lag: "~7 hours" },
      ticks: [0],
    },
    {
      short: "Capture",
      title: "The app reports its own errors",
      tag: "how it works",
      body: [
        "**Error monitoring** captures each failure with its stack trace, the route, and how often it happens, and sends it to a monitoring service. An **SDK** (a small library) does the sending.",
        "Next.js has a hook for this: `onRequestError` in `instrumentation.ts` runs whenever a server request throws.",
      ],
      add: ["ghost-monitoring", "e-server-monitoring"],
      focus: ["server", "ghost-monitoring", "e-server-monitoring"],
      flows: [{ edge: "e-server-monitoring", kind: "event", count: 2, speed: 2 }],
      badges: { "ghost-monitoring": "every error" },
      ticks: [1],
      deeper: {
        text: ["`onRequestError` arrived in Next.js 15, the version ShopFast uses (`package.json:8`). It fires for errors that escape a route handler, so the checkout throw at `route.ts:10` would be reported with its route."],
        code: [{ label: "Example · instrumentation.ts", code: "import type { Instrumentation } from 'next'\n\nexport const onRequestError: Instrumentation.onRequestError =\n  async (err, request, context) => {\n    await reportError(err, {   // your monitoring SDK\n      path: request.path,\n      route: context.routePath,\n    })\n  }" }],
      },
    },
    {
      short: "4 signals",
      title: "The four golden signals",
      tag: "how it works",
      body: [
        "Errors are one of four **golden signals**: **latency** (how long requests take), **traffic** (how many arrive), **errors** (how many fail) and **saturation** (how close the busiest part is to its limit).",
        "For checkout: time per call, Buy clicks a minute, failed checkouts, and how full the server and Postgres are.",
      ],
      focus: ["server", "ghost-monitoring", "stripe", "e-server-monitoring", "e-server-stripe"],
      flows: [
        { edge: "e-server-monitoring", kind: "event", count: 3, speed: 1.8 },
        { edge: "e-server-stripe", kind: "secure", count: 1, speed: 2.4 },
      ],
      badges: { "ghost-monitoring": "4 signals" },
      ticks: [2],
      deeper: {
        text: [
          "Watch latency as a **percentile**, not an average. If 1 in 50 checkouts hangs for 10 s and the rest take 300 ms, the average only rises to about 500 ms. The **p99** (the time 99% of requests beat) jumps to 10 s.",
          "Saturation is what the Load lab estimates: at 10,000 users, ShopFast's products page sends Postgres about 50,000 queries a second, against a limit of about 2,000.",
        ],
      },
    },
    {
      short: "Alert",
      title: "Alert when failures jump",
      tag: "solution",
      body: [
        "An **alert** fires on a rule, for example: more than 5% of checkouts failing for 5 minutes. It goes to whoever is on call, on their phone, not just to a dashboard.",
        "At 2:05 a.m. the team knows, with the route, the error and the time it started.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The card beside the lesson has a **Fix prompt**: it asks your agent to add an error-monitoring SDK and an alert when the error rate jumps." },
      changes: ["Errors and slow requests are recorded", "The team gets an alert instead of a complaint"],
      add: ["e-monitoring-dev"],
      remove: ["e-client-dev"],
      focus: ["server", "ghost-monitoring", "dev", "e-server-monitoring", "e-monitoring-dev"],
      flows: [
        { edge: "e-server-monitoring", kind: "event", count: 2, speed: 2 },
        { edge: "e-monitoring-dev", kind: "event", count: 1, speed: 2.2 },
      ],
      status: { "ghost-monitoring": "ok" },
      badges: { "ghost-monitoring": "5% failing", dev: "paged 2:05" },
      metrics: { who: "the team", lag: "~5 minutes" },
    },
    {
      short: "Noise",
      title: "The price: noise, and another bill",
      tag: "trade-off",
      body: [
        "Alert on every single error and people get dozens a day: a bot's bad request, one declined card. Soon they mute the channel and the real alert drowns. This is **alert fatigue**.",
        "Monitoring is also one more service to set up and pay for, and the bill grows with what you send.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Google's SRE book: every page (an alert that interrupts someone) should be actionable. If nobody must act now, it is a ticket or a dashboard." },
      focus: ["ghost-monitoring", "dev", "e-monitoring-dev"],
      flows: [{ edge: "e-monitoring-dev", kind: "event", count: 3, speed: 1.5 }],
      status: { "ghost-monitoring": "warning" },
      badges: { dev: "muted", "ghost-monitoring": "too many pings" },
      ticks: [3],
    },
    {
      short: "Symptoms",
      title: "Alert on symptoms, not causes",
      tag: "insight",
      body: [
        "A **symptom** is what users feel: checkouts failing, pages slow. A **cause** is why: Stripe errors, a full database, high CPU. Alert on symptoms; look at causes once someone is paged.",
        "High CPU at 3 a.m. that nobody feels shouldn't wake anyone. Failed checkouts should, whatever the cause.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Monitoring is only as clear as the errors it gets. A caught Stripe error, logged with its message, names the cause in one line. A bare throw just says \"500\"." },
      focus: ["client", "server", "ghost-monitoring", "dev", "e-client-server", "e-monitoring-dev"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.2 },
        { edge: "e-monitoring-dev", kind: "event", count: 1, speed: 2.4 },
      ],
      status: { "ghost-monitoring": "ok", server: "ok" },
      badges: { "ghost-monitoring": "users feel it?" },
      findingId: "f-checkout-errors",
      ticks: [4],
      deeper: {
        text: ["Catching changes what monitoring sees: `onRequestError` only fires for errors that escape, so a caught error must be reported by hand. The 502 also gives the page a message to show, instead of a click that does nothing."],
        code: [{ label: "After (suggested) · app/api/checkout/route.ts", code: "  try {\n    const session = await stripe.checkout.sessions.create({\n      line_items, mode: 'payment',\n    })\n    return Response.json({ url: session.url })\n  } catch (err) {\n    reportError(err)   // caught errors are sent by hand\n    return Response.json(\n      { error: 'Payment is unavailable' }, { status: 502 })\n  }" }],
      },
    },
    {
      short: "Recap",
      title: "Recap: hear it first, and only what matters",
      tag: "recap",
      body: [
        "Without monitoring, a broken checkout stays invisible until someone complains. With it, every server error is captured, the four golden signals are watched, and a jump in failures pages the team.",
        "Keep alerts few and about what users feel. Handle errors in code, so what monitoring reports names the cause.",
      ],
      focus: [],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.2 },
        { edge: "e-server-monitoring", kind: "event", count: 1, speed: 2.4 },
        { edge: "e-monitoring-dev", kind: "event", count: 1, speed: 2.6 },
      ],
      badges: { "ghost-monitoring": "watching" },
      metrics: { who: "the team", lag: "~5 minutes" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
