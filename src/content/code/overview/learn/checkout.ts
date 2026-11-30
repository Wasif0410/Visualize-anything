import type { Lesson } from "../../../../types";

/**
 * Learn 02b (mirrors `app/api/checkout/route.ts`). One Buy click, end to end:
 * the button in the browser, the `buy_click` event logged through
 * `lib/supabase.ts`, `POST /api/checkout`, the Stripe Checkout session, the
 * redirect to Stripe's page, and what happens if Stripe fails.
 * Layout (grid units): shopper, page, route and Stripe in one row, left to
 * right; the database behind the page for the click event.
 */
export const lesson: Lesson = {
  id: "checkout",
  chapter: "pages-api",
  title: "How Checkout Works",
  summary: "Follow one Buy click from the button to Stripe's payment page, and see what happens if Stripe fails.",
  minutes: 4,
  level: "Beginner",
  learn: [
    "What the Buy button does in the browser",
    "How the server starts a Stripe payment",
    "Why the shopper pays on Stripe's own page",
    "What happens if Stripe fails",
  ],
  metrics: [
    { key: "event", label: "Click event", icon: "bell" },
    { key: "checkout", label: "Checkout", icon: "receipt" },
    { key: "stripe", label: "Stripe call", icon: "clock" },
    { key: "on", label: "Shopper on", icon: "globe" },
  ],
  nodes: [
    { id: "browser-zone", shape: "zone", x: 1.6, y: 6.4, w: 6.4, h: 3.2, label: "In the browser", tone: "lime" },
    { id: "client", shape: "laptop", x: 0, y: 6.4, label: "Shopper", sublabel: "ready to buy", icon: "user", tone: "blue" },
    { id: "products-page", shape: "cube", x: 3.2, y: 6.4, label: "Products page", sublabel: "Buy button", icon: "globe", tone: "lime" },
    { id: "db", shape: "cylinder", size: 0.85, x: 3.2, y: 3.2, label: "Database", sublabel: "Supabase Postgres", icon: "database", tone: "violet" },
    { id: "server", shape: "zone", x: 6.4, y: 6.4, w: 3.2, h: 3.2, label: "Next.js server", tone: "blue" },
    { id: "checkout-route", shape: "hex", size: 1.15, x: 6.4, y: 6.4, label: "Checkout API", sublabel: "api/checkout", icon: "receipt", tone: "blue" },
    { id: "stripe", shape: "card", x: 9.6, y: 6.4, label: "Stripe", sublabel: "payments partner", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "client-page", from: "client", to: "products-page", label: "clicks Buy" },
    { id: "page-db", from: "products-page", to: "db", label: "buy_click event", style: "dashed", oneWay: true },
    { id: "page-route", from: "products-page", to: "checkout-route", label: "POST /api/checkout" },
    { id: "route-stripe", from: "checkout-route", to: "stripe", label: "create Checkout session" },
    { id: "client-stripe", from: "client", to: "stripe", label: "pays on Stripe's page", oneWay: true },
  ],
  steps: [
    {
      short: "Problem",
      title: "The shopper clicks Buy",
      tag: "problem",
      body: [
        "A shopper has picked a product and clicks **Buy**. Now money has to change hands, safely.",
        "This lesson follows that one click from the button to the payment page.",
      ],
      callout: { kind: "key", title: "Key idea", text: "ShopFast doesn't take the payment itself. Its job is to hand the shopper over to Stripe with the right items." },
      add: ["browser-zone", "client"],
      metrics: { on: "ShopFast" },
    },
    {
      short: "Button",
      title: "The Buy button runs in the browser",
      tag: "how it works",
      body: [
        "Each product on `app/products/page.tsx` has a Buy button. Clicking it runs a small piece of code right in the shopper's browser.",
        "That code does two things, in order.",
      ],
      changes: ["Products page added, with its Buy buttons"],
      add: ["products-page", "client-page"],
      focus: ["client", "products-page", "client-page", "browser-zone"],
      flows: [{ edge: "client-page", kind: "request", count: 1 }],
    },
    {
      short: "Log click",
      title: "First: note the click",
      tag: "how it works",
      body: [
        "The page logs a `buy_click` **event**: a short record that says \"someone clicked Buy\".",
        "It sends it through `lib/supabase.ts`, straight from the browser to the database.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Lesson 03 (Data) explains `lib/supabase.ts` and how the browser reaches the database." },
      add: ["db", "page-db"],
      focus: ["products-page", "db", "page-db", "browser-zone"],
      flows: [{ edge: "page-db", kind: "event", count: 1, speed: 1.8 }],
      metrics: { event: "logged" },
    },
    {
      short: "Request",
      title: "Then: ask the server to check out",
      tag: "how it works",
      body: [
        "Next the page sends `POST /api/checkout` with the items in the cart. **POST** means \"here is some data, please act on it\".",
        "The route that answers lives in `app/api/checkout/route.ts`.",
      ],
      changes: ["Checkout API route added on the server"],
      add: ["server", "checkout-route", "page-route"],
      focus: ["products-page", "checkout-route", "page-route", "server"],
      flows: [{ edge: "page-route", kind: "request", count: 1 }],
      metrics: { checkout: "POST sent" },
      ticks: [0],
    },
    {
      short: "Stripe",
      title: "The server asks Stripe for a payment page",
      tag: "partner",
      body: [
        "The route asks **Stripe** to create a **Checkout session**: a payment page Stripe prepares for exactly these items (`app/api/checkout/route.ts:10`).",
        "This call takes about 300 ms.",
      ],
      add: ["stripe", "route-stripe"],
      focus: ["checkout-route", "stripe", "route-stripe", "server"],
      flows: [{ edge: "route-stripe", kind: "secure", count: 1, speed: 2.4 }],
      badges: { "route-stripe": "~300 ms" },
      metrics: { stripe: "~300 ms" },
      ticks: [1],
    },
    {
      short: "Link back",
      title: "Stripe sends back a link",
      tag: "how it works",
      body: [
        "Stripe answers with the session's **URL**: the web address of that payment page. The route passes it straight back to the page in the browser.",
      ],
      focus: ["products-page", "checkout-route", "stripe", "page-route", "route-stripe", "server"],
      flows: [
        { edge: "route-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
        { edge: "page-route", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { "products-page": "has the URL" },
    },
    {
      short: "Redirect",
      title: "The shopper goes to Stripe to pay",
      tag: "partner",
      body: [
        "The browser **redirects**: it leaves ShopFast and opens Stripe's payment page at that URL. The shopper pays there.",
      ],
      callout: { kind: "good", title: "Good to know", text: "The payment form belongs to Stripe, so card details are typed on Stripe's page rather than on ShopFast's." },
      add: ["client-stripe"],
      focus: ["client", "stripe", "client-stripe"],
      flows: [{ edge: "client-stripe", kind: "secure", count: 2, speed: 2.4 }],
      metrics: { on: "Stripe's page" },
      ticks: [2],
    },
    {
      short: "If it fails",
      title: "If Stripe fails",
      tag: "quality",
      body: [
        "The route has no **try/catch**: code that catches an error and deals with it calmly. So if the call to Stripe fails, the route stops with an error.",
        "The shopper then sees an error page instead of the payment page.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "A problem on Stripe's side becomes a broken checkout for the shopper. Errors mode looks at this in detail." },
      focus: ["checkout-route", "stripe", "route-stripe", "server"],
      flows: [{ edge: "route-stripe", kind: "request", count: 1, speed: 2.4 }],
      badges: { "checkout-route": "no try/catch" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "One click, end to end",
      tag: "recap",
      body: [
        "A Buy click logs a `buy_click` event, then calls `POST /api/checkout`. The route asks **Stripe** for a Checkout session and the browser goes to Stripe's page to pay.",
        "Next: where ShopFast's data lives, and the two ways the app reaches it.",
      ],
      flows: [
        { edge: "page-db", kind: "event", count: 1 },
        { edge: "page-route", kind: "request", count: 1 },
        { edge: "route-stripe", kind: "secure", count: 1, speed: 2.4 },
        { edge: "client-stripe", kind: "secure", count: 1, speed: 2.6 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
