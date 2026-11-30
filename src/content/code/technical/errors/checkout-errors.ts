import type { Lesson } from "../../../../types";

/**
 * Warning: checkout has no error handling (finding f-checkout-errors, fix fix-checkout).
 * Facts: app/api/checkout/route.ts, app/products/page.tsx, app-model.json (Stripe call ~300 ms)
 * and content/FACTS.md (Concepts). stripe-node v17 defaults (80 s timeout, 1 automatic retry)
 * come from the stripe-node README.
 * Layout (grid units): the customer on the left, the server in the middle, Stripe on the right.
 */
export const lesson: Lesson = {
  id: "checkout-errors",
  chapter: "warnings",
  title: "Checkout with no plan B",
  summary: "If Stripe fails during checkout, the route crashes and the customer is left with a dead Buy button.",
  minutes: 8,
  level: "Intermediate",
  findingId: "f-checkout-errors",
  learn: [
    "What happens, line by line, when the Stripe call throws",
    "How try/catch, a 502 and a log fix it",
    "Why a blind retry can do the work twice",
    "Idempotency keys, timeouts and backoff with jitter",
    "Why a created session is not a payment",
  ],
  metrics: [
    { key: "stripe", label: "Stripe call", icon: "money" },
    { key: "fail", label: "If Stripe fails", icon: "flag" },
    { key: "tries", label: "Calls per Buy", icon: "swap" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 2, y: 9, label: "Browser", sublabel: "customer at Buy", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 7, y: 6, label: "Next.js", sublabel: "/api/checkout", icon: "server", tone: "blue" },
    { id: "stripe", shape: "card", x: 12, y: 3, label: "Stripe", sublabel: "payments", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "POST /api/checkout" },
    { id: "e-server-stripe", from: "server", to: "stripe", label: "create checkout session" },
    { id: "e-stripe-webhook", from: "stripe", to: "server", label: "webhook: paid", style: "dashed", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Checkout bets on one call never failing",
      tag: "problem",
      body: [
        "A customer picks a product and clicks **Buy**. This is the moment the shop earns money, and it depends on one call from your server to Stripe.",
        "Most of the time that call works. This lesson is about the times it doesn't, and why the obvious fixes can make things worse.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every call to another service can fail. **Error handling** is the code that decides what happens then, instead of crashing." },
      add: ["client"],
    },
    {
      short: "Checkout",
      title: "Buy asks your server to start checkout",
      tag: "how it works",
      body: [
        "The Buy button calls `POST /api/checkout` with the chosen item (`app/products/page.tsx:16`). The route turns the cart into Stripe's **line items**, one per product and quantity (`route.ts:8`).",
      ],
      add: ["server", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 1 }],
      metrics: { tries: "1" },
    },
    {
      short: "Stripe",
      title: "The server asks Stripe for a payment page",
      tag: "partner",
      body: [
        "At `route.ts:10` the server creates a **Checkout Session**: a payment page hosted by Stripe for this cart. It takes about 300 ms.",
        "The route sends the page's address back, and the browser goes there (`page.tsx:17`). The card details never touch your server.",
      ],
      add: ["stripe", "e-server-stripe"],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", kind: "secure", count: 1 },
        { edge: "e-server-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { client: "to Stripe" },
      metrics: { stripe: "~300 ms" },
    },
    {
      short: "The line",
      title: "When the call throws, nothing catches it",
      tag: "how it works",
      body: [
        "`route.ts:10` awaits the Stripe call with **no try/catch**. If Stripe answers with an error, the call **throws**: it skips every line after it, so line 11 never runs.",
        "The request ends as a **500**, a generic server error. No message for the page, and at most a stack trace in the server's console.",
      ],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [{ edge: "e-server-stripe", dir: "back", kind: "event", count: 1, speed: 1.8 }],
      badges: { server: "route.ts:10", stripe: "error" },
      status: { server: "warning" },
      deeper: {
        text: [
          "Line 10 can throw; line 11 then never runs. On the page, line 17 never checks `res.ok`. If the 500 has no JSON body, `res.json()` throws in the browser and nothing happens. If it has one, `.url` is `undefined` and the browser goes to a broken address.",
        ],
        code: [
          { label: "Before · app/api/checkout/route.ts:11", code: "  return Response.json({ url: session.url })\n}" },
          { label: "Before · app/products/page.tsx:17", code: "    window.location.href = (await res.json()).url" },
        ],
      },
    },
    {
      short: "Fails",
      title: "Case: Stripe is slow, or says no",
      tag: "case",
      body: [
        "Slow: by default the Stripe library waits up to **80 seconds** for an answer, over 250 times the usual 300 ms. The customer stares at a button that does nothing.",
        "No: `page.tsx:27` sends a product's `id` as the `priceId`. If that isn't a Stripe price id, Stripe rejects every checkout as an invalid request.",
      ],
      callout: { kind: "watch", title: "What users feel", text: "They wanted to pay. The button does nothing, or opens a broken page, with no message and no hint to try again." },
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", dir: "back", kind: "event", count: 2, speed: 1.6 },
        { edge: "e-client-server", dir: "back", kind: "event", count: 1, speed: 1.6 },
      ],
      badges: { stripe: "slow / rejects", server: "500", client: "dead button" },
      status: { client: "critical" },
      metrics: { fail: "dead button", stripe: "up to 80 s" },
      ticks: [0],
    },
    {
      short: "Fix",
      title: "Fix: catch it, answer 502, log it",
      tag: "solution",
      body: [
        "Wrap the Stripe call in **try/catch**. On failure, log the error and return a **502**: \"a service behind me failed\", unlike a 500, \"my own code broke\". The body carries a message the page can show.",
        "The customer sees \"Payment could not start, please try again\" instead of a dead button.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to change `app/api/checkout/route.ts`. The page should also check `res.ok` and show the message." },
      changes: ["try/catch around the Stripe call", "502 with a clear message", "Failure logged with Stripe's error"],
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", dir: "back", kind: "event", count: 1, speed: 2 },
        { edge: "e-client-server", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { server: "try / catch", client: "clear message", stripe: "error" },
      status: { server: "ok", client: "ok" },
      metrics: { fail: "502 + message" },
      ticks: [1],
      deeper: {
        text: [
          "Log `err.type` and `err.requestId` when `err` is a `Stripe.errors.StripeError`: the request id lets Stripe find the exact call. A `StripeInvalidRequestError` is bad input, so a retry fails the same way; answer 400 and fix the data.",
        ],
        code: [{ label: "After (suggested) · route.ts", code: "  try {\n    const session = await stripe.checkout.sessions.create(\n      { line_items, mode: 'payment' })\n    return Response.json({ url: session.url })\n  } catch (err) {\n    console.error('checkout: Stripe call failed', err)\n    return Response.json(\n      { error: 'Payment could not start. Please try again.' },\n      { status: 502 },\n    )\n  }" }],
      },
    },
    {
      short: "Unknown",
      title: "After a timeout, you don't know what happened",
      tag: "how it works",
      body: [
        "An error doesn't always mean nothing happened. If the connection drops, Stripe may have created the session and the answer got lost on the way back.",
        "Stripe's docs say to treat that result as **indeterminate**: neither success nor failure until you check.",
      ],
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", kind: "secure", count: 1 },
        { edge: "e-server-stripe", dir: "back", kind: "event", count: 1, speed: 2.4 },
      ],
      badges: { stripe: "created?", server: "no answer" },
      status: { server: "warning" },
    },
    {
      short: "Twice",
      title: "The price: a retry can do the work twice",
      tag: "trade-off",
      body: [
        "Once the error is caught, retrying looks free. But a blind retry after an indeterminate failure sends a fresh request: here, a second Checkout Session for the same cart.",
        "On calls that move money, such as charging a saved card, the same retry charges twice. And `page.tsx:27` lets an impatient customer click Buy again mid-wait.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Every retry turns \"maybe done\" into \"maybe done twice\". Make the call safe to repeat before you repeat it." },
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 2, speed: 1.6 },
        { edge: "e-server-stripe", kind: "secure", count: 2, speed: 1.6 },
      ],
      badges: { stripe: "2 sessions", client: "clicks again" },
      metrics: { tries: "2+" },
      ticks: [2],
    },
    {
      short: "Same key",
      title: "Idempotency keys make a retry safe",
      tag: "solution",
      body: [
        "An **idempotency key** is a unique id sent with a request. If Stripe sees the same key again, it returns the first result instead of doing the work again.",
        "The page makes one key per Buy click and sends it with the cart. A retry resends the same key, so Stripe hands back the session it already made.",
      ],
      focus: ["client", "server", "stripe", "e-client-server", "e-server-stripe"],
      flows: [
        { edge: "e-server-stripe", kind: "secure", count: 2, speed: 2 },
        { edge: "e-server-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { stripe: "same key: 1", server: "idempotencyKey" },
      status: { server: "ok" },
      metrics: { tries: "1 result" },
      deeper: {
        text: [
          "Stripe keeps a key for at least 24 hours, and errors if the same key comes with different parameters, so a changed cart needs a new key. A key per click doesn't stop double clicks: disable the button while the call runs.",
        ],
        code: [{ label: "After (suggested) · route.ts", code: "const { items, attempt } = await req.json()\n// attempt = crypto.randomUUID(), made once per Buy click\nconst session = await stripe.checkout.sessions.create(\n  { line_items, mode: 'payment' },\n  { idempotencyKey: attempt },\n)" }],
      },
    },
    {
      short: "Retry less",
      title: "Retry less, and give up sooner",
      tag: "insight",
      body: [
        "The Stripe library already retries once when it's safe, with an idempotency key. Wrap your own 3-try loop around it and one Buy can become 6 calls. If you add retries, space them with **exponential backoff** (0.5 s, 1 s, 2 s).",
        "Add **jitter**, a random part of each wait. Without it, 1,000 checkouts that failed together all retry in the same instant and fail again.",
      ],
      callout: { kind: "key", title: "Rule of thumb", text: "Set a timeout shorter than the customer's patience. 80 seconds is the library default, not a choice anyone made for a checkout." },
      focus: ["server", "stripe", "e-server-stripe"],
      flows: [{ edge: "e-server-stripe", kind: "secure", count: 3, speed: 2.6 }],
      badges: { server: "timeout 10 s", stripe: "spread out" },
      metrics: { tries: "up to 3", stripe: "≤ 10 s" },
      ticks: [3],
      deeper: {
        text: [
          "`maxNetworkRetries` sets how many times the library retries, with exponential backoff and idempotency keys added for you. A 10-second timeout with 2 retries bounds a hung checkout. In your own loop, full jitter waits a random time between 0 and 0.5 × 2^n seconds.",
        ],
        code: [
          { label: "Before · app/api/checkout/route.ts:3", code: "const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)" },
          { label: "After (suggested) · route.ts", code: "const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {\n  timeout: 10_000, // give up after 10 s, not 80 s\n  maxNetworkRetries: 2,\n})" },
        ],
      },
    },
    {
      short: "Paid?",
      title: "A session is not a payment",
      tag: "partner",
      body: [
        "Even a successful call only creates a payment page. The customer may close the tab, or the card may be declined. Stripe reports the result with a **webhook**: a call to your server, `checkout.session.completed`, once they pay.",
        "ShopFast has no webhook route, so it can't tell which sessions were paid.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Ship the order when the webhook arrives, not when the browser comes back from Stripe. The customer can close the tab before the redirect." },
      add: ["e-stripe-webhook"],
      focus: ["server", "stripe", "e-stripe-webhook"],
      flows: [{ edge: "e-stripe-webhook", kind: "event", count: 1, speed: 2.2 }],
      badges: { stripe: "paid", server: "no route yet" },
      status: { server: "warning" },
      ticks: [4],
    },
    {
      short: "Recap",
      title: "Recap: plan for the call that fails",
      tag: "recap",
      body: [
        "`route.ts:10` calls Stripe with no error handling, so a slow or rejected call becomes a 500 and a dead Buy button. A try/catch, a 502 with a message and a log fix the crash.",
        "Retry only with an idempotency key, a short timeout and backoff with jitter. And trust the webhook, not the session, to say a payment happened.",
      ],
      focus: [],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.2 },
        { edge: "e-server-stripe", kind: "secure", count: 1, speed: 2.2 },
        { edge: "e-stripe-webhook", kind: "event", count: 1, speed: 2.2 },
      ],
      badges: { server: "try / catch", stripe: "same key" },
      status: { server: "ok" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
