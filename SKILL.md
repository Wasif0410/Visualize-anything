---
name: visualize-anything
description: Build an interactive, step-by-step isometric visual tour of anything, as a small web app. Two profiles. "code" turns a GitHub repo or code folder into a tour of how the app works (Learn), what is broken with file:line (Errors) and what it needs for production (Improve), with a ready-to-paste fix prompt on every finding. "general" turns any other topic (a process, a product, a business, a concept) into story lessons. Two depths: "overview" (a short plain story) or "technical" (how it works, where it breaks, the trade-offs). Use when the user types /visualize-anything, or asks to visualize, map, explain visually, onboard someone to, or make an interactive diagram or tour of a codebase, system or topic.
---

# /visualize-anything

You build a tour: a Vite + React site where each lesson is an isometric diagram that grows one piece per step, with plain-language text beside it. This folder (the one holding this SKILL.md) is the template. You copy it, write the content, verify it, and hand back a running site.

## 0. Pick the profile and the depth

**Profile**, what the tour is about:
- **code**: the user gave a GitHub URL, a repo, or a folder with source code, or asked about "my app / codebase". Read [profiles/code.md](profiles/code.md).
- **general**: anything else. Read [profiles/general.md](profiles/general.md).

**Depth**, how far the lessons go:
- **overview**: a short, plain story for anyone. One journey followed from start to finish, everyday words, one piece per step, about 8 to 10 steps. No jargon unless it is explained, no code. Good for stakeholders, customers and newcomers.
- **technical**: for people who build or run the thing. The full arc: how it works, a real case where it breaks, the fix and its trade-off, an insight experienced engineers would add, with an **Under the hood** panel holding the exact code or maths.

The user can name either or both: `/visualize-anything code technical …`, `/visualize-anything overview …`. If the depth isn't clear from what they asked (who is it for?), ask once, offering both with one line each. Don't guess.

## 1. Set up the project

1. Make a new folder **next to** the thing being visualized, never inside it (e.g. `../<name>-tour/`), and copy **only the template** into it:
   `src/`, `content/`, `scripts/`, `test/`, `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `.env`, `.env.code`, `.env.overview`, `.env.code-overview`, `.gitignore`, `.nvmrc`.
   The rest of this folder (this file, `profiles/`, `DESIGN.md`, `README.md`, `docs/`, `.github/`, the license and community files) is the skill and its repository: read it from here, don't copy it. Don't touch the user's repo except to read it.
2. In the copy:
   - `.env`: `VITE_PROFILE=code` or `general`, and `VITE_DEPTH=overview` or `technical`.
   - `src/site.config.ts`: name, accent, title, credit. `index.html`: `<title>` and description.
   - Samples live in `src/content/<profile>/<depth>/`. Delete the other profile's folder and the other depth's folder. Keep the sample for your profile and depth open as a reference until your content replaces it.
3. `npm install`. Learn the sample from its files, not by opening it in a browser. Start `npm run dev` (http://127.0.0.1:4340) only at the end, for the user.

## 2. Build the content

Follow your profile file. It covers research, the facts or the app model, lesson planning and writing. Always:
- Read [DESIGN.md](DESIGN.md) first. Its rules are requirements, not suggestions.
- Write lessons as data, following [content/AUTHORING.md](content/AUTHORING.md).
- **Write for the depth you picked** ([content/AUTHORING.md](content/AUTHORING.md), "Two depths"):
  - **overview**: tell one journey plainly: the situation, then one piece per step, then a recap. Everyday words; a technical term only when the reader needs it, explained in the same sentence. No case, trade-off or insight steps and no Under the hood.
  - **technical**: teach, don't just describe. The problem, how it works, a concrete case where it goes wrong, the fix, its trade-off, an insight experienced engineers would add, and a recap. Use the real terms, define them, and show the working behind every number. Put the exact code or calculation in **Under the hood**.
  - Either way, levels climb Beginner → Intermediate → Advanced.
- Only state facts you can point to (a source for general, a file and line for code). General technical knowledge goes under **Concepts** in `content/FACTS.md`, with a source.
- Use the 25 models. A new one is only worth it when the user asks for it: follow [content/MODELS.md](content/MODELS.md) and ask the user to look at it at `#/gallery/<kind>`.

## 3. Verify (don't skip)

1. `npm run verify`: type check, lesson checks (each depth's shape and the level ladder), model checks, unit tests, the builds. All must pass.
2. Layout: `npm run verify` includes `npm run layout`, which lays out every step of every lesson at desktop and phone size from the same code the browser draws with, in about a second. It fails on a link drawn through a model, labels on top of each other, or a step cut off on desktop, and warns when a step is cut off on a phone or crowded enough to shrink its labels. Fix the errors; fix the warnings by showing fewer models at once or moving them closer. **No screenshots and no browser walkthroughs:** they are slow and the most expensive thing a run can do.
3. Code profile: `TOUR_REPO_DIR=<path to the repo> npm test` proves every quoted snippet (findings and Under the hood) matches the real file line for line.
4. Reread each lesson as its reader. Overview: could someone outside the field retell the story afterwards? Technical: do the case, the trade-off and the insight say something an engineer couldn't have guessed? If not, fix it before handing it back.

## 4. Hand it back

Tell the user how to open it (`npm run dev`, the URL), list the chapters and lessons, and for code, the findings with their severity. Offer `npm run build` for a static site (`dist/`) that deploys anywhere, including Vercel.

## Using cheaper agents

Keep the expensive thinking (reading the repo or the research, finding the problems, planning the lessons, reviewing) on your own model. Hand the mechanical work to cheaper subagents. In Claude Code that is the Agent tool's `model` parameter; other agents have their own way, or you do it yourself.

| Work | Who does it |
|---|---|
| Reading, findings, lesson plans, final review | You |
| Writing a lesson or model from a tight spec (big tours only: its facts, its nodes, its step plan) | A subagent on `sonnet` |

Review every result yourself before showing the user.
