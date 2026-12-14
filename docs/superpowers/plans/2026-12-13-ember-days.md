# Ember Days Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A p5.js sketch that draws Gather's field as a folding triptych (inside) plus the traces that escape it (outside), exported as two true-size SVGs and plotted at 1:1 on both sides of one sheet.

**Architecture:** Pure geometry lives in small browser/Node modules (`sky.js`, `sheet.js`, `traces.js`) tested with `node --test`. Gather's simulation moves into `engine.js`, generalised from a square field to the centre panel's rectangle. `index.js` holds UI, rendering, SVG export and presets; `lettering.js` holds the single-line font code from Drift. The plot tools gain an actual-size mode.

**Tech Stack:** p5.js 1.x (as Gather), plain browser JS (each module also exports via `module.exports` when `module` exists), Node 24 `node:test`, Python 3 `unittest` for `axiplot.py`.

**Spec:** `docs/superpowers/specs/2026-12-13-ember-days-design.md`

## Global Constraints

- Sheets: `11x17` = 431.8 × 279.4 mm, `a3` = 420 × 297 mm, landscape; no others.
- Creases at x = W/4 and 3W/4. Panel borders inset **10 mm from each crease** and **15 mm from each sheet edge** (correction to the spec's 10 mm: the A3 robot reaches 420 mm, and 11×17 at 10 mm would end at 421.8 mm; 15 mm ends at 416.8 mm, per CLAUDE.md).
- Back of a front point (x, y) is (x + dx, H − y + dy), (dx, dy) = back offset in mm, each clamped to ±5.
- Closed view of a back point on wing w (crease c): X = 2c − xb, Y = H − yb (a 180° turn) — so back lettering is drawn rotated 180°.
- Inside moments: left = early, centre = middle, right = late (Gather's PROGRESSIONS triad indexes 0, 1, 2 in that order).
- Pens: black `#1A1613`, red `#A93B2A`. Paper colour `#F7E6D4` is never plotted.
- SVGs: `width="{W}mm" height="{H}mm" viewBox="0 0 W H"`, one `<g>` per pen colour, no transforms.
- Thread trace: 6 mm red segment. Fringe tick: 2.5 mm black. Fringe modes Off / Sparse (every 3rd) / Full; default Sparse. Crease guides 3 mm, 1.5 mm from the top and bottom edges, default On.
- Lettering: Consolines default, 2.5 mm cap height; left wing back: next four sky days `d.ROMAN.yy` joined by ` · `; right wing back: `Ember Days · seed N · m.d.yy`.
- localStorage keys: `emberDaysPresets`, `emberDays-paper`, `emberDays-backOffset`.
- Publishing (GitHub repo, Pages, pushing redaction-plotter) only on the user's go.

## Review Focus

1. **No thread** (Settle Off, or a seed whose frontier is empty): outside has no red trace and no crash; red layer omitted from the SVG.
2. **Thread misses one wing:** a trace appears only at the crease the thread actually crosses.
3. **Bad back-offset input** (empty, text, 40): treated as 0 / clamped to ±5, never NaN in the SVG.
4. **11×17 on the A3 robot:** every mark on both sides within 418 mm (reach 420 − 2 safety); actual-size prepare refuses anything beyond.
5. **Preset round-trip:** loading a saved preset reproduces both SVGs byte for byte.

Tests for each are named in the owning task.

---

### Task 1: Sky days (`sky.js`)

**Files:**
- Create: `sky.js`, `tests/sky.test.js`, `package.json` (`{"type":"commonjs","scripts":{"test":"node --test tests/"}}`)

**Interfaces:**
- Produces: `seasonsUTC(year: number) -> Date[4]` (March equinox, June solstice, September equinox, December solstice, as UTC instants); `nextSkyDays(from: Date, n = 4) -> Date[]` (first n season instants strictly after `from`); `formatSkyDay(d: Date) -> string` (local date, e.g. `21.XII.26`).

- [ ] **Step 1: Write failing tests** — `seasonsUTC(2024)` within 5 minutes of 2024-03-20T03:06Z, 2024-06-20T20:51Z, 2024-09-22T12:44Z, 2024-12-21T09:20Z; `nextSkyDays(new Date('2026-12-13T12:00:00'))` has 4 dates, first in December 2026, strictly increasing; `formatSkyDay(new Date(2027, 2, 20))` === `'20.III.27'`.
- [ ] **Step 2:** Run `npm test` — FAIL (module missing).
- [ ] **Step 3: Implement** Meeus ch. 27: Table 27.A mean JDE0 (years 1000–3000, Y = (year − 2000)/1000), T, W = 35999.373T − 2.47°, Δλ = 1 + 0.0334 cos W + 0.0007 cos 2W, S = Σ A cos(B + C·T) over the 24 terms of Table 27.C, JDE = JDE0 + 0.00001·S/Δλ; Date from (JDE − 2440587.5)·86400000 ms. Roman months I…XII.
- [ ] **Step 4:** `npm test` — PASS.
- [ ] **Step 5:** Commit `sky.js tests/sky.test.js package.json`: "Sky days: solstices and equinoxes (Meeus)".

### Task 2: Sheet geometry and clipping (`sheet.js`)

**Files:**
- Create: `sheet.js`, `tests/sheet.test.js`

**Interfaces:**
- Produces:
  - `SHEETS = { '11x17': {label:'11×17"', w:431.8, h:279.4}, a3: {label:'A3', w:420, h:297} }`
  - `layout(key) -> { W, H, c1, c2, boxes: { left, centre, right } }`, each box `{x0, y0, x1, y1}` in mm.
  - `reflectX(pt, c) -> {x: 2c − pt.x, y}`
  - `clipPolyline(pts, box) -> Array<{pts, startOnBorder: bool, endOnBorder: bool}>` (Liang–Barsky per segment; pieces split where the line leaves the box; an end is "on border" when the box cut it).
  - `toBack(pt, H, off) -> {x: pt.x + off.dx, y: H − pt.y + off.dy}`
  - `closedFromBack(pt, c, H) -> {x: 2c − pt.x, y: H − pt.y}` and its inverse `backFromClosed(pt, c, H)` (same formula).
  - `clampOffset(v) -> number` (non-finite → 0, clamp to [−5, 5]).

- [ ] **Step 1: Write failing tests** — 11×17: c1 = 107.95, c2 = 323.85, left box x0 15, x1 97.95, centre 117.95..313.85, right 333.85..416.8, y 15..264.4; A3 boxes inside 420 × 297 with the same insets; a line from (0,50) to (200,50) clipped to the left box gives one piece from x=15 to x=97.95 with both ends on border; a line wholly inside gives one piece with no border ends; a line wholly outside gives none; `toBack({x:10,y:20}, 279.4, {dx:1,dy:-1})` → (11, 258.4); `backFromClosed(closedFromBack(p))` returns p; `clampOffset('x')` → 0, `clampOffset(40)` → 5 (Review Focus 3).
- [ ] **Step 2:** `npm test` — FAIL.
- [ ] **Step 3:** Implement as specified.
- [ ] **Step 4:** `npm test` — PASS.
- [ ] **Step 5:** Commit: "Sheet geometry, clipping and the back/closed transforms".

### Task 3: Outside traces (`traces.js`)

**Files:**
- Create: `traces.js`, `tests/traces.test.js`

**Interfaces:**
- Consumes: `layout`, `toBack`, `backFromClosed` from Task 2.
- Produces:
  - `threadCrossings(thread: pt[], L) -> Array<{crease: 'c1'|'c2', y: number}>` — every point where the front polyline crosses x = c1 or x = c2.
  - `threadTraces(crossings, L, off) -> pts[][]` — per crossing a 6 mm back segment from the crease into its wing (c1: x from c1 to c1 − 6; c2: c2 to c2 + 6), at back height H − y, plus offset.
  - `fringeTicks(pieces: Array<{pts,startOnBorder,endOnBorder, wing:'left'|'right'}>, L, mode: 0|1|2, off) -> pts[][]` — for each border end (mode 2: all; mode 1: every 3rd in order; mode 0: none) a 2.5 mm tick behind it on the back, perpendicular to the border it lies on, pointing into the panel (front inward normal with its y flipped).
  - `creaseGuides(L, off) -> pts[][]` — 3 mm vertical marks at c1 and c2, 1.5 mm from top and bottom.

- [ ] **Step 1: Write failing tests** — a thread from (50,100) to (200,120) yields one crossing at c1 with y ≈ 105.6 (linear interpolation) and none at c2 (Review Focus 2); an empty thread yields `[]` (Review Focus 1); its trace runs from (107.95, H − y) to (101.95, H − y); a piece ending on the left box's top border (y = 15) gives a tick from (x, H − 15) to (x, H − 17.5); mode 1 keeps ticks 0, 3, 6…; mode 0 returns `[]`; 11×17 guides at x = 107.95 and 323.85.
- [ ] **Step 2:** `npm test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` — PASS.
- [ ] **Step 5:** Commit: "Outside traces: thread through the fold, fringe, crease guides".

### Task 4: Inside — Gather's field on the folding layout

**Files:**
- Create (copied from `../gather`, then changed): `index.html`, `index.js`, `engine.js`
- Copy unchanged: `../drift/fonts/` → `fonts/` (used in Task 5)

**Interfaces:**
- Consumes: `layout`, `reflectX`, `clipPolyline` (Task 2).
- Produces (globals on the page): `state.ground` = `{ panels: [early, middle, late] }`, each `{segments:[{cls, pts}], frontier: pts[][]}` in **sheet mm**, centre-box coordinates; `insideStrokes() -> { black: [{pts, cls}], red: pts[][], pieces: Array<{pts,startOnBorder,endOnBorder,wing}> }` — the drawn inside, wings already reflected and clipped; `state.thread` (front, mm); `ui`, `CONTROL_DEFS` with keys `paper, scale, strength, count, balance, seeding, settle, wobble, borders, view, fringe, guides`.

- [ ] **Step 1:** Copy Gather's files; rename everything Gather → Ember Days (title, keys from Global Constraints, presets file name `Ember_Days_presets_*.json`); delete per-panel exports (`exportPanels`, `cropBox`, `buildPanelSVG`, the "per panel" button) and the `Progression` control.
- [ ] **Step 2:** Move the simulation (Gather `index.js` lines 87–447: flow field, grids, waves, culling, frontier) into `engine.js`, replacing the square `FS/FPAD/GRID_N` with a rectangle: field coords = centre-box mm × `K = 10` px/mm, region `[0, BW·K] × [0, BH·K]`, grid `GNX = 300`, `GNY = round(300·BH/BW)`, uniform cell size. `runGround(aggressions: number[3])` fills `state.ground.panels` (in mm) using Gather's Rising triad `[0.22, 1.20, 2.60]` as early / middle / late.
- [ ] **Step 3:** `insideStrokes()`: centre panel = middle moment clipped to the centre box; left wing = early moment, each point `reflectX(p, c1)`, clipped to the left box; right wing = late moment reflected about c2, clipped to the right box; thread = Gather's stitching (longest frontier chain(s) per panel, ordered left→right, joined with straight connectors) over the three drawn panels.
- [ ] **Step 4:** Render in mm with a canvas scale of 4 px/mm; borders when On. Page shows the Inside view.
- [ ] **Step 5: Verify in the browser** (preview `ember-days`, port 3468): no console errors; same seed twice → identical `insideStrokes()` JSON; every left-wing point p has `reflectX(p, c1)` inside the centre box (fold match); thread crosses x = c1 and x = c2 on a default seed.
- [ ] **Step 6:** Commit: "Inside: Gather's field on the folding layout, book-matched wings".

### Task 5: Outside, Closed view, lettering, SVG export

**Files:**
- Create: `lettering.js` (Drift's font loader, path parser and `layoutText(text, capMm) -> strokes in mm`, from `../drift/index.js` title block, minus its sidebar code)
- Modify: `index.js`, `index.html`

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces: `outsideStrokes() -> { black: pts[][], red: pts[][] }` (back frame, offset applied); `buildSVG(side: 'inside'|'outside') -> string`; `buildRegistrationSVG(side) -> string`; `window.EmberDaysPlot = { side(), actualSize: true }`.

- [ ] **Step 1:** `outsideStrokes()`: `threadTraces` + `fringeTicks` (pieces from `insideStrokes().pieces`) + `creaseGuides` when On + lettering: sky-day line centred on the left wing's closed half and the title line on the right's, baseline 12 mm above the closed object's bottom edge, laid out in closed coordinates and mapped with `backFromClosed` for that wing, then offset.
- [ ] **Step 2:** Controls: View (Inside / Outside / Closed), Fringe (Off / Sparse / Full), Crease guides (On / Off) as `display` controls; Font and Cap height in a Lettering section; Back offset x / y number inputs (`clampOffset`, saved under `emberDays-backOffset`, not in presets); Registration test button (downloads both registration SVGs: crosshairs 6 mm at each panel-box corner and each crease end; back mirrored with offset).
- [ ] **Step 3:** Views: Outside draws the back as plotted; Closed draws only the wing backs mapped with `closedFromBack` (lettering reads upright).
- [ ] **Step 4:** SVG export and the Plot / Serial Plot buttons send `buildSVG(side)` for the side in view; on Closed they alert "Pick Inside or Outside to plot."; red `<g>` omitted when empty (Review Focus 1). Filenames `ember-days-seed{N}-{side}.svg`.
- [ ] **Step 5: Verify in the browser:** both SVGs parse, have the true-size header, contain only black and red groups; every trace point < 418 mm in x on 11×17 (Review Focus 4); save a preset, change seed, load it → both SVGs identical to before (Review Focus 5); Closed view lettering left-to-right (first glyph's x < last glyph's x in closed coordinates); Settle Off seed → no red group on the outside and no errors.
- [ ] **Step 6:** Commit: "Outside traces, Closed view, lettering, true-size SVGs".

### Task 6: Actual-size plotting

**Files:**
- Modify: `~/claude/self-redaction/plotter/axiplot.py` (`prepare`, CLI), `plot_server.py` (`/prepare` body `actual_size`), `plot-button.js` (`AxiPlot.open(svg, {actualSize})`), `~/claude/redaction-plotter/plotter-serial.js` (`SerialPlot.open(svg, {actualSize})`, version bump in `index-web.html`)
- Create: `~/claude/self-redaction/plotter/tests/test_actual_size.py`
- Modify: `ember-days/index.html` plot snippets (pass `{actualSize: true}`; on localhost load `plotter-serial.js` from `http://localhost:3467/`)

**Interfaces:**
- Produces: `prepare(..., actual_size=False)`; with it the fit is `translate(-vx, -vy)` at scale 1, no rotation, margin ignored; raises `PlotError` if the canvas differs from the paper by more than 1 mm, or any stroke point lies beyond `reach − REACH_SAFETY_MM`.

- [ ] **Step 1: Write failing tests** — a 431.8 × 279.4 mm SVG with a line (15,15)–(100,15) prepared `--actual-size` on 11×17 keeps those coordinates (±0.01) and scale 1; the same on `--machine idraw` with a point at x = 419 raises `PlotError` mentioning reach (Review Focus 4); a 200 × 200 SVG on 11×17 raises the size error.
- [ ] **Step 2:** `python3 -m unittest plotter/tests/test_actual_size.py` — FAIL.
- [ ] **Step 3:** Implement in `axiplot.py`; pass `actual_size` through the server and both pop-ups (Plot panel shows "Actual size (1:1)" instead of the margin field; Serial Plot uses scale 1, origin at the sheet corner, same reach check).
- [ ] **Step 4:** Tests PASS; in the browser, Plot panel prepares the inside at "431.8 × 279.4 mm"; Serial Plot pop-up shows 1:1 (no pen movement).
- [ ] **Step 5:** Commit in each repo that is under git (ember-days, redaction-plotter); `self-redaction` is not a git repo — note the change in its `CLAUDE.md` plotting section.

### Task 7: Finish

- [ ] README (what it is, how to plot both sides, registration steps, licences for `fonts/`), `.gitignore`.
- [ ] `npm test` green; browser checks from Tasks 4–5 rerun; screenshots of Inside, Outside, Closed.
- [ ] Report to the user; ask before creating the GitHub repo / Pages and before pushing redaction-plotter.
