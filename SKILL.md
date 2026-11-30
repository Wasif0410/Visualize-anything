---
name: visualize-anything
description: Build an interactive, step-by-step isometric visual tour of anything, as a small web app. Two profiles. "code" turns a GitHub repo or code folder into a tour of how the app works (Learn), what is broken with file:line (Errors) and what it needs for production (Improve), with a ready-to-paste fix prompt on every finding. "general" turns any other topic (a process, a product, a business, a concept) into story lessons. Two depths: "overview" (a short plain story) or "technical" (how it works, where it breaks, the trade-offs). Use when the user types /visualize-anything, or asks to visualize, map, explain visually, onboard someone to, or make an interactive diagram or tour of a codebase, system or topic.
model: sonnet
---

# /visualize-anything

You build a tour: a Vite + React site where each lesson is an isometric diagram that grows one piece per step, with plain-language text beside it. This folder (the one holding this SKILL.md) is the template.

**How the work splits, to keep it fast and cheap without losing quality:**
- **Planning is the hard part, so the strongest model does it:** one planner subagent (Opus, unless the user picked no-opus) reads the repo or the sources and writes the plan (step 2).
- **You build from the plan** (this skill runs on `sonnet`): the data, the lessons, the fixes.
- **Code does the checking:** `npm run verify` checks the rules, the facts, every quoted line and the layout of every step. No screenshots and no browser walkthroughs: they are slow and the most expensive thing a run can do.
- In Claude Code, a subagent's model is the Agent tool's `model` parameter. Other agents: do each part yourself.
- **The plan sets two models** (step 0): the planner (`opus`, or `sonnet` for no-opus) and the lesson writers (`sonnet`, or `haiku` for budget).
- **No Opus?** If the `opus` subagent can't start (the plan or key doesn't include it), run the same planner brief with `model: "sonnet"` and tell the user the plan came from Sonnet. Everything else stays the same.

## 0. Pick the profile, the depth and the plan

**Profile:** **code** when the user gave a GitHub URL, a repo or a folder of source code, or asked about "my app / codebase" ([profiles/code.md](profiles/code.md)). **general** for anything else ([profiles/general.md](profiles/general.md)).

**Depth:** **overview** is a short, plain story for anyone: one journey, everyday words, about 8 to 10 steps, no code. **technical** is for people who build or run it: how it works, a real case where it breaks, the fix and its trade-off, an insight, with an **Under the hood** panel holding the exact code or maths.

**Plan:** which models do the work, which sets the time and cost. First run, from the folder that holds the subject (a free count, nothing written):

```sh
node <this folder>/scripts/estimate.mjs <repo folder> --depth <depth>     # general: --general instead of the folder
```

It prints one line per plan, with the planner's and writers' models, a cost and time range, and what our tests showed:
- **balanced** (recommended): Opus plans, Sonnet writes. The most accurate lessons.
- **budget**: Opus plans, Haiku writes. Cheapest, with the same findings, but more factual slips in the lessons.
- **no-opus**: Sonnet does both, for plans or keys without Opus.

**Ask once, all together:** the depth (if the user didn't name it; ask who it's for, one line per option) and the plan, showing each plan's estimate from the script, and saying the numbers are estimates. In Claude Code, use one AskUserQuestion call with both questions; balanced is the first option. Don't ask about anything the user already named (`/visualize-anything code technical budget …`). Never guess the depth. If the user said not to ask, use balanced.

## 1. Set up (one command)

```sh
node <this folder>/scripts/new-tour.mjs ../<name>-tour --profile code --depth technical --name "<Name>"
```

Run it from inside the repo or folder being visualized, so `../<name>-tour` lands **next to** it, never inside it. It copies only the template, sets the profile, depth and branding, keeps only the matching sample, installs, and picks a free port for the preview (it prints it). Nothing is written outside the tour folder. Don't read the template's source to learn the formats: the profile file, [content/AUTHORING.md](content/AUTHORING.md) and, for code, `src/code/model/types.ts` have everything. Don't touch the user's repo except to read it.

## 2. Plan (the planner model)

Start one subagent with the plan's planner model (`model: "opus"`; no-opus: `"sonnet"`) and this brief, filled in:

```text
Plan a /visualize-anything tour. Don't write code or lessons; write the plan files below and reply "done".
Subject: <repo path or URL, or the topic and the user's sources>. Profile: <code|general>. Depth: <overview|technical>.
Read: <this folder>/profiles/<profile>.md (the "Read" / "Facts first" and "Plan" parts) and <this folder>/content/AUTHORING.md (lesson shape and limits only).
Then read the subject: for code, the README, manifests, entry points, routes, data layer, config and CI; for general, the sources and the concepts behind them.
<tour>/PLAN.md, for the builder, must have:
- Code: parts (id, kind, files, health): the pieces that run, not components (one `client` for the whole browser app), about 8 in all and at most 3 of the front-end kinds (client, cdn) or of servers plus outside services, since the Errors map stacks each group in one column; files are paths in the repo. Flows (from, to, label, latencyMs, callsPerRequest, mainPath; callsPerRequest is a whole number, at least 1: N for a loop of N, and 1 for a call only some requests make, such as a cache miss, with how often in the label), and every finding: type, severity, title, file, 1-based line, the exact snippet copied from that line with its leading whitespace (the check compares it character for character), whatItIs, whyItMatters, a specific howToFix, and the fix (summary, filesChanged). Only problems you can point to at a line you read.
- General: the facts, one per line, each with its source.
- Concepts (both): the general knowledge the lessons teach, one per line, each with a source.
- The lesson list: per tab, in order: chapter (id and title), id, title, level, findingId (code).
Then one file per tab, <tour>/plan/<tab>.md (learn, errors, improve; general: learn only), each complete on its own so its writer reads nothing else:
- each lesson: id, title, level, findingId (code), summary, the 3-5 learn items, the nodes (id, shape, icon, label, size, tone, rough x/y) and edges, and one line per step: tag, what appears, the point it makes, any number with its working;
- every fact, concept (with its source), finding (file:line and exact snippet) and model number those lessons use, copied in, not referred to; every derived number written as its sum (`50 × 4 ms = 200 ms`).
```

Read PLAN.md once. If something is missing or a finding has no exact line, send it back to the planner rather than inventing it.

## 3. Build (you)

Follow your profile file's build parts, from PLAN.md, in this order: the model and the facts first, since every writer's checks read them.
- **Code:** write `src/code/model/data/app-model.json` (schema: `src/code/model/types.ts`), replacing the sample. Never edit `test/` for a new tour: the engine tests use their own copy of the sample.
- **Facts:** write `content/FACTS.md`, every line with `(source: …)` (the validator checks).
- **Lessons:** as data, following [content/AUTHORING.md](content/AUTHORING.md), one file each, listed in `chapters.ts`; delete the sample lessons you replace. Up to about 6 lessons, write them yourself. More than that, start one subagent per tab, all at once, on the plan's writer model (`model: "sonnet"`; budget: `"haiku"`), with this brief (it keeps each writer's context small, which is most of its cost):

```text
Write the <tab> lessons of a /visualize-anything tour in <tour>. Read only: <tour>/plan/<tab>.md (your lessons and every fact they use), <tour>/content/AUTHORING.md, and one reference lesson: <tour>/src/content/<profile>/<depth>/<tab>/<a sample lesson>.ts.
Don't read the validator, the tests, the engine or other tabs' files, and don't change app-model.json, FACTS.md or other tabs' files.
Write one file per lesson in src/content/<profile>/<depth>/<tab>/, list them in that folder's chapters.ts, and delete that folder's sample lessons.
Write every derived number as its sum (`50 × 4 ms = 200 ms`), and describe the code exactly as the plan's findings do.
Then run `npm run validate`, `npm run layout` and `npm run numbers` in <tour> and fix every error in your files from the messages alone. Reply with each lesson's id and step count, and anything in the plan you couldn't follow.
```

  Check what each returns against its plan file.
- Use the 25 models. A new one only when the user asks for it ([content/MODELS.md](content/MODELS.md)); the user checks it at `#/gallery/<kind>`.

## 4. Verify (code only)

In the tour folder:
1. `npm run verify`: type check; the lesson rules (depth shape, levels, limits); every fact sourced; every finding has its lesson; the layout of every step at desktop and phone size (`npm run layout`); every written sum (`npm run numbers`); unit tests (for a new code tour, the repo checks skip here and run in 2); the builds. All must pass. Layout warnings: show fewer models at once or move them closer.
2. Code: `TOUR_REPO_DIR=<path to the repo> npm test` proves every quoted snippet matches the repo line for line, and every `file:line` a lesson names exists.
3. **Check the facts. Don't skip this:** in past runs it is where the remaining mistakes were, and code can't catch them.
   - Each number `npm run numbers` lists as not in the sources: find it in the plan's working, or fix or remove it.
   - Each number written in prose ("1.7 times the load", "9 times slower"): recompute it from the numbers it comes from.
   - Each lesson that names a finding: does it describe the code the way the finding does (what is sent, what throws, what happens next)? Do two lessons ever say different things about the same code?
4. Reread each lesson as its reader once. Overview: could someone outside the field retell it? Technical: do the case, the trade-off and the insight say something an engineer couldn't have guessed?

## 5. Preview and hand back

Open the preview, the point of the whole thing: start `npm run dev` in the tour folder in the background, then open the URL `new-tour.mjs` printed (in Claude Code, `preview_start` with that `url`). Then tell the user the URL, the chapters and lessons, and for code, the findings with their severity. `npm run build` makes a static site (`dist/`) that deploys anywhere, including Vercel.
