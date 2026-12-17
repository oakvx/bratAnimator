# Phase 18 — Poster mode

A fifth lyrics display mode for the short "typographic poster" lyric videos
seen on TikTok and Reels: one lyric line per card, two colours that swap on
every line, a different type treatment per line and a small star mark.

## Reference analysis

The reference clip (9:16, ~49 s, cyan `#00b4d4` / off-white `#f7f7f5`) uses
four repeating treatments and two transitions:

| Look | What happens | Example line |
| --- | --- | --- |
| **ghost** | The whole line is shown as outlined "ghost" text; the word being sung turns solid. Heavy italic sans. | *quest'inverno dove andremo* |
| **duo** | The line in pale condensed capitals; the last word is written over it in script, revealed left to right. | NON *importa* · OH *oh* |
| **stack** | Bold serif, words added one by one under a fixed layout. | *ma se vuoi tu invece puoi seguire me* |
| **punch** | Solid condensed capitals that slam in from a huge zoom on the first word. | DA VIVERE · CONDIVIDERE? |

- Background and text colours swap on every line (hard cut).
- Intro: a star grows and rotates from the star mark until it fills the frame
  with the first line's colour.
- A small five-point star sits at the bottom centre of every frame.
- Picture overlays (the sailing boat) are already covered by the Tracks panel
  (phase 15): an image clip over the lyrics layer.

## Design

- New DOM-free module `assets/js/poster.js` (`BratPoster`), shared by preview,
  PNG and MP4/WebM export like `kinetic.js`.
- `buildFrame()` returns a **display list** (fills, stars, clip regions,
  text runs). It is a pure function of timeline, time, size, style, seed and
  palette: no accumulated animation state, so seeking and export stay
  frame-exact. `app.js` only executes the list on a Canvas 2D context.
- Line geometry is measured once from the *complete* line, so revealing words
  never reflows the layout. Layouts are cached per context.
- Look selection (`posterLook`):
  - `auto` (default): lines of 1–2 words get duo or punch, longer lines ghost
    or stack, chosen from the seed and never the same look twice in a row;
  - or one fixed look for the whole song.
- Transition (`posterWipe`): `first` (star wipe into the first line only, as in
  the reference), `every` (star wipe on every line), `off` (hard cuts only).
  During a wipe the new line is drawn inside the growing star.
- Star mark (`posterStar`) on/off.
- Colours come from the existing background / text colour controls. Line *k*
  uses the text colour as background when *k* is even, the intro uses the
  background colour.
- Fonts: four OFL fonts bundled under `assets/fonts/poster/` as Latin subsets
  (woff2, ~90 KB total), registered with the FontFace API only when poster
  mode is used and awaited before any export. They are precached for offline
  use.

## UI

- `lyrics display → poster (mixed type, colour swap)`.
- `poster` settings block: look, transition, star mark.
- Theme preset `poster · aqua / white`, editor template **Poster Reels**
  (9:16, poster mode, aqua preset).
- Italian strings in `italian-ui.js`.

## Tests

- `tests/poster.test.js`: determinism, palette alternation, look selection,
  no reflow while words reveal, wipe and zoom timing, text-only rendering,
  blank gaps.
- Template/option lists in `tests/editor-templates.test.js`.
- Offline precache covered by `tests/deployment-integrity.test.js`.

## Out of scope / next steps

- Per-line look override from the lyrics text.
- Shipping the reference clip's artwork: users add their own images as clips.
- Frame reuse in the fast exporter (kinetic-only today).
