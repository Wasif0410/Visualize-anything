import type { Lesson } from "../../../../types";

/**
 * Example lesson 2. Opens the app from lesson 1: the screens, the server, its modules one at a
 * time (Catalog, Orders, Messages, Auth), the card partner, then a signed-in reader reading
 * someone else's order (an insecure direct object reference), the server-side fix, and what
 * one server with modules costs.
 * Facts: content/FACTS.md (System, Partners) and its Concepts section.
 * Layout (grid units): the reader on the left, the app zone in the middle,
 * modules around the server (a big hub box), the database and the card partner
 * on the right, outside the zone. This "hub with each part on its own straight
 * line" layout reads best.
 */
export const lesson: Lesson = {
  id: "inside-the-app",
  chapter: "foundations",
  title: "Inside the App",
  summary: "Open the app: the screens, the server and its modules, and the one check that stops readers seeing each other's orders.",
  minutes: 7,
  level: "Intermediate",
  learn: [
    "Screens show, the server decides",
    "Modules: one job each, inside one server, and what that costs",
    "Signed in is not the same as allowed",
    "Why hiding a button or a number doesn't protect data",
    "Least privilege: why one module holds the partner's key",
  ],
  metrics: [
    { key: "modules", label: "Modules", icon: "layers" },
    { key: "access", label: "Access check", icon: "lock" },
    { key: "data", label: "Orders data", icon: "database" },
  ],
  nodes: [
    { id: "you", shape: "laptop", x: 0, y: 6.4, label: "Reader", sublabel: "signed in", icon: "user", tone: "blue" },
    { id: "app-zone", shape: "zone", x: 6.4, y: 8, w: 8, h: 11.2, label: "shop.example.com", tone: "blue" },
    { id: "screens", shape: "cube", x: 3.2, y: 6.4, label: "Storefront", sublabel: "in the browser", icon: "chart", tone: "blue" },
    { id: "server", shape: "hex", model: "app", x: 6.4, y: 6.4, label: "Server", sublabel: "the API", icon: "server", tone: "blue" },
    { id: "auth", shape: "hex", x: 6.4, y: 9.6, size: 0.9, label: "Auth", sublabel: "who, and may", icon: "lock", tone: "blue" },
    { id: "orders", shape: "hex", x: 9.6, y: 9.6, size: 0.9, label: "Orders", sublabel: "checkout", icon: "receipt", tone: "blue" },
    { id: "catalog", shape: "hex", x: 9.6, y: 3.2, size: 0.9, label: "Catalog", sublabel: "books, prices", icon: "layers", tone: "blue" },
    { id: "messages", shape: "hex", x: 6.4, y: 3.2, size: 0.9, label: "Messages", sublabel: "to readers", icon: "bell", tone: "blue" },
    { id: "pay", shape: "card", x: 12.8, y: 9.6, size: 0.9, label: "Card partner", sublabel: "charges cards", icon: "money", tone: "teal" },
    { id: "db", shape: "cylinder", size: 1.1, x: 12.8, y: 6.4, label: "Database", sublabel: "private", icon: "database", tone: "violet" },
  ],
  edges: [
    { id: "you-screens", from: "you", to: "screens", label: "opens the shop" },
    { id: "screens-server", from: "screens", to: "server", label: "asks for data" },
    { id: "server-auth", from: "server", to: "auth", label: "who is asking?" },
    { id: "server-catalog", from: "server", to: "catalog", label: "books, prices" },
    { id: "server-orders", from: "server", to: "orders", label: "checkout" },
    { id: "orders-pay", from: "orders", to: "pay", label: "charge card" },
    { id: "server-messages", from: "server", to: "messages", label: "send message", oneWay: true },
    { id: "server-db", from: "server", to: "db", label: "read / save" },
  ],
  steps: [
    {
      short: "Problem",
      title: "What happens behind one click",
      tag: "problem",
      body: [
        "In the last lesson the app was one box. A signed-in reader clicks **Buy**, and that click needs several answers: who is this, what does the book cost, can they pay, and where is the record kept?",
        "This lesson opens the box. It shows how the app splits that work, and the one check that most often goes missing.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Every private request has to answer two different questions: who is asking, and are they allowed to do this?" },
      add: ["you"],
    },
    {
      short: "Screens",
      title: "The screens only show things",
      tag: "how it works",
      body: [
        "The **storefront** is the set of screens in the reader's browser: search, the book page, the cart. They draw what the reader sees and ask the server for every fact.",
        "Screens can hide a button or grey out a field, but the reader controls the browser. Any check that runs only there can be skipped.",
      ],
      add: ["screens", "you-screens"],
      focus: ["you", "screens", "you-screens"],
      flows: [{ edge: "you-screens", kind: "request", count: 2 }],
    },
    {
      short: "Server",
      title: "The server decides",
      tag: "how it works",
      body: [
        "Behind the screens is the **server**: the program that holds the shop's rules and answers each request through its **API**, the list of requests it accepts.",
        "Every request passes through it, which makes it the one place where a rule can be enforced.",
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
      short: "Catalog",
      title: "Modules: one job each",
      tag: "how it works",
      body: [
        "Inside, the server is split into **modules**: Auth, Catalog, Orders and Messages. Each owns one job and the code for it, so a change to one job stays in one place.",
        "**Catalog** owns the books and their prices. Any price the reader sees comes from here.",
      ],
      callout: { kind: "good", title: "Good to know", text: "The modules live in one program and ship together: one thing to deploy, and calls between modules are ordinary function calls, not network calls." },
      add: ["catalog", "server-catalog"],
      focus: ["server", "catalog", "server-catalog"],
      flows: [
        { edge: "server-catalog", kind: "request", count: 1 },
        { edge: "server-catalog", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      metrics: { modules: "1 of 4" },
      ticks: [1],
    },
    {
      short: "Orders",
      title: "Orders runs the checkout",
      tag: "how it works",
      body: [
        "**Orders** turns a cart into an order. It asks Catalog for the price again rather than trusting the one the screens sent, because the reader can change anything the browser sends.",
        "Then it records the order and asks for payment.",
      ],
      add: ["orders", "server-orders"],
      focus: ["server", "orders", "catalog", "server-orders", "server-catalog"],
      flows: [
        { edge: "server-orders", kind: "request", count: 2 },
        { edge: "server-catalog", kind: "request", count: 1, speed: 2 },
      ],
      badges: { orders: "checks price" },
      metrics: { modules: "2 of 4" },
    },
    {
      short: "Partner",
      title: "Only Orders holds the partner's key",
      tag: "partner",
      body: [
        "To charge a card, Orders calls the **card partner**, an outside service. Only Orders uses the partner's **secret key**; the other modules have no reason to touch it.",
        "This is **least privilege**: give each part only the access its job needs. A bug in Messages has no path to charging anyone.",
      ],
      callout: { kind: "watch", title: "Watch out", text: "Inside one program this is a habit, not a wall: any module could read the key. Keeping it in one place is what makes it easy to check." },
      add: ["pay", "orders-pay"],
      focus: ["orders", "pay", "orders-pay"],
      flows: [
        { edge: "orders-pay", kind: "secure", count: 1 },
        { edge: "orders-pay", dir: "back", kind: "response", count: 1, speed: 2 },
      ],
      badges: { pay: "secret key" },
      ticks: [4],
    },
    {
      short: "Messages",
      title: "Messages sends, nothing comes back",
      tag: "how it works",
      body: [
        "**Messages** tells readers what happened, such as a receipt once an order is paid. It only sends; no answer comes back to the server.",
        "One job is still missing, and every other module depends on it: checking who is asking.",
      ],
      add: ["messages", "server-messages"],
      focus: ["server", "messages", "server-messages"],
      flows: [{ edge: "server-messages", kind: "event", count: 1, speed: 2.4 }],
      metrics: { modules: "3 of 4" },
    },
    {
      short: "Auth",
      title: "Auth: signed in is not the same as allowed",
      tag: "security",
      body: [
        "**Auth** answers two separate questions. **Authentication**: who is this? **Authorization**: may this person see or change this exact thing?",
        "Being signed in answers only the first. Reading your own order is allowed; reading someone else's is not, even though both readers are signed in.",
      ],
      callout: { kind: "key", title: "Key idea", text: "Broken access control, users reaching data or actions that aren't theirs, is first on the OWASP Top 10 (2021) list of web security risks." },
      add: ["auth", "server-auth"],
      focus: ["server", "auth", "server-auth"],
      flows: [{ edge: "server-auth", kind: "secure", count: 2 }],
      metrics: { modules: "4 of 4", access: "signed in?" },
      ticks: [2],
    },
    {
      short: "Case",
      title: "Case: changing one number in the address",
      tag: "case",
      body: [
        "A signed-in reader opens their order at `/orders/1041`, then edits the web address to `/orders/1042`. If the server only checks *signed in*, it loads order 1042 and shows another reader's order.",
        "No hacking tools needed, just a browser. This is an **insecure direct object reference**: the record is found by its number, and nobody checks who owns it.",
      ],
      add: ["db", "server-db"],
      focus: ["you", "screens", "server", "db", "you-screens", "screens-server", "server-db"],
      flows: [
        { edge: "screens-server", kind: "request", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.8 },
        { edge: "server-db", dir: "back", kind: "response", count: 1, speed: 1.8 },
      ],
      badges: { you: "not theirs", db: "order 1042" },
      status: { server: "critical" },
      metrics: { data: "exposed" },
      ticks: [2],
      deeper: {
        text: [
          "The server finds the order by its number alone. Auth confirmed a valid session, so the request looks legitimate, and nothing compares the order's owner with the reader asking for it.",
        ],
        code: [
          { label: "Example request", code: "GET /orders/1042\nCookie: session=<reader 1041's session>" },
          { label: "Example query (the bug)", code: "SELECT * FROM orders\nWHERE id = 1042" },
        ],
      },
    },
    {
      short: "The fix",
      title: "Hiding the button isn't the fix",
      tag: "insight",
      body: [
        "The tempting fixes live in the screens: hide other readers' orders, or make order numbers hard to guess. Neither stops it. The request still reaches the server, and the server still answers.",
        "The fix is on the server: check ownership on every request, in one shared place, and **deny by default**, so a new route that forgets the check refuses instead of leaking.",
      ],
      callout: { kind: "key", title: "Rule of thumb", text: "Every rule the shop cares about is checked on the server, on every request. The screens only make it pleasant." },
      focus: ["server", "auth", "db", "server-auth", "server-db"],
      flows: [
        { edge: "server-auth", kind: "secure", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.8 },
      ],
      badges: { auth: "owner check", db: "not found" },
      status: { server: "ok" },
      metrics: { access: "owner?", data: "private" },
      ticks: [3],
      deeper: {
        text: [
          "Random, hard-to-guess numbers are a fine extra layer, but numbers leak through links and screenshots. The query itself should also filter by owner, so even a route that slips past Auth finds nothing.",
        ],
        code: [{ label: "Example query (the fix)", code: "SELECT * FROM orders\nWHERE id = 1042\n  AND owner_id = :signed_in_reader" }],
      },
    },
    {
      short: "The price",
      title: "The price of one server with modules",
      tag: "trade-off",
      body: [
        "Modules are folders, not walls. They run in one program and share one database, so a crash or slow query in Catalog can slow checkout too, and a bug in any module runs with the server's full access.",
        "Separate services would give firmer walls and separate deploys, but every call between them becomes a network call that can fail, and there are more pieces to run.",
      ],
      focus: ["app-zone", "server", "auth", "catalog", "orders", "messages", "db", "server-db"],
      badges: { server: "one program", db: "shared", catalog: "slow query?" },
      ticks: [1],
    },
    {
      short: "Recap",
      title: "Recap: everything inside the app",
      tag: "recap",
      body: [
        "The **screens** show; the **server** decides. Its **modules** each own one job: Catalog the prices, Orders the checkout, Messages the receipts. Only Orders calls the **card partner**.",
        "**Auth** checks who is asking and whether they may touch this exact record, on every request. One program keeps things simple, at the cost of soft walls between modules.",
      ],
      focus: [],
      flows: [
        { edge: "screens-server", kind: "request", count: 1 },
        { edge: "server-auth", kind: "secure", count: 1 },
        { edge: "server-orders", kind: "request", count: 1 },
        { edge: "orders-pay", kind: "request", count: 1 },
        { edge: "server-db", kind: "request", count: 1, speed: 1.6 },
      ],
      ticks: [0, 1, 2, 3, 4],
    },
  ],
};
