import type { Lesson } from "../../../types";

/**
 * Improve 1. Caching: why the product page takes about 4.1 s at 10,000 users, and how
 * batching the price query plus a 60 s cache brings it to about 90 ms.
 * Layout (grid units): a row browser → server → database, with the cache box
 * beside the database, where the server can ask it first.
 */
export const lesson: Lesson = {
  id: "caching",
  chapter: "scale",
  title: "Caching",
  summary: "Why the product page takes 4.1 s at 10,000 users, and how a cache in front of the database brings it to about 90 ms.",
  minutes: 4,
  level: "Inside",
  findingId: "f-no-cache",
  learn: [
    "Why the page slows down as users grow",
    "What a cache does",
    "Why one batched query beats 50 small ones",
    "What the fix changes on your map",
  ],
  metrics: [
    { key: "users", label: "Users", icon: "users" },
    { key: "page", label: "Page load", icon: "clock" },
    { key: "calls", label: "DB calls/view", icon: "database" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 0, y: 0, label: "Browser", sublabel: "the shopper", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "API routes", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 6.4, y: 0, size: 1.1, label: "Postgres", sublabel: "Supabase", icon: "database", tone: "violet" },
    { id: "ghost-cache", shape: "hex", x: 6.4, y: -3.2, size: 0.9, label: "Cache", sublabel: "60 s", icon: "bolt", tone: "violet", status: "missing" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "GET /api/products" },
    { id: "e-server-db", from: "server", to: "db", label: "price per product" },
    { id: "e-server-cache", from: "server", to: "ghost-cache", label: "cache lookup" },
  ],
  steps: [
    {
      short: "Problem",
      title: "Fast for 10 users, slow for 10,000",
      tag: "problem",
      body: [
        "ShopFast's product page feels instant with a handful of visitors. With **10,000 users** it takes about **4.1 seconds** to load.",
        "Let's find out why, one piece at a time.",
      ],
      add: ["client"],
      metrics: { users: "10", page: "fast" },
    },
    {
      short: "Server",
      title: "The page asks the server for products",
      tag: "how it works",
      body: [
        "The products page runs in the shopper's browser. It calls `GET /api/products` on the **server**, about 40 ms per call.",
      ],
      add: ["server", "e-client-server"],
      focus: ["client", "server", "e-client-server"],
      flows: [{ edge: "e-client-server", kind: "request", count: 1, speed: 2.4 }],
    },
    {
      short: "50 queries",
      title: "One database call per product",
      tag: "problem",
      body: [
        "The route loads the product list, then **loops over the products and asks the database for each price** (`app/api/products/route.ts:7`).",
        "With 50 products that is **51 database calls** for one page view. Engineers call this an **N+1 query**.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Each call is cheap on its own, about 4 ms. The cost is the count: it grows with every product and every visitor." },
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 3, speed: 1.6 }],
      badges: { "e-server-db": "51 per view" },
      metrics: { calls: "51" },
    },
    {
      short: "Overload",
      title: "At 10,000 users the database falls over",
      tag: "problem",
      body: [
        "About 10% of users are active each second, so 10,000 users send 1,000 requests a second. Times 50 price lookups, the database gets **50,000 calls a second**.",
        "It handles about 2,000. Calls queue up: a page takes about **4.1 s**, nearly all of it waiting on the database.",
      ],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 4, speed: 1.2 },
      ],
      badges: { db: "50k calls/s", "e-server-db": "4,000 ms" },
      status: { db: "critical" },
      metrics: { users: "10,000", page: "~4.1 s (est.)" },
      ticks: [0],
    },
    {
      short: "Cache",
      title: "Principle: don't ask the same question twice",
      tag: "how it works",
      body: [
        "A **cache** keeps answers you just looked up in fast memory, so the next visitor gets them without asking the database again.",
        "Product prices don't change every second. Keeping the list for **60 seconds** answers thousands of visitors from one lookup.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Put the cache in front of the slow thing. The fastest database call is the one you never make." },
      add: ["ghost-cache", "e-server-cache"],
      focus: ["server", "ghost-cache", "e-server-cache"],
      flows: [{ edge: "e-server-cache", kind: "request", count: 1, speed: 2.4 }],
      ticks: [1],
    },
    {
      short: "Batch",
      title: "Principle: one question, not fifty",
      tag: "quality",
      body: [
        "The fix also **batches** the price lookups into one query: `WHERE product_id IN (…)`. One database call per page view instead of 51.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Batching fixes the N+1 query at its root. The cache then takes most of what is left off the database." },
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 1, speed: 2.4 }],
      badges: { "e-server-db": "1 per view" },
      metrics: { calls: "1" },
      ticks: [2],
    },
    {
      short: "Fixed",
      title: "The cache becomes real",
      tag: "solution",
      body: [
        "**Fix prompt** asks your agent for one batched query in `app/api/products/route.ts` and a 60 s cache in `lib/cache.ts`. **Preview on map** shows it first.",
        "At 10,000 users the database is healthy again and a page takes about **90 ms**.",
      ],
      changes: ["Cache box added in front of the database", "Price lookups: 51 per view → 1", "Page load at 10,000 users: about 4.1 s → 90 ms (estimate)"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-cache", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 1, speed: 2.4 },
      ],
      badges: { "ghost-cache": "60 s", "e-server-db": "1 per view" },
      status: { "ghost-cache": "ok", db: "ok" },
      metrics: { page: "~90 ms (est.)" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Recap: scale by asking less",
      tag: "overview",
      body: [
        "The page was slow because every visit made 51 database calls. Batching made it one; the cache answers repeat visitors from memory.",
        "Try it in the **Load lab**: drag the users slider and watch the database turn red, then green.",
      ],
      focus: [],
      flows: [{ edge: "e-server-cache", kind: "request", count: 2, speed: 2 }],
      ticks: [0, 1, 2, 3],
    },
  ],
};
