# Contributing

Thanks for helping make /visualize-anything better. Bug reports, new models, layouts, lessons and docs fixes are all welcome.

## Ground rules

- Be kind and constructive: this project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
- For anything bigger than a small fix, **open an issue first** so we can agree on the approach before you spend time on it.
- Keep pull requests small and focused: one change per PR.
- Design changes must follow [DESIGN.md](DESIGN.md). If you want to change a rule there, say why in the issue.

## Setup

You need Node.js 20.19 or newer (`.nvmrc` pins the version CI uses).

```sh
git clone https://github.com/Wasif0410/Visualize-anything
cd Visualize-anything
npm install
npm run dev                 # general profile, technical depth, http://127.0.0.1:4340
npm run dev:overview        # general profile, overview depth
npm run dev:code            # code profile, technical depth
npm run dev:code-overview   # code profile, overview depth
```

## Before you open a pull request

1. `npm run verify` passes: type check, lesson and model validation, unit tests, and all four builds (each profile at each depth). CI runs the same command.
2. You looked at your change in the browser, in light and dark mode and at phone width, for both profiles and both depths if it touches shared code.
3. New logic has a unit test (`test/*.test.ts`, run with `npm test`).
4. New or changed lessons pass `npm run validate` with no warnings.
5. Docs are updated if behaviour changed (`README.md`, `SKILL.md`, `profiles/`, `content/AUTHORING.md`).

## Where things live

| Area | Folder |
| --- | --- |
| The skill and its guides | `SKILL.md`, `profiles/` |
| Rendering engine (projection, scene, camera, routing) | `src/svg/`, `src/lib/` |
| Models | `src/svg/models/` (spec in `content/MODELS.md`, check at `#/gallery/<kind>`) |
| Code profile (app model, simulation, Errors, Improve, fix prompts) | `src/code/` |
| Sample lessons | `src/content/<profile>/<depth>/` (`general` or `code`, `overview` or `technical`) |
| Checks | `scripts/validate.ts`, `test/` |

## Adding a model

Follow the rules and the template models in [content/MODELS.md](content/MODELS.md): build only from `IsoBox`, `FlatBox`, `Cylinder` and `Extrude`, use the shared palette, and no text inside models. Register it in `src/lib/modelKind.ts` (with its `SIZE`) and `src/svg/models/index.tsx`, then compare it against the templates at `#/gallery/<kind>`. Include a screenshot in the PR.

## Commit messages

Imperative and specific: `Add a timeline layout`, `Fix arrowheads hidden behind databases`. Explain the why in the body when it isn't obvious.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
