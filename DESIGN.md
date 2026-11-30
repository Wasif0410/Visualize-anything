# Design criteria

The rules that make these tours look and read well. They came from real review rounds: earlier versions were rejected until each rule below was met. Treat them as requirements, not suggestions.

The reference throughout is [Designed to Scale](https://designed-to-scale.vercel.app/), the interactive system design course by Dilum Sanjaya ([@DilumSanjaya](https://x.com/DilumSanjaya)). Its isometric style is his work; the measurements below were taken from it, and the code that draws it here is our own.

---

## 1. The non-negotiables

1. **Copy a reference you can inspect, down to the numbers.** Quality only arrived once the style stopped being invented. The reference ([Designed to Scale](https://designed-to-scale.vercel.app/) by Dilum Sanjaya) was opened in the browser, its SVG was inspected, and every layer, colour, blur and stroke width was written down (§3). Inventing a style produced "terrible". Switching to three.js produced worse models. Plain SVG copying a real reference worked.
2. **Everything shown stays in view.** The camera frames *all* visible pieces as large as fits, and glides when a piece is added. It never zooms onto one item. Exactly like the reference (`src/svg/camera.ts`): a 16 px margin, at most 1.6×, the zoom snapped down to 0.05 steps, and the frame **held still** between steps while the new content still fits, so models keep their size as pieces appear.
   The metrics and controls sit above the canvas and the legend below it, so nothing is drawn under them.
3. **Select by dimming, not by hiding.** Focused items stay at full strength, the rest fade to about 25%, and a soft plate sits under the focused model.
4. **One new thing per step.** Each step adds at most one new model (plus its links) and explains only that. `npm run validate` enforces it.
5. **Scale it big.** A diagram that's easy to see beats one that shows everything small. Drop empty rows and columns so the camera can zoom in.
6. **Size shows importance.** The subject of the lesson is big (`size` 1.15–1.3, or `model: "app"`); helpers are smaller (0.75–0.9).
7. **Distinct, recognisable models.** Use a person at a laptop for humans, a cylinder for databases, a bank for banks. Never the same box repeated for different things; it confuses people.
8. **Clean over complete.** If a label can't find a clear spot, leave it out. If a detail doesn't help someone recognise a model, leave it out.
9. **UX first.** Readable text (JetBrains Mono at the sizes below), calm layout, and nothing overlapping.

---

## 2. Layout and lines

- **Tidy grid.** Nodes snap to rows and columns. Each column or row is sized to its biggest model plus a fixed gap.
- **Lines run along the lanes between models**, as L-shapes with rounded corners, and never through a model.
- **No two lines overlap.** Links leaving one side of a model get their own ports and run as parallel tracks. Two links between the same pair run side by side.
- **Arrowheads follow the dots.** Forward dots put an arrow at the target, dots coming back put one at the source, and two-way traffic puts one at each end. Mark one-way traffic with `oneWay: true`. The direction must be *true*: if something only travels one way (a sign-in going to the server, a receipt being sent), draw it one way.
- **Arrowheads are always visible.** Ends are trimmed against each model's real outline, so an arrow never hides behind a body. Every line has room for both of its arrowheads, and no label covers one.
- **Show each flow as its own line.** "Two forms" is vague. Draw a `contact form` line and a `review form` line.
- **The hub layout reads best.** Put the main piece in the middle as a big box, with each part on its own straight line out from it. Avoid long detours around other models.
- **Link labels only when relevant.** A link's label shows only when that step adds it, focuses it or sends dots along it.

---

## 3. The look (measured from the reference)

### Projection
2:1 isometric. One floor cell is a diamond **112 × 56 px** (`U = 56`). `P(x, y, z) = ((x − y)·56, (x + y)·28 − z)`. Floor x runs toward the screen's lower right, floor y toward its lower left, z is height in px.

### The 7-layer block (`IsoBox`)
1. Shadow: the silhouette moved about 9 px down, `#6b5236` at **0.07**, blur 6.5
2. Body: the whole silhouette filled with the **side gradient**
3. Right-face wash: `#3a2a14` at **0.05**
4. Top face: the **top gradient**
5. Top glow: a flattened copy of the top in white at **0.22**, blur 2.2
6. Rim: the left→front→right top edge, 1.4 px down, white 0.75, width 1.6, plus a faint dark line 3.4 px down (`#5a4123` at 0.07)
7. **One ink outline**: `#211e1b` at **1.9 px**. **No inner edges.**

Rounded corners (radius about 9) use quadratic curves.

### Palette (top a→b / side a→b)
| tone | top | side |
|---|---|---|
| amber | `#fee6cc → #fcd4ad` | `#f9c697 → #f3b47f` |
| green | `#e2f2d7 → #d1e9c2` | `#c3e1b2 → #b3d79f` |
| blue | `#dfebf9 → #cde0f5` | `#bcd3ef → #a9c5e8` |
| lime (yellow) | `#fff3d6 → #fee7b8` | `#fcdb9c → #f6cd82` |
| violet | `#f2eaf9 → #e6dbf4` | `#d9cbef → #cbbae6` |
| slab (cream base) | `#f7f0e7 → #f0e7dc` | `#ece2d5 → #e3d7c8` |

Teal, rose, slate, paper, metal and gold are in `TONE` (`src/svg/prims.tsx`). Page `#f4ebe0`, card `#f9f2e8`, ink `#211e1b`.

**Tone meaning**: blue = app / dashboard, violet = data, teal = partners, lime = website / quality, green = security / OK, amber = planned / attention, rose = threats / failures, slate = neutral.

### Other pieces
- **Links**: ink, 1.9 px, round caps. Dashed lines (`5 4.5`) march. Muted lines: `#b0a698`, 1.6 px.
- **Dots**: r 5.6 with a 1.5 px ink stroke. Request = orange `rgb(243,180,127)`, response = green `rgb(159,210,143)`, secure = violet, event = orange. Eased with smoothstep, and they shrink near the ends.
- **Name pills**: a hard shadow `#1c1a17` 2 px down behind a cream `#fbf6ef` body with a 1.3 px ink stroke, height 22, fully rounded, text 11.5/800.
- **Grid**: thin lines along both floor axes, faded toward the edges.
- **Type**: JetBrains Mono everywhere. Lesson title 30/800, step title 19/800, body 12.8.
- **Page layout**: a 47 px top bar with one **Learn** tab, a fixed course file tree on the left (255 px), the lesson card in the middle, and a step panel on the right (about 300 px).
- **Dark mode**: ink lines and arrowheads switch to `#e9dfd2`.

### Motion
New models drop in (−44 px → 0 with a slight overshoot). New links and labels fade in a moment later. Badges pop. Dashed lines march. Floating things bob. The camera glides, with zoom eased in log space. **All of it turns off under `prefers-reduced-motion`.**

---

## 4. Models (assets)

Every model is SVG code built only from `IsoBox`, `FlatBox`, `Cylinder` and `Extrude`. The full rules and per-model specs are in **`content/MODELS.md`**. In short:

- Draw around floor (0, 0), back to front. Only the two front faces and the top are visible.
- Put flat detail on faces through the face matrices (`faceRight` / `faceLeft` / `faceTop`).
- Use palette colours only. Outlines in ink: 1.9 for bodies, 1.2–1.5 for parts, 0.6–1.0 for face detail.
- No text inside models; the scene adds the name pill.
- Recognisable at 60 px wide.
- **Verify every model by eye** at `#/gallery/<kind>`, next to the templates (`desk`, `module`, `database`): same outline weight, softness, gradients and rim.

Making new models works well like this: write a numeric spec per model, have a cheap agent implement it, then review it in the gallery and send fixes back.

---

## 5. Teaching

Every tour has one of two depths, picked by whoever builds it ([content/AUTHORING.md](content/AUTHORING.md), "Two depths"):

- **Overview:** one journey told plainly, one piece per step, in everyday words. For anyone. No case, trade-off or insight steps, no Under the hood.
- **Technical:** the rest of this section. The reference teaches real system design (Raft elections, consistent hashing, cache stampedes) in plain English and without code. Its depth comes from how each lesson is built, not from jargon. Copy that.

At technical depth:


- **Technical in substance, plain in wording.** Teach the real mechanism with its real name (**cache-aside**, **TTL**, **idempotency key**), defined in the same sentence. A non-engineer follows every step; an engineer learns something new.
- **The arc:** open with the **problem**, explain the mechanism over two or more steps, show a **case** where it goes wrong, give the fix, name its **trade-off** (every fix has a price), share an **insight** (the common wrong fix, the rule of thumb), and end with a **recap**. `npm run validate` checks every part ([content/AUTHORING.md](content/AUTHORING.md), "The arc").
- **Show the working.** Numbers come with where they come from ("50 queries × 1,000 pages a second = 50,000 a second, against about 2,000"), marked as estimates.
- **Under the hood** is an optional, closed section on a step for engineers: the exact code, query or calculation. Every lesson has at least one; in the code profile, quoted code is checked against the repo line for line.

At both depths:

- **Levels are a ladder.** Each lesson is Beginner, Intermediate or Advanced, and a Learn tab never steps down.
- **Short:** 7–12 steps, 1–2 paragraphs of at most 240 characters each, a callout on about half the steps.
- **Facts only from `content/FACTS.md`**, with sources: the subject's facts at the top, general technical knowledge under **Concepts**. Never present planned work as live.
- No overclaiming (the validator bans words like *guarantee* and *100% secure*; edit the list for your domain).

---

## 6. Checklist before showing anyone

- [ ] `npm run validate` prints 0 errors, and `npm run check` passes
- [ ] Overview: someone outside the field could retell each story. Technical: every lesson has a case, a trade-off and an insight a reader couldn't have guessed
- [ ] `npm run layout` prints 0 errors (every step, at desktop and phone size)
- [ ] `npm run numbers` prints 0 errors, and every number it lists is in the sources or fixed
- [ ] No overlapping lines, no hidden or contradictory arrowheads, no label on top of anything
- [ ] Every step changes the scene; each adds at most one new model
- [ ] The scene is big and everything shown is in view
- [ ] Each kind of thing has its own recognisable model
