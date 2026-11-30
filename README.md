<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img alt="/visualize-anything" src="docs/assets/logo-light.svg" width="460">
  </picture>
</p>

<h3 align="center">Turn any codebase or idea into an interactive visual tour.</h3>

<p align="center">
  <a href="https://github.com/Wasif0410/Visualize-anything/actions/workflows/ci.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/Wasif0410/Visualize-anything/ci.yml?branch=main&label=tests"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2ea44f"></a>
  <a href="#install"><img alt="Claude Code skill" src="https://img.shields.io/badge/Claude%20Code-skill-d97757"></a>
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-8a63d2"></a>
  <a href="https://visualize-anything-app.vercel.app"><img alt="Website" src="https://img.shields.io/badge/website-live-f3b47f"></a>
</p>

<p align="center">
  <a href="https://visualize-anything-app.vercel.app">Website</a> ·
  <a href="https://visualize-anything-app.vercel.app/#/demos">Live demos</a> ·
  <a href="#install">Install</a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#try-it-locally">Try it locally</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img alt="A /visualize-anything tour: the app opened up, one piece at a time" src="docs/assets/tour-general.png" width="900">
</p>

**/visualize-anything** is a skill for AI coding agents. Give it a GitHub repo, or any topic, and it builds a small website that explains it step by step: an isometric diagram that grows one piece at a time, with plain-English notes beside it. Engineers and non-engineers can follow the same picture.

**See it in your browser:** [visualize-anything-app.vercel.app](https://visualize-anything-app.vercel.app). Open a [live demo](https://visualize-anything-app.vercel.app/#/demos), or paste your GitHub repo to get a ready-made prompt for your agent.

## Install

**Claude Code**

```sh
git clone https://github.com/Wasif0410/Visualize-anything ~/.claude/skills/visualize-anything
```

Then, in any project:

```text
/visualize-anything https://github.com/you/your-app
```

**Codex, Cursor and other agents:** clone the repo and ask your agent to follow [`SKILL.md`](SKILL.md).

### What it needs, and what a run costs

- **Node.js 20.19 or newer** and npm. The tour is a small Vite + React site with its own dependencies.
- **Claude Code.** A planner subagent reads your code and plans the tour, and the lessons are written from that plan.
- **Your repo is only read.** The tour is written to a new folder next to it (`../<name>-tour`).
- **Time and cost, your pick.** Before it starts, the skill counts your code and asks which plan to use, with an estimate for each:
  - **Balanced** (recommended): Opus plans, Sonnet writes. At API prices, a tiny Next.js app took about 15 minutes and $6, and a 3,000-line Next.js site about 27 minutes and $9.
  - **Budget**: Opus plans, Haiku writes. About $4, the same findings, but more factual slips in the lessons.
  - **No Opus**: Sonnet does both.

  Bigger codebases take longer and cost more. On a Claude subscription, a run counts toward your usage limits instead. Name a plan to skip the question: `/visualize-anything <repo> technical budget`.

## What you get

### For a codebase

<table>
  <tr>
    <td width="50%"><img alt="Errors: a health check of the whole app" src="docs/assets/tour-code-errors.png"></td>
    <td width="50%"><img alt="Improve: what happens at 10,000 users" src="docs/assets/tour-code-improve.png"></td>
  </tr>
  <tr>
    <td><b>Learn and Errors.</b> How your app works, part by part, then a health check with every problem at the exact line of code.</td>
    <td><b>Improve.</b> Drag the number of users and watch where your app slows down, plus what it still needs for production.</td>
  </tr>
</table>

Every problem comes with a ready-made prompt to fix it with your own AI agent.

<p align="center">
  <img alt="The fix prompt for a problem" src="docs/assets/fix-prompt.png" width="760">
</p>

### For anything else

A process, a product, a business, a concept: it researches the topic and tells it as a short story, one piece per step, with every fact sourced.

```text
/visualize-anything how a customer order moves through our warehouse
```

## Why it's nice

- **Two depths, your pick.** An **overview** tells the story plainly for anyone. A **technical** tour shows how it works, a real case where it breaks, what the fix costs, and what experienced engineers know, from Beginner up to Advanced.
- **Plain words, with the detail one click away.** An optional "Under the hood" panel holds the exact code and the maths for engineers.
- **One idea per step.** Nothing appears all at once.
- **Clean by design.** Lines never cross through things, labels never cover them, and the view stays steady.
- **Everything is drawn in code.** 25 hand-made models, no image files, light and dark themes. Works on a phone too: the diagram zooms in on each step so labels stay readable (at least 9px), swipe to look around, or tap Fit to see it all.
- **Checked before you see it.** Every lesson is validated, every quoted line of code is checked against your repo, and every written sum is recomputed.

## Try it locally

```sh
git clone https://github.com/Wasif0410/Visualize-anything
cd Visualize-anything
npm install
npm run dev                 # a bookstore, technical depth
npm run dev:overview        # the same bookstore, told as a short overview
npm run dev:code            # a small shop's codebase, technical depth
npm run dev:code-overview   # the same codebase, as an overview
```

`npm run build` makes a static site you can host anywhere.

## Learn more

- [Website](https://visualize-anything-app.vercel.app): live demos, and a prompt builder for your own repo
- [`SKILL.md`](SKILL.md): what the agent does, step by step
- [`DESIGN.md`](DESIGN.md): the design rules every tour follows
- [`content/AUTHORING.md`](content/AUTHORING.md): writing lessons by hand

## Contributing

Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Credits

- **Design:** the visual style, layout and camera are modelled on [Designed to Scale](https://designed-to-scale.vercel.app/), the interactive system design course by **Dilum Sanjaya** ([@DilumSanjaya](https://x.com/DilumSanjaya)). The isometric look is his; all the code here is our own.
- **Codebase tours:** grew out of Blueprint, built at Terminal X26 in Toronto with [omer-chandna](https://github.com/omer-chandna).

## License

[MIT](LICENSE)
