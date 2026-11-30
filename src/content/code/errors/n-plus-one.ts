import type { Lesson } from "../../../types";

/**
 * Error: the N+1 query on the products page (finding f-n-plus-one).
 * Facts: content/FACTS.md ("How a product page loads", "Load numbers").
 * Layout (grid units): the visitor on the left, the server in the middle,
 * the database at the back right, the cache (added by the fix) at the front right.
 */
export const lesson: Lesson = {
  id: "n-plus-one",
  chapter: "errors",
  title: "One database call per product",
  summary: "The products page asks the database 51 times per visit. Fine for 10 users, a 4-second page for 10,000.",
  minutes: 4,
  level: "Inside",
  findingId: "f-n-plus-one",
  learn: [
    "What an N+1 query is",
    "The exact line in the products route",
    "Why it only hurts once you have real traffic",
    "How one batched query and a cache fix it",
  ],
  metrics: [
    { key: "queries", label: "Price queries", icon: "database" },
    { key: "page", label: "Page at 10k users", icon: "clock" },
    { key: "db", label: "Database", icon: "chart" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 2, y: 9, label: "Browser", sublabel: "/products page", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 7, y: 6, label: "Next.js", sublabel: "/api/products", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 12, y: 3, label: "Supabase", sublabel: "Postgres", icon: "database", tone: "violet" },
    { id: "ghost-cache", shape: "hex", size: 0.85, x: 12, y: 9, label: "Cache", sublabel: "60 s", icon: "bolt", tone: "violet" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "GET /api/products" },
    { id: "e-server-db", from: "server", to: "db", label: "one query per product" },
    { id: "e-server-db-batch", from: "server", to: "db", label: "one batched query" },
    { id: "e-server-cache", from: "server", to: "ghost-cache", label: "cache lookup" },
  ],
  steps: [
    {
      short: "Problem",
      title: "The products page slows down as you grow",
      tag: "problem",
      body: [
        "A visitor opens the **products page** of ShopFast to see what's for sale and what it costs.",
        "Today that page works. With a lot of visitors at once, it would take seconds to load. This lesson shows why.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Code that is fast for a handful of people can still fall over with many. The number of database calls per page is what decides it." },
      add: ["client"],
    },
    {
      short: "Request",
      title: "The page asks the server for products",
      tag: "how it works",
      body: [
        "The page runs in the visitor's browser. It calls `GET /api/products` on your Next.js server, about 40 ms per call.",
        "The server's job is to send back every product with its price.",
      ],
      add: ["server", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1 },
        { edge: "e-client-server", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
    },
    {
      short: "51 calls",
      title: "One query for the list, then one per price",
      tag: "problem",
      body: [
        "The route loads the product list in one query. Then it **loops over the products and asks the database for each price separately**.",
        "With 50 products, that is **51 database calls** for a single page view.",
      ],
      callout: { kind: "key", title: "Key idea", text: "An **N+1 query**: one call for a list, then one more for every item in it. N items means N+1 trips to the database." },
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 4, speed: 1.5 }],
      badges: { db: "51 calls" },
      metrics: { queries: "50 per page" },
      status: { db: "warning" },
      ticks: [0],
    },
    {
      short: "The line",
      title: "Where it happens in the code",
      tag: "problem",
      body: [
        "It's in `app/api/products/route.ts:7`. A `for` loop goes through `products`, and line 8 awaits `db.from('prices')` once per product.",
        "Each call waits for the one before it, so the page waits for all of them.",
      ],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 4, speed: 1.5 }],
      badges: { server: "route.ts:7", db: "51 calls" },
      ticks: [1],
    },
    {
      short: "10 users",
      title: "With 10 users, nobody notices",
      tag: "today",
      body: [
        "Each database call takes about 4 ms when the database is idle. At 10 users, everything is fast and healthy.",
        "That's why this kind of bug survives testing: it only shows up under real traffic.",
      ],
      focus: ["client", "server", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 1, speed: 2.4 },
        { edge: "e-server-db", kind: "request", count: 2, speed: 2 },
      ],
      badges: { client: "10 users" },
      status: { db: "ok" },
      metrics: { db: "healthy" },
    },
    {
      short: "10k users",
      title: "With 10,000 users, the database drowns",
      tag: "problem",
      body: [
        "At 10,000 users, about 1,000 page requests arrive each second. Times 50 price queries, the database gets **50,000 calls a second**, far past its 2,000.",
        "A page now takes **about 4.1 s** to load (estimate). Real visitors give up and leave.",
      ],
      callout: { kind: "watch", title: "What users feel", text: "A product page that hangs for four seconds. Most of that time is spent waiting in the database queue." },
      focus: ["client", "server", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 4, speed: 1.5 },
      ],
      badges: { client: "10,000 users", db: "50,000 calls/s" },
      status: { db: "critical" },
      metrics: { page: "~4.1 s", db: "overloaded" },
      ticks: [2],
    },
    {
      short: "Batch",
      title: "Fix, part 1: ask for all prices at once",
      tag: "solution",
      body: [
        "Instead of 50 separate price queries, the route asks once: `WHERE product_id IN (…)`. One trip brings back every price.",
      ],
      changes: ["50 price queries per page become 1"],
      add: ["e-server-db-batch"],
      remove: ["e-server-db"],
      focus: ["server", "db", "e-server-db-batch"],
      flows: [
        { edge: "e-server-db-batch", kind: "request", count: 1 },
        { edge: "e-server-db-batch", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { db: "1 price query" },
      metrics: { queries: "1 per page" },
    },
    {
      short: "Cache",
      title: "Fix, part 2: keep the list for 60 seconds",
      tag: "solution",
      body: [
        "A **cache** keeps the product list in fast memory for 60 s, so most visits never touch the database at all.",
        "Together, a page at 10,000 users drops to **about 90 ms** (estimate), and the database stays healthy.",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to change `app/api/products/route.ts` and add `lib/cache.ts`. **Preview on map** shows the result first." },
      changes: ["Product list cached for 60 s in `lib/cache.ts`"],
      add: ["ghost-cache", "e-server-cache"],
      focus: ["server", "ghost-cache", "db", "e-server-cache", "e-server-db-batch"],
      flows: [
        { edge: "e-server-cache", kind: "request", count: 2, speed: 1.6 },
        { edge: "e-server-cache", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      badges: { "ghost-cache": "60 s" },
      status: { db: "ok", "ghost-cache": "ok" },
      metrics: { page: "~90 ms", db: "healthy" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: fewer trips, faster pages",
      tag: "overview",
      body: [
        "The route made one database call per product: an **N+1 query** at `app/api/products/route.ts:7`. Harmless at 10 users, about 4.1 s per page at 10,000.",
        "One batched query plus a 60-second cache brings it to about 90 ms. **Fix prompt** hands the change to your agent.",
      ],
      flows: [
        { edge: "e-client-server", kind: "request", count: 2, speed: 2 },
        { edge: "e-server-cache", kind: "request", count: 1, speed: 2 },
      ],
      badges: { client: "~90 ms" },
      ticks: [0, 1, 2, 3],
    },
  ],
};
