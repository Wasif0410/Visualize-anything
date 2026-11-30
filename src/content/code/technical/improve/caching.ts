import type { Lesson } from "../../../../types";

/**
 * Improve 1. Caching (finding f-no-cache). The N+1 lesson covers batching and a basic 60 s cache;
 * this one goes deeper on caching itself: cache-aside, hit rate, TTL vs invalidation, the stampede,
 * in-process vs shared caches, and what a cache can't fix.
 * Facts: app/api/products/route.ts, app-model.json (latencies, capacities), content/FACTS.md (Concepts).
 * Numbers follow src/code/model/simulate.ts: rps = users × 10%, slowdown = 1 / (1 − utilisation).
 * Layout (grid units): a row browser → server → database, the cache beside the database,
 * and a second server (added late) next to the cache.
 */
export const lesson: Lesson = {
  id: "caching",
  chapter: "scale",
  title: "Caching",
  summary: "How a cache cuts database load: cache-aside, hit rate, stale data, stampedes, and why a cache hides problems it doesn't fix.",
  minutes: 8,
  level: "Intermediate",
  findingId: "f-no-cache",
  learn: [
    "How cache-aside works, step by step",
    "Why hit rate decides the database's load",
    "TTL or invalidation: how old a copy may get",
    "What a cache stampede is and how to stop it",
    "Shared caches, and what a cache can't fix",
  ],
  metrics: [
    { key: "hit", label: "Hit rate", icon: "bolt" },
    { key: "dbq", label: "DB queries/s", icon: "database" },
    { key: "stale", label: "Oldest copy", icon: "clock" },
  ],
  nodes: [
    { id: "client", shape: "laptop", x: 0, y: 0, label: "Browser", sublabel: "the shopper", icon: "user", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 3.2, y: 0, size: 1.2, label: "Next.js", sublabel: "API routes", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 6.4, y: 0, size: 1.1, label: "Postgres", sublabel: "Supabase", icon: "database", tone: "violet" },
    { id: "ghost-cache", shape: "hex", x: 6.4, y: -3.2, size: 0.9, label: "Cache", sublabel: "60 s TTL", icon: "bolt", tone: "violet", status: "missing" },
    { id: "server-2", shape: "hex", x: 3.2, y: -3.2, size: 0.85, label: "Server 2", sublabel: "same code", icon: "server", tone: "blue" },
  ],
  edges: [
    { id: "e-client-server", from: "client", to: "server", label: "GET /api/products" },
    { id: "e-server-db", from: "server", to: "db", label: "products + prices" },
    { id: "e-server-cache", from: "server", to: "ghost-cache", label: "cache lookup" },
    { id: "e-client-server2", from: "client", to: "server-2", label: "GET /api/products" },
    { id: "e-server2-cache", from: "server-2", to: "ghost-cache" },
  ],
  steps: [
    {
      short: "Problem",
      title: "The same list, built for every visitor",
      tag: "problem",
      body: [
        "Every visitor to ShopFast's products page gets the **same product list**. Yet `GET /api/products` builds it from scratch on every request.",
        "At 10,000 users that is about **1,000 identical requests a second** (10% of users active at once, an estimate).",
      ],
      callout: { kind: "key", title: "Key idea", text: "A cache pays off when many people ask the same question. A product list that changes a few times a day is the textbook case." },
      add: ["server"],
      badges: { server: "1,000 req/s" },
      metrics: { hit: "no cache" },
    },
    {
      short: "Database",
      title: "Each request asks Postgres again",
      tag: "today",
      body: [
        "Say the N+1 lesson's fix is in: one batched query per page instead of 51. At 10,000 users that is still **1,000 queries a second**, half the database's limit of about 2,000 (estimate).",
        "And that load grows with every new visitor.",
      ],
      add: ["db", "e-server-db"],
      focus: ["server", "db", "e-server-db"],
      flows: [{ edge: "e-server-db", kind: "request", count: 3, speed: 1.6 }],
      badges: { db: "50% busy" },
      metrics: { dbq: "1,000" },
      deeper: {
        text: [
          "From `src/code/model/simulate.ts`: 10,000 users × 10% active = 1,000 requests a second, one query each, against a capacity of about 2,000. Half busy means each query waits about twice as long as on an idle database: 1 / (1 − 0.5) = 2×.",
          "Double the traffic and it reaches its limit. The cache's job is to break the link between visitors and database load.",
        ],
      },
    },
    {
      short: "Cache-aside",
      title: "Cache-aside, step by step",
      tag: "how it works",
      body: [
        "**Cache-aside**: on each request the app 1. looks in the cache; 2. on a **hit**, answers from memory; 3. on a **miss**, asks Postgres and stores the answer with a **TTL**, how long the copy may be kept (60 s here).",
        "The database only hears about misses.",
      ],
      add: ["ghost-cache", "e-server-cache"],
      focus: ["server", "ghost-cache", "db", "e-server-cache", "e-server-db"],
      flows: [
        { edge: "e-server-cache", kind: "request", count: 1, speed: 2 },
        { edge: "e-server-cache", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      status: { "ghost-cache": "ok" },
      badges: { "ghost-cache": "check first" },
      metrics: { stale: "60 s" },
      ticks: [0],
      deeper: {
        text: ["`loadProducts()` is the batched query. `cache` can be a `Map` in memory or a Redis client; the pattern is the same. It is called cache-aside because the cache sits beside the database and the app fills it, rather than the database filling it."],
        code: [{ label: "After (suggested) · app/api/products/route.ts", code: "export async function GET() {\n  const hit = cache.get('products')\n  if (hit) return Response.json(hit)       // hit: no database\n  const products = await loadProducts()    // miss: ask Postgres\n  cache.set('products', products, 60_000)  // keep it for 60 s\n  return Response.json(products)\n}" }],
      },
    },
    {
      short: "Hit rate",
      title: "Hit rate decides what the database feels",
      tag: "how it works",
      body: [
        "**Hit rate** is the share of lookups the cache answers. The database gets only the rest: 1,000 requests a second at a 90% hit rate is 100 queries; at 99%, it's 10.",
        "Each extra nine cuts the database's load tenfold.",
      ],
      callout: { kind: "good", title: "Good to know", text: "ShopFast has one popular key. With a 60 s TTL it misses once a minute: 1 in 60,000 requests at 10,000 users, a hit rate of about 99.998%." },
      add: ["client", "e-client-server"],
      focus: ["client", "server", "ghost-cache", "db", "e-client-server", "e-server-cache", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-cache", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 1, speed: 2.8 },
      ],
      badges: { "ghost-cache": "hit", db: "1 per minute" },
      metrics: { hit: "~99.998%", dbq: "1 per minute" },
      ticks: [1],
      deeper: {
        text: [
          "Database load = requests × (1 − hit rate). That is why teams watch the **miss rate**: 90% and 99% sound close, yet one sends the database 100 queries a second and the other 10.",
          "Hit rate falls when there are many keys, each asked rarely. Cache one entry per search phrase and most phrases are asked once, so the cache adds a step without saving one.",
        ],
      },
    },
    {
      short: "Stale",
      title: "The price: the copy can be out of date",
      tag: "trade-off",
      body: [
        "A cached copy goes **stale** the moment the data changes. With a 60 s TTL, a new price can take up to a minute to show, and a shopper can see the old one.",
        "A shorter TTL is fresher but misses more: 10 s means 6 reloads a minute instead of 1. Tiny for one key; with thousands of keys it adds up.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "The TTL is a business question: how wrong may this be, and for how long? A minute for a product list may be fine. For stock at checkout it may not." },
      focus: ["server", "ghost-cache", "e-server-cache"],
      flows: [{ edge: "e-server-cache", dir: "back", kind: "response", count: 1, speed: 2 }],
      status: { "ghost-cache": "warning" },
      badges: { "ghost-cache": "up to 60 s old" },
    },
    {
      short: "Invalidate",
      title: "Clear the copy when a price changes",
      tag: "solution",
      body: [
        "**Invalidation** removes the cached copy as soon as the data changes. Whoever updates a price also deletes the `products` key, and the next request reloads it fresh.",
        "Keep the TTL as a safety net: an update path that forgets to clear the key is then wrong for 60 s, not forever.",
      ],
      focus: ["server", "ghost-cache", "db", "e-server-cache", "e-server-db"],
      flows: [
        { edge: "e-server-db", kind: "request", count: 1, speed: 2 },
        { edge: "e-server-cache", kind: "event", count: 1, speed: 2 },
      ],
      status: { "ghost-cache": "ok" },
      badges: { "ghost-cache": "deleted" },
      metrics: { stale: "cleared on edit" },
      ticks: [2],
      deeper: {
        text: ["Delete after the write succeeds, not before. Delete first, and a request in between can reload the old price and cache it for another 60 s."],
        code: [{ label: "After (suggested)", code: "export async function updatePrice(id: string, amount: number) {\n  await db.from('prices').update({ amount })\n    .eq('product_id', id)\n  cache.delete('products')   // next GET reloads from Postgres\n}" }],
      },
    },
    {
      short: "Stampede",
      title: "Case: the popular key expires",
      tag: "case",
      body: [
        "When the copy expires, every request that arrives before the reload finishes also misses. If the reload is the 51-query version (about 200 ms), that is **200 requests** reloading at once.",
        "About **10,000 queries** in a fifth of a second, against a limit of about 2,000 a second. Postgres slows, the reload takes longer, more requests miss: a **cache stampede**.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "A stampede hits the most popular key hardest, at the very moment the cache was meant to protect you." },
      focus: ["client", "server", "ghost-cache", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.5 },
        { edge: "e-server-db", kind: "request", count: 4, speed: 1.5 },
      ],
      status: { "ghost-cache": "warning", db: "critical" },
      badges: { "ghost-cache": "expired", db: "200 reloads" },
      metrics: { hit: "0% for 0.2 s", dbq: "10k in 0.2 s" },
      deeper: {
        text: [
          "Working (estimates from app-model.json): 50 price queries × 4 ms, one after another = 200 ms per reload. 1,000 requests a second × 0.2 s = 200 misses. 200 × 51 queries = 10,200 queries.",
          "Batching first shrinks the reload to one fast query, which shrinks both the window and the burst.",
        ],
      },
    },
    {
      short: "Coalesce",
      title: "Fix: one reload, everyone else waits",
      tag: "solution",
      body: [
        "**Request coalescing** lets only one request reload a missing key. The others wait for that same result instead of each asking Postgres.",
        "Or serve the old copy for a moment while one request refreshes it in the background (**stale-while-revalidate**). Either way Postgres sees one reload, not 200.",
      ],
      focus: ["server", "ghost-cache", "db", "e-server-cache", "e-server-db"],
      flows: [
        { edge: "e-server-cache", kind: "request", count: 3, speed: 1.6 },
        { edge: "e-server-db", kind: "request", count: 1, speed: 2.4 },
      ],
      status: { "ghost-cache": "ok", db: "ok" },
      badges: { db: "1 reload" },
      metrics: { hit: "~99.998%", dbq: "1 per minute" },
      ticks: [3],
      deeper: {
        text: ["All misses share one promise, so one reload serves them all. This works inside one server process; with several servers, each still reloads once, which is usually fine."],
        code: [{ label: "After (suggested)", code: "let loading: Promise<Product[]> | undefined\n\nasync function getProducts() {\n  const hit = cache.get('products')\n  if (hit) return hit\n  loading ??= loadProducts()\n    .finally(() => (loading = undefined))\n  const products = await loading  // misses share one reload\n  cache.set('products', products, 60_000)\n  return products\n}" }],
      },
    },
    {
      short: "Shared",
      title: "Two servers, two copies",
      tag: "solution",
      body: [
        "So far the cache is a variable in one server's memory: an **in-process cache**. If ShopFast grows to two servers, each keeps its own copy, expiring at different times and cleared separately.",
        "A **shared cache** such as Redis keeps one copy every server reads. One delete clears it everywhere.",
      ],
      callout: { kind: "watch", title: "The price", text: "A network hop on every lookup (about 2 ms in app-model.json) and one more service to run, pay for and keep alive." },
      add: ["server-2", "e-client-server2", "e-server2-cache"],
      focus: ["client", "server", "server-2", "ghost-cache", "e-client-server", "e-client-server2", "e-server-cache", "e-server2-cache"],
      flows: [
        { edge: "e-client-server2", kind: "request", count: 2, speed: 1.8 },
        { edge: "e-server2-cache", kind: "request", count: 2, speed: 1.8 },
        { edge: "e-server-cache", kind: "request", count: 2, speed: 1.8 },
      ],
      badges: { "ghost-cache": "one copy" },
      deeper: {
        text: ["With in-process caches, N servers mean N misses per TTL and N copies to clear. Each new server also starts with an empty cache (a **cold start**) and sends its first requests straight to the database."],
      },
    },
    {
      short: "Hides",
      title: "Caches hide problems; they don't fix them",
      tag: "insight",
      body: [
        "If the cache empties (a deploy, a restart, Redis down), every request goes to Postgres at once. With the N+1 still in place that is **50,000 queries a second** at 10,000 users. The cache was hiding it.",
        "Rule of thumb: cache what is **read often and changes rarely**, like the product list. Not a checkout, not anything per shopper.",
      ],
      callout: { kind: "key", title: "Key idea", text: "A common wrong move: adding a cache to make a slow query go away. Fix the query first, so the database survives an empty cache. Then cache to save work." },
      focus: ["client", "server", "ghost-cache", "db", "e-client-server", "e-server-db"],
      flows: [
        { edge: "e-client-server", kind: "request", count: 3, speed: 1.5 },
        { edge: "e-server-db", kind: "request", count: 4, speed: 1.2 },
      ],
      status: { "ghost-cache": "warning", db: "critical" },
      badges: { "ghost-cache": "empty", db: "50k queries/s" },
      metrics: { hit: "0%", dbq: "50,000" },
      ticks: [4],
    },
    {
      short: "Recap",
      title: "Recap: cache the common answer, safely",
      tag: "recap",
      body: [
        "**Cache-aside** answers from memory and asks Postgres only on a miss. The **hit rate** decides the load: one key with a 60 s TTL misses once a minute at 10,000 users.",
        "The costs: stale data (TTL plus invalidation), **stampedes** (coalesce reloads), one copy per server (share one in Redis). And a cache hides a slow query; fix that first.",
      ],
      focus: [],
      flows: [
        { edge: "e-client-server", kind: "request", count: 2, speed: 2 },
        { edge: "e-server-cache", kind: "request", count: 2, speed: 2 },
        { edge: "e-server2-cache", kind: "request", count: 1, speed: 2 },
      ],
      status: { "ghost-cache": "ok", db: "ok" },
      badges: { "ghost-cache": "~99.998% hits" },
      metrics: { hit: "~99.998%", dbq: "1 per minute", stale: "cleared on edit" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
