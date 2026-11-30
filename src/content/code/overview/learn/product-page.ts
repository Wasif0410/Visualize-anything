import type { Lesson } from "../../../../types";

/**
 * Learn 02a (mirrors `app/products/page.tsx` + `app/api/products/route.ts`).
 * How the product list loads, request by request: the page, one GET to the
 * API route, one query for the products, one query per product for prices,
 * the answer coming back, and what the call count means with many users.
 * The judgement ("N+1 query") is left to Errors mode; this lesson only shows
 * what the code does and how many calls it makes.
 * Layout (grid units): one row, left to right: shopper, page, route, database.
 */
export const lesson: Lesson = {
  id: "product-page",
  chapter: "pages-api",
  title: "How the Product Page Loads",
  summary: "Follow one visit to the product list, request by request, and count every database call it makes.",
  minutes: 4,
  level: "Beginner",
  learn: [
    "How the page asks the server for data",
    "How the API route reads products and prices",
    "Why one page view makes 51 database calls",
    "What that means with many users",
  ],
  metrics: [
    { key: "api", label: "API calls", icon: "link" },
    { key: "dbcalls", label: "DB calls", icon: "database" },
    { key: "load", label: "Page load", icon: "clock" },
  ],
  nodes: [
    { id: "browser-zone", shape: "zone", x: 1.6, y: 6.4, w: 6.4, h: 3.2, label: "In the browser", tone: "lime" },
    { id: "client", shape: "laptop", x: 0, y: 6.4, label: "Shopper", sublabel: "opens /products", icon: "user", tone: "blue" },
    { id: "products-page", shape: "cube", x: 3.2, y: 6.4, label: "Products page", sublabel: "app/products/page.tsx", icon: "globe", tone: "lime" },
    { id: "server", shape: "zone", x: 6.4, y: 6.4, w: 3.2, h: 3.2, label: "Next.js server", tone: "blue" },
    { id: "products-route", shape: "hex", size: 1.15, x: 6.4, y: 6.4, label: "Products API", sublabel: "api/products", icon: "code", tone: "blue", model: "module" },
    { id: "db", shape: "cylinder", x: 9.6, y: 6.4, label: "Database", sublabel: "Supabase Postgres", icon: "database", tone: "violet" },
  ],
  edges: [
    { id: "client-page", from: "client", to: "products-page", label: "opens /products" },
    { id: "page-route", from: "products-page", to: "products-route", label: "GET /api/products" },
    { id: "route-db-products", from: "products-route", to: "db", label: "1 query: all products" },
    { id: "route-db-prices", from: "products-route", to: "db", label: "1 query per product" },
  ],
  steps: [
    {
      short: "Problem",
      title: "A shopper opens the product list",
      tag: "problem",
      body: [
        "A shopper goes to `/products` and expects a list of products with prices, ready to buy.",
        "Behind that one page is a short chain of requests. This lesson follows each one, in order, and counts them.",
      ],
      add: ["browser-zone", "client"],
      metrics: { api: "0", dbcalls: "0" },
    },
    {
      short: "Page",
      title: "The page starts empty",
      tag: "how it works",
      body: [
        "`app/products/page.tsx` is the product list. It runs in the shopper's browser, and when it first appears it has no products in it yet.",
        "So the first thing it does is ask the server for them.",
      ],
      changes: ["Products page added: runs in the browser"],
      add: ["products-page", "client-page"],
      focus: ["client", "products-page", "client-page", "browser-zone"],
      flows: [
        { edge: "client-page", kind: "request", count: 1 },
        { edge: "client-page", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      badges: { "products-page": "no products" },
    },
    {
      short: "Request",
      title: "One request to the API",
      tag: "how it works",
      body: [
        "The page sends one **request**, `GET /api/products`, to an **API route**: server code that answers that web address. GET means \"please send me data\".",
        "In the analysis, one call takes about 40 ms.",
      ],
      changes: ["Products API route added on the server"],
      add: ["server", "products-route", "page-route"],
      focus: ["products-page", "products-route", "page-route", "server"],
      flows: [{ edge: "page-route", kind: "request", count: 1 }],
      badges: { "page-route": "~40 ms" },
      metrics: { api: "1" },
      ticks: [0],
    },
    {
      short: "Products",
      title: "Query 1: the product list",
      tag: "how it works",
      body: [
        "The route lives in `app/api/products/route.ts`. It first asks the database for the whole product list in a single **query**: one question sent to the database.",
      ],
      add: ["db", "route-db-products"],
      focus: ["products-route", "db", "route-db-products", "server"],
      flows: [
        { edge: "route-db-products", kind: "request", count: 1 },
        { edge: "route-db-products", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      badges: { db: "1 query" },
      metrics: { dbcalls: "1" },
    },
    {
      short: "Prices",
      title: "Then one query per product",
      tag: "how it works",
      body: [
        "Next, the route **loops** over the products and asks the database for each product's price separately (`app/api/products/route.ts:7–9`).",
        "With 50 products, that is 50 more queries, about 4 ms each when the database is idle.",
      ],
      add: ["route-db-prices"],
      focus: ["products-route", "db", "route-db-prices", "server"],
      flows: [
        { edge: "route-db-prices", kind: "request", count: 3, speed: 1.5 },
        { edge: "route-db-prices", dir: "back", kind: "response", count: 3, speed: 1.5 },
      ],
      badges: { "route-db-prices": "×50" },
      metrics: { dbcalls: "51" },
      ticks: [1],
    },
    {
      short: "Count",
      title: "51 database calls for one page view",
      tag: "how it works",
      body: [
        "Add them up: 1 query for the list plus 50 for the prices makes **51 database calls** every time someone opens the page.",
        "Each one is a separate trip from the server to the database and back.",
      ],
      callout: { kind: "key", title: "Key idea", text: "The number of calls follows the number of products: more products means more trips to the database for every visit." },
      focus: ["products-route", "db", "route-db-products", "route-db-prices", "server"],
      flows: [
        { edge: "route-db-products", kind: "request", count: 1, speed: 2 },
        { edge: "route-db-prices", kind: "request", count: 3, speed: 1.5 },
        { edge: "route-db-prices", dir: "back", kind: "response", count: 3, speed: 1.5 },
      ],
      badges: { db: "51 calls" },
      ticks: [2],
    },
    {
      short: "Response",
      title: "The list comes back",
      tag: "how it works",
      body: [
        "Once every price is in, the route sends the full list back to the page as **JSON**: plain text data a program can read.",
        "The page then draws each product with its Buy button.",
      ],
      focus: ["client", "products-page", "products-route", "client-page", "page-route", "browser-zone", "server"],
      flows: [
        { edge: "page-route", dir: "back", kind: "response", count: 2, speed: 1.8 },
        { edge: "client-page", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { "products-page": "50 products" },
      metrics: { load: "fast at 10 users" },
    },
    {
      short: "Many users",
      title: "What happens with many users",
      tag: "quality",
      body: [
        "With 10 users everything is fast. At 10,000 users the estimate is 1,000 requests a second, so the database gets **50,000 calls a second**.",
        "A page then takes **about 4.1 s** to load, almost all of it waiting on the database.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "This gets slow as more people shop at once. Errors mode explains why and shows the fix." },
      focus: ["products-route", "db", "route-db-prices", "route-db-products", "server"],
      flows: [
        { edge: "page-route", kind: "request", count: 3, speed: 1.5 },
        { edge: "route-db-prices", kind: "request", count: 3, speed: 1.5 },
        { edge: "route-db-products", kind: "request", count: 2, speed: 1.5 },
      ],
      badges: { db: "50,000/s" },
      metrics: { load: "4.1 s at 10k" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "One page, 51 calls",
      tag: "recap",
      body: [
        "The page asks `GET /api/products` once. The route reads the product list in one query, then each price in its own query: **51 database calls** per page view.",
        "Next: what happens when the shopper clicks Buy.",
      ],
      flows: [
        { edge: "client-page", kind: "request", count: 1 },
        { edge: "page-route", kind: "request", count: 1 },
        { edge: "route-db-products", kind: "request", count: 1, speed: 1.8 },
        { edge: "route-db-prices", kind: "request", count: 2, speed: 1.6 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
