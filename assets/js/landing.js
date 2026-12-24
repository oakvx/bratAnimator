/* The language pages (it/, en/, ru/, zh/). The first screen is a lyric video of
 * the words the visitor types, drawn by the engine of the editor; the bars around
 * it, like the bars of a film, take the colours of the type being shown.
 *
 * Until somebody touches it, each line of the opening sentence is sung by the
 * next type. "Brat classic" is ordinary text: it is also what one sees before the
 * scripts arrive, and where there is no WebGL.
 */
(function (root, factory) {
    "use strict";
    const api = factory(root);
    if (typeof module === "object" && module.exports) module.exports = api;
    root.BratLanding = api;
    if (root.document) api.mount(root.document);
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
    "use strict";
    // ground is the colour of the picture; bar and ink are the page around it. key is
    // the colour of the button, where the ground would melt into the one before.
    const LOOKS = Object.freeze([
        { id: "brat", face: "narrow", ground: "#8ace00", text: "#000000", bar: "#000000", ink: "#8ace00" },
        { id: "chrome", face: "wide", ground: "#8ace00", text: "#000000", bar: "#dfe5e8", ink: "#0a0a0a", key: "#dfe5e8" },
        { id: "stretch", face: "block", ground: "#ff4b1f", text: "#160500", bar: "#160500", ink: "#fff3df" },
        { id: "pen", face: "brush", ground: "#f6f1e6", text: "#1d2430", bar: "#1d2430", ink: "#f6f1e6" },
        { id: "gravity", face: "block", ground: "#f2c4d6", text: "#1d1730", bar: "#1d1730", ink: "#f2c4d6" },
        { id: "cutout", face: "marker", ground: "#e8c11c", text: "#1b1b1b", bar: "#b3121a", ink: "#ffffff" },
        { id: "dots", face: "block", ground: "#f4efe4", text: "#1337c9", bar: "#1337c9", ink: "#f4efe4" },
        { id: "groovy", face: "groovy", ground: "#e8892b", text: "#2a0a04", bar: "#8f2413", ink: "#fff1d0" },
        { id: "echo", face: "block", ground: "#0f0f10", text: "#d8ff2e", bar: "#d8ff2e", ink: "#0f0f10" }
    ].map(Object.freeze));

    const SIGNS = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
    const long = text => [...text].reduce((sum, letter) => sum + (SIGNS.test(letter) ? 2.2 : 1), 0);
    /* A sentence cut into lines short enough to fill the picture: as few as they
     * can be, of similar length, and not hanging on an "a" or a "the". */
    const WIDEST = 19, MOST_WORDS = 4;
    function linesOf(text) {
        const words = String(text || "").trim().split(/\s+/).filter(Boolean).flatMap(word =>
            SIGNS.test(word) && [...word].length > 3 && typeof Intl.Segmenter === "function"
                ? [...new Intl.Segmenter("zh", { granularity: "word" }).segment(word)].map(part => part.segment) : [word]);
        const best = [{ cost: 0, from: 0 }];
        for (let end = 1; end <= words.length; end++) {
            best[end] = { cost: Infinity, from: end - 1 };
            for (let from = end - 1; from >= Math.max(0, end - MOST_WORDS); from--) {
                const wide = long(words.slice(from, end).join(" "));
                if (wide > WIDEST && from < end - 1) break;
                const hanging = end < words.length && long(words[end - 1]) <= 3 ? 60 : 0;
                const cost = best[from].cost + 100 + Math.max(0, WIDEST - wide) ** 2 + hanging;
                if (cost < best[end].cost) best[end] = { cost, from };
            }
        }
        const lines = [];
        for (let end = words.length; end > 0; end = best[end].from) lines.unshift(words.slice(best[end].from, end).join(" "));
        return lines.slice(0, 8);
    }
    // One or two lines come round again, so that a short sentence is not over at once.
    const filled = lines => lines.length === 1 ? [...lines, ...lines, ...lines, ...lines] : lines.length === 2 ? [...lines, ...lines] : lines;

    function mount(document) {
        const page = document.getElementById("landing");
        if (!page) return null;
        const $ = selector => page.querySelector(selector), language = document.documentElement.lang.slice(0, 2);
        const still = root.matchMedia?.("(prefers-reduced-motion: reduce)"), saving = Boolean(root.navigator?.connection?.saveData);
        wall(page, document, () => !still?.matches && !saving);

        const Song = root.BratDemoSong, Types = root.BratVideoTypes, Link = root.BratStartLink;
        const stage = $(".stage"), canvas = $(".stage canvas"), type = $(".stage-type p"), form = $(".deck form"), field = $(".deck input[type=text]");
        const listen = $(".deck-listen"), hold = $(".deck-hold"), keys = [...page.querySelectorAll(".keys button")], pen = canvas.getContext("2d");
        const opening = page.dataset.lines.split("|"), home = new URL("../../", script).href;
        page.classList.add("is-live");

        let place = 0, auto = true, inView = true, running = !still?.matches && !saving, elapsed = 0, last = 0, frame = 0, shown = "";
        const heard = new Map(), prepared = new Set(["brat"]);
        const look = () => LOOKS[place];
        const written = () => linesOf(field.value);
        // While the types take turns they all keep the pace of the first; a chosen one has its own tune.
        const song = () => { const own = written(); return Song.demo(auto ? LOOKS[0].id : look().id, language, filled(own.length ? own : opening).join("\n")); };

        const player = Song.createPlayer({
            environment: root,
            onChange() { page.classList.toggle("is-heard", player.sounding); say(); wake(); },
            // The scenes hear the sample tune even when nobody else does.
            onSong(tune, { left, right, rate, duration }) {
                const buffer = { length: left.length, duration, sampleRate: rate, numberOfChannels: 2, getChannelData: side => side ? right : left };
                root.BratReactive.analyzeClipsAsync([{ buffer }]).then(track => { if (track) heard.set(tune, track); }).catch(() => {});
            }
        });
        // The engine looks for its files from the address of the document: here that is the folder above.
        const view = root.BratSceneView.createController({
            document: { baseURI: home, fonts: document.fonts, createElement: name => document.createElement(name) },
            sources: () => [], loadClips: async () => [], onReady: () => wake()
        });
        function prepare(id) {
            if (prepared.has(id)) return;
            view.ready(Types.get(id).style).then(done => { if (done) prepared.add(id); }).catch(() => {});
        }

        function dress() {
            const now = look(), style = document.documentElement.style;
            for (const key of ["ground", "text", "bar", "ink"]) style.setProperty("--" + key, now[key]);
            document.querySelector('meta[name="theme-color"]')?.setAttribute("content", now.bar);
            keys.forEach((key, index) => key.setAttribute("aria-pressed", String(index === place)));
            const strip = keys[place].parentElement;
            if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: keys[place].offsetLeft - (strip.clientWidth - keys[place].offsetWidth) / 2, behavior: running ? "smooth" : "auto" });
            shown = "";
            prepare(now.id);
            if (auto) prepare(LOOKS[(place + 1) % LOOKS.length].id);
        }
        function choose(index) {
            auto = false; place = index; elapsed = 0;
            dress(); say();
            if (player.tune && player.tune !== song().tune) player.play(song().tune);
            wake();
        }

        /* ---- Brat classic: plain text, as large as the picture allows ---- */
        function setLine(words) {
            type.replaceChildren(...words.flatMap((word, index) => {
                const part = document.createElement("span");
                part.textContent = word.text;
                return index ? [" ", part] : [part];
            }));
            const width = stage.clientWidth * 0.94, height = stage.clientHeight * 0.88;
            let low = 20, high = Math.max(60, height);
            for (let turn = 0; turn < 9; turn++) {
                const size = (low + high) / 2;
                type.style.fontSize = size + "px";
                if (type.scrollWidth <= width && type.scrollHeight <= height) low = size; else high = size;
            }
            type.style.fontSize = low + "px";
        }
        function drawType(time, timeline) {
            const index = Math.max(0, timeline.findLastIndex(line => line.displayStart <= time)), line = timeline[index];
            const words = line.timedWords?.length ? line.timedWords : [{ text: line.text, start: line.displayStart }], key = place + "/" + index + "/" + line.text;
            if (key !== shown) { shown = key; setLine(words); }
            [...type.children].forEach((part, at) => part.classList.toggle("is-sung", words[at].start <= time + 0.02));
        }

        function draw(time, { timeline, tune }) {
            const id = look().id, flat = id === "brat" || !view.supported ||
                !view.draw(pen, canvas.width, canvas.height, time, { style: Types.get(id).style, timeline, demo: true, demoTrack: heard.get(tune), preview: true });
            stage.classList.toggle("is-flat", flat);
            if (flat) drawType(time, timeline);
        }
        const moving = () => inView && !document.hidden && (running || player.sounding);
        function tick(now) {
            frame = 0;
            const step = Math.min(0.1, (now - last) / 1000 || 0), going = moving();
            last = now;
            if (going) elapsed += step;
            let demo = song();
            if (auto && going) {
                // Every line goes to the next type, as long as that one has arrived.
                const line = demo.length / opening.length, turn = Math.floor(elapsed / line), next = (place + 1) % LOOKS.length;
                if (turn !== Math.floor((elapsed - step) / line)) { if (prepared.has(LOOKS[next].id)) { place = next; dress(); demo = song(); } else prepare(LOOKS[next].id); }
            }
            const time = player.sounding ? player.time() % demo.length : running || elapsed ? elapsed % demo.length : demo.still;
            draw(time, demo);
            if (going) frame = root.requestAnimationFrame(tick);
        }
        function wake() { if (!frame) { last = root.performance.now(); frame = root.requestAnimationFrame(tick); } }

        /* ---- what can be pressed ---- */
        function say() {
            const on = running || player.sounding;
            listen.setAttribute("aria-pressed", String(Boolean(player.tune)));
            listen.lastElementChild.textContent = player.tune ? listen.dataset.stop : listen.dataset.play;
            hold.setAttribute("aria-label", on ? hold.dataset.hold : hold.dataset.go);
            hold.title = hold.getAttribute("aria-label");
            hold.dataset.state = on ? "on" : "off";
        }
        keys.forEach((key, index) => key.addEventListener("click", () => choose(index)));
        let typing = 0;
        field.addEventListener("input", () => { root.clearTimeout(typing); typing = root.setTimeout(() => choose(place), 260); });
        form.addEventListener("submit", event => {
            event.preventDefault();
            player.stop();
            root.location.href = form.action + "?lang=" + language + Link.make(look().id, written().join("\n"));
        });
        listen.addEventListener("click", () => {
            if (player.tune) { player.stop(); return; }
            auto = false; elapsed = 0; player.play(song().tune);
        });
        hold.addEventListener("click", () => {
            running = !(running || player.sounding);
            if (!running) player.stop();
            say(); wake();
        });

        function measure() {
            const box = stage.getBoundingClientRect(), dense = Math.min(root.devicePixelRatio || 1, 2, 1920 / Math.max(1, box.width));
            canvas.width = Math.max(2, Math.round(box.width * dense)); canvas.height = Math.max(2, Math.round(box.height * dense));
            shown = ""; wake();
        }
        new root.ResizeObserver(measure).observe(stage);
        new root.IntersectionObserver(entries => {
            inView = entries[entries.length - 1].isIntersecting;
            if (!inView) player.stop();
            wake();
        }, { threshold: 0.15 }).observe(stage);
        document.addEventListener("visibilitychange", () => { if (document.hidden) player.stop(); else wake(); });
        still?.addEventListener?.("change", () => { running = !still.matches; say(); wake(); });
        document.fonts?.ready.then(() => { shown = ""; wake(); });
        dress(); say(); measure();
        // The sample tune is composed once the page has settled: from then on the scenes move with it.
        root.setTimeout(() => { if (running) player.prepare(song().tune).catch(() => {}); }, 2500);
        return Object.freeze({ choose: id => choose(LOOKS.findIndex(one => one.id === id)), get type() { return look().id; } });
    }

    /* The wall of types: a few of the loops in sight play, in turn, and always
     * the one under the pointer. A loop is fetched only when it is about to play. */
    function wall(page, document, allowed) {
        const tiles = [...page.querySelectorAll(".tile[data-type]")], seen = new Set();
        let pointed = null, turn = 0;
        function film(tile) {
            let video = tile.querySelector("video");
            if (!video) {
                video = document.createElement("video");
                Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "none", tabIndex: -1, src: tile.querySelector("img").src.replace(/\.webp$/, ".mp4") });
                video.setAttribute("aria-hidden", "true");
                video.addEventListener("playing", () => { if (tile.dataset.on) video.classList.add("is-on"); });
                tile.querySelector(".tile-picture").append(video);
            }
            return video;
        }
        function set(tile, on) {
            if (Boolean(tile.dataset.on) === on) return;
            if (on) { tile.dataset.on = "yes"; film(tile).play()?.catch?.(() => {}); }
            else { delete tile.dataset.on; const video = film(tile); video.classList.remove("is-on"); video.pause(); }
        }
        function share() {
            const near = tiles.filter(tile => seen.has(tile)), many = allowed() && !document.hidden ? Math.min(6, Math.ceil(near.length / 3)) : 0;
            // Steps of five through the wall never light two neighbours in a row.
            const chosen = new Set(Array.from({ length: many }, (_, index) => near[(turn + index * 5) % near.length]));
            if (pointed) chosen.add(pointed);
            tiles.forEach(tile => set(tile, chosen.has(tile)));
        }
        const watcher = new root.IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) if (isIntersecting) seen.add(target); else seen.delete(target);
            share();
        }, { threshold: 0.6 });
        for (const tile of tiles) {
            watcher.observe(tile);
            for (const event of ["pointerenter", "focus"]) tile.addEventListener(event, () => { pointed = tile; share(); });
            for (const event of ["pointerleave", "blur"]) tile.addEventListener(event, () => { pointed = null; share(); });
        }
        root.setInterval(() => { if (seen.size && !document.hidden) { turn += 3; share(); } }, 4200);
        document.addEventListener("visibilitychange", share);
    }

    const script = root.document?.currentScript?.src;
    return Object.freeze({ LOOKS, linesOf, filled, mount });
});
