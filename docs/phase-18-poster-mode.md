# Phase 18 — Poster mode

A fifth lyrics display mode for the short "typographic poster" lyric videos
seen on TikTok and Reels: one lyric line per card, two colours that swap on
every line, a different type treatment per line and a small star mark.

## Reference analysis

The reference clip is 4:3 (768×576), about 49 s long at 29.97 fps, in cyan
`#10cbd0` and off-white `#fdfdfd`. It was studied frame by frame at 1/30 s
(1463 frames) together with scene-cut detection. It uses four repeating
treatments:

| Look | What happens | Example line |
| --- | --- | --- |
| **ghost** | The whole line in outlined heavy italic sans; the word being sung is solid with a faint shadow. | *quest’inverno dove andremo* |
| **duo** | Pale condensed capitals with a script word drawn over them. Everything appears at once. The script covers the last word of a two-word line, otherwise the whole line. | NON *importa* · UN *cliché* · OH *oh* |
| **stack** | Bold serif. Each word fades in over about 0.2 s at its final position. | *i Ray Ban la Vodka l’odore del mare* |
| **punch** | Solid condensed capitals. The whole line shows at about 5× zoom for two frames, then snaps to size. | UN’ESTATE · DA VIVERE · CONDIVIDERE? |

Measured timings:

- Intro, before the first line at about 3.0 s:
  - 0–0.87 s: a small star glides up from below the frame to the centre and eases out;
  - 0.9–2.2 s: it grows and rotates until it fills the frame;
  - the first line's background then holds until the line starts.
- Every line change is a hard cut, with background and text colours swapped.
  The only text entry animations are the stack fade and the punch zoom.
- The small star at the bottom centre spins in with the first line. After
  that it wobbles slowly (period 2.4 s).
- Apostrophes are typographic (’).
- Picture overlays such as the sailing boat are covered by the Tracks panel
  (phase 15): add an image clip over the lyrics layer.

## Design

- New DOM-free module `assets/js/poster.js` (`BratPoster`). Preview, PNG and
  MP4/WebM export share it, as they share `kinetic.js`.
- `buildFrame()` returns a **display list**: fills, stars, clip regions and
  text runs.
  - It is a pure function of timeline, time, size, style, seed and palette.
    There is no accumulated animation state, so seeking and export stay
    frame-exact.
  - `app.js` only executes the list on a Canvas 2D context.
- Line geometry is measured once from the *complete* line, so revealing words
  never reflows the layout. Layouts are cached per context.
- Look selection (`posterLook`):
  - `auto` (default): lines of 1–2 words get duo or punch, longer lines get
    ghost or stack. The choice comes from the seed and never repeats the same
    look twice in a row.
  - Or one fixed look for the whole song.
  - Or a per-line tag at the start of a lyric line: `{ghost}`, `{duo}`,
    `{stack}` or `{punch}`. The tag is never drawn.
- Intro (`posterWipe`):
  - `first` (default): the star intro above, when the first line starts at
    0.6 s or later. It is compressed when there is less than 3 s.
  - `every`: a star wipe into every line.
  - `off`: hard cuts only.
- Star mark (`posterStar`) on/off.
- Colours come from the existing background and text colour controls.
  - Line *k* uses the text colour as background when *k* is even.
  - The intro uses the background colour.
  - Pale duo capitals are an opaque mix of the two colours.
- Fonts: four OFL fonts bundled under `assets/fonts/poster/` as Latin woff2
  subsets.
  - Inter Tight Black Italic (ghost).
  - Young Serif (stack).
  - Stint Ultra Condensed, emboldened with a stroke, for the capitals. It is
    the closest free match to the reference's flared condensed serif, not an
    exact one.
  - Allura (script).
  - They are registered with the FontFace API only when poster mode is used,
    awaited before any export and precached for offline use.

## Words style (`posterStyle: "words"`)

Three more reference clips were studied at 1/30 s: one 4:3 clip with colour
flashes and two 16:9 clips with text over night-city video. They share one
treatment:

- One condensed sans (bundled: Roboto Condensed 400), centred.
- Words are added one by one as they are sung. Rows come from the complete
  line, so a word never jumps to another row. Each row and the block are
  re-centred on the visible words.
- The first word of a phrase shows large for five frames (0.17 s), then
  snaps to size. See the table below for what snaps and what moves.
- `/` in a lyric line forces a new row. The break takes no time of its own.
- A line that follows the previous one without a pause (≤ 0.15 s) and
  repeats its words continues the phrase. The last word may complete a
  hyphenated fragment, as in `per / scappare lonta-` followed by
  `per / scappare lontano`. The repeated words show at once and there is no
  large first word.
- Colour flash (`posterFlash`, default on): the background cuts on every
  word.
  - It alternates between the text colour (with a vignette, white text) and
    the background colour or three slightly darker greys (darkened text
    colour).
  - It is chosen from the seed, about half of the time on the text colour,
    never the same twice in a row.
- Flash off: the text keeps the text colour, with a dark outline and shadow,
  over the configured background. This includes a background photo or video,
  as in the night-city clips.
- Music notes (`posterNotes`, default on): in pauses of 1.2 s or more, ♪ ♫ ♪
  appear one at a time every 0.5 s. They are drawn as vector shapes, so they
  do not depend on system fonts.
- Preset `poster words · purple / white` and editor template
  **Poster Words** (4:3).

### What snaps and what moves

The clips were made in After Effects, and 30 fps sampling can make a quick
move look like a cut. Each change was classified from the text bounding box
measured on every frame, plus a sharpness ratio that detects motion blur, and
then checked by eye on frame strips:

| Change | Behaviour in the reference | Implementation |
| --- | --- | --- |
| Background colour on a new word (flash) | Snap, one frame | Snap |
| Light background while holding | Flickers between greys almost every frame; the colour background pulses | Per-frame flicker (`posterMotion` scales it) |
| Large first word → normal size | Snap after five frames, with a faint blurred trail for one frame | Snap plus a one-frame blurred trail |
| Word added on the same row | The row slides to its new centre in about two frames, with motion blur | Two-frame eased slide; the slide and the new word are blurred |
| Word starting a new row | Rows above jump at once (snap); the new word is slanted for one or two frames | Snap; the new word settles from a slant and blur over two frames |
| While text holds | "Camera" restarts on every word: slow push-in (+20–25 %/s), pull-back that eases out, or still. Strong with colour flash, about +4 %/s over video | Seeded per word: in 40 %, out 20 %, still 40 %; ×0.17 without flash; `posterMotion` 0–200 % |
| Cards style (first clip) | Cuts are real one-frame cuts; text is static while it holds (frame difference ≈ 0.3) | Unchanged |

- The normal size is 0.145 × frame height, measured on the cleanest clip.
- The large word has a near-constant height on screen (about 0.27 of the
  frame), so it is a fixed size (0.34 × height, fitted to 86 % of the width),
  not a multiple of the normal size.

## UI

- `lyrics display → poster (mixed type, colour swap)`.
- `poster` settings block: look, transition, star mark.
- New output format `4:3 · 1440×1080` (`classic`).
- Theme preset `poster · aqua / white`.
- Editor template **Poster Reels**: 4:3, poster mode, aqua preset.
- Italian strings in `italian-ui.js`.

## Tests

- `tests/poster.test.js` covers:
  - determinism and palette alternation;
  - look selection and per-line tags;
  - no reflow while words reveal;
  - intro phases, punch zoom and stack fade timing;
  - typographic apostrophes, text-only rendering and blank gaps.
- Template and option lists in `tests/editor-templates.test.js`.
- Offline precache covered by `tests/deployment-integrity.test.js`.

## Out of scope / next steps

- Image clip motion (the reference's boat slides in). Image clips are static today.
- Background flips inside one stack line (the reference adds phrases on new cards).
- Shipping the reference clip's artwork: users add their own images as clips.
- Frame reuse in the fast exporter (kinetic-only today).
