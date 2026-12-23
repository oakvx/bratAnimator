# Phase 19 — Video types, 3D scenes and the four steps

Aim: from a song to a finished video in a few minutes, without knowing the app.

## Four steps

The panel follows the work: **1 Type → 2 Words & music → 3 Style → 4 Export**.

- Each step shows the essentials. Everything else is under *More options*.
- Every command lives in one place. Old section names still open the right step
  (`BratEditorNav.openTab`), so shortcuts, menus and saved links keep working.
- Style shows only what the chosen type uses. The table `EFFECT` in
  `editor-steps.js` says which general controls change the picture of each mode;
  `tests/editor-v5-browser.mjs` checks it by drawing.
- Words without times get a first guess (`lyrics-spread.js`): long lines last
  longer, a blank line is a breath, and with a song loaded the words sit between
  its first and last loud moment, on the nearest attack. Tapping is the
  alternative.
- The timeline sits under the preview.
- Texts of the steps are in `i18n-steps.js` as `key: [en, it, ru, zh]`.

## Twenty types

`video-types.js` lists them: name and description in four languages, genres,
format, animation and style. `applyVideoType(id)` is one undo step and never
touches words, song, photos or timeline.

| Kind | Types |
| --- | --- |
| 3D with models (`assets/js/stage/`) | campfire, pond, turntable, silk, punk cellar, night drive |
| 3D by shaders (`scene3d-scenes.js`, `scene3d-moods.js`) | liquid chrome, light tunnel, particles, ferrofluid, equalizer city, flying windows, gulf |
| Typographic | Cinematic, Brat, Kinetic Collage, Poster, Karaoke, Words, Elastic |

The gallery previews in `assets/types/` are real renders, made by
`scripts/render_type_previews.mjs`.

## How a scene hears the music

`reactive.js` turns the existing offline analysis into bass, mid, high, level,
hits, 24 bands and a "flow" that advances faster when the song is loud. They are
functions of time, not of what was drawn before. Without a song the words drive
the same values.

## Rendering

- `scene3d.js` owns one WebGL2 context, off screen. The Canvas 2D compositor
  draws its picture, so preview, PNG and video share the same path.
- The scenes with models use three.js r187 on the same context. Library, models
  and scene load on first use and are then available offline.
- **Every frame is a pure function of time, words, seed, style and sound.**
  Nothing may add up between frames: characters are put back in their pose before
  being bent by hand. `tests/scene3d-playwright.mjs` compares pixels at the same
  time before and after other frames.
- While playing, the preview lowers its resolution if the computer cannot keep
  up. Exports always use the full size.
- No WebGL2: a notice in Style, and the video shows plain text. A lost context
  is recovered.

## Cinematic and Kinetic Collage

`flow-lyrics.js` draws Cinematic and Karaoke. Each line change adds a critically
damped spring, evaluated in closed form, so seeking gives the same picture as
playing. Reference: the full-screen lyrics of Apple Music and Spicy Lyrics.

Kinetic Collage keeps one stanza per canvas. Two short stanzas in a row share it.

## Export

Messages say what is happening and how long is left. When the browser cannot
encode MP4 with sound, the video is recorded while it plays; late frames are
skipped so that picture and music stay together on slow computers.

## Known limits

- 3D scenes need a graphics card to preview smoothly at full size.
- Safari on iOS and Firefox were not tested on real devices.
- A video made with *Night drive* must credit the author of the car
  (CC BY 4.0). Style shows the line to copy; see `assets/models/CREDITS.md`.
