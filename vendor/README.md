# Vendor files

`vendor/js-yaml.min.js` is the pinned UMD build of `js-yaml@4.1.1`, used for
Lyricsfile 1.0 imports and LRCLIB/lrc.red word timing. It is loaded locally and
cached for offline use. Imports use the safe CORE schema (no custom tags),
reject duplicate keys and limit document size and nesting. The MIT license is
included in `vendor/js-yaml.LICENSE.txt`. Source and published build:
https://github.com/nodeca/js-yaml/tree/4.1.1/dist.

`vendor/mediabunny.min.js` is the pinned script build of `mediabunny@1.66.8`
(`dist/bundles/mediabunny.min.cjs`, unchanged). It writes the exported MP4 and MOV
files and is loaded at the first export. License: MPL-2.0, in
`vendor/mediabunny.LICENSE.txt`. Source: https://github.com/Vanilagy/mediabunny.

`vendor/mediabunny-aac-encoder.min.js` is the pinned script build of
`@mediabunny/aac-encoder@1.66.8`, unchanged. It is loaded only when a video with sound
is exported in a browser that has no AAC encoder. License: MPL-2.0 (same text). It
contains a WebAssembly build of FFmpeg's AAC encoder, LGPL-2.1-or-later, in
`vendor/ffmpeg.LGPLv2.1.txt`. Sources and build steps are in the Mediabunny repository
and at https://ffmpeg.org.

`vendor/fflate.min.js` is the pinned UMD build of `fflate@0.8.2`, used for complete
`.brat.zip` projects. It works with classic scripts, including a direct `file://`
launch, without a build step or CDN request. Media and fonts use ZIP STORE to avoid
recompressing already compressed content. The upstream license is included in
`vendor/fflate.LICENSE.txt` (MIT). Source: https://github.com/101arrowz/fflate,
published artifact: https://unpkg.com/fflate@0.8.2/umd/index.js.
