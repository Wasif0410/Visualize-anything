import type { Lesson } from "../../../types";

/**
 * Learn 01 (mirrors the whole repo). The big picture of ShopFast, one part per
 * step: the shopper, the pages, the server and its API routes, the database,
 * Stripe, then browsing and buying end to end, and how the next lessons follow
 * the app's folders.
 * Layout (grid units): the browser side on the left, the server in the middle,
 * the database at the back right and Stripe at the front right.
 */
export const lesson: Lesson = {
  id: "your-app",
  chapter: "app",
  title: "Your App: ShopFast",
  summary: "Meet the parts of ShopFast one at a time: the pages, the server, the database and Stripe, and what each is for.",
  minutes: 4,
  level: "Overview",
  learn: [
    "What runs in the browser and what runs on the server",
    "Where products and prices are kept",
    "Who handles the payments",
    "How the next lessons follow the app's folders",
  ],
  metrics: [
    { key: "pages", label: "Pages", icon: "globe" },
    { key: "routes", label: "API routes", icon: "server" },
    { key: "data", label: "Data", icon: "database" },
    { key: "pay", label: "Payments", icon: "money" },
  ],
  nodes: [
    { id: "browser-zone", shape: "zone", x: 1.6, y: 6.4, w: 6.4, h: 3.2, label: "In the browser", tone: "lime" },
    { id: "client", shape: "laptop", x: 0, y: 6.4, label: "Shopper", sublabel: "in a browser", icon: "user", tone: "blue" },
    { id: "pages", shape: "cube", size: 0.9, x: 3.2, y: 6.4, label: "Pages", sublabel: "home, products", icon: "globe", tone: "lime" },
    { id: "server-zone", shape: "zone", x: 6.4, y: 6.4, w: 3.2, h: 3.2, label: "On the server", tone: "blue" },
    { id: "server", shape: "hex", model: "app", size: 1.2, x: 6.4, y: 6.4, label: "Server", sublabel: "Next.js 15", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 9.6, y: 3.2, label: "Database", sublabel: "Supabase Postgres", icon: "database", tone: "violet" },
    { id: "stripe", shape: "card", size: 0.9, x: 9.6, y: 9.6, label: "Stripe", sublabel: "payments partner", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "client-pages", from: "client", to: "pages", label: "opens a page" },
    { id: "pages-server", from: "pages", to: "server", label: "asks for data" },
    { id: "server-db", from: "server", to: "db", label: "products and prices" },
    { id: "server-stripe", from: "server", to: "stripe", label: "start a payment" },
  ],
  steps: [
    {
      short: "Problem",
      title: "A shopper wants to buy something",
      tag: "problem",
      body: [
        "Your app is **ShopFast**, a small online shop. A shopper opens it in a **browser** (the program they use to visit websites), looks at products and buys one.",
        "This tour follows that shopper. Each step adds one part of the app and says what it is for.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every part of ShopFast does one piece of that job: show the products, look up the prices, take the payment." },
      add: ["browser-zone", "client"],
    },
    {
      short: "Pages",
      title: "The pages the shopper sees",
      tag: "how it works",
      body: [
        "The **pages** are what the shopper looks at: the home page (`app/page.tsx`) and the product list with its Buy buttons (`app/products/page.tsx`).",
        "The product list runs in the shopper's browser, on their own computer.",
      ],
      changes: ["Pages added: home and the product list"],
      add: ["pages", "client-pages"],
      focus: ["client", "pages", "client-pages", "browser-zone"],
      flows: [
        { edge: "client-pages", kind: "request", count: 2 },
        { edge: "client-pages", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      metrics: { pages: "2" },
    },
    {
      short: "Server",
      title: "The server answers the pages",
      tag: "how it works",
      body: [
        "The pages don't hold the products themselves. They ask the **server** through **API routes**: small pieces of server code that each answer one web address.",
        "ShopFast has two: `GET /api/products` and `POST /api/checkout`. **Next.js 15** runs both the pages and the routes.",
      ],
      changes: ["Server added with two API routes"],
      add: ["server-zone", "server", "pages-server"],
      focus: ["pages", "server", "pages-server", "server-zone"],
      flows: [
        { edge: "pages-server", kind: "request", count: 2 },
        { edge: "pages-server", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      metrics: { routes: "2" },
      ticks: [0],
    },
    {
      short: "Database",
      title: "Products and prices live in a database",
      tag: "how it works",
      body: [
        "The product list and every price are kept in a **database**: an organised store of data that the app can search. ShopFast uses **Supabase Postgres**.",
        "The server reads it through `lib/db.ts`.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Lesson 03 opens up how ShopFast connects to its database, from the server and from the browser." },
      add: ["db", "server-db"],
      focus: ["server", "db", "server-db"],
      flows: [
        { edge: "server-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "server-db", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      metrics: { data: "Supabase" },
      ticks: [1],
    },
    {
      short: "Stripe",
      title: "Stripe takes the payments",
      tag: "partner",
      body: [
        "ShopFast doesn't take payments itself. **Stripe**, an outside payments company, does. When a shopper buys, the server asks Stripe to start a payment.",
        "That call lives in `app/api/checkout/route.ts`.",
      ],
      add: ["stripe", "server-stripe"],
      focus: ["server", "stripe", "server-stripe"],
      flows: [
        { edge: "server-stripe", kind: "request", count: 1 },
        { edge: "server-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      metrics: { pay: "Stripe" },
      ticks: [2],
    },
    {
      short: "Browsing",
      title: "Browsing, end to end",
      tag: "how it works",
      body: [
        "A shopper opens the product list. The page calls `GET /api/products`, the server reads products and prices from the database, and the list comes back.",
        "In the analysis, one call to that route takes about 40 ms.",
      ],
      focus: ["client", "pages", "server", "db", "client-pages", "pages-server", "server-db", "browser-zone", "server-zone"],
      flows: [
        { edge: "client-pages", kind: "request", count: 1 },
        { edge: "pages-server", kind: "request", count: 1, speed: 2 },
        { edge: "server-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "pages-server", dir: "back", kind: "response", count: 1, speed: 2.4 },
      ],
      badges: { "pages-server": "~40 ms" },
    },
    {
      short: "Buying",
      title: "Buying, end to end",
      tag: "how it works",
      body: [
        "The shopper clicks Buy. The page calls `POST /api/checkout`, the server asks Stripe for a payment page, and the shopper is sent to Stripe to pay.",
        "Creating that Stripe payment takes about 300 ms.",
      ],
      focus: ["client", "pages", "server", "stripe", "client-pages", "pages-server", "server-stripe", "browser-zone", "server-zone"],
      flows: [
        { edge: "pages-server", kind: "request", count: 1, speed: 2 },
        { edge: "server-stripe", kind: "request", count: 1, speed: 2.4 },
        { edge: "server-stripe", dir: "back", kind: "response", count: 1, speed: 2.4 },
      ],
      badges: { "server-stripe": "~300 ms" },
    },
    {
      short: "Folders",
      title: "The lessons follow your folders",
      tag: "overview",
      body: [
        "Each part maps to a place in the code. The pages live in `app/`, the API routes in `app/api/`, and the database connections in `lib/`.",
        "The next lessons follow the same split: **Pages & API** first, then **Data**.",
      ],
      callout: { kind: "key", title: "Key idea", text: "One lesson per part of the code: when you open a folder in your editor, you'll know which lesson explains it." },
      focus: ["pages", "server", "db"],
      badges: { pages: "app/", server: "app/api/", db: "via lib/" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "The whole of ShopFast",
      tag: "overview",
      body: [
        "Shoppers use the **pages** in their browser. The pages ask the **server**'s API routes, which read products and prices from the **database** and ask **Stripe** to take payments.",
        "Next: how the product page loads, request by request.",
      ],
      flows: [
        { edge: "client-pages", kind: "request", count: 1 },
        { edge: "pages-server", kind: "request", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.6 },
        { edge: "server-stripe", kind: "request", count: 1 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
