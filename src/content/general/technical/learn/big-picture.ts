import type { Lesson } from "../../../../types";

/**
 * Example lesson 1 (the reference lesson for the general profile: copy its structure and tone).
 * A fictional online bookstore. One order end to end: the public website, the app behind a
 * sign-in, the private database, the card partner, then a payment call that times out, the fix
 * (idempotency key + webhook), what the split costs, and why the website and app are kept apart.
 * Facts: content/FACTS.md (System, Partners) and its Concepts section.
 * Layout (grid units): reader on the left, the website at the back, the app
 * in the middle, the database and the payment partner on the right.
 */
export const lesson: Lesson = {
  id: "big-picture",
  chapter: "foundations",
  title: "The Big Picture",
  summary: "Follow one book order through a small online shop: the pieces, why they are split, and what happens when a payment call times out.",
  minutes: 6,
  level: "Beginner",
  learn: [
    "The two front doors: the website and the app",
    "Why only the server touches the database and the card partner",
    "How one order flows, end to end",
    "What happens when a payment call times out, and the fix",
    "Why the website and the app are kept apart",
  ],
  metrics: [
    { key: "site", label: "Website", icon: "globe" },
    { key: "app", label: "App", icon: "lock" },
    { key: "data", label: "Data", icon: "database" },
    { key: "pay", label: "Payments", icon: "money" },
  ],
  nodes: [
    { id: "you", shape: "laptop", x: 2, y: 9, label: "Reader", sublabel: "buying a book", icon: "user", tone: "blue" },
    { id: "site", shape: "cube", size: 0.8, x: 2, y: 4, label: "Website", sublabel: "public pages", icon: "globe", tone: "lime" },
    { id: "app-zone", shape: "zone", x: 7, y: 6, w: 4, h: 4, label: "shop.example.com", tone: "blue" },
    { id: "app", shape: "hex", model: "app", x: 7, y: 6, label: "App", sublabel: "on server", icon: "server", tone: "blue" },
    { id: "db", shape: "cylinder", x: 12, y: 3, label: "Database", sublabel: "orders, accounts", icon: "database", tone: "violet" },
    { id: "pay", shape: "card", size: 0.9, x: 12, y: 9, label: "Payments", sublabel: "card partner", icon: "money", tone: "teal" },
  ],
  edges: [
    { id: "you-site", from: "you", to: "site", label: "browse" },
    { id: "site-app", from: "site", to: "app", label: "Sign in", oneWay: true },
    { id: "app-db", from: "app", to: "db", label: "read / save" },
    { id: "app-pay", from: "app", to: "pay", label: "charge the card" },
  ],
  steps: [
    {
      short: "Problem",
      title: "A reader wants to buy a book",
      tag: "problem",
      body: [
        "A reader finds a book and wants to order it. Four jobs have to happen: show the book, take the order, keep a record of it, and charge the card.",
        "This lesson follows that one order. Each step adds the piece that does one job, and explains why it sits where it does.",
      ],
      callout: { kind: "key", title: "Key idea", text: "The pieces are split by risk, not by convenience. Where each job runs decides how far one mistake can spread." },
      add: ["you"],
    },
    {
      short: "Website",
      title: "Front door 1: the public website",
      tag: "how it works",
      body: [
        "Most readers meet the shop on its **website**: a set of public pages that anyone can read without signing in.",
        "The browser talks to it over **HTTP**. It sends a **request** (\"give me this page\") and the server sends back a **response**. Each request stands on its own.",
      ],
      changes: ["Website added: public pages, no sign-in"],
      add: ["site", "you-site"],
      focus: ["you", "site", "you-site"],
      flows: [
        { edge: "you-site", kind: "request", count: 2 },
        { edge: "you-site", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      metrics: { site: "public" },
      deeper: {
        text: [
          "HTTP is **stateless**: the server keeps no link between one request and the next. So once a reader signs in, the browser has to prove who it is on every request, usually with a **cookie** it sends back each time.",
        ],
        code: [{ label: "Example request and response", code: "GET /books/42 HTTP/1.1\nHost: www.example.com\n\nHTTP/1.1 200 OK\nContent-Type: text/html\n\n<html>...the book page...</html>" }],
      },
    },
    {
      short: "App",
      title: "Front door 2: the app, behind a sign-in",
      tag: "security",
      body: [
        "Ordering happens in the **app**, a separate service on its own address. This is where readers sign in, and where accounts and orders are handled.",
        "Because every HTTP request stands alone, signing in once is not enough. The app checks who is asking on **every** request that touches private data.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Separate address, separate service: the website can be redesigned, or even go down, without touching sign-ins or orders." },
      changes: ["App added on its own address, behind a sign-in"],
      add: ["app-zone", "app", "site-app"],
      focus: ["site", "app", "app-zone", "site-app"],
      flows: [{ edge: "site-app", kind: "secure", count: 2 }],
      metrics: { app: "sign-in" },
      ticks: [0],
    },
    {
      short: "Data",
      title: "Only the server talks to the database",
      tag: "security",
      body: [
        "Accounts and orders live in a private **database**. Only the app's server connects to it. The website and the reader's browser never do.",
        "The reason: anything sent to a browser is in the reader's hands. They can read it and change it, so a database password there would be a password given to everyone.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Checks in the browser are a convenience, not protection. Anyone can skip them and send the server whatever they like, so the server checks again." },
      add: ["db", "app-db"],
      focus: ["app", "db", "app-db"],
      flows: [
        { edge: "app-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "app-db", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      metrics: { data: "server only" },
    },
    {
      short: "Payments",
      title: "A partner charges the cards",
      tag: "partner",
      body: [
        "The shop never stores card numbers. A **payment partner** takes the card, charges it, and tells the app whether it worked.",
        "Only the app's server calls the partner, with a **secret key** kept on the server. Anyone holding that key could make requests as the shop, so the browser never sees it.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Leaving card numbers to the partner removes the most sensitive data from the shop's database entirely. What isn't stored can't leak." },
      add: ["pay", "app-pay"],
      focus: ["app", "pay", "app-pay"],
      flows: [
        { edge: "app-pay", kind: "request", count: 1 },
        { edge: "app-pay", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      metrics: { pay: "server only" },
      ticks: [1],
    },
    {
      short: "One order",
      title: "One order, end to end",
      tag: "how it works",
      body: [
        "The reader presses Pay. The app looks up the price itself instead of trusting the one the browser sent, asks the partner to charge the card, then saves the order.",
        "The partner's final word arrives as a **webhook**: a message the partner sends to the app's server when something happens, such as a payment succeeding.",
      ],
      focus: ["site", "app", "db", "pay", "site-app", "app-db", "app-pay"],
      flows: [
        { edge: "site-app", kind: "secure", count: 1 },
        { edge: "app-db", kind: "request", count: 1, speed: 2 },
        { edge: "app-pay", kind: "request", count: 1, speed: 2.4 },
        { edge: "app-pay", dir: "back", kind: "event", count: 1, speed: 2.4 },
      ],
      badges: { app: "checks price", pay: "webhook" },
      ticks: [2],
      deeper: {
        text: [
          "Each line is a separate network call, and each can be slow or fail. Steps 3 and 4 are the delicate ones: the money moves at the partner, but the shop's record only changes when the app hears back.",
        ],
        code: [{ label: "Example sequence (illustrative)", code: "1. Browser -> App:      \"order book 42\"\n2. App     -> Database: look up the price of book 42\n3. App     -> Partner:  charge the card\n4. Partner -> App:      webhook \"payment succeeded\"\n5. App     -> Database: save the order as paid" }],
      },
    },
    {
      short: "Timeout",
      title: "Case: the payment call times out",
      tag: "case",
      body: [
        "The app asks the partner to charge the card. The partner charges it, but the reply is lost on the way back and the call **times out**. The app can't tell whether the money moved.",
        "If the app simply tries again, or the reader presses Pay a second time, the same card can be charged **twice**.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "A timeout means no reply arrived in time, not that the call failed. The charge may never have arrived, may have failed, or may have worked." },
      focus: ["app", "pay", "app-pay"],
      flows: [{ edge: "app-pay", kind: "request", count: 2, speed: 1.8 }],
      badges: { pay: "no reply", app: "paid or not?" },
      status: { app: "warning", pay: "warning" },
      metrics: { pay: "unknown" },
      ticks: [3],
    },
    {
      short: "Fix",
      title: "Fix: an idempotency key, then the webhook",
      tag: "solution",
      body: [
        "The app sends each charge with an **idempotency key**: a unique name for this one payment, such as the order number. If the same key arrives twice, the partner returns the first result instead of charging again.",
        "So a retry is safe, and the **webhook** confirms the outcome even when the original reply was lost.",
      ],
      changes: ["Every charge carries an idempotency key", "The webhook confirms the final result"],
      focus: ["app", "pay", "app-pay"],
      flows: [
        { edge: "app-pay", kind: "secure", count: 1 },
        { edge: "app-pay", dir: "back", kind: "event", count: 1, speed: 2.4 },
      ],
      badges: { pay: "same key, once" },
      status: { app: "ok", pay: "ok" },
      metrics: { pay: "charged once" },
      ticks: [3],
      deeper: {
        text: [
          "The key is created once per order and reused on every retry of that charge. Retries are limited and spaced out with **backoff and jitter** (waiting longer each time, plus a little randomness), so a struggling partner isn't hit by every retry at once.",
        ],
        code: [{ label: "Example request (illustrative)", code: "POST /charges\nAuthorization: Bearer <secret key, server only>\nIdempotency-Key: order-1042\n\namount=1200&currency=usd" }],
      },
    },
    {
      short: "The price",
      title: "The price: more pieces, more ways to fail",
      tag: "trade-off",
      body: [
        "A website, an app, a database and a partner are four things to run, update and watch. Every line between them is a network call that can be slow or fail, as the timeout showed.",
        "The partner is also a **dependency**: if it is down, nobody can pay, however healthy the app is. And keys and webhooks are extra code the shop has to get right.",
      ],
      focus: ["site", "app", "db", "pay", "site-app", "app-db", "app-pay"],
      badges: { "site-app": "can fail", "app-db": "can fail", "app-pay": "can fail", pay: "dependency" },
    },
    {
      short: "Why apart",
      title: "Why the website and the app are kept apart",
      tag: "insight",
      body: [
        "A shop window changes often; orders and payments must not change by accident. As separate services, a website update or bug can't reach sign-ins, orders or the partner's key.",
        "The rule of thumb: separate what changes often from what must not break, and keep secrets in as few places as possible. The website holds none. The database holds no card numbers.",
      ],
      callout: { kind: "watch", title: "A common shortcut", text: "Putting a key or a price rule in browser code \"just for now\" undoes all of this. Whatever the browser holds, every reader holds." },
      focus: ["site", "app", "app-zone", "db"],
      badges: { site: "no secrets", app: "guarded", db: "no card data" },
      ticks: [4],
    },
    {
      short: "Recap",
      title: "Recap: the whole picture",
      tag: "recap",
      body: [
        "A reader browses the public **website** and orders in the **app**, which checks every request. Only the app's server reaches the private **database** and the **payment partner**, so secrets stay in one place.",
        "Network calls can fail, so each charge carries an **idempotency key** and a **webhook** confirms the result. The split costs more pieces; it buys a smaller reach for every mistake.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Two front doors, one back office. The website is the shop window; the app is the counter with the locked till." },
      focus: [],
      flows: [
        { edge: "you-site", kind: "request", count: 1 },
        { edge: "site-app", kind: "secure", count: 1 },
        { edge: "app-db", kind: "request", count: 1, speed: 1.6 },
        { edge: "app-pay", kind: "request", count: 1 },
      ],
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
