import type { Lesson } from "../../../../types";

/**
 * Error: the N+1 query on the products page (finding f-n-plus-one). The reference code lesson:
 * it follows the whole arc (problem, mechanism, case, fix, trade-off, insight, recap).
 * Facts: app/api/products/route.ts, app-model.json (latencies, capacities) and content/FACTS.md (Concepts).
 * Numbers come from src/code/model/simulate.ts: rps = users × 10%, slowdown = 1 / (1 − utilisation).
 * Layout (grid units): the visitor on the left, the server in the middle,
 * the database at the back right, the cache (added by the fix) at the front right.
 */
export const lesson: Lesson = {
  id: "n-plus-one",
  chapter: "errors",
  title: "One database call per product",
  summary: "The products page asks the database 51 times per visit. Fine for 10 users, a 4-second page for 10,000.",
  minutes: 7,
  level: "Intermediate",
  findingId: "f-n-plus-one",
  learn: [
    "What an N+1 query is, and the exact line",
    "Why it only hurts once you have real traffic",
    "How one batched query and a cache fix it",
    "What the cache costs: prices that can be old",
    "Why running the queries in parallel isn't the fix",
  ],
  metrics: [
    { key: "queries", label: "Queries per page", icon: "database" },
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
        "A visitor opens ShopFast's **products page** to see what's for sale and what it costs.",
        "Today the page works. With thousands of visitors it would take seconds to load, and nothing in a quick test would warn you. This lesson shows why.",
      ],
      callout: { kind: "key", title: "Key idea", text: "What decides whether a page survives traffic is how much work it does per visit, not how fast it feels on your laptop." },
      add: ["client"],
    },
    {
      short: "Request",
      title: "The page asks the server for products",
      tag: "how it works",
      body: [
        "The page runs in the visitor's browser and calls `GET /api/products` on your Next.js server, about 40 ms per call.",
        "That route is a **route handler**: server code that answers one URL. Its job is to send back every product with its price.",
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
      tag: "how it works",
      body: [
        "The route loads the products in one query. Then, at `app/api/products/route.ts:7`, it **loops over them and asks for each price separately**.",
        "With 50 products that is **51 database calls** for one page view: an **N+1 query** (one for the list, plus one per item).",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Each `await` in the loop waits for the call before it, so the trips add up one after another: 50 × 4 ms = 200 ms, before any traffic at all." },
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 4, speed: 1.5 }],
      badges: { server: "route.ts:7", db: "51 calls" },
      metrics: { queries: "51" },
      status: { db: "warning" },
      ticks: [0],
      deeper: {
        text: ["`products` comes back from one query on line 5. The loop then runs one `SELECT` on `prices` per product, and each `await` blocks the next. Fifty products means fifty round trips to Postgres, in series."],
        code: [{ label: "Before · app/api/products/route.ts:7", code: "  for (const p of products) {\n    p.price = await db.from('prices').select().eq('product_id', p.id)\n  }" }],
      },
    },
    {
      short: "10 users",
      title: "With 10 users, nobody notices",
      tag: "today",
      body: [
        "At 10 users, about 1 page is requested a second, so the database sees about 50 queries a second against a limit of about 2,000. Everything is fast.",
        "That's why this bug survives testing: it only shows up under real traffic.",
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
      title: "Case: 10,000 users at once",
      tag: "case",
      body: [
        "About 10% of users are active at any moment, so 10,000 users send about **1,000 pages a second**. Times 50 price queries, that's **50,000 queries a second** against a limit of about 2,000.",
        "Queries queue up, and a page takes **about 4.1 s** (estimate). Visitors give up and leave.",
      ],
      callout: { kind: "watch", title: "What users feel", text: "A product page that hangs for four seconds. Almost all of that time is spent waiting in the database's queue." },
      focus: ["client", "server", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 4, speed: 1.5 },
      ],
      badges: { client: "10,000 users", db: "50,000 calls/s" },
      status: { db: "critical" },
      metrics: { page: "~4.1 s", db: "overloaded" },
      ticks: [1],
      deeper: {
        text: [
          "The estimate uses one simple queueing curve: slowdown = 1 / (1 − utilisation). The database is far past its limit, so it is capped at 95% busy, a 20× slowdown.",
          "Price queries: 4 ms × 50 × 20 = 4,000 ms. The request to the server: 40 ms × 2 (it is 50% busy) = 80 ms. Total ≈ 4.1 s.",
        ],
      },
    },
    {
      short: "Batch",
      title: "Fix, part 1: ask for all prices at once",
      tag: "solution",
      body: [
        "Instead of 50 price queries, the route asks once for every price whose `product_id` is in the list: `WHERE product_id IN (…)`. One trip brings them all back.",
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
      metrics: { queries: "2" },
      deeper: {
        text: ["Supabase's `.in()` filter becomes SQL `IN (…)`. The prices are then matched to products in memory, which is cheap: it's 50 items, not 50 network trips."],
        code: [{ label: "After (suggested)", code: "const ids = products.map((p) => p.id)\nconst { data: prices } = await db\n  .from('prices').select().in('product_id', ids)\nfor (const p of products)\n  p.price = prices.filter((x) => x.product_id === p.id)" }],
      },
    },
    {
      short: "Cache",
      title: "Fix, part 2: keep the list for 60 seconds",
      tag: "solution",
      body: [
        "A **cache** keeps the finished product list in fast memory. This one uses **cache-aside**: check the cache first, and only on a miss ask the database and store the answer.",
        "With a 60-second **TTL** (time to live), a page at 10,000 users drops to **about 90 ms** (estimate).",
      ],
      callout: { kind: "good", title: "Fix prompt", text: "The prompt asks your agent to change `app/api/products/route.ts` and add `lib/cache.ts`." },
      changes: ["Product list cached for 60 s in `lib/cache.ts`"],
      add: ["ghost-cache", "e-server-cache"],
      focus: ["server", "ghost-cache", "db", "e-server-cache", "e-server-db-batch"],
      flows: [
        { edge: "e-server-cache", kind: "request", count: 2, speed: 1.6 },
        { edge: "e-server-cache", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      badges: { "ghost-cache": "hit" },
      status: { db: "ok", "ghost-cache": "ok" },
      metrics: { page: "~90 ms", db: "healthy" },
      ticks: [2],
      deeper: {
        code: [{ label: "After (suggested) · lib/cache.ts", code: "let hit: { at: number; data: unknown } | undefined\n\nexport async function cached(load: () => Promise<unknown>) {\n  if (hit && Date.now() - hit.at < 60_000) return hit.data\n  hit = { at: Date.now(), data: await load() }\n  return hit.data\n}" }],
      },
    },
    {
      short: "Old prices",
      title: "The price: a cache can show old prices",
      tag: "trade-off",
      body: [
        "A cached copy can be **stale**. If you change a price, visitors can see the old one for up to 60 seconds, and could check out at it.",
        "A shorter TTL means fresher prices but more database load. Clearing the cache whenever a price changes (**invalidation**) gives both, at the cost of more code.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "This cache lives inside one server process. Run three servers and you have three copies that can disagree; a shared cache such as Redis fixes that." },
      focus: ["server", "ghost-cache", "e-server-cache"],
      flows: [{ edge: "e-server-cache", dir: "back", kind: "response", count: 1, speed: 2 }],
      badges: { "ghost-cache": "up to 60 s old" },
      status: { "ghost-cache": "warning" },
      ticks: [3],
      deeper: {
        text: ["When the 60 seconds run out, every request that arrives before the first reload finishes also misses, and they all hit the database at once: a **cache stampede**. Letting one request reload while the others wait, or reloading a little early, avoids it."],
      },
    },
    {
      short: "Parallel?",
      title: "Why running them in parallel isn't the fix",
      tag: "insight",
      body: [
        "A tempting fix is `Promise.all`: send all 50 price queries at once. One page gets faster, but the database still does 50 queries per visit, so at 10,000 users it drowns just the same.",
        "The rule of thumb: count **queries per page**, not milliseconds. Fix the count first.",
      ],
      callout: { kind: "key", title: "Key idea", text: "N+1 queries hide well: ORMs and helper functions often run a query per item for you. Logging the number of queries per request is how teams catch them." },
      focus: ["server", "db", "e-server-db-batch"],
      flows: [{ edge: "e-server-db-batch", kind: "request", count: 1 }],
      badges: { db: "count, not ms" },
      status: { "ghost-cache": "ok" },
      ticks: [4],
    },
    {
      short: "Recap",
      title: "Recap: fewer trips, faster pages",
      tag: "recap",
      body: [
        "The route made one database call per product at `app/api/products/route.ts:7`: an **N+1 query**. Harmless at 10 users, about 4.1 s per page at 10,000.",
        "One batched query plus a 60-second cache brings it to about 90 ms, at the cost of prices up to a minute old. **Fix prompt** hands the change to your agent.",
      ],
      focus: [],
      flows: [
        { edge: "e-client-server", kind: "request", count: 2, speed: 2 },
        { edge: "e-server-cache", kind: "request", count: 1, speed: 2 },
      ],
      badges: { client: "~90 ms" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
