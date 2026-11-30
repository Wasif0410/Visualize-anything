# /visualize-anything

An agent skill that turns **anything** into an interactive, step-by-step isometric tour: a small website where each lesson is a diagram that builds up one piece per step, with plain-language text beside it.

| Profile | Give it | You get |
|---|---|---|
| **code** | a GitHub repo or code folder | **Learn**: how the app works, part by part, with file paths. **Errors**: a health check, every error and warning at `file:line`. **Improve**: a load lab and the production pieces it's missing. Every finding has a **Fix prompt** to paste into your own AI agent, and a **Preview on map** of the result. |
| **general** | anything else: a process, a product, a business, a concept | Story lessons that build the picture one piece at a time. |

## Install

**Claude Code**

```sh
git clone https://github.com/Wasif0410/Visualize-anything ~/.claude/skills/visualize-anything
```

Then, in any project: `/visualize-anything https://github.com/you/your-app` (or describe what you want visualized).

**Other agents (Codex, Cursor, …):** clone the repo anywhere and tell the agent to read and follow its `SKILL.md`.

What the agent does is in [`SKILL.md`](SKILL.md), [`profiles/code.md`](profiles/code.md) and [`profiles/general.md`](profiles/general.md).

## Try the template

```sh
npm install
npm run dev        # general profile sample (a bookstore): http://127.0.0.1:4340
npm run dev:code   # code profile sample (ShopFast, a shop with deliberate flaws)
```

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm run dev:code` | Dev server for the general / code profile (the profile is `VITE_PROFILE` in `.env`) |
| `npm run validate` | Check every lesson (references, spacing, one new model per step, text length) and the code profile's `app-model.json` |
| `npm test` | Unit tests: simulation, maps, fix prompts, camera, and every quoted code snippet against the repo (`TOUR_REPO_DIR=…`) |
| `npm run verify` | Type check, validate, test, and build both profiles |
| `npm run build` / `npm run build:code` | Static site in `dist/`, deployable anywhere |

Keyboard: `←` `→` step, `R` replay, `Space` pause, `Ctrl K` search. Every model is at `#/gallery`, one at 3× at `#/gallery/<kind>`.

## Docs

| File | What's in it |
| --- | --- |
| [`SKILL.md`](SKILL.md) | The skill: pick a profile, set up, build, verify, hand back |
| [`profiles/code.md`](profiles/code.md) | Reading a repo into `app-model.json`, findings with evidence, fix prompts, lessons per tab |
| [`profiles/general.md`](profiles/general.md) | Facts first, then story lessons for any topic |
| [`DESIGN.md`](DESIGN.md) | **The design criteria**: the look (measured numbers), camera, layout and line rules, motion, teaching, a checklist |
| [`content/AUTHORING.md`](content/AUTHORING.md) | How to write a lesson: schema, shapes → models, limits |
| [`content/MODELS.md`](content/MODELS.md) | How to build a model, with the spec for all 25 |
| [`content/FACTS.md`](content/FACTS.md) | Facts template (general profile) |
| [`PROMPT.md`](PROMPT.md) | A prompt for agents that can't install skills |

## How it works

```
lesson file (data) ──► arrange() ──► routeLesson() ──► <Scene> ──► <Model> per node
src/content/<profile> src/lib/      src/svg/route.ts   src/svg/     src/svg/models/
                       arrange.ts                       Scene.tsx
```

- **One template, two profiles.** `VITE_PROFILE` is fixed at build time, so a build contains only its profile's code and lessons. The code layer (`src/code/`) is lazy-loaded.
- **Lessons are data** (`Lesson` in `src/types.ts`): nodes, edges and steps that add, focus, animate, badge, colour and set metrics.
- **Code profile data** (`src/code/model/`): `app-model.json` (the analysed app), a documented load simulation, an automatic map of the whole app, and the fix-prompt builder.
- **Tidy layout** (`src/lib/arrange.ts`) and **link routing** (`src/svg/route.ts`): rows and columns sized to the biggest model; A\* routing along the lanes so links never overlap and arrowheads stay visible.
- **The scene** (`src/svg/Scene.tsx`): plain SVG in 2:1 isometric. The camera (`src/svg/camera.ts`) frames everything visible in 0.05 zoom steps up to 1.6× and holds still while new pieces still fit; focus dims the rest.
- **Models** (`src/svg/models/`): 25 kinds, all code, built from four primitives in `src/svg/prims.tsx`.

Built with Vite, React 19, TypeScript and JetBrains Mono. No three.js and no image assets.
