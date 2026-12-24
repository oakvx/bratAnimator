<p align="center">
  <img src="./favicon.svg" alt="Brat Animator" width="72" height="72">
</p>

<div align="center">

# Brat Animator

**a lyric-video compositor that lives entirely in your browser.**

no backend. no uploads. no build step. no framework.
**your machine is the render farm.**

<p>
  <a href="https://github.com/oakvx/bratAnimator/actions/workflows/verify.yml"><img alt="Verify" src="https://img.shields.io/github/actions/workflow/status/oakvx/bratAnimator/verify.yml?style=flat-square&label=verify"></a>
  <a href="https://github.com/oakvx/bratAnimator/actions/workflows/pages.yml"><img alt="Pages deploy" src="https://img.shields.io/github/actions/workflow/status/oakvx/bratAnimator/pages.yml?style=flat-square&label=pages"></a>
  <a href="https://github.com/oakvx/bratAnimator/commits"><img alt="Last commit" src="https://img.shields.io/github/last-commit/oakvx/bratAnimator?style=flat-square"></a>
  <img alt="Top language" src="https://img.shields.io/github/languages/top/oakvx/bratAnimator?style=flat-square">
  <img alt="Repo size" src="https://img.shields.io/github/repo-size/oakvx/bratAnimator?style=flat-square">
  <a href="https://github.com/oakvx/bratAnimator/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/oakvx/bratAnimator?style=flat-square"></a>
  <a href="#license"><img alt="License: CC BY 4.0" src="https://img.shields.io/badge/license-CC%20BY%204.0-8ACE00?style=flat-square"></a>
  <img alt="PWA" src="https://img.shields.io/badge/PWA-offline%20ready-5A0FC8?style=flat-square">
  <img alt="No backend" src="https://img.shields.io/badge/uploads-zero-8ACE00?style=flat-square">
  <img alt="Build step" src="https://img.shields.io/badge/build%20step-none-8ACE00?style=flat-square">
  <img alt="Renderer" src="https://img.shields.io/badge/renderer-Canvas%202D%20%2B%20WebGL2-8ACE00?style=flat-square">
</p>

**App:** <https://oakvx.github.io/bratAnimator/> · **License:** [CC BY 4.0](./LICENSE), just credit the project

<!-- Screenshot slot — drop a PNG at docs/assets/studio.png and uncomment:
<p align="center">
  <img src="docs/assets/studio.png" alt="Brat Animator — the Windows 7 studio" width="860">
</p>
-->

</div>

> [!IMPORTANT]
> **There is no processing backend.** Audio and video are never uploaded — not while
> editing, not while exporting. Rendering, encoding, mixing and storage all happen
> inside your tab.

```sh
git clone https://github.com/oakvx/bratAnimator && cd bratAnimator
python3 -m http.server        # → http://localhost:8000 — that's the whole setup
```

No `npm install`. No bundler. No Node server. Open the page and you're in the studio.

## Contents

- [The short version](#the-short-version)
- [Stack](#stack)
- [Architecture](#architecture)
- [Rendering model](#rendering-model)
- [Export pipeline](#export-pipeline)
- [The Windows 7 shell](#the-windows-7-shell)
- [Timeline & multitrack](#timeline--multitrack)
- [Storage & project format](#storage--project-format)
- [Input formats](#input-formats)
- [PWA & offline behavior](#pwa--offline-behavior)
- [UI shell field notes](#ui-shell-field-notes)
- [Optional backend](#optional-backend)
- [Naming & SEO](#naming--seo)
- [Development & testing](#development--testing)
- [Repository layout](#repository-layout)
- [Constraints](#constraints)
- [Documentation](#documentation)
- [License](#license)

## The short version

- **Thirty-one kinds of video.** Fifteen scenes that move with the music (campfire, a real beach, pond, turntable, night drive, liquid chrome…) and sixteen made of type alone (giant words, cut-out letters, handwriting, echo, falling letters…), chosen from a gallery of moving previews.
- **Four steps.** Type → Words & music → Style → Export. Each step shows the essentials; the rest is under *More options*.
- **Deterministic to the frame.** Geometry is a pure function of project state, media timestamp and a persisted seed. No accumulated animation state — preview and export produce identical frames from the same compositor.
- **Real MP4, zero upload.** WebCodecs H.264 (+ AAC) encoded in the browser, mixed offline via Web Audio, written as MP4 or MOV by the vendored Mediabunny. PNG frames on demand.
- **Multitrack timeline.** Video, overlays, lyrics and audio on a versioned clip/track graph — trim, split, move, snap, per-clip transforms, embedded-audio mixing, gesture-level undo.
- **Local-first.** Snapshots and media blobs live in IndexedDB; portable `.brat.zip` archives via fflate; guest and authenticated libraries stay logically separate.
- **The shell is Windows 7.** Vendored 7.css, a searchable Start menu, a five-step guided tour on <kbd>F1</kbd> — and a control panel to retheme the whole desktop.
- **Offline PWA.** Precached shell. The app keeps working when the network doesn't.

## Stack

| Layer | Implementation |
| --- | --- |
| Runtime | Browser-native ECMAScript (ES2022+), HTML5, CSS3 |
| UI | Vanilla DOM; 7.css v0.21.0 (MIT, bundled locally); ARIA tabs |
| Rendering | Canvas 2D compositor; WebGL2 and vendored three.js for the 3D scenes; timestamp-driven evaluation |
| Media | Web Audio API, HTMLMediaElement, WebCodecs (`VideoEncoder`) |
| Export | MP4 and MOV via vendored Mediabunny; PNG frames |
| Persistence | IndexedDB (project snapshots, media blobs); `localStorage` (preferences, fallback) |
| Interchange | Versioned JSON snapshots; `.brat.zip` archives via vendored `fflate` |
| Auth (optional) | Supabase Auth: email/password, email OTP, Google OAuth, TikTok Login Kit |
| Edge (optional) | Supabase Edge Function (Deno/TypeScript) for the TikTok OAuth 2.0 flow, server-side token vault |
| Delivery | GitHub Pages; service worker / PWA |
| Tests | Node.js native test runner; Chrome DevTools Protocol browser suites |
| Build | **None.** No bundler, no framework, no Node server, no required `npm install` |

## Architecture

The browser owns all state and renders locally. Project snapshots reference media blobs stored in IndexedDB.

```mermaid
flowchart TD
    UI["UI / controller<br/>index.html · app.js · studio-dashboard.js · sound-hub-ui.js"]
    UI --> TL["Timeline & lyrics<br/>core · lyrics · lyrics-sources · lyrics-case · timing"]
    UI --> VIS["Visual motion<br/>kinetic · motion · editor-v5 · editor-templates"]
    UI --> MT["Multitrack graph<br/>multitrack · multitrack-ui"]
    TL --> CMP["Canvas 2D compositor"]
    UI --> S3D["3D scenes<br/>video-types · reactive · scene3d · stage/ · flat/"]
    S3D --> CMP
    VIS --> CMP
    MT --> CMP
    CMP --> EXP["Export<br/>export · export-plan · export-engine · export-preflight"]
    UI --> STO["Local storage<br/>local-workspace · IndexedDB"]
    UI --> SH["Sound Hub<br/>sound-hub · Web Crypto SHA-256"]
    STO --> PA["Portable archives<br/>project-assets · fflate"]
    UI -.optional.-> AUTH["Identity<br/>auth-client · Supabase Auth"]
    AUTH -.-> TT["TikTok link<br/>tiktok-link · Edge Function"]
```

Design properties:

- **Deterministic evaluation.** Geometry is a pure function of project state, media timestamp and a persisted seed. No accumulated animation state — preview and export produce the same frames.
- **Local-first.** Workspace JSON and media binaries are browser-resident. Having an account does not imply cloud synchronization.
- **Separated identities.** Guest and authenticated users have logically separate project libraries within one browser profile.
- **Resilient editing.** Debounced autosave, a recoverable temporary project, legacy JSON migrations, explicit error reporting.
- **Sound Hub.** Imported audio is deduplicated by SHA-256 in the shared media database. Favorites, recents and playlists are metadata scoped to the local owner. The editor changes only on explicit insertion.

## Rendering model

Six modes: **Brat**, **Music** (karaoke), **Cinematic**, **Kinetic Collage**, **Poster** and **3D scene**. The type gallery offers thirty-one ready-made looks built on them.

**3D scenes** hear the song: bass, voice, highs and beats come from an offline analysis, so preview and export see the same numbers at the same time. Without a song the scene follows the words. Some scenes are drawn by shaders, some by three.js with professional open-licence models and photographs, and the lettering ones are type drawn on a sheet. Details: [phase 19](docs/phase-19-video-types-and-steps.md) · [models and licences](assets/models/CREDITS.md).

**Cinematic** follows the full-screen lyrics of Apple Music: large lines on the left, a soft light running along each word, springs between lines, blur with distance, dots in the pauses and swelling held notes.

Kinetic Collage uses resolution-independent 2D word packing: variable font sizes, adjacency constraints and safe canvas margins. Each stanza gets its own stable, isolated canvas and two short ones in a row share it; stanzas are separated by blank LRC lines or `[Verse]` / `[Chorus]` headings. Words appear at their timestamps with no fade, scale or automatic palette swap — the whole stanza is auto-fitted rather than split after a fixed word count. Preview and export share the same compositor and cached geometry.

**Poster** shows one lyric line per card. Background and text colours swap on every line and each line gets one of four type treatments: *ghost* (outlined line, sung word filled), *duo* (pale condensed capitals with script on top), *stack* (serif words fading in one by one) and *punch* (capitals slamming in from a two-frame zoom). The intro star rises, grows and turns until it fills the frame. Timings were measured frame by frame on a reference clip; a 4:3 format preset matches it. Start a lyric line with `{ghost}`, `{duo}`, `{stack}` or `{punch}` to pick its look. A second poster style, *words*, builds each phrase word by word in a condensed sans. The first word flashes large. Rows slide with motion blur when a word joins them and snap when a new row starts, and a slow "camera" zoom restarts on every word. The background can cut and flicker on every word, or sit on a photo or video with outlined text. Music notes appear in pauses. The fonts are bundled OFL subsets (Inter Tight, Stint Ultra Condensed, Young Serif, Allura, Roboto Condensed) under `assets/fonts/poster/`, loaded only in this mode and awaited before export. Details: [phase 18](docs/phase-18-poster-mode.md).

**Timed syllable continuations:** In Brat typewriter/word/chunk animation, imported TTML or Enhanced LRC can split one word into several timed fragments. An incomplete fragment receives a temporary trailing hyphen, removed when the final segment starts. Original lyrics and timestamps stay untouched. See [timed syllable continuations](docs/syllable-continuations.md).

The *lowercase lyrics* tool (Timing) rewrites lyric text without touching LRC markers or imported word timing. Details: [docs/kinetic-stanzas-lowercase.md](docs/kinetic-stanzas-lowercase.md).

Canvas layout and source timestamps are independent of dashboard effects. Dashboard click sounds are synthesized with Web Audio and are **never mixed into exports**.

## Export pipeline

MP4 or MOV for videos, PNG for pictures. All client-side, nothing else comes out.

| File | Mechanism | Notes |
| --- | --- | --- |
| MP4, MOV | WebCodecs H.264 + AAC, mixed offline via Web Audio, written by the vendored [Mediabunny](https://mediabunny.dev) | Index at the front, steady frame rate, one piece: what TikTok and the other sites ask for |
| PNG | Canvas export | |

There is no `MediaRecorder` path. Browser recordings (WebM, or MP4 in fragments with an uneven frame rate) are refused by some sites, so a browser with no H.264 encoder gets a clear message instead of a file that cannot be used.

- `BratExportEngine.probe()` picks the H.264 level from size and frame rate, then tries High, Main and Baseline on the graphics card and on the processor. If an encoder fails at work, the export starts again with the next one.
- Browsers without an AAC encoder (Firefox, older Safari, Linux) load Mediabunny's own, only when a video with sound is exported.
- The bitrate ceiling is 4 Mbit/s for Full HD at 30 fps and grows more slowly than pixels and frames; flat scenes stay far below. The export step shows the largest size the file can have.
- Width and height are rounded to even values, minimum 16 px.

Phase 13 introduced `assets/js/export-plan.js` and `assets/js/export-engine.js`: all exports run on a shared absolute timeline, with engine-level support for multiple independently trimmed audio sources. Multitrack audio and video composition landed through phases 14–16 (see [Timeline & multitrack](#timeline--multitrack)) — all shipped as [one incremental PR](https://github.com/oakvx/bratAnimator/pull/20). Details: [phase 13 design and limits](docs/phase-13-export-engine.md).

> [!NOTE]
> Large exports can fail on mobile; preflight flags heavy settings (1440p+ at 60 fps).

`export-preflight.js` adds a non-blocking readiness checklist built from the real LRC parser and the current media and browser settings. It flags missing or malformed timestamps, absent encoding capability and heavy settings. It does **not** replace the exporter's final codec and CORS validation.

## The Windows 7 shell

Yes, the UI is a Windows 7 desktop. It's not a joke, and it's not a skin: it's the vendored **7.css** framework driving real windows, menus and controls.

**Aero workspace.** The dashboard is an Explorer-style window. Sound Hub is a two-column file manager: collection navigation, drop-to-import audio, keyboard/double-click preview, and a compact transport that appears only after a track is selected. The promotional home banner is gone; **Brat Animator** stays the visible product name.

**Personalization.** In **Start → Pannello di controllo → Personalizzazione di Windows 7** you can add original boot frames, wallpaper, Start button, icons and sounds. The browser saves the files locally and serves them offline. Guides: [theme files](docs/windows7-desktop-edition.md#file-del-tema) · [WAV table](assets/sounds/windows7/README.md).

**Guided onboarding.** A **five-step interactive tutorial** launches from **? Guida** (dashboard/home), the editor's **Help** button, or <kbd>F1</kbd>. It walks through the four steps of the real editor and offers undoable example words. Native Aero window controls and progress navigation throughout.

## Timeline & multitrack

**Inspector.** Ordered **Find → Lyrics → Timeline → Style → Canvas → Export → Project**, with related controls grouped and original element IDs preserved. Properties are contextual to the selected clip type, expert panels are collapsible, and mobile navigation uses the original Brat logo.

**The timeline.** Full-width, below the preview. Pointer-driven clip moves across compatible lanes, edge trimming, snapping to clip edges and playhead, track selection, mouse/touch, keyboard nudging, split-at-playhead, dropping local files, adjustable zoom and fit-to-project. Undo/redo records a complete clip gesture as **one** history step. Clipping and ruler rendering are culled to visible time ranges — long projects stay smooth.

**Tracks (phase 14).** A versioned clip/track graph (`assets/js/multitrack.js` + `multitrack-ui.js`): trim, split, move, duplicate, ordering, mute/visibility, locking, stable asset references. The graph is included in IndexedDB saves, project JSON and `.brat.zip` archives, with project format **v5** retained for backward compatibility. Foundation: [phase 14 docs](docs/phase-14-multitrack-core.md).

**Video composer (phase 15).** Local video/image/text clips render in the preview and in PNG/MP4/MOV exports — including video-only projects with no LRC at all. The Tracks panel imports multiple local videos and images and controls per-clip X/Y, size, rotation, fit and opacity. Track order defines the visual stack around the legacy lyrics layer. Details: [phase 15 docs](docs/phase-15-video-composer.md).

**Audio mixer (phase 16).** Decodable soundtracks from imported video clips are mixed with independent music and SFX tracks in the preview and in exported MP4/MOV. Embedded video elements stay muted to prevent duplicate sound. Volume, per-track mute, fades and playback speed live in Tracks. Codec support depends on the browser. Details: [phase 16 docs](docs/phase-16-audio-mixer.md).

[Playwright layout and interaction tests](tests/editor-layout-playwright.mjs) cover desktop and mobile editor panels, clip dragging, history, zoom, the localized English/Italian landing pages and 180-clip virtualization. Browser-specific manual QA remains appropriate before production publishing.

## Storage & project format

| Store | Name | Content |
| --- | --- | --- |
| IndexedDB | `bratAnimator.workspace.v1` (object store `projects`) | Project snapshots |
| IndexedDB | `bratAnimator.media.v1` | Media blobs, referenced by asset ID |
| IndexedDB | `bratAnimator.soundhub.v1` | Track and collection metadata (file data stays in the media DB) |

- Project ID and owner ID define the logical workspace boundary.
- Target capacity per browser profile: **20 permanent projects + 1 recoverable temporary project**, enforced by IndexedDB transactions and the browser quota.
- `.brat.zip` contains project metadata plus the available local assets. Plain JSON is metadata only — it is **not** a complete multimedia backup.
- Cloud synchronization is intentionally absent.

> [!WARNING]
> **Browser storage is not a backup.** IndexedDB data can be evicted, and cleared
> site data cannot be prevented. Export a `.brat.zip` regularly, particularly before
> browser cleanup, reinstalling or moving devices. Plain JSON does **not** contain
> the referenced audio, video, images and fonts. Keep at least one ZIP copy outside
> the browser profile; browser-held data is not encrypted by the app.

## Input formats

- **Lyrics:** LRC, enhanced LRC, TTML, SRT, WebVTT, Lyricsfile YAML/JSON. Timing can be imported, estimated or adjusted manually.
- **Media:** local audio, images, video backgrounds and custom font files supported by the browser. Remote media are subject to CORS, availability and licensing.

## PWA & offline behavior

`sw.js` precaches the application shell under a versioned cache name (`CACHE_NAME`); only older **`brat-animator-`** caches are deleted on `activate`, never caches belonging to other applications on the same origin.

| Request | Strategy |
| --- | --- |
| Navigations; `supabase-config.js`; `tiktok-config.js` | Network first, cache fallback, `index.html` as offline fallback |
| Other same-origin `GET` | Cache first, network fill |
| Cross-origin or non-`GET` | Not intercepted |

Bump `CACHE_NAME` and the precache list whenever shipped assets change. [`tests/deployment-integrity.test.js`](tests/deployment-integrity.test.js) checks precache integrity.

## UI shell field notes

- 7.css ships **unmodified** (`vendor/7css/7.scoped.css`, v0.21.0, MIT). The only dashboard-specific stylesheet is `assets/css/studio-win7.css`, which owns layout and does not repaint native 7.css controls. No runtime CDN anywhere.
- **Dialog quirk, documented for posterity:** the `dialog` role sits on the overlay, not the inner `.window` — 7.css hides `.window[role=dialog]` unless it's activated via `:target`, which is incompatible with event-driven dialogs.
- The taskbar Start orb opens a searchable launcher (`win7-start-menu.js`): local labels and aliases only. No network requests. No project data access.
- Keyboard shortcuts are scoped to the active editor; <kbd>Ctrl/Cmd</kbd>+<kbd>K</kbd> works even while editing text.

## Optional backend

The editor is fully usable as a guest. Everything below is opt-in.

- **Supabase Auth.** Set the project URL and the *public* publishable key in `assets/js/supabase-config.js`, then enable providers and redirect allowlists in Supabase. Google OAuth needs provider-side setup; email OTP needs a mail transport.
- **BRATCODE.** Short-lived, origin-bound share links that prefill the import field and require an explicit import action. They exchange project structure only — no media, no credentials — and are not a sync mechanism. Requires the provided database RPCs/migrations and gateway rate limiting.
- **TikTok Login Kit.** An Edge Function with a private identity mapping, single-use OAuth state and a browser-bound login proof. Unlinking removes the server-side tokens even when provider revocation fails. Requires an approved TikTok Developer App, credentials and a deployed function. Music favorites and publishing are out of scope.

> [!CAUTION]
> Never put a `service_role` key or an OAuth client secret in browser code. And
> don't claim live external auth or TikTok linking anywhere until provider-side
> end-to-end tests actually pass.

Setup: [supabase/README.md](supabase/README.md) · [docs/supabase-tiktok-setup.md](docs/supabase-tiktok-setup.md)

## Naming & SEO

Primary search focus: **Free Brat Video Editor Online** (English) and **Editor Video Brat Gratis Online** (Italian) — with substantive localized pages, reciprocal `hreflang`, and structured `WebApplication` data. The "Free" marketing lives in metadata only: it is intentionally absent from the visible app and localized guide headings. SEO rules: each indexed page has exactly one descriptive `<h1>` (the home keeps a visually-hidden crawlable intro, while the dashboard heading is an `<h2>`), titles stay under 60 characters and never say "free", and descriptions are 100–170 characters (CJK: 45+). Localized pages carry a visible FAQ mirrored by `FAQPage` JSON-LD. They are written by `node scripts/build_landing.mjs`: change the texts there, not in the HTML (`tests/landing.test.js` compares the two). Their first screen is a lyric video drawn by the editor's own engine with the words the visitor types; the button opens the editor with those words and that type through a `#new=<type>&words=<lines>` link, which always starts a new project. `sitemap.xml` `lastmod` should be bumped whenever indexed pages change. These rules are enforced by `tests/seo-metadata.test.js`. Free usage does not override the publication/redistribution restrictions in the [terms](terms.html).

## Development & testing

Requirements: a modern browser; Node.js 22.13+ for tests.

Serve the repository root over HTTP and open `index.html`. **Never** use `file://`: storage, service workers and media APIs need a valid origin.

```sh
node --test                       # unit tests
node --check assets/js/app.js     # syntax checks (repeat per module)
node bench/performance.mjs         # optional JS hot-path microbenchmarks

# Chrome DevTools Protocol suites
CHROME_PATH=/usr/bin/google-chrome node tests/studio-dashboard-browser.mjs
CHROME_PATH=/usr/bin/google-chrome node tests/editor-v5-browser.mjs
CHROME_PATH=/usr/bin/google-chrome node tests/export-format-browser.mjs

# 3D scenes: draw, move, hear the music, repeat exactly (needs playwright-core)
CHROME_PATH=/usr/bin/google-chrome node tests/scene3d-playwright.mjs            # all, or: … campfire pond
```

CI requires all nine Chrome suites, the layout and 3D scene checks, Node unit and syntax checks, TypeScript validation and Deno checks of the Edge Function. Real IndexedDB assertions live in the browser suites. **The custom Pages workflow runs after successful verification on main**, and skips superseded commits. GitHub Pages must use **Settings → Pages → Build and deployment → GitHub Actions** as its source; branch-based Pages publishing, if still enabled, is an independent deploy path that the workflow cannot gate. `workflow_dispatch` is a deliberate maintainer override. A green pipeline does not replace manual Safari iOS / Firefox media tests or real provider OAuth tests.

## Repository layout

```text
assets/js/            editor, media, timeline, storage, auth, UI modules
assets/js/stage/      three.js scenes with models, loaded when first used
assets/js/flat/       types made of lettering alone, loaded when first used
assets/models/        3D models and lights, with their credits
assets/types/         moving previews of the type gallery
assets/home/          large films at the top of the home page
assets/landing/       pictures of the editor for the language pages
en/ it/ ru/ zh/       language pages, written by scripts/build_landing.mjs
assets/css/           editor CSS; isolated Win7 dashboard layout (studio-win7.css)
vendor/               bundled third-party JS (Mediabunny, fflate, js-yaml) and 7.css
supabase/             migrations and Edge Function
tests/                Node unit tests and browser automation
docs/                 design notes and rollout plans
index.html            application entry point
sw.js                 service worker
.github/workflows/    CI and static deployment
```

## Constraints

- Browser storage retention, device memory and codec support bound what a project can do. Large exports can fail on mobile. The finished MP4 or MOV is held in memory until it is saved.
- Browser-held data is not encrypted by the app and is not an archive.
- Server-side authentication and sharing must enforce authorization, expiry, rate limits and payload limits independently of the UI.
- Importers are responsible for the rights to the media they import or publish.

## Documentation

| Topic | File |
| --- | --- |
| Local foundation | [phase-1-local-foundation.md](docs/phase-1-local-foundation.md) |
| Creator studio | [phase-2-creator-studio.md](docs/phase-2-creator-studio.md) |
| Library, BRATCODE, Aero | [phase-3-library-bratcode-aero.md](docs/phase-3-library-bratcode-aero.md) |
| Sound Hub, classic desktop | [phase-4-sound-hub-classic-desktop.md](docs/phase-4-sound-hub-classic-desktop.md) |
| Windows 7 UI, TikTok link | [phase-5-windows7-tiktok-link.md](docs/phase-5-windows7-tiktok-link.md) |
| Start menu | [phase-6-win7-start-menu.md](docs/phase-6-win7-start-menu.md) |
| Export preflight | [phase-7-export-preflight.md](docs/phase-7-export-preflight.md) |
| Hardening, auth, templates | [phases-8-to-12-rollout.md](docs/phases-8-to-12-rollout.md) |
| Kinetic stanzas, lowercase | [kinetic-stanzas-lowercase.md](docs/kinetic-stanzas-lowercase.md) |
| Export engine v2 (phase 13) | [phase-13-export-engine.md](docs/phase-13-export-engine.md) |
| Multitrack core (phase 14) | [phase-14-multitrack-core.md](docs/phase-14-multitrack-core.md) |
| Video Composer (phase 15) | [docs/phase-15-video-composer.md](docs/phase-15-video-composer.md) |
| Multitrack Audio Mixer (phase 16) | [docs/phase-16-audio-mixer.md](docs/phase-16-audio-mixer.md) |
| Editor layout audit (phase 17) | [phase-17-editor-layout-audit.md](docs/phase-17-editor-layout-audit.md) |
| Professional Timeline (phase 17) | [phase-17-professional-timeline.md](docs/phase-17-professional-timeline.md) |
| Poster mode (phase 18) | [phase-18-poster-mode.md](docs/phase-18-poster-mode.md) |
| Video types, 3D scenes, four steps (phase 19) | [phase-19-video-types-and-steps.md](docs/phase-19-video-types-and-steps.md) |
| Supabase and TikTok | [supabase-tiktok-setup.md](docs/supabase-tiktok-setup.md) |

## License

**Use it however you like, for paid work too. Just credit the project.** No need to ask.

Brat Animator © 2026 oakvx is licensed under [Creative Commons Attribution 4.0](./LICENSE). Wherever you reuse, change or host it, add:

> [Brat Animator](https://oakvx.github.io/bratAnimator/) by oakvx, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

and say if you changed it. For a video made with it, “Made with Brat Animator” in the description is enough.

Third-party parts are not covered and keep their own licenses: libraries in `vendor/` and `assets/vendor/`, the fonts (license files beside them), and the 3D models, textures and photographs listed in [assets/models/CREDITS.md](assets/models/CREDITS.md). Lyrics, songs and media you load belong to their owners.

---

<div align="center">

**the render farm is a browser tab.**

</div>
