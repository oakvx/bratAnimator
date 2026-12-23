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

## Thirty-one types

`video-types.js` lists them: name and description in four languages, genres,
format, animation and style. `applyVideoType(id)` is one undo step and never
touches words, song, photos or timeline.

| Kind | Types |
| --- | --- |
| 3D with models (`assets/js/stage/`) | campfire, pond, turntable, silk, punk cellar, night drive, beach, foggy window |
| 3D by shaders (`scene3d-scenes.js`, `scene3d-moods.js`) | liquid chrome, light tunnel, particles, ferrofluid, equalizer city, flying windows, gulf |
| Only type on a canvas (`assets/js/flat/`) | giant words, cut-out letters, handwritten, echo, falling letters, seventies, halftone, magazine, jazz sleeve |
| Typographic, older modes | Cinematic, Brat, Kinetic Collage, Poster, Karaoke, Words, Elastic |

The gallery previews in `assets/types/` are real renders, made by
`scripts/render_type_previews.mjs`.

The gallery has two filters by kind, *Text only* and *3D scenes*, before the
genres.

### Lettering types

One file for each in `assets/js/flat/`: it exports the faces it writes with and
`draw(g)`. `kit.js` has what they share: a sheet 1000 units on its short side,
words fitted into a box, letters stretched to a rectangle, seeded chance, the
lean towards the word being sung, and the printed-paper finish. *Falling
letters* works out the whole heap of a verse at once, so any moment can be
drawn on its own.

### The camera follows the word

`assets/js/stage/follow.js`: every sung word is a place to look at, and the
answer of a critically damped spring to all of them is added up in closed form.
*Foggy window* and *Beach* move this way, the lettering types tilt the sheet a
little. *Camera movement* at 0% keeps everything still.

### The beach is a photograph

`assets/js/stage/beach.js` puts a 360° photograph of a real beach on the ground
and on the sky; the part seen from close is cut out of the 16K original. The
letters are carved into it with the light of its own sun; the photographed sea
moves inside its outline; each wave carries a foam photograph. Where the water
arrives the grooves fill up, fall in and leave smooth wet sand, row by row and
never before a word has been sung. Pages alternate between two stretches of
sand, so the next one is written on the dry side. A page is one line in a slow
song and several in a fast one (`stage/pages.js`): it lasts at least five
seconds, so a rap does not call a wave for every line. The camera comes as close
as the whole page allows and never cuts it at the edge. Shell and starfish are
museum scans. The moving water is the photograph too: two copies of it slide towards
the shore and take turns, so nothing is bent out of shape and nothing shakes.
The music only lights up the sun and the glints; it never moves the water.

### The foggy window

`assets/js/stage/glass.js` looks at a 360° photograph of a city at night through
a lens focused on the pane, so every light is a disc
(`scripts/pack_night.py`). The lights are kept in three groups that breathe with
the bass, the voices and the highs. `rain.js` works out the water: drops settle,
grow, join, let go in fits and starts and leave a wet track that fogs up again.
Each drop bends the light and shows the city upside down. A sung word is wiped
in the fog from left to right; the water pushed aside stays in beads on its
edges and runs down from the feet of the letters. In the *Transparent*
background only the words and their water are drawn.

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
The wall (`kinetic.js`) opens with a big word and grows around it: every group of
words joins one side of the block already there, as long as that side, so it is a
solid block at any time. Six plans (beside, climb, pillar, fall, round, roof) say
which sides are preferred and whether a word may stand upright; two sheets in a
row never share one. At every step a few ways of going on are weighed, then the
best of 200 walls is kept: readable letters, one giant that is a real word, no
pile of plain rows. The same project and seed always give the same wall.

## Clips under the words

When the background is behind the text only, the words are drawn again in front
of a clip, and only where a clip really covers the picture. A clip with nothing
to show (an audio file, a missing one) leaves the scene as it is.

## Export

Messages say what is happening and how long is left. When the browser cannot
encode MP4 with sound, the video is recorded while it plays; late frames are
skipped so that picture and music stay together on slow computers.

## Known limits

- 3D scenes need a graphics card to preview smoothly at full size.
- Safari on iOS and Firefox were not tested on real devices.
- A video made with *Night drive* must credit the author of the car
  (CC BY 4.0). Style shows the line to copy; see `assets/models/CREDITS.md`.

## The sample: a preview that is alive from the first second

Before there are timed words, `typeDemo()` hands every type a sample verse, so
Brat, collage or the campfire move as soon as the editor opens.

- `demo-song.js` holds the verse in four languages and four original tunes
  (slow, pop, rap, rock) made with arithmetic: nothing to download, no rights to
  clear. `BY_TYPE` says which type gets which tune; a new type needs a line there.
- The tune is composed in a worker shortly after the editor opens, and played
  only after *Listen*. The picture follows its clock, and the scenes react to it
  through the same analysis as a real song.
- Lyrics written without times are tried on at once in place of the sample verse.
- With a song but no words, *Play* plays the song under the sample words.
- The sample never enters `state.timeline`, so it is neither saved nor exported as
  a video. With reduced motion the preview shows one still frame.

## The home page

`home-hero.js` shows one large film, then the types follow in five strips.

- **The film.** Seven types take turns, each in its own colours and lettering
  (`FILMS`); the first one goes with the hour. It goes on by itself until somebody picks one, listens or pauses;
  with *reduce motion* or *save data* it starts only when asked. *Listen* plays
  the tune of the type (`demo-song.js`) and the film follows its time.
- `assets/home/` has the films, wide and tall, made by
  `scripts/render_home_films.mjs`: two lines, four bars, half of the tune, the
  end blended into the beginning. They are streamed, never downloaded in advance.
- **The strips.** `MOODS` in `video-types.js` puts every type in exactly one of
  them. Choosing a genre dissolves the strips into a grid. Only the strip in
  the middle of the screen moves.

## Phones

Everything that concerns screens under 900px is in `phone.css`, loaded last: no
window frame, no taskbar, a dark area for the video, the four steps at the bottom.
The sheet opens at a little over half the height; its handle pulls it up to 84% or
closes it. `--keyboard` (from `visualViewport`) keeps the video in sight while writing.
Minimise and close lead home there, since no desktop exists behind the window.
