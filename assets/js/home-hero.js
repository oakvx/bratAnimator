/* The large film at the top of the home page: seven types, one at a time, each
 * in its own colours and lettering. Nobody touches it: it moves on to the next.
 * Listen plays the sample tune of the type, and the film follows it.
 *
 * mount(container, { onPick(type) }) -> { refresh, show(id), current }
 * The films are made by scripts/render_home_films.mjs: two lines of four bars,
 * exactly half of the tune, in a wide shape and in one for phones.
 */
(function (root, factory) {
    "use strict";
    const api = factory(root);
    if (typeof module === "object" && module.exports) module.exports = api;
    root.BratHomeHero = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
    "use strict";
    // panel and ink colour the text beside the film; key and keyInk the main button
    const FILMS = Object.freeze([
        { id: "campfire", face: "serif", panel: "#141f45", ink: "#fff1cf", key: "#ff8a2a", keyInk: "#1f0d00" },
        { id: "stretch", face: "block", panel: "#ff4b1f", ink: "#160500", key: "#160500", keyInk: "#fff3df" },
        { id: "beach", face: "hand", panel: "#e6d0a8", ink: "#3b2715", key: "#17595f", keyInk: "#ffffff" },
        { id: "cellar", face: "tall", panel: "#a80f1c", ink: "#ffffff", key: "#ffffff", keyInk: "#7a0711" },
        { id: "pond", face: "wide", panel: "#1c5a50", ink: "#fffaf0", key: "#f7b733", keyInk: "#231600" },
        { id: "drive", face: "wide", panel: "#1b0c36", ink: "#ffdcf7", key: "#ff4fd8", keyInk: "#1d0418" },
        { id: "brat", face: "narrow", panel: "#8ace00", ink: "#000000", key: "#000000", keyInk: "#8ace00" }
    ].map(Object.freeze));
    // The first film goes with the hour: the pond in the morning, the beach after lunch, the fire at dusk, the road at night.
    const firstFilm = hour => FILMS.findIndex(film => film.id === (hour < 6 || hour >= 23 ? "drive" : hour < 12 ? "pond" : hour < 18 ? "beach" : "campfire"));
    const SHORTEST = 8;            // seconds: a shorter film goes round twice before the next one

    function mount(container, options = {}) {
        const document = container.ownerDocument, Types = options.types || root.BratVideoTypes, Song = options.song || root.BratDemoSong;
        const say = key => root.BratI18n?.t?.(key) || key, base = options.base ?? "assets/home/";
        const still = root.matchMedia?.("(prefers-reduced-motion: reduce)");
        const make = (tag, name, parent) => { const node = document.createElement(tag); if (name) node.className = name; parent?.append(node); return node; };
        container.classList.add("home-hero"); container.replaceChildren();
        const stage = make("div", "hero-film", container), panel = make("div", "hero-panel", container);
        const films = [0, 1].map(() => {
            const film = make("video", "", stage);
            Object.assign(film, { muted: true, playsInline: true, preload: "none", tabIndex: -1 });
            film.setAttribute("muted", ""); film.setAttribute("playsinline", ""); film.setAttribute("aria-hidden", "true");
            return film;
        });
        const name = make("h2", "hero-name", panel), note = make("p", "hero-note", panel), actions = make("div", "hero-actions", panel);
        name.id = "homeHeroName"; name.dataset.userContent = note.dataset.userContent = "";
        const start = make("button", "hero-start", actions), listen = make("button", "hero-listen", actions), foot = make("div", "hero-foot", panel), picks = make("div", "hero-picks", foot), hold = make("button", "hero-hold", foot);
        picks.setAttribute("role", "group");
        const bars = make("span", "hero-bars", listen), listenText = make("span", "", listen);
        bars.setAttribute("aria-hidden", "true"); for (let i = 0; i < 3; i++) make("i", "", bars);
        for (const button of [start, listen, hold]) button.type = "button";
        const thumbs = FILMS.map((film, index) => {
            const button = make("button", "hero-pick", picks), picture = make("img", "", button);
            button.type = "button"; button.dataset.film = film.id;
            Object.assign(picture, { src: `assets/types/${film.id}.webp`, alt: "", width: 40, height: 50, decoding: "async" });
            button.addEventListener("click", () => { chosen = true; show(index); });
            return button;
        });

        let index = -1, front = 0, chosen = false, inView = false, passes = 0, follow = null, ahead = 0, turn = 0, wanted = "";
        // Nothing starts by itself for those who asked for less movement or less data.
        let running = !still?.matches && !root.navigator?.connection?.saveData;
        const player = Song.createPlayer({ environment: options.environment || root, onChange: heard });
        const film = () => films[front], tune = () => Song.tuneOf(FILMS[index].id);
        const shape = () => { const box = stage.getBoundingClientRect(); return box.width && box.width / Math.max(1, box.height) < 1.3 ? "tall" : "wide"; };
        const source = where => `${base}${FILMS[where].id}-${shape()}`;

        // The film out of sight holds the next one, so the change has nothing to wait for.
        function load(address) {
            const back = films[1 - front];
            if (back.dataset.address === address) return back;
            back.dataset.address = address; back.poster = address + ".webp"; back.src = address + ".mp4";
            return back;
        }
        function show(next) {
            const address = source(next), look = FILMS[next];
            if (address === wanted) return;
            const mine = ++turn;
            wanted = address; index = next; passes = 0;
            for (const key of ["panel", "ink", "key"]) container.style.setProperty("--hero-" + key, look[key]);
            container.style.setProperty("--hero-key-ink", look.keyInk);
            container.dataset.face = look.face; container.dataset.film = look.id;
            refresh();
            // The still picture is there first, so the change never shows an empty box.
            const picture = new root.Image();
            picture.src = address + ".webp";
            const ready = picture.decode ? picture.decode().catch(() => {}) : Promise.resolve();
            ready.then(() => {
                if (mine !== turn) return;
                const back = load(address);
                back.loop = false; back.playbackRate = 1; if (back.currentTime) back.currentTime = 0;
                films[front].pause(); front = 1 - front;
                films[front].classList.add("is-front"); films[1 - front].classList.remove("is-front");
                move();
            });
            if (player.tune && player.tune !== tune()) player.play(tune());
            clearTimeout(ahead);
            if (inView) ahead = setTimeout(compose, 2200);
        }
        function compose() { if (inView) player.prepare(tune()).catch(() => {}); }
        function move() {
            const now = film();
            if (inView && (running || player.sounding) && !document.hidden) now.play?.()?.catch?.(refused); else now.pause?.();
        }
        // A phone saving its battery lets nothing start alone: the button then says play.
        function refused(error) { if (error?.name === "NotAllowedError" && running) { running = false; refresh(); } }
        function ended() {
            const long = film().duration || SHORTEST;
            if (!chosen && !player.tune && ++passes * long >= SHORTEST) { show((index + 1) % FILMS.length); return; }
            film().currentTime = 0; move();
        }
        films.forEach((one, place) => {
            one.addEventListener("ended", () => { if (place === front) ended(); });
            one.addEventListener("timeupdate", () => {
                if (place !== front || chosen || player.tune || one.dataset.address !== wanted || !(one.currentTime > one.duration / 2) || (passes + 1) * one.duration < SHORTEST) return;
                load(source((index + 1) % FILMS.length)).preload = "auto";
            });
        });

        // The tune leads: the film is put back in time when it drifts.
        function keepTime() {
            const now = film(), long = now.duration;
            if (!player.sounding || !Number.isFinite(long)) return;
            const want = player.time() % long, off = ((want - now.currentTime + long * 1.5) % long) - long / 2;
            if (Math.abs(off) > 0.18) { now.currentTime = want; now.playbackRate = 1; } else now.playbackRate = 1 + Math.max(-0.06, Math.min(0.06, off));
            if (now.paused) move();
        }
        function heard() {
            container.classList.toggle("is-heard", player.sounding);
            clearInterval(follow); follow = null;
            if (player.sounding) { film().loop = true; keepTime(); follow = setInterval(keepTime, 300); }
            else { film().playbackRate = 1; if (!player.tune) film().loop = false; }
            move(); refresh();
        }
        function toggleTune() { chosen = true; if (player.tune) player.stop(); else player.play(tune()); }
        listen.addEventListener("click", toggleTune);
        stage.addEventListener("click", toggleTune);
        start.addEventListener("click", () => { player.stop(); options.onPick?.(Types.get(FILMS[index].id)); });
        hold.addEventListener("click", () => { running = !running; if (!running) player.stop(); move(); refresh(); });

        function refresh() {
            if (index < 0) return;
            const language = String(document.documentElement.lang || "en").slice(0, 2), textOf = id => { const text = Types.get(id).text; return text[language] || text.en; };
            [name.textContent, note.textContent] = textOf(FILMS[index].id);
            start.textContent = say("heroStart"); listenText.textContent = say(player.tune ? "heroStop" : "demoListen");
            listen.setAttribute("aria-pressed", String(Boolean(player.tune)));
            const moving = running || player.sounding;
            hold.dataset.state = moving ? "on" : "off"; hold.setAttribute("aria-label", say(moving ? "heroHold" : "heroGo")); hold.title = hold.getAttribute("aria-label");
            picks.setAttribute("aria-label", say("heroPicks"));
            thumbs.forEach((button, place) => { const label = textOf(FILMS[place].id)[0]; button.setAttribute("aria-label", label); button.title = label; button.setAttribute("aria-pressed", String(place === index)); });
        }
        function looked(visible) {
            if (visible === inView) return;
            inView = visible;
            if (visible) { if (index < 0) show(firstFilm(new Date().getHours())); else { move(); clearTimeout(ahead); ahead = setTimeout(compose, 2200); } }
            else { clearTimeout(ahead); player.stop(); move(); }
        }
        if (root.IntersectionObserver) new root.IntersectionObserver(entries => looked(entries.at(-1).intersectionRatio > 0.25), { threshold: [0, 0.25, 0.3] }).observe(stage);
        else looked(true);
        document.addEventListener("visibilitychange", () => { if (document.hidden) player.stop(); move(); });
        still?.addEventListener?.("change", () => { running = !still.matches; move(); refresh(); });
        // Turning the phone or resizing the window can call for the other shape.
        if (root.ResizeObserver) new root.ResizeObserver(() => { if (index >= 0 && stage.clientWidth) show(index); }).observe(stage);
        if (root.MutationObserver) new root.MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
        return Object.freeze({ refresh, show(id) { const place = FILMS.findIndex(one => one.id === id); if (place >= 0) { chosen = true; show(place); } }, get current() { return FILMS[index]?.id ?? null; }, player });
    }
    return Object.freeze({ FILMS, firstFilm, mount });
});
