# Writing a lesson

Every lesson is one TypeScript file that exports `lesson` (type `Lesson` from `src/types.ts`). The engine draws it; you only write data. Lessons live in one folder per profile, depth and mode, each with a `chapters.ts` that lists the order (`<depth>` is `overview` or `technical`, matching `VITE_DEPTH` in `.env`):

| Profile | Folder |
|---|---|
| general | `src/content/general/<depth>/learn/` |
| code | `src/content/code/<depth>/learn/`, `…/errors/`, `…/improve/` |

Create the file, add its id to that folder's `chapters.ts`, run `npm run validate`.

**Copy the structure and tone of a reference lesson for your depth:**

| | general | code |
|---|---|---|
| overview | `src/content/general/overview/learn/big-picture.ts` | `src/content/code/overview/learn/your-app.ts` |
| technical | `src/content/general/technical/learn/big-picture.ts` | `src/content/code/technical/errors/n-plus-one.ts` |

`inside-the-app.ts` shows the hub layout; `how-code-ships.ts` shows a loop.

## Two depths
The person running the skill picks one for the whole tour (`VITE_DEPTH`). Same engine, same look, same rules for the scene; what changes is how far the words go.

| | **overview** | **technical** |
|---|---|---|
| For | Anyone: stakeholders, customers, newcomers | People who build or run it |
| Shape | One journey, start to finish: the situation, one piece per step, a recap | The arc below: mechanism, case, fix, trade-off, insight |
| Words | Everyday words. A technical term only when the reader needs it, explained in the same sentence | The real terms (cache-aside, TTL, idempotency key), each defined the first time |
| Numbers | Only the ones that tell the story ("about two seconds") | With the working behind them, marked as estimates |
| Steps | About 8–10 | 7–12 |
| Tags | `problem`/`overview`, the mechanism tags, `recap`; no `case`, `trade-off` or `insight` | All of them; `case`, `trade-off` and `insight` are required |
| Under the hood | None | At least one per lesson |

An overview is not a technical lesson with the hard parts cut off. Write it for its reader from the start: follow one concrete thing (an order, a payment, a request) and let each step add the next piece it meets.

## Audience and tone
These apply to both depths; the technical ones are marked.

## Audience and tone
- **Technical depth: technical in substance, plain in wording.** Teach the real mechanism with its real name: **cache-aside**, **TTL**, **N+1 query**, **idempotency key**, **p95 latency**. Explain each term in the same sentence the first time ("a **TTL**: how long a copy may be kept before it must be fetched again"). A smart non-engineer follows every step; an engineer learns something they didn't know.
- Plain English, short sentences, active voice. **One idea per step.**
- **Technical depth: show the numbers and where they come from.** "50 price queries × 1,000 pages a second = 50,000 queries a second, against a limit of about 2,000." Mark estimates as estimates.
- **Facts about the subject** come only from `content/FACTS.md` (general profile) **or from the code itself, with file and line** (code profile). If you can't point to it, don't state it.
- **General technical knowledge** (how a cache, a queue or an N+1 query behaves) is welcome; it's what makes a lesson worth reading. Keep it mainstream and correct, and list each claim under **Concepts** in `content/FACTS.md` with a source (official docs or a well-known reference).
- Never present planned work as live. Use the tag `planned` and say "planned" / "will".
- No secrets, keys, internal hostnames or people's emails.

## The arc (technical depth)
A lesson that only names the problem and the fix describes; it doesn't teach. Every technical lesson follows this arc, and `npm run validate` checks it. The tag is the pill above the step title.

| Part | Tag | What it does |
|---|---|---|
| Open | `problem` (or `overview` to set the scene) | The situation and why it matters. |
| Mechanism, 2+ steps | `how it works`, `solution`, `security`, `partner`, `quality` | How it actually works, one piece per step, with the real terms. |
| A case | `case` | A **concrete** way it goes wrong: a specific load, an attacker, a failure, a timing. Title it "Case: …". |
| The price | `trade-off` | What the solution costs: staleness, money, complexity, latency, a new way to fail. Every fix has one; name it. |
| An insight | `insight` | What experienced engineers know that the obvious answer misses: a common wrong fix, where else the idea shows up, the rule of thumb. |
| Close | `recap` | The whole picture in two paragraphs. Ticks every `learn` item. |

Order the middle as the story needs (a case often comes right after the mechanism, the fix after the case). `today` and `planned` mark what is live and what isn't.

### Levels
`level` is **Beginner**, **Intermediate** or **Advanced**: how much the lesson assumes, not how long it is. In a Learn tab, order lessons as a ladder (the validator checks that levels never go down): the whole system first, then each part, then the hard parts.

### Under the hood (technical depth)
`deeper` adds a closed **Under the hood** section to a step for engineers: the exact mechanism, the code, the query, the working behind a number. Readers who skip it still follow the lesson. Give at least one step per lesson one; good places are the mechanism, the fix and the trade-off.
- `text`: 1–2 paragraphs, at most 320 chars each.
- `code`: up to 2 blocks, each at most 12 lines of at most 100 chars (it scrolls sideways; keep code you write under about 64), with a `label`.
- **Code profile:** a block that quotes the repo is labelled `Before · path/to/file.ts:7` and must match the file from that line, exactly (`npm test` checks it). Code you wrote is labelled `After (suggested)`, never with a line number.

## Limits (checked by `npm run validate`)
| Thing | Limit |
|---|---|
| Steps | 7–12, following your depth's shape (overview: aim for 8–10) |
| New models per step | at most 1 (zones and links don't count) |
| Paragraphs per step | 1–2, at most 240 chars each |
| Callout | at most 170 chars; on about half the steps |
| `learn` items | 3–5, each ticked by the end |
| Under the hood | technical: on at least 1 step (overview: none); text 1–2 × 320 chars; up to 2 code blocks of 12 lines × 100 chars |
| Lesson `summary` | at most 140 chars |
| Step `title` / `short` | at most 48 / 14 chars |
| Module and app labels (on the front face) | label at most 12, sublabel at most 14 |
| Other labels (pill) | label at most 22, sublabel at most 28 |
| Edge label | at most 24 chars |
| Banned words | see `BANNED` in `scripts/validate.ts` (edit for your domain) |

## The scene
These are the design rules that matter for lessons (the full design, for building new models, is in `DESIGN.md`). `npm run layout` checks the geometry.
- **Scale it big and keep it clean.** Fewer, bigger models beat many small ones. If a label has no clear spot it is left out; if a detail doesn't help someone recognise a model, leave it out.
- **Select by dimming.** `focus` the piece a step is about; the rest fades. Don't hide things to make a point.
- **Distinct, recognisable models.** A person at a laptop for people, a cylinder for stored records, a bank for a bank. Never the same box for different kinds of things.
- **The hub layout reads best:** the main piece in the middle as a big box, each part on its own straight line out from it.
- **Arrows tell the truth.** If traffic only goes one way, mark the link `oneWay: true`.
- **Floor axes:** x grows toward the screen's **lower right**, y toward its **lower left**. "Left on screen" = high y, low x; "right on screen" = high x, low y.
- **Place nodes roughly 3.2 units apart** (0, 3.2, 6.4, 9.6…). The layout snaps them to rows and columns and spaces them by model size, so exact numbers don't matter. Relative position does.
- **Shapes** (the model is picked from shape + icon, see `src/lib/modelKind.ts`; or set `model` directly):
  - `laptop` → a person at a laptop (any human). A `rose` tone or the `flag` icon gives a hooded figure (an attacker).
  - `phone` → a phone on a slab.
  - `hex` → a module block with its name on the front. With `model: "app"` it's the big main app box. `server` icon → server rack; `shield` → shield; `chart` → dashboard; `flask` / `code` → checklist; `key` → key.
  - `cube` → `globe` = website, `chart` = dashboard, `doc` = papers, `flask` = checklist, `shield` = shield, `server` = server rack, anything else = shipping container.
  - `cylinder` → database; `bank` = vault, `money` = coins, `receipt` = ledger, `eye` = filing cabinet, `doc` = papers.
  - `card` (an outside partner) → `bank` = bank, `mail` = envelope, `sms` = chat bubble, `shield`, `chart` = dashboard, `cloud`, `key`, `receipt`, `money` = credit card, `bolt` / `sparkle` = chip, anything else = a signpost.
  - `zone` → a dashed floor area grouping nodes (give `w`, `h`). List it before the nodes it contains; it hugs the members shown so far.
- `size`: importance. 1.15–1.3 for the subject, 0.75–0.9 for helpers.
- `tone`: blue (app), violet (data), teal (partners), lime (website / quality), green (security / OK), amber (planned / attention), rose (threats), slate (neutral).

## Edges
- `label` at most 24 chars. `style`: `solid` (default), `dashed` (occasional messages, forms, alerts), `dotted` (muted).
- `oneWay: true` when traffic only goes from `from` to `to`. Otherwise the arrowheads follow the dots you send in `flows`.
- One line per kind of traffic. Don't merge "two forms" into one line.

## Steps
- `add` / `remove`: node and edge ids. Visibility builds up from step to step; an edge shows only when both its ends are visible.
- `focus`: ids to highlight; everything else dims. Include the zone if the focused nodes sit in one.
- `flows`: dots on an edge. `kind`: `request`, `response` (usually `dir: "back"`), `secure`, `event`. `count` 1–3, `speed` in seconds per trip (1.5–2.8).
- `badges`: a short pill on a node or edge (at most 14 chars), replaced each step.
- `metrics`: values for the slots in `lesson.metrics` (at most 16 chars); they persist until changed.
- `status`: node health at this step, `ok` / `warning` / `critical`, or `missing` to draw a faded ghost box (a piece that doesn't exist yet). Persists until changed; a node can also start with `status`.
- `findingId` (code profile, on a step or the whole lesson): the finding from `app-model.json` this is about. Its card, with **Fix prompt**, shows beside the lesson.
- `callout`: `key` (the main idea), `good` (good to know), `watch` (a caution).
- `deeper`: the optional **Under the hood** section (see above).
- `changes`: "What changed" bullets.
- `ticks`: indexes into `learn` covered by this step.

## Check your work
```sh
npm run validate   # must print 0 error(s)
npm run check      # TypeScript
npm run layout     # every step at desktop and phone size: no lines through models, no labels on top of each other, nothing cut off on desktop, labels at least 9px on a phone (phones zoom in and pan)
npm run numbers    # every written sum adds up; lists numbers not found in FACTS.md, app-model.json or the plan
```

Write the working of a number as a sum (`50 queries × 4 ms = 200 ms`) so `npm run numbers` can check it. A number in plain prose ("1.7 times the load") can't be checked by code, so recompute it yourself.
