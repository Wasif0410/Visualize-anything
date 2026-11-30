<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img alt="/visualize-anything" src="docs/assets/logo-light.svg" width="560">
  </picture>
</p>

<h1 align="center">Turn any codebase or idea into an interactive visual tour</h1>

<hr>

<p align="center">
  <a href="https://github.com/Wasif0410/Visualize-anything/actions/workflows/ci.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/Wasif0410/Visualize-anything/ci.yml?branch=main&label=tests&logo=github"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2ea44f"></a>
  <a href="#install"><img alt="Claude Code skill" src="https://img.shields.io/badge/Claude%20Code-skill-d97757"></a>
  <a href="#other-agents"><img alt="Works with Codex and Cursor" src="https://img.shields.io/badge/works%20with-Codex%20%C2%B7%20Cursor-4b5563"></a>
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-8a63d2"></a>
</p>
<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white">
  <img alt="Plain SVG" src="https://img.shields.io/badge/rendering-plain%20SVG-f3b47f">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#two-profiles"><b>Profiles</b></a> ·
  <a href="#fix-prompts-not-auto-prs"><b>Fix prompts</b></a> ·
  <a href="#how-it-works"><b>How it works</b></a> ·
  <a href="DESIGN.md"><b>Design rules</b></a> ·
  <a href="CONTRIBUTING.md"><b>Contributing</b></a>
</p>

**/visualize-anything** is an agent skill that builds an interactive, step-by-step tour of whatever you point it at. Each lesson is an isometric diagram that grows one piece at a time, with plain-language text beside it, so engineers and non-engineers can follow the same picture.

Point it at a **GitHub repo** and it maps how your app works, finds what's broken down to the exact line, and shows what the app needs before real traffic arrives, with a ready-to-paste fix prompt for every problem. Point it at **anything else** (a process, a product, a business) and it tells that story one piece per step.

The output is a small static site (Vite + React + plain SVG) that you run locally or deploy anywhere.

<p align="center">
  <img alt="A lesson: the app opened up, one module at a time" src="docs/assets/tour-general.png" width="900">
</p>

## Two profiles

| | **code** | **general** |
|---|---|---|
| **Give it** | a GitHub repo or a code folder | a topic, documents, notes, a link |
| **You get** | **Learn** · **Errors** · **Improve** tabs | story lessons |
| **Every claim cites** | a file and line in your code | a source in `content/FACTS.md` |
| **Extras** | load lab, ghost boxes for missing production pieces, fix prompts, map previews | — |

The agent picks the profile from what you give it. Force one with `/visualize-anything code …` or `/visualize-anything general …`.

<table>
  <tr>
    <td width="50%"><img alt="Errors: a health check of the whole app" src="docs/assets/tour-code-errors.png"></td>
    <td width="50%"><img alt="Improve: the load lab at 10,000 users" src="docs/assets/tour-code-improve.png"></td>
  </tr>
  <tr>
    <td align="center"><b>Errors</b>: the whole app on one map, coloured by what's wrong, every issue at <code>file:line</code></td>
    <td align="center"><b>Improve</b>: drag the user count and watch the bottleneck turn red</td>
  </tr>
</table>

## Fix prompts, not auto-PRs

Nothing is pushed or opened for you. Every finding has a **Fix prompt** button: a popup with a prompt you paste into your own coding agent. It contains the problem, the exact `file:line` with the code, why it matters, what to change, guardrails (confirm first, keep it small, no secrets in code), how to check the fix worked, and a PR summary to hand back. **Preview on map** shows the result before you run it.

<p align="center">
  <img alt="The fix prompt popup" src="docs/assets/fix-prompt.png" width="900">
</p>

## Install

### Claude Code

```sh
git clone https://github.com/Wasif0410/Visualize-anything ~/.claude/skills/visualize-anything
```

Then, in any project:

```text
/visualize-anything https://github.com/you/your-app
```

### Other agents

For Codex, Cursor or any coding agent: clone the repo anywhere and tell the agent to read and follow [`SKILL.md`](SKILL.md). [`PROMPT.md`](PROMPT.md) has a ready-made prompt.

### Example requests

```text
/visualize-anything https://github.com/you/your-app
/visualize-anything code ./services/api  (for the new backend engineers)
/visualize-anything general how a customer order moves through our warehouse
/visualize-anything our onboarding flow, from these notes: …
```

## What you get

- **One idea per step.** Each step adds at most one new piece, and the validator enforces it.
- **Everything stays in view.** The camera frames all visible pieces, zooms in fixed steps and holds still while new pieces fit, so nothing jumps around.
- **Recognisable models, all code.** 25 hand-built SVG models (people at desks, servers, databases, banks, phones, shields…) and no image files.
- **Clean diagrams by construction.** Rows and columns sized to the biggest model, A\* link routing so lines never overlap, and arrowheads that always point the way traffic flows.
- **Honest numbers.** The load lab uses one documented formula and labels every number as an estimate.
- **Checked output.** `npm run verify` type-checks, validates every lesson and the app model, runs the unit tests and builds the site; `TOUR_REPO_DIR=… npm test` checks every quoted code snippet against the real repo, line for line.
- **Light and dark, desktop and phone.**

## How it works

```
your repo or topic
      │  the agent follows SKILL.md + a profile guide
      ▼
facts / app-model.json ──► lessons (data) ──► arrange() ──► routeLesson() ──► <Scene> ──► static site
                                              tidy grid      A* links         SVG + camera
```

- **One template, two profiles.** `VITE_PROFILE` is fixed at build time, so a build ships only its own profile's code and lessons.
- **Lessons are data** (`src/types.ts`): nodes, edges and steps that add, focus, animate, badge and colour.
- **Code profile** (`src/code/`): the analysed app (`app-model.json`), a load simulation, an automatic whole-app map, finding cards and the fix-prompt builder.
- **Engine** (`src/svg/`, `src/lib/`): 2:1 isometric projection, a 7-layer pastel block, layout, routing and the camera.

## Try the template

```sh
git clone https://github.com/Wasif0410/Visualize-anything
cd Visualize-anything
npm install
npm run dev        # general sample (a bookstore): http://127.0.0.1:4340
npm run dev:code   # code sample (ShopFast, a shop with deliberate flaws)
```

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm run dev:code` | Dev server for the general / code profile |
| `npm run validate` | Check every lesson and the code profile's `app-model.json` |
| `npm test` | Unit tests; set `TOUR_REPO_DIR=…` to check snippets against a real repo |
| `npm run verify` | Type check, validate, test, build both profiles |
| `npm run build` / `npm run build:code` | Static site in `dist/`, deployable anywhere |

Keyboard: `←` `→` step, `R` replay, `Space` pause, `Ctrl K` search. All models are at `#/gallery`.

## Docs

| File | What's in it |
| --- | --- |
| [`SKILL.md`](SKILL.md) | The skill: pick a profile, set up, build, verify, hand back |
| [`profiles/code.md`](profiles/code.md) | Reading a repo into `app-model.json`, findings with evidence, lessons per tab |
| [`profiles/general.md`](profiles/general.md) | Facts first, then story lessons for any topic |
| [`DESIGN.md`](DESIGN.md) | The design rules: measured look, camera, layout, lines, motion, teaching |
| [`content/AUTHORING.md`](content/AUTHORING.md) | Writing a lesson: schema, shapes → models, limits |
| [`content/MODELS.md`](content/MODELS.md) | Building a model, with the spec for all 25 |

## Roadmap

- Timeline and cycle layouts for the general profile
- More general-purpose models (buildings, vehicles, documents, plants)
- An API endpoints tab for the code profile, generated from OpenAPI
- Hover descriptions on every model

Ideas and pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Bug reports, new models, layouts and docs fixes are all welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the setup and checks, and follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Acknowledgements

- The visual language follows the isometric lesson style of [designed-to-scale](https://designed-to-scale.vercel.app/): measured, not copied, and drawn entirely in our own code.
- The code profile grew out of **Blueprint**, built at Terminal X26 (Toronto, 2026) with [omer-chandna](https://github.com/omer-chandna).

## License

[MIT](LICENSE) © 2026 Wasif0410 and contributors
