import type { Lesson } from "../../../../types";

/**
 * Learn 02a (mirrors `app/products/page.tsx` + `app/api/products/route.ts`).
 * How the product list loads: a client component that arrives empty, fetches in an effect,
 * a route that makes 51 queries in series, and the JSON coming back. The case is a failed
 * query silently emptying the page; the trade-off is the browser-side waterfall; the insight
 * is that the 50 price queries feed data the page never draws. The N+1 itself is covered
 * in depth by the Errors tab.
 * Facts: app/products/page.tsx, app/api/products/route.ts, app-model.json. Concepts: content/FACTS.md.
 * Layout (grid units): one row, left to right: shopper, page, route, database.
 */
export const lesson: Lesson = {
  id: "product-page",
  chapter: "pages-api",
  title: "How the Product Page Loads",
  summary: "One visit to the product list: an empty page, one request, 51 queries, and what each link in that chain costs.",
  minutes: 6,
  level: "Beginner",
  learn: [
    "How a client component loads its data after it appears",
    "What the products route does, query by query",
    "How one failed query leaves the page empty",
    "What fetching in the browser costs: a waterfall",
    "Why most of the route's work is for data the page never shows",
  ],
  metrics: [
    { key: "api", label: "API calls", icon: "link" },
    { key: "dbcalls", label: "DB calls", icon: "database" },
    { key: "shown", label: "Products shown", icon: "globe" },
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
      title: "What does it take to show 50 products?",
      tag: "problem",
      body: [
        "A shopper opens `/products` and expects a list of products, ready to buy.",
        "That one page sets off a chain: the page, a request, a route and 51 database queries. Each link waits for the one before it. This lesson follows the chain and asks what each link costs.",
      ],
      callout: { kind: "key", title: "Key idea", text: "A page is as slow as the steps it waits on one after another. Map the chain first; then you know what to shorten." },
      add: ["browser-zone", "client"],
      metrics: { api: "0", dbcalls: "0", shown: "0" },
    },
    {
      short: "Empty page",
      title: "The page arrives empty",
      tag: "how it works",
      body: [
        "`app/products/page.tsx` starts with `'use client'`, so it is a **client component**: its code runs in the shopper's browser. It starts with an empty list, `useState<Product[]>([])` on line 8.",
        "So the first thing the shopper sees is a heading and no products.",
      ],
      changes: ["Products page added: runs in the browser"],
      add: ["products-page", "client-page"],
      focus: ["client", "products-page", "client-page", "browser-zone"],
      flows: [
        { edge: "client-page", kind: "request", count: 1 },
        { edge: "client-page", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      badges: { "products-page": "empty list" },
      deeper: {
        text: ["React **effects** don't run on the server. The HTML that arrives holds only the empty state; the browser downloads the JavaScript, runs it, and only then finds out it needs data."],
        code: [{ label: "Before · app/products/page.tsx:7", code: "export default function ProductsPage() {\n  const [products, setProducts] = useState<Product[]>([])\n\n  useEffect(() => {\n    fetch('/api/products').then((r) => r.json()).then(setProducts)\n  }, [])" }],
      },
    },
    {
      short: "Request",
      title: "Then it asks the server",
      tag: "how it works",
      body: [
        "Once the page is running, its **effect** on line 11 calls `fetch('/api/products')`: an HTTP GET to a route handler on the server, about 40 ms in the analysis.",
        "Only when that answer arrives does the list fill in. The shopper waits for the page, then its script, then this call.",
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
      short: "51 queries",
      title: "The route: one query, then fifty more",
      tag: "how it works",
      body: [
        "`app/api/products/route.ts` loads every product in one query (line 5), then loops and asks for each product's price in its own query (lines 7–9).",
        "With 50 products that is **51 queries**, one after another: about 50 × 4 ms = 200 ms even when the database is idle. The Errors tab shows why this breaks under load.",
      ],
      add: ["db", "route-db-products", "route-db-prices"],
      focus: ["products-route", "db", "route-db-products", "route-db-prices", "server"],
      flows: [
        { edge: "route-db-products", kind: "request", count: 1 },
        { edge: "route-db-prices", kind: "request", count: 3, speed: 1.5 },
        { edge: "route-db-prices", dir: "back", kind: "response", count: 3, speed: 1.5 },
      ],
      badges: { "route-db-prices": "×50", db: "51 queries" },
      metrics: { dbcalls: "51" },
      ticks: [1],
      deeper: {
        text: ["Line 5 asks only for `id, name, image`. The loop then runs one `SELECT` on `prices` per product, and each `await` waits for the query before it, so the 50 trips add up in series."],
        code: [{ label: "Before · app/api/products/route.ts:7", code: "  for (const p of products) {\n    p.price = await db.from('prices').select().eq('product_id', p.id)\n  }\n\n  return Response.json(products)" }],
      },
    },
    {
      short: "Response",
      title: "The answer comes back as JSON",
      tag: "how it works",
      body: [
        "The route sends the list back as **JSON**, plain text data a program can read (line 11). The page stores it with `setProducts`, and React draws each product: its image, its name and a Buy button (lines 23–29).",
      ],
      callout: { kind: "good", title: "Good to know", text: "Count the hops the shopper waited on in a row: page, script, API call, 51 queries, answer. That chain is the page's load time." },
      focus: ["client", "products-page", "products-route", "client-page", "page-route", "browser-zone", "server"],
      flows: [
        { edge: "page-route", dir: "back", kind: "response", count: 2, speed: 1.8 },
        { edge: "client-page", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { "products-page": "50 products" },
      metrics: { shown: "50" },
    },
    {
      short: "Failure",
      title: "Case: one failed query empties the page",
      tag: "case",
      body: [
        "Line 5 keeps `data` and ignores `error`. If the products query fails, `products` is `null`, the loop on line 7 throws, and the request fails instead of returning a list.",
        "Nothing on the page handles that. The shopper sees a heading, no products and no message: the shop looks empty, not broken.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "A silent empty page is worse than an error message: shoppers leave, and nobody on your side finds out." },
      focus: ["products-page", "products-route", "db", "page-route", "route-db-products", "server", "browser-zone"],
      flows: [{ edge: "route-db-products", kind: "request", count: 1, speed: 2 }],
      badges: { "products-route": "throws", "products-page": "empty list" },
      status: { "products-route": "critical", db: "warning" },
      metrics: { shown: "0" },
      ticks: [2],
      deeper: {
        text: [
          "Supabase calls return `{ data, error }` instead of throwing. Line 5 keeps only `data`, so a failed query quietly becomes `null`, and `for (const p of null)` throws a TypeError.",
          "On the page, `.then((r) => r.json())` never checks `r.ok`, and there is no `.catch`. If the error body isn't JSON, `r.json()` rejects with nothing to catch it, and the empty list stays.",
        ],
        code: [{ label: "Before · app/products/page.tsx:10", code: "  useEffect(() => {\n    fetch('/api/products').then((r) => r.json()).then(setProducts)\n  }, [])" }],
      },
    },
    {
      short: "Trade-off",
      title: "The price of loading in the browser",
      tag: "trade-off",
      body: [
        "Fetching from the browser is simple, and the route can serve other pages too. The cost is a **network waterfall**: HTML, then JavaScript, then the API call, then 51 queries, each waiting for the one before.",
        "A Server Component could query the database while building the page and send HTML with the products already in it. The server then does more work per page view.",
      ],
      focus: ["client", "products-page", "products-route", "client-page", "page-route", "browser-zone", "server"],
      flows: [
        { edge: "client-page", kind: "request", count: 1, speed: 2 },
        { edge: "page-route", kind: "request", count: 1, speed: 2.4 },
      ],
      badges: { "page-route": "extra hop" },
      status: { "products-route": "ok", db: "ok" },
      metrics: { shown: "50" },
      ticks: [3],
      deeper: {
        text: ["Without `'use client'`, the page can be `async` and await the query itself, and it can show a clear message when the query fails. The Buy buttons still need browser code, so they would move into a small client component."],
        code: [{ label: "After (suggested) · app/products/page.tsx", code: "import { db } from '@/lib/db'\n\nexport default async function ProductsPage() {\n  const { data, error } = await db\n    .from('products').select('id, name, image')\n  if (error) return <p>Products are unavailable right now.</p>\n  return <ProductList products={data} />\n}" }],
      },
    },
    {
      short: "Unused",
      title: "Most of the work is for data nobody sees",
      tag: "insight",
      body: [
        "Look at what the page draws: image, name, Buy button. No price. Yet 50 of the route's 51 queries fetch prices, and line 8 stores Supabase's whole reply in `p.price`, not just the price rows.",
        "Rule of thumb: before you speed up a query, check that the screen uses its result. The fastest query is the one you delete.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "`/api/products` is a public URL with no sign-in. Anyone can call it in a loop, and every call costs 51 queries." },
      focus: ["products-page", "products-route", "db", "route-db-prices", "page-route", "server", "browser-zone"],
      flows: [{ edge: "route-db-prices", kind: "request", count: 3, speed: 1.5 }],
      badges: { "products-page": "no price shown", "route-db-prices": "unused" },
      ticks: [4],
      deeper: {
        text: [
          "The page's type (line 5) expects `price: { amount: number }[]`, but line 8 assigns the full result object, `{ data, error, … }`. Nothing breaks today only because nothing reads `price`.",
          "When the page does show prices, one query can bring them along: `select('id, name, image, prices(amount)')` joins the related table, if `prices` has a foreign key to `products`.",
        ],
      },
    },
    {
      short: "Recap",
      title: "Recap: one page, a chain of waits",
      tag: "recap",
      body: [
        "The page is a **client component**: it arrives empty, then calls `GET /api/products`, whose route runs 51 queries in series before a JSON list comes back. One failed query leaves the list empty, silently.",
        "Fetching on the server would remove a hop; dropping the unused price queries would remove 50. Next: what happens when the shopper clicks Buy.",
      ],
      focus: [],
      flows: [
        { edge: "client-page", kind: "request", count: 1 },
        { edge: "page-route", kind: "request", count: 1 },
        { edge: "route-db-products", kind: "request", count: 1, speed: 1.8 },
        { edge: "route-db-prices", kind: "request", count: 2, speed: 1.6 },
      ],
      badges: { "products-page": "50 products" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
