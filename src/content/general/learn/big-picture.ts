import type { Lesson } from "../../../types";

/**
 * Example lesson 1 (the reference lesson: copy its structure and tone).
 * A fictional online bookstore, one piece per step: the reader, the website,
 * the app, the database, the payment partner, one order end to end, then why
 * the website and the app are kept apart.
 * Layout (grid units): reader on the left, the website at the back, the app
 * in the middle, the database and the payment partner on the right.
 */
export const lesson: Lesson = {
  id: "big-picture",
  chapter: "foundations",
  title: "The Big Picture",
  summary: "Meet the pieces of a small online bookstore, one at a time, and why the public website and the app are kept apart.",
  minutes: 4,
  level: "Overview",
  learn: [
    "The two front doors: the website and the app",
    "Where orders and accounts are kept",
    "Why only the server talks to the payment partner",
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
        "A reader finds a book they like and wants to order it. They expect to see the price, pay safely and get a receipt.",
        "This tour follows that one job. Each step adds one piece of the system that makes it work.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every piece you'll meet exists to do one part of that job: show the book, take the order, keep it, charge for it." },
      add: ["you"],
    },
    {
      short: "Website",
      title: "Front door 1: the website",
      tag: "how it works",
      body: [
        "Most readers first meet the shop on its **website**: the books, the prices, the opening offer.",
        "It is a set of public pages. Anyone can read them without signing in.",
      ],
      changes: ["Website added: public pages, no sign-in"],
      add: ["site", "you-site"],
      focus: ["you", "site", "you-site"],
      flows: [
        { edge: "you-site", kind: "request", count: 2 },
        { edge: "you-site", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      metrics: { site: "public" },
    },
    {
      short: "App",
      title: "Front door 2: the app",
      tag: "how it works",
      body: [
        "**Sign in** on the website takes the reader to the **app**, on its own address. This is where accounts, carts and orders live.",
        "Everything in the app sits behind a sign-in.",
      ],
      changes: ["App added on its own address, behind a sign-in"],
      add: ["app-zone", "app", "site-app"],
      focus: ["site", "app", "app-zone", "site-app"],
      flows: [{ edge: "site-app", kind: "secure", count: 2 }],
      metrics: { app: "sign-in" },
      ticks: [0],
    },
    {
      short: "Data",
      title: "Where orders and accounts live",
      tag: "security",
      body: [
        "Accounts, addresses and every past order are kept in a private **database**.",
        "Only the app's server connects to it. The website never does.",
      ],
      add: ["db", "app-db"],
      focus: ["app", "db", "app-db"],
      flows: [
        { edge: "app-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "app-db", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      metrics: { data: "private" },
      ticks: [1],
    },
    {
      short: "Payments",
      title: "A partner handles the cards",
      tag: "partner",
      body: [
        "The shop never stores card numbers. A specialist **payment partner** takes the card, charges it and tells the app whether it worked.",
        "Only the app's server calls the partner, using a secret key the website never sees.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Handing cards to a partner keeps the most sensitive data out of the shop's own database entirely." },
      add: ["pay", "app-pay"],
      focus: ["app", "pay", "app-pay"],
      flows: [
        { edge: "app-pay", kind: "request", count: 1 },
        { edge: "app-pay", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      metrics: { pay: "server only" },
      ticks: [2],
    },
    {
      short: "One order",
      title: "One order, end to end",
      tag: "how it works",
      body: [
        "The reader signs in, the app checks the price, asks the partner to charge the card, then saves the order.",
        "Each piece does one part. None of them needs to know how the others work inside.",
      ],
      focus: ["site", "app", "db", "pay", "site-app", "app-db", "app-pay"],
      flows: [
        { edge: "site-app", kind: "secure", count: 1 },
        { edge: "app-pay", kind: "request", count: 1, speed: 2.4 },
        { edge: "app-db", kind: "request", count: 1, speed: 2 },
      ],
      badges: { app: "checks price", db: "order saved" },
    },
    {
      short: "Why apart",
      title: "Why keep the website and app apart?",
      tag: "security",
      body: [
        "The website changes often: new books, new offers, new photos. Orders and payments must not change by accident.",
        "Two separate services mean a website change can't touch sign-ins or payments.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Two front doors, one back office. The website is the shop window; the app is the counter with the locked till." },
      focus: ["site", "app", "app-zone"],
      badges: { site: "changes often", app: "guarded" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "The whole picture",
      tag: "overview",
      body: [
        "A reader browses the **website** and signs in to the **app**. The app keeps orders in a private **database** and asks a **payment partner** to charge cards.",
        "The next lesson opens the app and shows what is inside it.",
      ],
      flows: [
        { edge: "you-site", kind: "request", count: 1 },
        { edge: "site-app", kind: "secure", count: 1 },
        { edge: "app-db", kind: "request", count: 1, speed: 1.6 },
        { edge: "app-pay", kind: "request", count: 1 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
