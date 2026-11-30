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
3. `npm install`, then `npm run dev` (http://127.0.0.1:4340) to see the sample before you change anything.

## 2. Build the content

Follow your profile file. It covers research, the facts or the app model, lesson planning and writing. Always:
- Read [DESIGN.md](DESIGN.md) first. Its rules are requirements, not suggestions.
- Write lessons as data, following [content/AUTHORING.md](content/AUTHORING.md).
- **Write for the depth you picked** ([content/AUTHORING.md](content/AUTHORING.md), "Two depths"):
  - **overview**: tell one journey plainly: the situation, then one piece per step, then a recap. Everyday words; a technical term only when the reader needs it, explained in the same sentence. No case, trade-off or insight steps and no Under the hood.
  - **technical**: teach, don't just describe. The problem, how it works, a concrete case where it goes wrong, the fix, its trade-off, an insight experienced engineers would add, and a recap. Use the real terms, define them, and show the working behind every number. Put the exact code or calculation in **Under the hood**.
  - Either way, levels climb Beginner → Intermediate → Advanced.
- Only state facts you can point to (a source for general, a file and line for code). General technical knowledge goes under **Concepts** in `content/FACTS.md`, with a source.
- Need an object the 25 models don't cover? Follow [content/MODELS.md](content/MODELS.md) and check it at `#/gallery/<kind>`.

## 3. Verify (don't skip)

1. `npm run verify`: type check, lesson checks (each depth's shape and the level ladder), model checks, unit tests, the builds. All must pass.
2. Step through **every** lesson in the browser, in light and dark mode and at phone width. Look for overlapping lines, arrows pointing the wrong way, labels covering things, steps that add more than one new piece, and anything you can't read. **Hand this walkthrough to the cheapest model you can, not your own context** (see [The browser check](#the-browser-check)): it is the most expensive part of a run, because every screenshot stays in the conversation and is re-read on every later turn.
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
| The browser check | A subagent on `haiku` |

Review every result yourself before showing the user.

### The browser check

Start the dev server yourself (`npm run dev`) and make sure the browser window or pane is visible: a hidden one pauses animation, so the camera never settles and boxes look cut off at the edge. Then start one `haiku` subagent with a brief like the one below. Fill in the URL and list each lesson's route with its number of steps. After the first pass, list only the lessons you changed. Don't take screenshots in your own context while it runs.

```text
Check a tour site at <URL> for visual problems. Report text only; never paste screenshots or images into your reply.
Lessons (route, number of steps):
- #/learn/<lesson-id> (<n> steps)
- ...
For each lesson, open <URL>/<route>/1 through <URL>/<route>/<n> and take a screenshot of each step:
1. in light theme at desktop width (1280x800),
2. in dark theme (the top-bar button labelled "Switch to dark theme"),
3. at phone width (390x844), light theme.
After each page load or step change, wait 2 seconds before the screenshot so the camera finishes moving. Before reporting something cut off at the edge, wait 2 more seconds and check again.
Look for: lines or arrows crossing through boxes, arrows pointing the wrong way, labels covering other labels or boxes, text cut off or too faint to read, a step adding more than one new box, anything off screen or scrolling sideways. Step names shortened with "…" in the step bar are normal; don't report them.
Reply with one line per problem: route/step | theme or width | what is wrong and where. If a lesson has no problems, write "<route>: OK". Nothing else.
```

Fix what it reports, then confirm each fix yourself with one screenshot of that step only. Haiku can miss subtle problems, so still look at the first step and the last step of each new lesson yourself.
