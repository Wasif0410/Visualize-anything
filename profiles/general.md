# Profile: general (a tour of anything)

For a process, a product, a business, an organisation, a concept: anything that can be drawn as **things connected by flows**. Output: Learn lessons only.

Sample to copy the shape from: `src/content/general/<depth>/learn/` (a fictional bookstore; `<depth>` is `overview` or `technical`). `big-picture.ts` is the reference lesson; `inside-the-app.ts` shows the hub layout; `how-code-ships.ts` shows a loop.

**Who reads what:** the planner (SKILL.md step 2) uses sections 1 and 2; the builder (step 3) uses section 3.

## 1. Facts first

Study the sources the user gave (documents, links, notes, the conversation). Write `content/FACTS.md`: one fact per line, each with its source. Mark anything uncertain `(unclear)` and leave it out of lessons. Mark future plans `(planned)`; lessons must tag those steps `planned` and never present them as live. Lessons may state only what FACTS.md says.

For a **technical** tour, then research the **concepts** behind the topic: how the mechanism really works, where it breaks, what each choice costs, and what people who run it for a living know. This is what makes a lesson teach rather than describe. Put each claim under **Concepts** in FACTS.md with a source (official docs, a standard, a well-known reference).

## 2. Plan

- Who is it for? That decides the depth (SKILL.md step 0): **overview** for anyone, **technical** for people who build or run it.
- Chapters → lessons → steps, in `src/content/general/<depth>/learn/chapters.ts`.
- Start with **the big picture** (the whole thing, one piece per step), then open the most important piece with the **hub layout** (it in the middle as a big box, each part on its own straight line), then go deeper into the flows that matter. Levels climb as a ladder: Beginner, then Intermediate, then Advanced.
- **Overview:** each lesson follows one concrete thing (an order, a payment, an application) from start to finish: the situation, one piece per step, a recap. About 8 to 10 steps, everyday words.
- **Technical:** each lesson follows **the arc** in [../content/AUTHORING.md](../content/AUTHORING.md): the problem, how it works (one piece per step), a concrete **case** where it goes wrong, the **trade-off**, an **insight**, and a **recap**. 7 to 12 steps, with an **Under the hood** section on the steps where the detail is worth it.

## 3. Write the lessons

One file per lesson in `src/content/general/<depth>/learn/<id>.ts`, listed in `chapters.ts`. The schema, the shape → model table and the text limits are in [../content/AUTHORING.md](../content/AUTHORING.md).

Choosing models: people are always `shape: "laptop"` (a person at a desk). Pick the shape and icon whose model a reader would recognise (a bank for a bank, a cylinder for anything that stores records, a phone for texts). **Never use the same box for different kinds of things.** If nothing fits, add a model (see [../content/MODELS.md](../content/MODELS.md)) rather than forcing one.

Size shows importance: the subject of the lesson is big (`size` 1.15 to 1.3), helpers are small (0.75 to 0.9).

## 4. Limits of this profile

The engine draws things joined by flows. It is not a charting tool and has no timeline or cycle layout yet. If the topic is mostly numbers over time, say so and suggest what the diagram can show instead (who does what, what moves where).

Then go back to SKILL.md step 4 and verify.
