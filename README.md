# Ember Days

A triptych that stays closed for most of the year. One 11×17 (or A3) sheet, plotted on both
sides and folded at a quarter and three-quarters of its width, so the two wings close over the
centre.

- **Inside:** Gather's ground (depositors build channels, eroders hunt them) at three moments:
  early on the left wing, the middle in the centre, late on the right. The wings are
  book-matched: each is drawn mirrored about its crease, so when it folds shut it lies exactly
  on the part of the centre it shows. A red thread, the frontier between what was held and what
  was lost, crosses both creases.
- **Outside:** only what escapes the inside. The thread continues a few millimetres around each
  fold, every stroke that reaches a wing's outer border leaves a small tick at the same spot on
  the back, and the lettering gives the next four solstices and equinoxes (the days to open it)
  and the colophon. Most of the closed face is bare paper.

It is meant to be opened on those four sky days and kept closed the rest of the year.

## Making one

1. **Registration test first,** on cheap paper: *registration test (2 svg)* downloads a front and
   a back of crosshairs. Tape two stops to the plotter bed, plot the front with the sheet's
   corner against them, flip the sheet over its long edge, put the same corner back, plot the
   back. Hold it to the light; enter any offset under *Back of the sheet*. It is kept in this
   browser.
2. **Inside:** set *View* to Inside and press *plot* (or *serial plot*). Both plot at actual size,
   1:1 from the sheet's top-left corner. Black, then red.
3. **Outside:** flip the sheet the same way, set *View* to Outside, plot. *Closed* shows what the
   folded object will look like; it is a preview only.
4. Score the creases (the small guide marks show where) and fold. Heavy paper (250 gsm+) and a
   pen that doesn't show through.

## Files

- `engine.js` — the ground (Gather's simulation on the centre panel's rectangle)
- `sheet.js` — sheet layout, clipping, front/back/closed transforms
- `traces.js` — outside marks: thread through the fold, fringe ticks, crease guides
- `sky.js` — solstices and equinoxes (Meeus, *Astronomical Algorithms* ch. 27)
- `lettering.js`, `fonts/` — single-line lettering (Consolines, Relief, Apple 410; licences in `fonts/licenses`)
- `docs/superpowers/` — the design spec and build plan

Tests: `npm test` (Node's built-in runner).
