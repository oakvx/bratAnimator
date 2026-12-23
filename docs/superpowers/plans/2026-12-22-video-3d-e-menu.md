# Video 3D reattivi e menu a quattro passi — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** six audio-reactive 3D video types, an animated type gallery and a four-step editor panel.

**Architecture:** `reactive.js` turns the project's audio into a per-frame signal once; `scene3d.js` (engine) and `scene3d-scenes.js` (six scenes) draw a frame as a pure function of time, words, signal and options on one shared WebGL2 canvas, which `app.js` copies into the existing Canvas 2D compositor. `video-types.js` owns the list of types and the gallery used by Home and by step 1.

**Tech Stack:** classic scripts, WebGL2, Canvas 2D, Web Audio buffers, 7.css. No new runtime libraries.

**Spec:** `docs/superpowers/specs/2026-12-22-video-3d-e-menu-design.md`

## Global Constraints

- No build step, no framework, no network calls at runtime; every new file is listed in `sw.js` and the cache name is bumped.
- Preview, PNG, MP4 and WebM use the same draw function; no accumulated animation state.
- Project format stays v5; new style fields are optional and old projects open unchanged.
- Existing element `id`s and historical `data-open-tab` names keep working.
- `editor-layout.js` stays the only module that groups panel controls. No new `!important`.
- UI source strings are English; Italian goes in `italian-ui.js` / `i18n.js`.

## Review Focus

- Song without audio, or audio still being analysed → the scene keeps moving on the words; export waits for the analysis.
- Browser without WebGL2, or a lost context → 2D text and a visible note, export still finishes.
- Very long words, emoji, Cyrillic, Chinese, and very fast rap → text stays inside the frame and readable.
- Vertical, wide and 4:3 formats → same composition, nothing cut.
- Clicking a type on a project with lyrics → lyrics and media untouched, one undo step.

---

### Task 1: Audio signal — `assets/js/reactive.js`, `tests/reactive.test.js`

**Produces:** `BratReactive = { FPS: 60, BANDS: 24, analyzeClips(clips, options) -> Track, analyzeClipsAsync(clips, options) -> Promise<Track>, sample(track, time) -> Signal, wordSignal(cues, time) -> Signal, combine(track, cues, time, amount) -> Signal }`.
`clips` = `[{ buffer, start, offset, duration, volume, playbackRate }]` (same shape the exporter uses).
`Signal` = `{ bass, mid, high, level, hit, word, flow, bands: Float32Array(24) }`, all 0..1 except `flow` (seconds-like, always increasing).

- [ ] Tests: a 60 Hz tone raises `bass` over `high`, an 8 kHz tone the opposite; clicks every 0.5 s give `hit` ≈ 1 within 2 frames and `< 0.25` after 0.3 s; `flow` never decreases; `sample` is stable for the same time; no clips → `combine` still moves on words; `analyzeClips` equals `analyzeClipsAsync`.
- [ ] Implement; run `node --test tests/reactive.test.js`; commit.

### Task 2: Engine — `assets/js/scene3d.js`, `tests/scene3d.test.js`

**Produces:** `BratScene3D = { SCENES, FONT_FILES, normalize(style), buildCues(timeline, mode), layoutWords(words, measure, box), distanceField(alpha, w, h), contour(field, w, h, step), createRenderer({ document }) , register(name, factory) }`.
`createRenderer().render({ width, height, time, cues, signal, options, transparent }) -> canvas | null`.
`SCENES = ["chrome","tunnel","particles","ferro","city","windows"]`.
Cue = `{ start, end, words: [{ text, start, end }], text, line, index }`; mode `auto | word | line`.

- [ ] Tests: cue grouping (`auto` merges words under 0.18 s, never past 14 characters or across lines); layout stays in its box for 1–12 words; distance field sign and contour closure on a filled square; `normalize` clamps.
- [ ] Implement engine (geometry, targets, bloom, post); commit.

### Task 3: Scenes — `assets/js/scene3d-scenes.js`, `tests/scene3d-browser.mjs`

- [ ] Browser test: for each scene in 1:1, 9:16 and 16:9 — not blank, differs between two times, differs between silent and loud signal, identical when the same time is drawn twice, words visible.
- [ ] Implement the six scenes, look at every one in screenshots, fix, commit.

### Task 4: Wire into the app — `app.js`, `index.html`, `core.js`, `sw.js`

`style.lyricsMode === "scene3d"`, plus `scene3dScene`, `scene3dReact` (0–2), `scene3dCamera` (0–2), `scene3dGlow` (0–2), `scene3dWords` (`auto|word|line`). Controls: `#scene3dSettings` with `scene3dSceneSelect`, `scene3dReactInput`, `scene3dCameraInput`, `scene3dGlowInput`, `scene3dWordsSelect`. Presets `scene-<name>` in `applyStylePreset`.

- [ ] Browser test: preset switches the preview; saved and reopened project keeps the scene; PNG equals preview at the same time and size; a one-second export completes.
- [ ] Implement, commit.

### Task 5: Types and gallery — `assets/js/video-types.js`, `tests/video-types.test.js`

**Produces:** `BratVideoTypes = { TYPES, get(id), apply(document, id), mountGallery(container, { onPick }) }`; 12 types: the six existing templates plus the six scenes. `app.js` exposes `BratTypePreview.draw(ctx, width, height, time, type)`.

- [ ] Tests: 12 types, each targets existing controls and options; apply is atomic; lyrics and media untouched.
- [ ] Implement; gallery cards are buttons with an animated canvas, paused when hidden or with reduced motion; commit.

### Task 6: Four steps — `index.html`, `editor-tabs.js`, `editor-layout.js`, `editor-v5.js`, `win7-editor.css`

Groups: `type: ["type"]`, `text: ["lyrics","timing","tracks"]`, `style: ["design","canvas"]`, `export: ["export","project"]`. Labels `1 Tipo`, `2 Testo e musica`, `3 Stile`, `4 Esporta`. Rare controls go in one `details[data-more]` per step ("Altre opzioni"). Selecting a clip opens its options. The simple/advanced selector goes away.

- [ ] Update `editor-tabs.test.js` and the layout suites first, then implement, commit.

### Task 7: Home and menu bars — `index.html`, `studio-dashboard.js`, `editor-window.js`, `win7-window-menu.js`, CSS

Home = gallery + recent projects. Studio menu bar: File, ?. Editor menu bar: File, Visualizza, Lingua, ?. Toolbar: Studio, Annulla, Ripeti, Esporta. Play lives under the preview, split in the timeline.

- [ ] Update `win7-*.test.js`, dashboard and mobile suites first, then implement, commit.

### Task 8: Words, guide, docs, checks

- [ ] Italian strings, guided tour steps, README, `docs/phase-19-reactive-3d.md`, CI matrix and syntax list, manual checklist.
- [ ] All unit and browser suites; screenshots on desktop and phone; push; draft PR.
