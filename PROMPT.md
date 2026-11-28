# Starter prompt

Paste this into a coding agent (Claude Code or similar) to build a tour of any system with this template. Fill in the brackets.

---

> Build an interactive, step-by-step isometric tour of **[the system / codebase / process]** using this repository as the template. Read `README.md`, `DESIGN.md`, `content/AUTHORING.md` and `content/MODELS.md` first, and treat `DESIGN.md` as hard requirements.
>
> 1. **Facts first.** Study **[sources: repo path, docs, links]** and write `content/FACTS.md`, one fact per line with its source. Mark anything uncertain `(unclear)` and future work `(planned)`. Lessons may only state these facts.
> 2. **Plan** chapters → lessons → steps. The audience is **[technical and non-technical / engineers / investors…]**. Every lesson opens with a problem, adds one piece per step, and ends with a recap. Start with the big picture, then open up the main piece (the hub layout from `inside-the-app.ts`), then go deeper.
> 3. **Write the lessons** as data in `src/content/lessons/`, delete the bookstore examples, and update `src/content/chapters.ts` and `src/site.config.ts`.
> 4. **Need a kind of object the 25 models don't cover?** Write a numeric spec in the style of `content/MODELS.md`, build it only from `IsoBox` / `FlatBox` / `Cylinder` / `Extrude`, register it in `src/lib/modelKind.ts` (with `SIZE`) and `src/svg/models/index.tsx`, and check it at `#/gallery/<kind>` next to the templates.
> 5. **Verify:** `npm run validate` (0 errors), `npm run check`, then step through every lesson in the browser, in light and dark mode and at phone width. Fix overlapping lines, wrong or hidden arrowheads, crowded labels, and any step that adds more than one new thing.
>
> Rules: everything shown stays in view and the scene is big; select by dimming; size shows importance; distinct recognisable models (people for humans, never the same box repeated); one line per kind of traffic; arrowheads point the way things actually travel. Use cheaper subagents for volume (lessons, models from specs), and review every result yourself before showing me.
