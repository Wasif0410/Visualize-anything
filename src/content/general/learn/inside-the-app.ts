import type { Lesson } from "../../../types";

/**
 * Example lesson 2. Opens the app from lesson 1, one piece per step: the
 * reader, the storefront screens, the server, then each module on its own,
 * the shared platform, and the private database.
 * Layout (grid units): the reader on the left, the app zone in the middle,
 * modules around the server (a big hub box), the database on the right.
 * This "hub with each part on its own straight line" layout reads best.
 */
export const lesson: Lesson = {
  id: "inside-the-app",
  chapter: "foundations",
  title: "Inside the App",
  summary: "Open the app from the first lesson: the screens, the server, its modules one at a time, and the private database.",
  minutes: 4,
  level: "Overview",
  learn: [
    "The screens and the server, in one app",
    "Modules: one folder per job",
    "Why only one module talks to the payment partner",
    "Where the data is kept",
  ],
  metrics: [
    { key: "screens", label: "Screens", icon: "chart" },
    { key: "modules", label: "Modules", icon: "layers" },
    { key: "data", label: "Data", icon: "database" },
  ],
  nodes: [
    { id: "you", shape: "laptop", x: 0, y: 6.4, label: "Reader", sublabel: "signed in", icon: "user", tone: "blue" },
    { id: "app-zone", shape: "zone", x: 6.4, y: 8, w: 8, h: 11.2, label: "shop.example.com", tone: "blue" },
    { id: "screens", shape: "cube", x: 3.2, y: 6.4, label: "Storefront", sublabel: "React screens", icon: "chart", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 6.4, y: 6.4, label: "Server", sublabel: "the API", icon: "server", tone: "blue" },
    { id: "auth", shape: "hex", x: 6.4, y: 9.6, size: 0.9, label: "Auth", sublabel: "sign-in checks", icon: "lock", tone: "blue" },
    { id: "orders", shape: "hex", x: 9.6, y: 9.6, size: 0.9, label: "Orders", sublabel: "cart, checkout", icon: "receipt", tone: "blue" },
    { id: "catalog", shape: "hex", x: 9.6, y: 3.2, size: 0.9, label: "Catalog", sublabel: "books, prices", icon: "layers", tone: "blue" },
    { id: "messages", shape: "hex", x: 6.4, y: 3.2, size: 0.9, label: "Messages", sublabel: "receipts", icon: "bell", tone: "blue" },
    { id: "pay", shape: "hex", x: 9.6, y: 12.8, size: 0.9, label: "Payments", sublabel: "partner calls", icon: "link", tone: "teal" },
    { id: "platform", shape: "cube", x: 3.2, y: 3.2, label: "Platform", sublabel: "settings, logs", icon: "shield", tone: "slate" },
    { id: "db", shape: "cylinder", size: 1.1, x: 12.8, y: 6.4, label: "Database", sublabel: "private", icon: "database", tone: "violet" },
  ],
  edges: [
    { id: "you-screens", from: "you", to: "screens", label: "opens the shop" },
    { id: "screens-server", from: "screens", to: "server", label: "asks for data" },
    { id: "server-auth", from: "server", to: "auth", label: "sign-in" },
    { id: "server-catalog", from: "server", to: "catalog", label: "books" },
    { id: "server-orders", from: "server", to: "orders", label: "checkout" },
    { id: "orders-pay", from: "orders", to: "pay", label: "charge card" },
    { id: "server-messages", from: "server", to: "messages", label: "send receipt", oneWay: true },
    { id: "server-db", from: "server", to: "db", label: "read / save" },
  ],
  steps: [
    {
      short: "Reader",
      title: "A reader opens the app",
      tag: "problem",
      body: [
        "Last lesson the app was one box. Now we open it up, to see what happens behind a single click.",
        "We start with the reader, signed in and ready to order.",
      ],
      add: ["you"],
    },
    {
      short: "Screens",
      title: "The screens the reader sees",
      tag: "how it works",
      body: [
        "The **storefront** is the set of screens in the browser: search, the book page, the cart.",
        "Screens only show things. They ask the server for every fact they display.",
      ],
      add: ["screens", "you-screens"],
      focus: ["you", "screens", "you-screens"],
      flows: [{ edge: "you-screens", kind: "request", count: 2 }],
      metrics: { screens: "storefront" },
      ticks: [0],
    },
    {
      short: "Server",
      title: "The server answers every question",
      tag: "how it works",
      body: [
        "Behind the screens is the **server**: the program that holds the shop's rules and answers each request through its **API**.",
        "It is the biggest piece because everything passes through it.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Screens ask, the server decides. A rule that lives only in the screens is a rule anyone can skip." },
      add: ["app-zone", "server", "screens-server"],
      focus: ["screens", "server", "screens-server", "app-zone"],
      flows: [
        { edge: "screens-server", kind: "request", count: 2 },
        { edge: "screens-server", dir: "back", kind: "response", count: 2, speed: 1.8 },
      ],
      ticks: [0],
    },
    {
      short: "Auth",
      title: "Auth checks who is asking",
      tag: "security",
      body: [
        "Before the server does anything private, the **Auth** module checks the reader is signed in and allowed to see what they asked for.",
      ],
      add: ["auth", "server-auth"],
      focus: ["server", "auth", "server-auth"],
      flows: [{ edge: "server-auth", kind: "secure", count: 2 }],
      metrics: { modules: "1" },
      ticks: [1],
    },
    {
      short: "Catalog",
      title: "Catalog knows the books",
      tag: "how it works",
      body: [
        "The **Catalog** module owns the list of books and their prices. Every price the reader sees comes from here.",
      ],
      add: ["catalog", "server-catalog"],
      focus: ["server", "catalog", "server-catalog"],
      flows: [
        { edge: "server-catalog", kind: "request", count: 1 },
        { edge: "server-catalog", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      metrics: { modules: "2" },
      ticks: [1],
    },
    {
      short: "Orders",
      title: "Orders runs the checkout",
      tag: "how it works",
      body: [
        "The **Orders** module turns a cart into an order: it checks the price again, reserves the book and records the order.",
      ],
      callout: { kind: "good", title: "Good to know", text: "Each module is one folder in the code with one job. Changing the catalog can't break checkout by accident." },
      add: ["orders", "server-orders"],
      focus: ["server", "orders", "server-orders"],
      flows: [{ edge: "server-orders", kind: "request", count: 2 }],
      metrics: { modules: "3" },
      ticks: [1],
    },
    {
      short: "Payments",
      title: "Only Orders calls the card partner",
      tag: "partner",
      body: [
        "To charge the card, Orders calls the **payment partner**. No other module holds the partner's secret key.",
      ],
      add: ["pay", "orders-pay"],
      focus: ["orders", "pay", "orders-pay"],
      flows: [
        { edge: "orders-pay", kind: "request", count: 1 },
        { edge: "orders-pay", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { pay: "secret key" },
      ticks: [2],
    },
    {
      short: "Messages",
      title: "Messages sends the receipt",
      tag: "how it works",
      body: [
        "Once the order is paid, the **Messages** module emails the receipt. It only sends; nothing comes back.",
      ],
      add: ["messages", "server-messages"],
      focus: ["server", "messages", "server-messages"],
      flows: [{ edge: "server-messages", kind: "event", count: 1, speed: 2.4 }],
      metrics: { modules: "4" },
    },
    {
      short: "Platform",
      title: "The platform underneath",
      tag: "how it works",
      body: [
        "Every module shares one **platform**: settings, logging and safety checks. Written once, used everywhere.",
      ],
      add: ["platform"],
      focus: ["platform", "server"],
      badges: { platform: "shared" },
    },
    {
      short: "Data",
      title: "One private database",
      tag: "security",
      body: [
        "Modules keep their records in one private **database**. Only the server can reach it.",
      ],
      add: ["db", "server-db"],
      focus: ["server", "db", "server-db"],
      flows: [
        { edge: "server-db", kind: "request", count: 2, speed: 1.6 },
        { edge: "server-db", dir: "back", kind: "response", count: 2, speed: 1.6 },
      ],
      metrics: { data: "private" },
      ticks: [3],
    },
    {
      short: "Recap",
      title: "Everything inside the app",
      tag: "overview",
      body: [
        "The **screens** ask the **server**. The server hands each job to one **module**, and keeps the records in a private **database**.",
      ],
      flows: [
        { edge: "screens-server", kind: "request", count: 1 },
        { edge: "server-orders", kind: "request", count: 1 },
        { edge: "orders-pay", kind: "request", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.6 },
      ],
      ticks: [0, 1, 2, 3],
    },
  ],
};
