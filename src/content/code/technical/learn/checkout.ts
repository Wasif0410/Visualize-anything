import type { Lesson } from "../../../../types";

/**
 * Learn 02b (mirrors `app/products/page.tsx` buy() + `app/api/checkout/route.ts`).
 * One Buy click: the click event logged from the browser, the items posted to the server,
 * the Stripe Checkout session and the redirect. The case: the shopper pays and ShopFast
 * never hears, because no route listens to Stripe. The fix is a webhook (suggested, not
 * built), its price is signatures and duplicate events, and the insight is that the browser
 * can ask but the server must decide what is bought and whether it was paid.
 * Facts: app/products/page.tsx:14-27, app/api/checkout/route.ts, app-model.json.
 * Concepts: content/FACTS.md (webhooks, card data, error handling).
 * Layout (grid units): shopper, page, route and Stripe in one row, left to right; the
 * database behind the page; the suggested webhook route behind the checkout route,
 * inside the server zone.
 */
export const lesson: Lesson = {
  id: "checkout",
  chapter: "pages-api",
  title: "How Checkout Works",
  summary: "One Buy click to Stripe and back, and why ShopFast never finds out whether the shopper paid.",
  minutes: 7,
  level: "Intermediate",
  learn: [
    "What the Buy button sends, and to whom",
    "How a Stripe Checkout session works",
    "Why the redirect can't tell ShopFast a payment succeeded",
    "How a webhook closes the gap, and what it costs",
    "Why the server must decide what is bought",
  ],
  metrics: [
    { key: "on", label: "Shopper on", icon: "globe" },
    { key: "stripe", label: "Stripe call", icon: "clock" },
    { key: "paid", label: "Paid", icon: "money" },
    { key: "order", label: "ShopFast knows", icon: "receipt" },
  ],
  nodes: [
    { id: "browser-zone", shape: "zone", x: 1.6, y: 6.4, w: 6.4, h: 3.2, label: "In the browser", tone: "lime" },
    { id: "client", shape: "laptop", x: 0, y: 6.4, label: "Shopper", sublabel: "ready to buy", icon: "user", tone: "blue" },
    { id: "products-page", shape: "cube", x: 3.2, y: 6.4, label: "Products page", sublabel: "Buy button", icon: "globe", tone: "lime" },
    { id: "db", shape: "cylinder", size: 0.85, x: 3.2, y: 3.2, label: "Database", sublabel: "Supabase Postgres", icon: "database", tone: "violet" },
    { id: "server", shape: "zone", x: 6.4, y: 4.8, w: 3.2, h: 6.4, label: "Next.js server", tone: "blue" },
    { id: "webhook", shape: "hex", size: 0.85, x: 6.4, y: 3.2, label: "Webhook", sublabel: "not built yet", icon: "bell", tone: "amber" },
    { id: "checkout-route", shape: "hex", size: 1.15, x: 6.4, y: 6.4, label: "Checkout API", sublabel: "api/checkout", icon: "receipt", tone: "blue" },
    { id: "stripe", shape: "card", x: 9.6, y: 6.4, label: "Stripe", sublabel: "payments partner", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "client-page", from: "client", to: "products-page", label: "clicks Buy" },
    { id: "page-db", from: "products-page", to: "db", label: "buy_click event", style: "dashed", oneWay: true },
    { id: "page-route", from: "products-page", to: "checkout-route", label: "POST /api/checkout" },
    { id: "route-stripe", from: "checkout-route", to: "stripe", label: "create Checkout session" },
    { id: "client-stripe", from: "client", to: "stripe", label: "pays on Stripe's page", oneWay: true },
    { id: "stripe-webhook", from: "stripe", to: "webhook", label: "payment succeeded", style: "dashed", oneWay: true },
    { id: "webhook-db", from: "webhook", to: "db", label: "save the order", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "Money moves, and ShopFast must find out",
      tag: "problem",
      body: [
        "A shopper clicks **Buy**. ShopFast has two jobs: hand the shopper to Stripe with the right items, then learn whether they paid, so it can ship the order.",
        "Today it does the first. This lesson follows the click and finds where the second goes missing.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Starting a payment and confirming it are different problems. Only the first one can start in the browser." },
      add: ["browser-zone", "client"],
      metrics: { on: "ShopFast", paid: "no", order: "no" },
    },
    {
      short: "Buy click",
      title: "The Buy button makes two calls",
      tag: "how it works",
      body: [
        "Each Buy button calls `buy()` in `app/products/page.tsx` (lines 14–18). It runs in the browser and does two things in order: log the click, then ask the server to start checkout.",
        "Both calls use `await`, so the second waits for the first.",
      ],
      changes: ["Products page added, with its Buy buttons"],
      add: ["products-page", "client-page"],
      focus: ["client", "products-page", "client-page", "browser-zone"],
      flows: [{ edge: "client-page", kind: "request", count: 1 }],
      badges: { "products-page": "buy()" },
      deeper: {
        text: ["Line 16, too long to show here, posts `{ items: [{ priceId, qty: 1 }] }` to `/api/checkout`. Line 17 then sends the browser to the URL that comes back."],
        code: [
          { label: "Before · app/products/page.tsx:14", code: "  async function buy(priceId: string) {\n    await supabase.from('events').insert({ type: 'buy_click', priceId })" },
          { label: "Before · app/products/page.tsx:17", code: "    window.location.href = (await res.json()).url\n  }" },
        ],
      },
    },
    {
      short: "Log click",
      title: "First: log the click from the browser",
      tag: "how it works",
      body: [
        "Line 15 writes a `buy_click` **event** (a record that something happened) straight into the database through `lib/supabase.ts`, with no server in between.",
        "It's quick to build, but checkout now waits on a database write it doesn't need.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Logging without `await`, or from the server route, would stop a slow insert from holding up a payment. The “Where the Data Lives” lesson looks at the client it uses." },
      add: ["db", "page-db"],
      focus: ["products-page", "db", "page-db", "browser-zone"],
      flows: [{ edge: "page-db", kind: "event", count: 1, speed: 1.8 }],
      badges: { db: "buy_click" },
    },
    {
      short: "Request",
      title: "Then: send the items to the server",
      tag: "how it works",
      body: [
        "Next the page sends `POST /api/checkout` with the items: a price id and a quantity for each. The route (`app/api/checkout/route.ts:7–8`) reads them and turns them into Stripe **line items**.",
        "It doesn't check them. Whatever the browser sends is passed on.",
      ],
      changes: ["Checkout API route added on the server"],
      add: ["server", "checkout-route", "page-route"],
      focus: ["products-page", "checkout-route", "page-route", "server"],
      flows: [{ edge: "page-route", kind: "request", count: 1 }],
      badges: { "page-route": "priceId, qty" },
      ticks: [0],
      deeper: {
        text: ["Line 7 parses the JSON body. Line 8 maps each `{ priceId, qty }` to `{ price, quantity }`. Nothing checks that the price belongs to ShopFast's catalogue, or that the quantity is a sensible whole number."],
        code: [{ label: "Before · app/api/checkout/route.ts:6", code: "export async function POST(req: Request) {\n  const { items } = await req.json()" }],
      },
    },
    {
      short: "Session",
      title: "Stripe builds a Checkout session",
      tag: "partner",
      body: [
        "Line 10 calls `stripe.checkout.sessions.create` with the line items and `mode: 'payment'`. Stripe returns a **Checkout session**: a one-off payment page for exactly these items, about 300 ms in the analysis.",
        "The Stripe secret key comes from `process.env.STRIPE_SECRET_KEY` (line 3), so it stays on the server.",
      ],
      add: ["stripe", "route-stripe"],
      focus: ["checkout-route", "stripe", "route-stripe", "server"],
      flows: [
        { edge: "route-stripe", kind: "secure", count: 1, speed: 2.4 },
        { edge: "route-stripe", dir: "back", kind: "response", count: 1, speed: 2.4 },
      ],
      badges: { "route-stripe": "~300 ms" },
      metrics: { stripe: "~300 ms" },
      ticks: [1],
    },
    {
      short: "Redirect",
      title: "The shopper leaves for Stripe",
      tag: "partner",
      body: [
        "The route returns the session's `url` (line 11), and the page sends the browser there (line 17). The shopper types their card on **Stripe's** page, so ShopFast never sees the number.",
        "Keeping card data off ShopFast's servers shrinks what it has to protect.",
      ],
      add: ["client-stripe"],
      focus: ["client", "stripe", "client-stripe"],
      flows: [{ edge: "client-stripe", kind: "secure", count: 2, speed: 2.4 }],
      badges: { stripe: "card typed" },
      metrics: { on: "Stripe's page" },
    },
    {
      short: "Lost order",
      title: "Case: paid, and ShopFast never hears",
      tag: "case",
      body: [
        "The shopper pays and closes the tab. Stripe has the money. ShopFast has two routes, products and checkout, and neither hears back from Stripe. No order is saved, so nothing ships.",
        "A redirect to a \"thank you\" page wouldn't fix it: the shopper can close the tab first, and anyone can open that URL without paying.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Stripe's docs say to use webhooks so fulfilment happens for every payment. A redirect is for the shopper's comfort, not for your records." },
      add: ["webhook"],
      focus: ["client", "stripe", "client-stripe", "webhook", "server"],
      flows: [{ edge: "client-stripe", kind: "secure", count: 1, speed: 2.4 }],
      badges: { "client-stripe": "paid", webhook: "missing" },
      status: { webhook: "missing" },
      metrics: { paid: "yes", order: "no" },
      ticks: [2],
    },
    {
      short: "Webhook",
      title: "Fix: Stripe calls the server back",
      tag: "solution",
      body: [
        "A **webhook** is a message Stripe sends to your server when something happens. A new route would receive `checkout.session.completed`, check it really came from Stripe, and save the order.",
        "The server then learns the result from Stripe directly, whether or not the shopper's browser ever comes back.",
      ],
      changes: ["Suggested: a webhook route that saves the order"],
      add: ["stripe-webhook", "webhook-db"],
      focus: ["stripe", "webhook", "db", "stripe-webhook", "webhook-db", "server"],
      flows: [
        { edge: "stripe-webhook", kind: "event", count: 1, speed: 2 },
        { edge: "webhook-db", kind: "request", count: 1, speed: 2 },
      ],
      badges: { webhook: "suggested" },
      status: { webhook: "ok" },
      metrics: { order: "yes" },
      deeper: {
        text: ["`constructEvent` checks the `Stripe-Signature` header against your webhook signing secret, using the raw request body. A request Stripe didn't sign throws, so a stranger can't post a fake \"paid\" event."],
        code: [{ label: "After (suggested) · app/api/webhook/route.ts", code: "export async function POST(req: Request) {\n  const event = stripe.webhooks.constructEvent(\n    await req.text(),\n    req.headers.get('stripe-signature')!,\n    process.env.STRIPE_WEBHOOK_SECRET!,\n  )\n  if (event.type === 'checkout.session.completed') {\n    await saveOrder(event.data.object)\n  }\n  return new Response(null, { status: 200 })\n}" }],
      },
    },
    {
      short: "Trade-off",
      title: "The price: a public door, and repeats",
      tag: "trade-off",
      body: [
        "A webhook route is a public URL, so it must verify every signature. Stripe can also send the same event **more than once**, and in live mode it retries failed deliveries for up to three days.",
        "So saving an order must be **idempotent**: a repeat changes nothing. And the order lands just after the payment, so a success page can't assume it is there yet.",
      ],
      focus: ["stripe", "webhook", "db", "stripe-webhook", "webhook-db", "server"],
      flows: [{ edge: "stripe-webhook", kind: "event", count: 2, speed: 1.8 }],
      badges: { webhook: "same event ×2" },
      status: { webhook: "warning" },
      ticks: [3],
      deeper: {
        text: ["Stripe's docs suggest logging the event ids you have processed and skipping any you've already seen. Saving the order keyed by the Checkout session id does the same job: a second delivery finds the order already there."],
      },
    },
    {
      short: "Trust",
      title: "The browser can ask; the server decides",
      tag: "insight",
      body: [
        "Two trust gaps share one root. The browser picks what is bought: line 8 passes any `priceId` and `qty` to Stripe. And a browser landing on a success page proves nothing.",
        "Rule of thumb: treat everything from the browser as a request, not a fact. The server looks up prices itself and learns about payments from Stripe.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Line 27 passes `p.id`, the product's id, as the price id. Stripe expects the id of a Stripe Price, so the server should map products to prices itself." },
      focus: ["client", "products-page", "checkout-route", "client-page", "page-route", "browser-zone", "server"],
      flows: [{ edge: "page-route", kind: "request", count: 2, speed: 1.8 }],
      badges: { "page-route": "untrusted", "checkout-route": "decides" },
      status: { webhook: "ok" },
      ticks: [4],
      deeper: {
        text: ["A script can post any items to `/api/checkout` without loading the page at all. Checks in the browser don't stop that, because client-side checks are easy to bypass: validation has to happen on the server."],
        code: [{ label: "After (suggested) · app/api/checkout/route.ts", code: "const line_items = items.map((i: Item) => {\n  const price = CATALOGUE[i.productId] // ShopFast's own map\n  const qty = Math.trunc(i.qty)\n  if (!price || qty < 1 || qty > 10) throw new Error('bad item')\n  return { price, quantity: qty }\n})" }],
      },
    },
    {
      short: "Recap",
      title: "Recap: hand over, then hear back",
      tag: "recap",
      body: [
        "A Buy click logs an event, then posts the items to `POST /api/checkout`, which asks Stripe for a **Checkout session** and sends the shopper there. Card data never touches ShopFast.",
        "But ShopFast never learns the result. A **webhook** route, signature-checked and idempotent, would close that gap, and the server, not the browser, should decide what is bought.",
      ],
      focus: [],
      flows: [
        { edge: "page-route", kind: "request", count: 1 },
        { edge: "route-stripe", kind: "secure", count: 1, speed: 2.4 },
        { edge: "client-stripe", kind: "secure", count: 1, speed: 2.6 },
        { edge: "stripe-webhook", kind: "event", count: 1, speed: 2.2 },
      ],
      badges: { webhook: "suggested" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
