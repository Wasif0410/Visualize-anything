# Profile: code (a tour of a codebase)

For a GitHub repo or a folder of source code. Output: three tabs.
- **Learn**: how the app works, one lesson per important part, with the files it lives in.
- **Errors**: a health check of the whole app on one map, coloured by what's wrong, every error and warning pointing at `file:line`.
- **Improve**: a load lab (drag the user count, watch the bottleneck turn red) and what a production app has that this one doesn't yet (cache, CI, staging, monitoring), drawn as ghost boxes.

Every finding gets a **Fix prompt**: a popup with a prompt the user pastes into their own AI agent, built automatically by `src/code/model/fixPrompt.ts`. Nothing is ever pushed or opened for the user; the lesson explains the fix, the prompt hands it to their agent.

**Who reads what:** the planner (SKILL.md step 2) uses section 1 and the lesson plan in section 3; the builder (step 3) uses sections 2 to 4.

Sample to copy the shape from: `src/code/model/data/app-model.json` and `src/content/code/<depth>/` (ShopFast, a small Next.js shop with deliberate flaws; its source is in `test/fixtures/shopfast-demo/`).

## 1. Read the repo

Clone it next to the tour folder (or use the open workspace). Read the README, the package manifests, the entry points, the routes or handlers, the data layer, the config and the CI files. Find:
- **Parts**: what the user's browser runs, the server(s), databases, caches, queues, file storage, outside services (payments, email, auth providers), CI, staging, monitoring.
- **Flows**: who calls whom, on which path, and how often per request (a loop of queries is `callsPerRequest: N`).
- **Problems**, with the exact lines: secrets in code, N+1 queries, missing error handling, missing auth checks, unbounded queries, no input validation, no tests or CI, no monitoring.

Only report what you can point to. A finding without a line you have actually read is a guess: leave it out.

## 2. Write `src/code/model/data/app-model.json`

The schema is `AppModel` in `src/code/model/types.ts`. Replace the sample entirely.

- `repo`: `url`, `name`, `branch`, `analyzedAt` (ISO date). Remove `sample: true`.
- `overview`: two or three plain sentences about what the app is and its biggest risks.
- `nodes`: one per part. `kind` is one of `client server database cache queue external storage cdn ci staging monitoring`. `files` lists where it lives. `health` is `ok`, `warning` or `critical` from what you found, or **`missing`** for a production piece the app doesn't have (a ghost box; `files: []`). `capacityRps` is a rough requests-per-second limit (see below). `description` is 1 to 3 plain sentences.
- `edges`: `from → to` with a short `label`, `latencyMs` per call, `callsPerRequest` (a whole number, at least 1: 1 unless it loops, and still 1 for a call only some requests make, such as a cache miss, with how often in the label), and `mainPath: true` for calls a page load waits on.
- `findings`: `type` is `error`, `warning` or `improvement`. Errors and warnings **need** `evidence` (`file`, 1-based `line`, `snippet` copied exactly from that line onward). `lesson.whatItIs` / `whyItMatters` / `howToFix` are plain English. **`howToFix` feeds the fix prompt, so make it specific** (what to change, where, and how to tell it worked). Add `impact` only when the simulation backs it.
- `fixes`: for findings whose fix you can describe concretely. `filesChanged` and a one-line `summary` go into the fix prompt; `after` is a patch (`nodes`, `edges`, `addNodes`, `addEdges`) describing the app once fixed (e.g. the ghost cache becomes `ok` and the loop's `callsPerRequest` drops to 1), which the Improve tab uses for its before/after estimate.
- `score`: 0 to 100 per area; keep it honest and explain it in a lesson if you show it.

**The numbers are estimates and the UI says so.** The load formula is documented at the top of `src/code/model/simulate.ts` (10% of users active at once, a simple queueing curve). Use defensible round numbers: a small managed Postgres might handle ~1,000 simple queries/s, a single Node server ~2,000 req/s, a CDN effectively unlimited. Prefer being roughly right and labelled over precise-looking guesses.

The Errors and Improve maps are drawn automatically from this file (`src/code/model/toScene.ts`). You don't place anything by hand.

## 3. Write the lessons

Folders: `src/content/code/<depth>/learn/`, `errors/`, `improve/` (`<depth>` is `overview` or `technical`), each with its own `chapters.ts`. Lesson ids must be unique across all three. Reference lessons: `overview/learn/your-app.ts` and `technical/errors/n-plus-one.ts`. The app model, the maps, the findings and the Fix prompts are the same at both depths; only the lessons change.
- **Learn**: start with the whole app (the hub layout: the server as the big box in the middle), then one lesson per important path (a page load, sign-in, checkout, the data layer). Name the files in the text. Order them as a ladder: Beginner first.
- **Errors**: one lesson per error or warning. Set `findingId` on the lesson (and on steps about it) so the finding card, with its Fix prompt, shows beside the lesson. Overview: what happens, where it is, why it matters, the fix. Technical: also a concrete case (the load, the attacker, the outage), what the fix costs, and what experienced engineers know about it.
- **Improve**: one lesson per missing production piece (draw it with `status: "missing"`, then turn it `ok` in the step that explains the fix). Show what the piece does for the app; at technical depth, teach how it works and what it costs.

**Overview depth:** tell each part as a short story a non-engineer can retell (one request, one click, one secret), in everyday words, and name the file only where it helps. No Under the hood.

**Technical depth:** every lesson follows the arc in [../content/AUTHORING.md](../content/AUTHORING.md) (problem, mechanism, case, trade-off, insight, recap). That's what turns a tour into something an engineer learns from:
- **Use the real names**: N+1 query, cache-aside, TTL, row level security, idempotency key, webhook. Define each in the same sentence.
- **Show the working** behind each number, from `app-model.json` and the formula in `simulate.ts`.
- **Under the hood** (`step.deeper`): put the exact lines from the repo (labelled `Before · path:line`, checked by `npm test`) and the suggested change (`After (suggested)`) here, so the main text stays readable.
- General knowledge you teach goes under **Concepts** in `content/FACTS.md`, with a source.

Text rules and limits: [../content/AUTHORING.md](../content/AUTHORING.md).

## 4. Check the evidence

`npm run validate` checks that the model's references resolve and that errors and warnings have evidence. `TOUR_REPO_DIR=<path to the repo> npm test` checks every snippet against the real file, line for line. Fix every mismatch; never edit a snippet to "almost" match.

Then go back to SKILL.md step 4 and verify the rest.
