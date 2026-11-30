# Writing a lesson

Every lesson is one TypeScript file that exports `lesson` (type `Lesson` from `src/types.ts`). The engine draws it; you only write data. Lessons live in one folder per profile and mode, each with a `chapters.ts` that lists the order:

| Profile | Folder |
|---|---|
| general | `src/content/general/learn/` |
| code | `src/content/code/learn/`, `src/content/code/errors/`, `src/content/code/improve/` |

Create the file, add its id to that folder's `chapters.ts`, run `npm run validate`.

**Copy the structure and tone of a reference lesson:** `src/content/general/learn/big-picture.ts` (general) or `src/content/code/errors/n-plus-one.ts` (code). `inside-the-app.ts` shows the hub layout; `how-code-ships.ts` shows a loop.

## Audience and tone
- **Technical in substance, plain in wording.** Teach the real mechanism with its real name: **cache-aside**, **TTL**, **N+1 query**, **idempotency key**, **p95 latency**. Explain each term in the same sentence the first time ("a **TTL**: how long a copy may be kept before it must be fetched again"). A smart non-engineer follows every step; an engineer learns something they didn't know.
- Plain English, short sentences, active voice. **One idea per step.**
- **Show the numbers and where they come from.** "50 price queries × 1,000 pages a second = 50,000 queries a second, against a limit of about 2,000." Mark estimates as estimates.
- **Facts about the subject** come only from `content/FACTS.md` (general profile) **or from the code itself, with file and line** (code profile). If you can't point to it, don't state it.
- **General technical knowledge** (how a cache, a queue or an N+1 query behaves) is welcome; it's what makes a lesson worth reading. Keep it mainstream and correct, and list each claim under **Concepts** in `content/FACTS.md` with a source (official docs or a well-known reference).
- Never present planned work as live. Use the tag `planned` and say "planned" / "will".
- No secrets, keys, internal hostnames or people's emails.

## The arc
A lesson that only names the problem and the fix describes; it doesn't teach. Every lesson follows this arc, and `npm run validate` checks it. The tag is the pill above the step title.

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

### Under the hood
`deeper` adds a closed **Under the hood** section to a step for engineers: the exact mechanism, the code, the query, the working behind a number. Readers who skip it still follow the lesson. Give at least one step per lesson one; good places are the mechanism, the fix and the trade-off.
- `text`: 1–2 paragraphs, at most 320 chars each.
- `code`: up to 2 blocks, each at most 12 lines of at most 100 chars (it scrolls sideways; keep code you write under about 64), with a `label`.
- **Code profile:** a block that quotes the repo is labelled `Before · path/to/file.ts:7` and must match the file from that line, exactly (`npm test` checks it). Code you wrote is labelled `After (suggested)`, never with a line number.

## Limits (checked by `npm run validate`)
| Thing | Limit |
|---|---|
| Steps | 7–12, following the arc above |
| New models per step | at most 1 (zones and links don't count) |
| Paragraphs per step | 1–2, at most 240 chars each |
| Callout | at most 170 chars; on about half the steps |
| `learn` items | 3–5, each ticked by the end |
| Under the hood | on at least 1 step; text 1–2 × 320 chars; up to 2 code blocks of 12 lines × 100 chars |
| Lesson `summary` | at most 140 chars |
| Step `title` / `short` | at most 48 / 14 chars |
| Module and app labels (on the front face) | label at most 12, sublabel at most 14 |
| Other labels (pill) | label at most 22, sublabel at most 28 |
| Edge label | at most 24 chars |
| Banned words | see `BANNED` in `scripts/validate.ts` (edit for your domain) |

## The scene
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
npm run dev        # then step through every lesson at http://127.0.0.1:4340
```
