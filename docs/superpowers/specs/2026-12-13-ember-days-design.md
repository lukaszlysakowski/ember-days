# Ember Days — design

*2026-12-13. A new project grown from Gather. Approved in conversation; this file records it.*

## Idea

A triptych that is closed for most of the year. One sheet, plotted on both sides and folded: the
inside holds the drawing; the outside shows only what escapes it. It is meant to be opened on four
days a year — the solstices and equinoxes. The Ember Days were four seasonal observances of the old
Christian calendar, near those same days; the name carries the meaning without icon imagery.

What it is about, in one phrase: *a drawing you live with mostly closed*.

No other people are involved in making it: the calendar comes from the sky, the drawing from a seed.

## The object

- **Sheet:** 11×17 in (431.8 × 279.4 mm) or A3 (420 × 297 mm), landscape. No other sizes (12×18 is
  beyond the AxiDraw's reach).
- **Creases** at ¼ and ¾ of the width (11×17: x = 107.95 and 323.85 mm). Open: wing · centre · wing,
  widths ¼ · ½ · ¼. Closed: the wings fold over the centre and meet in a seam down its middle; the
  closed object is half the sheet (8.5 × 11 in on 11×17). Its left and right edges are the creases.
- **Panel borders** are inset 10 mm from every sheet edge and from each crease, so each crease has a
  20 mm blank gutter.
- **Paper:** heavy (250 gsm or more) so it folds cleanly and the pens don't show through; scored
  along the creases before folding.

## Inside (front of the sheet)

Gather's Attrition field — depositors, eroders, the red frontier/thread — with one change of layout:

- **One tall ground.** The field is computed over the centre panel's box (portrait, 8.5 : 11 on
  11×17), not over a square.
- **Centre panel:** the whole ground at the middle moment ("rising").
- **Wings are halves of the same ground, book-matched.** Each wing shows the half of the ground it
  covers when folded, mirrored about its crease: the left wing is the left half at the early moment,
  the right wing the right half at the late moment. Folded shut, each wing lies face-down exactly
  over the part of the centre it depicts — the same ground at another time, point for point. A wing's
  content is the ground reflected across its crease and clipped to the wing's border box.
- **Red thread:** one path across all three panels, so it crosses both creases (it jumps the 20 mm
  gutters).
- **Borders** around each panel, as in Gather.
- Pens: black, then red (one pen change).

Gather's settings carry over (count, balance, settle, progression, wobble, borders). Gather's
per-panel exports are not needed.

## Outside (back of the sheet)

Only what escapes the inside, plus lettering. Most of the closed face is bare paper. Only the backs
of the wings are seen when closed, so only they carry marks.

Coordinates: the sheet is flipped over its long edge for the second side, so the spot behind inside
point (x, y) is (x, H − y), where H is the sheet height. The page applies this; the physical fold
then puts everything in place.

1. **The thread goes around the fold.** Where the red thread meets a wing's border next to a crease,
   a short red segment (about 6 mm) continues on the back of that wing from the crease inward, at
   the same height. The thread appears to pass through the paper; it enters the closed object at both
   side edges.
2. **Fringe.** Every black inside stroke that ends on a wing panel's border (where the border clips
   it) leaves a short tick (about 2–3 mm, perpendicular to that border, pointing inward) behind that
   spot on the back. Together they make a fine ragged edge — the shadow of the hidden drawing.
   A setting chooses Off / Sparse (every third) / Full.
3. **Lettering** (single-line font, title machinery from Drift; Consolines by default):
   - Back of the **left wing**: the next four sky days after the plot date, in order, each as day and
     Roman-numeral month with a two-digit year, e.g. `21.XII.26 · 20.III.27 · 21.VI.27 · 22.IX.27`.
   - Back of the **right wing**: `Ember Days · seed N · m.d.yy`.
   - Lettering must read upright and left-to-right **on the closed object**. The page works out the
     orientation through the flip and the fold; the Closed view and the registration test confirm it.
4. **Crease guides (optional, default on):** tiny marks in the top and bottom margin on the back,
   showing where to score.

Pens: black, then red (one pen change).

## Sky days

Solstices and equinoxes computed with Meeus's formula (*Astronomical Algorithms*, ch. 27: mean
instants plus periodic terms; accurate to about a minute), converted to the browser's local date.
The four listed are the first four after the plot date.

## The page

A new project at `~/genuary-2026/sketches/ember-days`, started as a copy of Gather so it keeps:
presets (save / load / delete / export / import, named from the title, seed and time), dropdown
settings, the title fonts and controls, the localhost Plot button and the Serial Plot button.

Added or changed controls:

- **Paper:** 11×17 (default), A3.
- **View:** Inside · Outside (as plotted) · Closed. Closed is a preview of the folded object (the two
  wing backs side by side) and is never plotted. The plot buttons and SVG export send whichever side
  the View shows (Inside or Outside); on Closed they say to pick a side.
- **Fringe:** Off · Sparse · Full.
- **Crease guides:** On · Off.
- **Back offset x / y (mm):** the registration correction from the test sheet. Stored in the browser,
  not in presets (it belongs to the machine, not the piece).
- **Registration test:** downloads (or plots) a front and a back with crosshairs only, at the corners
  of the panel boxes and at the crease ends.

SVGs are written in millimetres at the sheet's true size (`width="431.8mm"`, viewBox in mm), one
`<g>` layer per pen.

## Plotting at actual size

Both sides must plot at exactly 1:1 from the sheet's corner, with no fitting or centring. Today every
plot path scales to fit the paper, so this project adds an **actual size** mode:

- `axiplot.py prepare --actual-size`: use the SVG's physical size, place its origin at the sheet's
  corner, no scaling or rotation; refuse if any mark is beyond the machine's reach.
- The Plot panel and the Serial Plot pop-up: the same mode, switched on automatically when the page
  asks for it (the page sets a flag alongside its SVG).

**Registration:** two stops taped to the bed. The sheet's corner goes against them for the front,
and again after flipping it over its long edge for the back. First, the registration test on cheap
paper: hold it to the light, measure the offset between the front and back crosshairs, and enter it
as the back offset.

## Testing

- Every trace on the outside matches a real crossing or clipped stroke end on the inside (checked in
  code: recompute from the inside and compare).
- Mirroring: a mark at inside (x, y) lands at (x, H − y) on the outside SVG, plus the back offset.
- Fold match: the wing content equals the ground reflected across the crease (checked on sample
  points).
- Lettering reads correctly in the Closed view.
- Both SVGs stay within the reach of the AxiDraw and the A3 robot.
- Physical: the registration test plotted and measured before the first real piece.

## Out of scope

- Other paper sizes; hinged boards; mounting.
- A season-specific state of the drawing (the inside is Gather's field as it stands).
- Anything involving other people.

## Publishing

Its own GitHub repo and GitHub Pages site, like the other sketches, only when asked.
