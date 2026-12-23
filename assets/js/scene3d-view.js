/* Connects the 3D scenes to a project: keeps the audio analysis up to date,
 * loads the scene fonts, copies the WebGL picture onto the 2D canvas used by
 * preview and export, and lowers the preview resolution on slow machines.
 */
(function (root, factory) {
    "use strict";
    const api = factory(root);
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratSceneView = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (root) {
    "use strict";
    const load = (name, file) => root[name] || (typeof require === "function" ? require(file) : null);
    const Scene3D = load("BratScene3D", "./scene3d.js");
    const Reactive = load("BratReactive", "./reactive.js");

    // ---- demo: what a scene shows before there are lyrics or music --------
    const DEMO_LENGTH = 7.4;
    const demoLine = (words, start, step) => {
        const timedWords = words.map((text, index) => ({ text, start: start + index * step, end: start + (index + 1) * step }));
        const end = timedWords[timedWords.length - 1].end;
        return { text: words.join(" "), timedWords, displayStart: start, vocalEnd: end, displayEnd: end + 0.3 };
    };
    const DEMO_WORDS = Object.freeze({
        en: [["your", "words"], ["in", "time", "with", "music"], ["become", "a", "video"]],
        it: [["le", "tue", "parole"], ["a", "tempo", "di", "musica"], ["diventano", "un", "video"]],
        ru: [["твои", "слова"], ["в", "ритме", "музыки"], ["станут", "видео"]],
        zh: [["你的", "歌词"], ["跟着", "音乐"], ["变成", "视频"]]
    });
    const demos = new Map();
    function demoTimeline(language) {
        const key = Object.keys(DEMO_WORDS).find(code => String(language || "").toLowerCase().startsWith(code)) || "en";
        if (!demos.has(key)) demos.set(key, Object.freeze(DEMO_WORDS[key].map((words, i) => ({ ...demoLine(words, 0.3 + i * 2.35, 1.75 / words.length), displayEnd: 0.3 + (i + 1) * 2.35 }))));
        return demos.get(key);
    }
    const DEMO_TIMELINE = demoTimeline("en");
    // A 128 bpm club loop described by formulas, on the same scale as Reactive.
    function demoSignal(time, amount = 1) {
        const beat = 60 / 128, phase = (time % beat) / beat, off = ((time + beat / 2) % beat) / beat;
        const scale = Math.max(0, Math.min(2, amount));
        const clamp = value => Math.max(0, Math.min(1, value * scale));
        const kick = Math.exp(-phase * 3.4);
        const bands = Float32Array.from({ length: Reactive.BANDS }, (_, i) =>
            clamp((0.32 + 0.34 * Math.sin(time * (1.3 + i * 0.37) + i * 1.7)) * (1 - i * 0.012) + (i < 6 ? 0.55 * kick : 0.25 * Math.exp(-off * 5))));
        return { bass: clamp(0.2 + 0.7 * kick), mid: clamp(0.4 + 0.2 * Math.sin(time * 2)), high: clamp(0.2 + 0.4 * Math.exp(-off * 5)),
            level: clamp(0.58 + 0.12 * Math.sin(time)), hit: clamp(Math.exp(-phase * 6.5)), word: 0, flow: time * 1.35, bands };
    }

    const SIZES = [720, 540, 400, 300];         // preview short side, in pixels
    const RETRY = 15000;                        // ms before asking again for a scene that failed to load
    const SLOW_FRAME = 40;                      // ms between frames that count as slow

    /* sources(): values that change when the project's audio changes.
     * loadClips(): resolves to the audible clips, as used by the exporter.
     * onReady(): something that affects the picture has finished loading. */
    function createController({ document, sources, loadClips, onReady = () => {}, now = () => root.performance.now(), delay = 250, renderer: given } = {}) {
        let renderer = given;
        let fonts = null;
        let watched = null, pending = Promise.resolve(), job = 0, abort = null, track = null;
        let level = 0, slow = 0, lastDraw = 0;

        function getRenderer() {
            if (renderer === undefined) {
                try { renderer = Scene3D.createRenderer({ document }); }
                catch (error) { console.warn("3D graphics unavailable", error); renderer = null; }
            }
            return renderer;
        }

        function loadFonts() {
            if (fonts) return fonts;
            if (typeof root.FontFace === "undefined" || !document?.fonts) return Promise.resolve(false);
            fonts = Promise.all(Scene3D.FONT_FILES.map(file => {
                const face = new root.FontFace(file.family, "url(" + new URL(file.url, document.baseURI).href + ")", file.descriptors);
                document.fonts.add(face);
                return face.load();
            })).then(() => { renderer?.clearText(); onReady(); return true; }).catch(error => {
                console.warn("Scene fonts unavailable, using fallbacks", error);
                fonts = null;
                return false;
            });
            return fonts;
        }

        // Scenes with 3D models arrive the first time they are used.
        const failed = new Map();
        function loadScene(name, retry = false) {
            const target = getRenderer();
            if (!target || !target.prepare || target.isReady(name)) return Promise.resolve(Boolean(target));
            if (!retry && now() - (failed.get(name) ?? -Infinity) < RETRY) return Promise.resolve(false);
            failed.delete(name);
            return target.prepare(name).then(done => {
                if (!done && !target.lost) failed.set(name, now());
                return done;
            });
        }
        const waiting = new Set();
        // Shown for the moment it takes: the project colours and the current words.
        function drawHolding(ctx, width, height, time, options, cues, transparent) {
            const cue = cues[Scene3D.cueAt(cues, time)];
            ctx.save();
            ctx.globalAlpha = 1; ctx.filter = "none";
            if (!transparent) { ctx.fillStyle = options.bg; ctx.fillRect(0, 0, width, height); }
            const text = (cue ? cue.words.filter(word => word.start <= time).map(word => word.text).join(" ") : "") || "•••";
            ctx.fillStyle = options.ink; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            const size = Math.min(width, height) * 0.1;
            ctx.font = "700 " + size + "px Arial, sans-serif";
            ctx.fillText(text, width / 2, height / 2, width * 0.9);
            ctx.restore();
        }

        // Re-analyse only when the audio really changed. Dragging a clip
        // produces many changes in a row, so wait for a short pause.
        function watch(wait = delay) {
            const current = sources();
            if (watched && watched.length === current.length && current.every((value, index) => Object.is(value, watched[index]))) return pending;
            watched = current;
            abort?.abort();
            abort = new AbortController();
            const id = ++job, { signal } = abort;
            pending = (async () => {
                if (wait) await new Promise(resolve => setTimeout(resolve, wait));
                if (id !== job) return;
                let next = null;
                try {
                    const clips = await loadClips();
                    if (id !== job) return;
                    next = await Reactive.analyzeClipsAsync(clips, { signal });
                } catch (error) {
                    if (id === job) console.warn("Audio analysis unavailable, the scene follows the words", error);
                }
                if (id !== job) return;
                track = next;
                onReady();
            })();
            return pending;
        }

        // Resolves when fonts and the analysis of the current audio are in.
        async function ready(style) {
            await loadFonts();
            const scene = await loadScene(Scene3D.normalize(style).scene, true);
            let seen;
            do { seen = watch(0); await seen; } while (seen !== watch(0));
            return Boolean(scene && getRenderer()) && !getRenderer().lost;
        }

        function pace() {
            const time = now(), gap = time - lastDraw;
            lastDraw = time;
            if (gap <= 0 || gap > 400) return;      // paused or scrubbing
            slow = gap > SLOW_FRAME ? slow + 1 : Math.max(0, slow - 1);
            if (slow >= 10 && level < SIZES.length - 1) { level++; slow = 0; }
        }

        function draw(ctx, width, height, time, { style, timeline, transparent = false, preview = false, demo = false, demoTrack = null } = {}) {
            loadFonts();
            if (!demo) watch();
            const target = getRenderer();
            if (!target) return false;
            if (preview) pace();
            const options = Scene3D.normalize(style);
            const cues = Scene3D.buildCues(timeline, options.words);
            if (target.isReady && !target.isReady(options.scene) && !target.lost) {
                if (waiting.has(options.scene) || now() - (failed.get(options.scene) ?? -Infinity) >= RETRY) {
                    if (!waiting.has(options.scene)) {
                        waiting.add(options.scene);
                        loadScene(options.scene).then(() => { waiting.delete(options.scene); onReady(); });
                    }
                    drawHolding(ctx, width, height, time, options, cues, transparent);
                    return true;
                }
                return false;
            }
            const signal = demo && !demoTrack ? demoSignal(time, options.react) : demo ? Reactive.combine(demoTrack, cues, time, options.react) : Reactive.combine(track, cues, time, options.react);
            const scale = preview ? Math.min(1, SIZES[level] / Math.min(width, height)) : 1;
            const picture = target.render({ width: width * scale, height: height * scale, time, cues, signal, options, transparent });
            if (!picture) return false;
            ctx.save();
            ctx.globalAlpha = 1;
            ctx.filter = "none";
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(picture, 0, 0, width, height);
            ctx.restore();
            return true;
        }

        return Object.freeze({
            draw, ready, watch,
            clearText: () => renderer?.clearText(),
            get supported() { return Boolean(getRenderer()); },
            get reactive() { return Boolean(track); },
            get previewSize() { return SIZES[level]; }
        });
    }

    return Object.freeze({ DEMO_LENGTH, DEMO_TIMELINE, demoTimeline, demoSignal, createController });
});
