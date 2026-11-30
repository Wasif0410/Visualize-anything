import type { Lesson } from "../../../../types";

/**
 * Learn 01 (mirrors the whole repo). The big picture of ShopFast: the pages (and which run
 * in the browser), the server's two route handlers, the database, Stripe; then the
 * architecture's weak spots: one Next.js server is a single point of failure, and the
 * database runs out of room long before the server does.
 * Facts: app/page.tsx, app/products/page.tsx:1, app/api/*, lib/db.ts, package.json:5,
 * app-model.json (latencies, capacities). Concepts: content/FACTS.md.
 * Numbers follow src/code/model/simulate.ts: rps = users × 10%, slowdown = 1 / (1 − utilisation).
 * Layout (grid units): the browser side on the left, the server in the middle,
 * the database at the back right and Stripe at the front right.
 */
export const lesson: Lesson = {
  id: "your-app",
  chapter: "app",
  title: "Your App: ShopFast",
  summary: "ShopFast's four parts, what runs where, and why one server and one database decide what breaks first.",
  minutes: 6,
  level: "Beginner",
  learn: [
    "What runs in the browser and what runs on the server",
    "How the pages, server, database and Stripe connect",
    "Why one server is a single point of failure",
    "What one server saves you, and what it costs",
    "Why the database, not the server, limits ShopFast first",
  ],
  metrics: [
    { key: "pages", label: "Pages", icon: "globe" },
    { key: "routes", label: "API routes", icon: "server" },
    { key: "server", label: "Server at 1k users", icon: "chart" },
    { key: "db", label: "DB at 1k users", icon: "database" },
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
      short: "Overview",
      title: "Four parts, one shop",
      tag: "overview",
      body: [
        "**ShopFast** is a small online shop. A shopper opens it in a browser, looks at products and pays for one.",
        "Behind that are four parts: pages, a server, a database and a payments partner. Knowing where each one runs, and what stops when it fails, is how you start reasoning about any app.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every click is a chain of hops. The shop works only while every hop it can't do without is working." },
      add: ["browser-zone", "client"],
    },
    {
      short: "Pages",
      title: "The pages, and which run in the browser",
      tag: "how it works",
      body: [
        "The home page (`app/page.tsx`) and the product list (`app/products/page.tsx`) are what the shopper sees. In Next.js, pages are **Server Components** by default: they run on the server.",
        "The product list starts with `'use client'` (line 1), so its code is sent to the shopper's browser and runs there.",
      ],
      changes: ["Pages added: home and the product list"],
      add: ["pages", "client-pages"],
      focus: ["client", "pages", "client-pages", "browser-zone"],
      flows: [
        { edge: "client-pages", kind: "request", count: 2 },
        { edge: "client-pages", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      badges: { pages: "'use client'" },
      metrics: { pages: "2" },
      deeper: {
        text: ["`'use client'` marks a **boundary**: that file, and everything it imports, is bundled into JavaScript for the browser. That is why `lib/supabase.ts`, imported on line 3, ends up in the shopper's browser too. The “Where the Data Lives” lesson follows that thread."],
        code: [{ label: "Before · app/products/page.tsx:1", code: "'use client'\nimport { useEffect, useState } from 'react'\nimport supabase from '@/lib/supabase'" }],
      },
    },
    {
      short: "Server",
      title: "The server answers through two routes",
      tag: "how it works",
      body: [
        "The pages get their data from the **server** through two **route handlers**: server code that answers one URL. `GET /api/products` sends the product list; `POST /api/checkout` starts a payment.",
        "Each call is one HTTP request and one response. Route handlers never run in the browser, so they can hold secrets.",
      ],
      changes: ["Server added with two route handlers"],
      add: ["server-zone", "server", "pages-server"],
      focus: ["pages", "server", "pages-server", "server-zone"],
      flows: [
        { edge: "pages-server", kind: "request", count: 2 },
        { edge: "pages-server", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      badges: { server: "app/api/" },
      metrics: { routes: "2" },
      ticks: [0],
    },
    {
      short: "Database",
      title: "Products and prices live in Postgres",
      tag: "how it works",
      body: [
        "Products and prices are kept in **Supabase Postgres**, a hosted database. The server reaches it through `lib/db.ts`, which reads the address and key from environment variables.",
        "With 50 products, one product-list request makes 51 queries. The Errors tab shows why.",
      ],
      add: ["db", "server-db"],
      focus: ["server", "db", "server-db"],
      flows: [
        { edge: "server-db", kind: "request", count: 3, speed: 1.6 },
        { edge: "server-db", dir: "back", kind: "response", count: 3, speed: 1.6 },
      ],
      badges: { db: "51 queries" },
    },
    {
      short: "Stripe",
      title: "Stripe takes the payment elsewhere",
      tag: "partner",
      body: [
        "ShopFast never sees a card number. `POST /api/checkout` asks **Stripe** to create a payment page (about 300 ms in the analysis), and the shopper pays on Stripe's site.",
        "Keeping card data off your servers shrinks what you have to protect. The cost: the payment finishes somewhere you can't see. The “How Checkout Works” lesson shows what that means.",
      ],
      add: ["stripe", "server-stripe"],
      focus: ["server", "stripe", "server-stripe"],
      flows: [
        { edge: "server-stripe", kind: "secure", count: 1 },
        { edge: "server-stripe", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { "server-stripe": "~300 ms" },
      ticks: [1],
    },
    {
      short: "One door",
      title: "Every journey passes through one server",
      tag: "how it works",
      body: [
        "Follow both journeys and they meet in one place. Browsing goes browser → server → database. Buying goes browser → server → Stripe. The pages themselves are served by the same server.",
        "`package.json` starts the app with `next start`: one Node.js server doing all of it.",
      ],
      focus: ["client", "pages", "server", "db", "stripe", "client-pages", "pages-server", "server-db", "server-stripe", "browser-zone", "server-zone"],
      flows: [
        { edge: "pages-server", kind: "request", count: 2, speed: 2 },
        { edge: "server-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "server-stripe", kind: "secure", count: 1, speed: 2.4 },
      ],
      badges: { server: "every request" },
    },
    {
      short: "Server down",
      title: "Case: the server stops",
      tag: "case",
      body: [
        "Say a deploy ships a crash, or the machine restarts. For those minutes nobody can load a page or check out, even though Supabase and Stripe are working fine.",
        "A part whose failure stops everything is a **single point of failure**. In ShopFast, that part is the Next.js server.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Stripe can't help a shopper who never reaches the Buy button. A healthy partner is no use behind a dead server." },
      focus: ["client", "pages", "server", "db", "stripe", "client-pages", "pages-server", "browser-zone", "server-zone"],
      flows: [{ edge: "client-pages", kind: "request", count: 2, speed: 2 }],
      badges: { server: "down", db: "fine", stripe: "fine" },
      status: { server: "critical" },
      ticks: [2],
    },
    {
      short: "Trade-off",
      title: "The price of one server",
      tag: "trade-off",
      body: [
        "One server is cheap and easy to deploy and debug: there is one place to look. For a small shop that is a sensible start.",
        "Two servers survive a crash, but need a **load balancer** in front to split traffic and skip a dead server. Anything kept in one server's memory, like a cache, then exists twice.",
      ],
      focus: ["server", "server-zone", "pages-server"],
      flows: [{ edge: "pages-server", kind: "request", count: 1, speed: 2.2 }],
      badges: { server: "1 of 1" },
      status: { server: "ok" },
      ticks: [3],
      deeper: {
        text: ["A load balancer sends each request to a healthy server and uses **health checks** to notice one that stops answering. That only works if no request depends on one server's memory, so state moves to the database or a shared cache such as Redis."],
      },
    },
    {
      short: "Bottleneck",
      title: "The server isn't what breaks first",
      tag: "insight",
      body: [
        "A second server is the reflex. But at 1,000 users (about 100 requests a second) the model has the server 5% busy, while the database gets about 5,000 price queries a second against a limit near 2,000.",
        "Rule of thumb: find the part with the least room to spare before adding more of anything.",
      ],
      callout: { kind: "key", title: "Key idea", text: "More servers means more callers to the same database. When the database is the limit, adding servers doesn't help." },
      focus: ["server", "db", "server-db"],
      flows: [{ edge: "server-db", kind: "request", count: 4, speed: 1.5 }],
      badges: { server: "5% busy", db: "5,000 q/s" },
      metrics: { server: "5% busy", db: "past its limit" },
      status: { db: "critical" },
      ticks: [4],
      deeper: {
        text: [
          "rps = users × 10%. Server: 100 req/s ÷ 2,000 = 5% busy. Database: 100 × 50 price queries = 5,000/s, past its 2,000 limit, so it is capped at 95% busy: a 20× slowdown. It fills at about 400 users (40 req/s × 50); the server at about 20,000.",
          "So a product page takes about 4 s at 1,000 users (estimate): 4 ms × 50 × 20 = 4,000 ms of price queries, plus about 42 ms for the request to the server.",
        ],
      },
    },
    {
      short: "Recap",
      title: "Recap: four parts, one door",
      tag: "recap",
      body: [
        "Shoppers use **pages**, one of which runs in the browser. The **server**'s two routes read **Supabase** and ask **Stripe** to take payments. Every request passes through one server: a **single point of failure**.",
        "A second server fixes that at the cost of a load balancer, but the database runs out of room about 50 times sooner. Next: the product page, request by request.",
      ],
      focus: [],
      flows: [
        { edge: "client-pages", kind: "request", count: 1 },
        { edge: "pages-server", kind: "request", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.6 },
        { edge: "server-stripe", kind: "secure", count: 1 },
      ],
      badges: { server: "single door", db: "first limit" },
      status: { db: "warning" },
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
