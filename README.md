# Visualize Anything

A template for **interactive, step-by-step isometric tours** of any system: a codebase, a product, a process. Each lesson is a small diagram that builds up one piece per step. Pastel 3D models are joined by grid-aligned links, coloured dots travel along them to show traffic, and a side panel explains each step in plain language.

It ships with three example lessons about a fictional online bookstore. Replace them with your own.

## Run it

```sh
npm install
npm run dev        # http://127.0.0.1:4340
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 4340 |
| `npm run validate` | Check every lesson: references, spacing, one new model per step, text length, banned words |
| `npm run check` | TypeScript only |
| `npm run build` | Type-check and build a static site into `dist/` |
| `npm run preview` | Serve the built site on port 4341 |

Keyboard: `←` `→` step, `R` replay, `Space` pause, `Ctrl K` search. Every model is at `#/gallery`, and one model at 3x at `#/gallery/<kind>`.

## Make your own tour

1. **Brand it** in `src/site.config.ts` (and `<title>` in `index.html`).
2. **Write the facts** in `content/FACTS.md`, with sources. Lessons only state these.
3. **Write lessons** as data in `src/content/lessons/*.ts`, following `content/AUTHORING.md`, and list them in `src/content/chapters.ts`.
4. **Run `npm run validate` and `npm run check`**, then step through every lesson in the browser.

Or hand the whole job to a coding agent with [`PROMPT.md`](PROMPT.md).

## Docs

| File | What's in it |
| --- | --- |
| [`DESIGN.md`](DESIGN.md) | **The design criteria**: the look (measured numbers), layout and line rules, motion, teaching, and a checklist |
| [`content/AUTHORING.md`](content/AUTHORING.md) | How to write a lesson: schema, shapes → models, limits |
| [`content/MODELS.md`](content/MODELS.md) | How to build a model, with the full spec for all 25 |
| [`content/FACTS.md`](content/FACTS.md) | Facts template |
| [`PROMPT.md`](PROMPT.md) | A starter prompt for building a tour with an agent |

## How it works

```
lesson file (data) ──► arrange() ──► routeLesson() ──► <Scene> ──► <Model> per node
src/content/lessons    src/lib/      src/svg/route.ts   src/svg/     src/svg/models/
                       arrange.ts                       Scene.tsx
```

- **Lessons are data** (`Lesson` in `src/types.ts`): nodes, edges and steps. Each step adds, focuses, animates, badges and sets metrics. The engine renders any lesson that fits the schema.
- **Tidy layout** (`src/lib/arrange.ts`): hand-placed positions snap to rows and columns sized to their biggest model plus a gap. Big models get room and nothing crowds.
- **Link routing** (`src/svg/route.ts`): an A\* search over the lanes between models gives clean L-shapes that never overlap. Links leaving the same side run as parallel tracks. Ends are trimmed against each model's drawn outline, so arrowheads stay visible.
- **The scene** (`src/svg/Scene.tsx`): plain SVG in 2:1 isometric. The camera frames everything visible and glides as pieces are added; focus dims the rest. Labels are placed so they never cover models or arrowheads. Dots travel along the links.
- **Models** (`src/svg/models/`): 25 kinds, all code, built from four primitives in `src/svg/prims.tsx`: `IsoBox` (a 7-layer pastel block), `FlatBox`, `Cylinder` and `Extrude`.

Built with Vite, React 19, TypeScript and JetBrains Mono. No three.js and no image assets.
