# Model spec (SVG, reference technique)

Every thing in a lesson diagram is drawn by one **model**: a small React
component that returns SVG. The look follows Dilum Sanjaya's Designed to Scale
(https://designed-to-scale.vercel.app/):
soft pastel isometric objects, rounded corners, gradient faces, one dark ink
outline, a soft blurred shadow, a thin white rim light. Clean and simple, never
busy.

## Read first

- `src/svg/iso.ts`: projection `P(x, y, z)`, `U = 56`, face helpers `faceRight`, `faceLeft`, `faceTop`, `rounded()`, `r2()`.
- `src/svg/prims.tsx`: `IsoBox` (the reference's 7-layer block), `FlatBox`, `Cylinder`, `Extrude` (a flat shape given thickness), `Float` (gentle bob), `SoftShadow`, `TONE`, `INK`, `Material`.
- `src/svg/models/templates.tsx`: the three **template models** (`Desk`, `Block`, `Database`). Copy their style exactly.
- `src/lib/modelKind.ts`: `SIZE[kind]` = footprint `w × d` (floor cells) and height `h` (px). Stay inside it.

## Rules

1. Draw around floor point (0, 0). The scene moves and scales the model; never translate the whole model yourself.
2. Floor axes: `x` goes toward the screen's lower right, `y` toward its lower left, `z` is height in px. One floor cell is a diamond 112 px wide, 56 px tall.
3. Build bodies only with `IsoBox`, `FlatBox`, `Cylinder` and `Extrude`. Put flat detail (screens, doors, drawers, lines, LEDs) onto faces: get a face with `faceRight(cx, cy, w, d, z, h)` (or `faceLeft` / `faceTop`), then draw inside `<g transform={face.transform}>` using `0 ≤ x ≤ face.width`, `0 ≤ y ≤ face.height` (y goes down; for `faceTop`, x runs along floor x and y along floor y).
4. Only the two front faces (`faceRight`, `faceLeft`) and the top are visible. Never draw on the back faces.
5. Draw parts **back to front**: a part with a smaller `cx + cy` is drawn first.
6. Colours: only `TONE` materials through gradients (`url(#g-<mat>-top)`, `url(#g-<mat>-side)`) or the colours in `TONE[...]`, plus these extras: screen `#f7f3ee`, bezel `#3D3935`, grey text lines `#d8d0c4`, window dots `#E5534B` `#EFB041` `#7FC278`, metal parts `#e6e1db` / `#cfc8c0` / `#bdb5aa`.
7. The node's accent colour is `n.tone` (fall back to the default given per model). Use it for the main body or the main accent, so a lesson can colour the model.
8. Outlines: `INK` (`#211e1b`). Main bodies 1.9 (the primitives do this); small parts 1.2 to 1.5; fine detail on faces 0.6 to 1.0. No other outline colours, except fine detail may use `INK` with an opacity.
9. **No text** in models (the scene adds a name pill under each model). Icons only via `SceneIcon` where the spec says so.
10. Clean over clever: few parts, clear silhouette, recognisable at 60 px wide. If a detail doesn't help someone recognise the thing, leave it out.
11. A model is a function `({ n }: { n: SceneNode }) => JSX.Element`, registered in your file's exported object by its kind, e.g. `phone: Phone`.

## Check your work

The dev server runs at http://localhost:4340. Open your own browser tab and load
`http://localhost:4340/#/gallery/<kind>` (one model at 3x) or
`http://localhost:4340/#/gallery` (all). Compare against the templates at
`#/gallery/desk`, `#/gallery/module`, `#/gallery/database`: same outline weight,
same softness, same pastel gradients, same rim light. Fix until it looks as clean.
Run `npx tsc --noEmit -p .` in the project folder: it must print nothing.

## Specs

Sizes are in floor cells (`w`, `d`, `cx`, `cy`) and px (`z`, `h`). "Slab" means
`<IsoBox w={..} d={..} h={12} mat="slab" radius={10} shadow={0.15} />`, the cream
base the desk template stands on.

### File `src/svg/models/devices.tsx` (export `DEVICE_MODELS`)

- **phone** (1.1 × 1.1, h 70, tone violet): slab 1.1 × 1.1. Phone body `IsoBox cx 0.05 w 0.16 d 0.62 h 58 z 12 mat "slate" radius 4`. On its `faceRight`: bezel rect (inset 2, rx 3, `#3D3935`), screen rect inset 2.5 more (`#f7f3ee`, rx 2), a header bar 7 px tall in the tone side gradient, two chat bubbles (rounded rects: one tone top colour, one `#ece5da`, stroke INK 0.7), a small home bar near the bottom.
- **website** (1.4 × 1.4, h 100, tone blue): slab 1.4 × 1.4. A standing browser window `IsoBox cx -0.35 w 0.14 d 1.15 h 78 z 12 mat "paper" radius 4`. On its `faceRight`: window chrome bar 9 px (`#ebe5dc`) with three dots r 1.4 and an address pill; a hero block in the tone side gradient; two dark heading lines (`#3a3631`, opacity 0.7); three grey text lines; a call-to-action pill (tone side colour, INK stroke 0.8).
- **dashboard** (1.4 × 1.4, h 100, tone teal): slab 1.4 × 1.4. A monitor: foot `FlatBox w 0.5 d 0.5 h 4 z 12` (metal colours), neck `IsoBox w 0.1 d 0.1 h 20 z 16 mat "metal" radius 2`, screen `IsoBox cx -0.05 w 0.12 d 1.2 h 60 z 34 mat "slate" radius 4`. On the screen's `faceRight`: bezel, screen, five bars rising left to right (tone side gradient, INK stroke 0.8), a line chart polyline (INK 1.2) with small dots, a small KPI chip top left.
- **container** (1.2 × 1.6, h 58, tone blue): a shipping container `IsoBox w 1.2 d 1.6 h 50 mat <tone> radius 4`. Corrugation: vertical lines every 6 px on both `faceRight` and `faceLeft` (INK, opacity 0.18, width 1, from y 5 to h − 5). Doors on `faceLeft` (the short end): two door panels outlined (INK 1), four vertical lock bars (INK 1.4) with tiny handles. Small dark corner blocks at the four visible bottom corners.
- **papers** (1.2 × 1.2, h 40, tone slate): a stack of five sheets, each `IsoBox w 0.9 d 1.05 h 4 mat "paper" radius 3 rim false shadow 0 outline 1.3`, sheet i at `z = i * 4.5`, nudged alternately `cx ±0.03 cy ∓0.03`; only the bottom sheet has `shadow 0.1`. On the top sheet's `faceTop`: one dark title line, five grey lines, a small round stamp in the tone side colour (INK 0.8).
- **checks** (1.2 × 1.2, h 92, tone green): slab 1.2 × 1.2. Clipboard board `IsoBox cx -0.15 w 0.1 d 0.95 h 70 z 12 mat "amber" radius 4`. On its `faceRight`: paper rect inset 5 (`#fdfbf7`, INK 0.8), a metal clip at the top centre (rect, `#e6e1db`, INK 1), four rows: a circle r 4.5 (tone side gradient, INK 0.9) with a white tick, then a grey line; the last row's circle is empty (`#fdfbf7`) to show "still to check".
- **creditcard** (1.2 × 1.2, h 78, tone violet): slab 1.2 × 1.2. Small stand `FlatBox w 0.3 d 0.6 h 4 z 12` (metal colours). Card `IsoBox w 0.07 d 1.1 h 40 z 16 mat <tone> radius 6`. On its `faceRight`: a gold chip (rect 11 × 9, rx 2, `url(#g-gold-top)`, INK 0.8, two thin lines), a row of four small grey dot groups for the number, a short line for the name, two overlapping circles bottom right (amber and rose top colours, INK 0.7).
- **receipt** (1.2 × 1.2, h 84, tone lime): slab 1.2 × 1.2. A receipt standing up: `Extrude` with `transform = faceRight(0, 0, 0.05, 0.75, 14, 64).transform`, `mat "paper"`, `depth { x: -3, y: -1.5 }`, and a path for a rect 42 × 64 whose bottom edge is a zigzag (6 teeth). On top of it (same transform): a short dark title line, four grey lines, a divider, a darker total line, a tone-coloured round stamp with a white tick.
- **envelope** (1.2 × 1.2, h 74, tone rose): slab with `h 10`. A soft shadow ellipse on the slab top under the envelope (`blur-sm`, opacity 0.15). Inside `<Float>`: `Extrude` with `transform = faceRight(0, 0, 0.06, 0.95, 26, 36).transform`, `mat "paper"`, a rounded rect 53 × 36 (rx 3); on top: the flap as a V (INK 1.2) from the top corners to the centre, a small tone stamp top right (rect, INK 0.7), two short motion lines behind it (INK, opacity 0.35).
- **bubble** (1.2 × 1.2, h 84, tone rose): slab with `h 10`. A soft shadow ellipse on the slab. Inside `<Float delay={0.6}>`: a screen-facing `Extrude` (no transform) centred at `P(0, 0, 50)`: rounded rect 54 × 36 (rx 12) with a small tail at its bottom left, `mat <tone>`, `depth { x: -5, y: -3 }`; three INK dots r 3 inside.

### File `src/svg/models/things.tsx` (export `THING_MODELS`)

- **shield** (1.2 × 1.2, h 96, tone green): slab 1.2 × 1.2. `Extrude` with `transform = faceRight(0, 0, 0.1, 0.9, 18, 66).transform`, `mat <tone>`, path `M0,8 Q25.2,-1 50.4,8 L50.4,30 Q50.4,54 25.2,66 Q0,54 0,30 Z`. On top (same transform): a smaller inner shield (same shape scaled 0.72 about its centre, tone top fill, INK 0.9 at opacity 0.5) and a bold tick (INK 3.2, round caps).
- **bank** (1.3 × 1.3, h 92, tone amber): base `IsoBox w 1.3 d 1.3 h 8 mat "slab"`, step `IsoBox w 1.15 d 1.15 h 6 z 8 mat "paper"`, inner wall `IsoBox w 0.85 d 0.85 h 40 z 14 mat "paper"`, then columns (`Cylinder r 5.5 h 40 z 14 mat "paper" shadow 0`) along the two front edges: at (0.45, −0.35), (0.45, 0), (0.45, 0.35) and (0.1, 0.45), (−0.3, 0.45) (draw back to front), roof `IsoBox w 1.2 d 1.2 h 9 z 54 mat <tone>`, and a low pyramid on top: apex `P(0, 0, 63 + 20)` joined to the roof's top corners; draw its two front triangles (left with the tone side gradient, right a bit darker with a 0.05 dark wash), INK 1.6 outline. A small coin (circle, gold top, INK 1) on the left triangle.
- **vault** (1.1 × 1.1, h 76, tone amber): four tiny feet (`FlatBox` 0.12 × 0.12 × 6, metal colours) at the corners, body `IsoBox w 1.0 d 1.0 h 64 z 6 mat "metal" radius 6`. On `faceRight`: round door circle r 19 at the face centre (`url(#g-metal-top)`, INK 1.6), an inner ring r 13 (INK 0.8), a wheel of three spokes (INK 2, length 20, at 0°, 60°, 120°) with knob ends r 2, a hub r 3.5 in the tone side colour, two hinge rects on the door's left. On `faceLeft`: a 3 × 3 keypad of tiny squares (INK 0.6) and a tone stripe.
- **coins** (1.2 × 1.2, h 50, tone lime): three stacks of coins, each coin `Cylinder r 15 h 5 mat "gold" shadow 0` stacked at `z = i * 5.2`: stack at (−0.25, −0.2) with 5 coins, (0.22, −0.22) with 3, (0, 0.25) with 4 (draw stacks back to front). Bottom coin of each stack gets `shadow 0.08`. On each stack's top coin: an inner ring ellipse (rx 10, ry 5, INK 0.9 at opacity 0.45).
- **ledger** (1.2 × 1.2, h 44, tone amber): two books stacked. A book = cover `IsoBox w 0.95 d 1.1 h 3 mat <tone> radius 3`, pages `IsoBox w 0.9 d 1.04 h 9 z 3 mat "paper" radius 2 rim false shadow 0` with thin horizontal lines every 2 px on its `faceRight` and `faceLeft` (`#cfc6b8`, 0.7), top cover `IsoBox ... h 3 z 12 mat <tone>`. Second book on top (z + 15, nudged `cx 0.04 cy -0.03`) in `mat "green"`. On the top cover's `faceTop`: a cream label plate (rounded rect, `#fdfbf7`, INK 0.8) with two short grey lines.
- **cabinet** (1.0 × 1.0, h 84, tone slate): body `IsoBox w 0.9 d 0.9 h 80 mat "slate" radius 5`. On `faceRight`: three drawers (rects inset 4, gaps 4, rx 3, `url(#g-slate-top)`, INK 1.1), each with a handle (rounded rect 14 × 3, INK fill) and a small label card above it (`#fdfbf7`, INK 0.7). A tone-coloured tag on the top drawer.
- **cloud** (1.2 × 1.2, h 76, tone blue): slab with `h 10`. Soft shadow ellipse on the slab. Inside `<Float>`: a screen-facing `Extrude` centred at `P(0, 0, 48)`: a puffy cloud path (flat bottom, three bumps, about 64 wide, 36 tall), `mat <tone>`, `depth { x: -5, y: -3 }`. No inner detail, or one small up-arrow (INK 1.6).
- **key** (1.2 × 1.2, h 76, tone amber): slab with `h 10`. `Extrude` with `transform = faceRight(0, 0, 0.08, 1.0, 16, 40).transform`, `mat "gold"`: a ring (circle r 13 at (14, 20)) joined to a shaft (x 26 → 54, y 17 → 23) with two teeth (x 40–44 and 48–52, down to y 30). Draw the ring's hole on top as a circle r 5 filled `#f0e7dc` with INK 1.2.
- **chip** (1.1 × 1.1, h 34, tone violet): pins first: five small `FlatBox` pins (w 0.05, d 0.08, h 6, metal colours) along each of the two visible bottom edges. Body `IsoBox w 0.85 d 0.85 h 12 z 4 mat "slate" radius 4`. Core `IsoBox w 0.5 d 0.5 h 3 z 16 mat <tone> radius 3`. A `SceneIcon name="bolt"` upright on the core's top centre (size 14, INK).
- **sign** (1.1 × 1.1, h 92, tone teal): base `IsoBox w 0.7 d 0.7 h 8 mat "slab"`, post `IsoBox w 0.1 d 0.1 h 70 z 8 mat "metal" radius 2`, board `IsoBox w 0.08 d 0.95 h 38 z 46 mat <tone> radius 5`. On the board's `faceRight`: the node's icon (`SceneIcon name={n.icon ?? "link"}`, size 20, INK) centred, and two short lines under it (INK 1, opacity 0.5).
- **server** (1.0 × 1.0, h 96, tone blue): body `IsoBox w 0.9 d 0.9 h 88 mat "slate" radius 5`, a tone cap `IsoBox w 0.9 d 0.9 h 5 z 88 mat <tone> radius 5 shadow 0`. On the body's `faceRight`: five rack units (rects x 4, y 6 + i × 16, width − 8, height 12, rx 2, `url(#g-slate-top)`, INK 1), each with two LEDs at its right end (r 1.6, `#7FC278` and `#EFB041`) and three short vent lines (INK, opacity 0.25). On `faceLeft`: horizontal vent lines every 5 px (INK, opacity 0.15).
