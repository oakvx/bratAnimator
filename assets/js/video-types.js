/* The kinds of video one can make: one list for the home page, the first step
 * of the editor and the ready-made looks. A type is only a set of style values:
 * choosing one never touches lyrics, music, media or timing.
 *
 * app.js applies the values (applyVideoType); here are the list, the way to
 * recognise the type of an open project, and the gallery of cards.
 */
(function (root, factory) {
    "use strict";
    const api = factory(root);
    if (typeof module === "object" && module.exports) module.exports = api;
    root.BratVideoTypes = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
    "use strict";
    // Values a type must state so that nothing of the previous one shows through.
    const BASE = Object.freeze({
        fontFamily: "Arial Narrow, Arial, Helvetica Neue Condensed, sans-serif", fontScale: 1, blur: 0, verticalPosition: 0, stretch: 1, letterSpacing: 0, lineSpacing: 0.92,
        backgroundFill: Object.freeze({ type: "solid", color2: "#315f4b", angle: 135 }), colorSwap: Object.freeze({ enabled: false, unit: "line", interval: 1 }),
        entrance: Object.freeze({ mode: "none", duration: 320, intensity: 0.15, randomAngles: false, angle: 0 }), wordAnimation: Object.freeze({ mode: "progress", intensity: 0.7, color: "#ffffff" }),
        musicAlign: "left", musicWordHighlight: true, musicActiveScale: 1.16, musicDimOpacity: 0.34, musicScrollPosition: 0.36,
        beautifulDynamicBg: true, beautifulSideVocals: true, beautifulCover: true, beautifulMotion: 0.65, beautifulDepth: 0.72, beautifulGlow: 0.6, beautifulEdgeFade: 0.7
    });
    const SYSTEM_FONT = '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", system-ui, sans-serif';
    const solid = color2 => ({ type: "solid", color2, angle: 135 });
    const word = (mode, color, intensity = 0.7) => ({ mode, intensity, color });
    const scene = (scene3dScene, bgColor, textColor, accent, more) => ({ lyricsMode: "scene3d", scene3dScene, bgColor, textColor, backgroundFill: solid(accent),
        scene3dReact: 1, scene3dCamera: 1, scene3dGlow: 1, scene3dWords: "auto", scene3dFont: "scene", ...more });
    const calm = { scene3dWords: "line", scene3dReact: 0.8, scene3dCamera: 0.8 };

    const GENRES = Object.freeze({
        all: { en: "All", it: "Tutti", ru: "Все", zh: "全部" },
        pop: { en: "Pop", it: "Pop", ru: "Поп", zh: "流行" },
        rap: { en: "Rap & trap", it: "Rap e trap", ru: "Рэп и трэп", zh: "说唱" },
        rock: { en: "Rock & punk", it: "Rock e punk", ru: "Рок и панк", zh: "摇滚朋克" },
        indie: { en: "Indie", it: "Indie", ru: "Инди", zh: "独立" },
        songs: { en: "Singer-songwriter", it: "Cantautori", ru: "Авторская песня", zh: "创作歌手" },
        dance: { en: "Electronic", it: "Elettronica", ru: "Электроника", zh: "电子" },
        slow: { en: "Slow & gentle", it: "Lenti e dolci", ru: "Медленные", zh: "慢歌" }
    });

    const LIST = [
        { id: "cinematic", kind: "flat", genres: ["pop", "rap", "indie", "songs", "slow"], format: "vertical", animation: "line",
            style: { lyricsMode: "beautiful", bgColor: "#7a1d4f", textColor: "#ffffff", backgroundFill: { type: "linear", color2: "#1d3f9c", angle: 135 } },
            text: { en: ["Cinematic", "Big lyrics that glide up and fill with light as you hear them."], it: ["Cinematic", "Il testo grande che scorre e si riempie di luce mentre lo senti."],
                ru: ["Cinematic", "Крупный текст плывёт вверх и наполняется светом в такт."], zh: ["Cinematic", "大字歌词向上流动，随演唱逐字点亮。"] } },
        { id: "campfire", kind: "scene", genres: ["indie", "songs", "slow"], format: "vertical", animation: "line", style: scene("campfire", "#141f45", "#fff1cf", "#ff8a2a", calm),
            text: { en: ["Campfire", "Two friends, a guitar and a fire in the woods at night."], it: ["Falò", "Due amici, una chitarra e il fuoco, di notte nel bosco."],
                ru: ["Костёр", "Двое друзей, гитара и огонь в ночном лесу."], zh: ["篝火", "夜晚的树林，两个朋友、一把吉他和一堆火。"] } },
        { id: "brat", kind: "flat", genres: ["pop", "dance"], format: "square", animation: "typewriter",
            style: { lyricsMode: "brat", bgColor: "#8ACE00", textColor: "#000000", fontScale: 1.3, blur: 1.05, stretch: 0.94 },
            text: { en: ["Brat classic", "Blurry black words on acid green."], it: ["Brat classico", "Parole nere e sfocate su verde acido."],
                ru: ["Brat классика", "Размытые чёрные слова на кислотно-зелёном."], zh: ["Brat 经典", "荧光绿底上的模糊黑字。"] } },
        { id: "pond", kind: "scene", genres: ["indie", "slow", "songs"], format: "vertical", animation: "word", style: scene("pond", "#7fb7c9", "#fffaf0", "#f2b134", { scene3dWords: "line", scene3dCamera: 0.8 }),
            text: { en: ["Pond", "The letters fall into the pond and splash, among ducks and koi."], it: ["Laghetto", "Le lettere cadono nel laghetto e fanno splash, tra papere e carpe."],
                ru: ["Пруд", "Буквы падают в пруд с брызгами среди уточек и карпов."], zh: ["池塘", "字母落入池塘溅起水花，伴着小鸭和锦鲤。"] } },
        { id: "collage", kind: "flat", genres: ["rap", "indie", "pop", "rock"], format: "vertical", animation: "word",
            style: { lyricsMode: "kinetic", kineticLook: "wall", kineticFaces: "mixed", kineticMotion: 55, kineticVariation: 60, bgColor: "#1f46d8", textColor: "#f8f1e4", backgroundFill: solid("#ffd23f"), wordAnimation: word("progress", "#ffd23f") },
            text: { en: ["Kinetic collage", "Words lock together until they fill the whole screen."], it: ["Collage cinetico", "Le parole si incastrano fino a riempire tutto lo schermo."],
                ru: ["Кинетический коллаж", "Слова складываются, пока не заполнят весь экран."], zh: ["动感拼贴", "文字层层拼合，直到填满整个画面。"] } },
        { id: "drive", kind: "scene", genres: ["rap", "pop", "dance"], format: "vertical", animation: "word", style: scene("drive", "#0b0a1f", "#ff4fd8", "#38e1ff"),
            text: { en: ["Night drive", "A sports car, wet asphalt and the words lit like neon signs."], it: ["Notte in macchina", "Una sportiva, l'asfalto bagnato e le parole accese come insegne."],
                ru: ["Ночная поездка", "Спорткар, мокрый асфальт и слова как неон."], zh: ["夜间驾驶", "跑车、湿漉漉的路面和霓虹般的文字。"] } },
        { id: "poster", kind: "flat", genres: ["indie", "songs", "pop"], format: "classic", animation: "word",
            style: { lyricsMode: "poster", posterStyle: "cards", posterLook: "auto", posterWipe: "first", posterStar: true, bgColor: "#fdfdfd", textColor: "#10cbd0", backgroundFill: solid("#fdfdfd") },
            text: { en: ["Poster", "Bold cards that change colour and lettering at every line."], it: ["Poster", "Cartelli che cambiano colore e carattere a ogni frase."],
                ru: ["Плакат", "Яркие карточки меняют цвет и шрифт на каждой строке."], zh: ["海报", "每一句都换颜色和字体的大字卡片。"] } },
        { id: "vinyl", kind: "scene", genres: ["songs", "slow", "indie"], format: "square", animation: "line", style: scene("vinyl", "#2a1512", "#ffe9c9", "#ffb060", calm),
            text: { en: ["Turntable", "A record spinning in the lamplight, with the words beside it."], it: ["Giradischi", "Un disco che gira alla luce della lampada, con le parole accanto."],
                ru: ["Проигрыватель", "Пластинка крутится при свете лампы, рядом — слова."], zh: ["黑胶唱机", "灯光下旋转的唱片，歌词在一旁。"] } },
        { id: "chrome", kind: "scene", genres: ["pop", "dance", "rap"], format: "vertical", animation: "word", style: scene("chrome", "#8ACE00", "#ffffff", "#151515"),
            text: { en: ["Liquid chrome", "Metal letters that melt and swell with the bass."], it: ["Cromo liquido", "Lettere di metallo che si sciolgono e si gonfiano coi bassi."],
                ru: ["Жидкий хром", "Металлические буквы плавятся и набухают под бас."], zh: ["液态铬", "随低音融化、膨胀的金属字母。"] } },
        { id: "karaoke", kind: "flat", genres: ["pop", "songs", "rock", "slow"], format: "vertical", animation: "line",
            style: { lyricsMode: "music", fontFamily: SYSTEM_FONT, bgColor: "#15131f", textColor: "#ffffff", backgroundFill: { type: "linear", color2: "#3a2468", angle: 160 }, musicAlign: "center", musicScrollPosition: 0.5, musicDimOpacity: 0.3, musicActiveScale: 1.6, wordAnimation: word("color", "#ffd84a") },
            text: { en: ["Karaoke", "Centred lines, and the right word lights up."], it: ["Karaoke", "Righe al centro e la parola giusta che si colora."],
                ru: ["Караоке", "Строки по центру, нужное слово загорается."], zh: ["卡拉OK", "居中歌词，唱到的字会变色。"] } },
        { id: "cellar", kind: "scene", genres: ["rock", "indie"], format: "vertical", animation: "word", style: scene("cellar", "#0d0d0d", "#ffffff", "#ff2436"),
            text: { en: ["Punk cellar", "Drums, amps and strobes in a brick basement."], it: ["Cantina punk", "Batteria, amplificatori e luci a scatti in una cantina."],
                ru: ["Панк-подвал", "Барабаны, усилители и стробоскоп в кирпичном подвале."], zh: ["朋克地下室", "砖墙地下室里的鼓、音箱和频闪灯。"] } },
        { id: "gulf", kind: "scene", genres: ["songs", "slow"], format: "vertical", animation: "line", style: scene("gulf", "#1d3f6e", "#fff4e2", "#ff8a5c", calm),
            text: { en: ["Gulf", "The sea at sunset, the volcano and the lights along the coast."], it: ["Golfo", "Il mare al tramonto, il vulcano e le luci della costa."],
                ru: ["Залив", "Море на закате, вулкан и огни побережья."], zh: ["海湾", "夕阳下的大海、火山和海岸灯火。"] } },
        { id: "words", kind: "flat", genres: ["pop", "dance", "indie"], format: "classic", animation: "word",
            style: { lyricsMode: "poster", posterStyle: "words", posterFlash: true, posterNotes: true, posterMotion: 1, bgColor: "#ffffff", textColor: "#8a0091", backgroundFill: solid("#ffffff") },
            text: { en: ["Colour words", "The line builds up word by word, with flashes of colour."], it: ["Parole a colori", "La frase si compone parola per parola, con lampi di colore."],
                ru: ["Цветные слова", "Фраза собирается по словам со вспышками цвета."], zh: ["彩色文字", "句子逐词拼出，伴随色彩闪动。"] } },
        { id: "silk", kind: "scene", genres: ["pop", "slow"], format: "vertical", animation: "line", style: scene("silk", "#8c1239", "#ffc680", "#ff7aa8", calm),
            text: { en: ["Silk", "A silk cloth moving slowly under golden letters."], it: ["Seta", "Un telo di seta che si muove piano sotto lettere dorate."],
                ru: ["Шёлк", "Шёлковая ткань медленно колышется под золотыми буквами."], zh: ["丝绸", "金色字母下缓缓流动的丝绸。"] } },
        { id: "elastic", kind: "flat", genres: ["rap", "pop", "rock"], format: "square", animation: "word",
            style: { lyricsMode: "brat", bgColor: "#ff4b2b", textColor: "#fff6e5", fontScale: 1.4, stretch: 0.9, colorSwap: { enabled: true, unit: "line", interval: 1 }, entrance: { mode: "elastic", duration: 320, intensity: 0.15, randomAngles: true, angle: 8 } },
            text: { en: ["Elastic", "Crooked words that bounce in one by one."], it: ["Elastico", "Parole storte che rimbalzano una dopo l'altra."],
                ru: ["Эластик", "Наклонные слова выпрыгивают одно за другим."], zh: ["弹力", "歪歪的文字一个接一个弹进来。"] } },
        { id: "city", kind: "scene", genres: ["rap", "pop"], format: "vertical", animation: "word", style: scene("city", "#070a10", "#ffffff", "#8ACE00"),
            text: { en: ["Equalizer city", "Skyscrapers that rise and fall with the music."], it: ["Città equalizzatore", "Grattacieli che salgono e scendono con la musica."],
                ru: ["Город-эквалайзер", "Небоскрёбы растут и опускаются под музыку."], zh: ["均衡器城市", "随音乐起伏的摩天楼。"] } },
        { id: "tunnel", kind: "scene", genres: ["dance", "rap"], format: "vertical", animation: "word", style: scene("tunnel", "#050505", "#ffffff", "#8ACE00"),
            text: { en: ["Light tunnel", "Flying between beams that fire on the beat."], it: ["Tunnel di luce", "Un volo tra fasci di luce che scattano a tempo."],
                ru: ["Световой туннель", "Полёт между лучами, вспыхивающими в такт."], zh: ["光之隧道", "在随节拍闪动的光束间飞行。"] } },
        { id: "windows", kind: "scene", genres: ["indie", "dance", "pop"], format: "vertical", animation: "word", style: scene("windows", "#1b74c4", "#ffffff", "#8ACE00"),
            text: { en: ["Flying windows", "Old computer windows floating in the sky."], it: ["Finestre volanti", "Finestre da vecchio computer che volano nel cielo."],
                ru: ["Летающие окна", "Окна старого компьютера парят в небе."], zh: ["飞舞的窗口", "老电脑窗口在天空中漂浮。"] } },
        { id: "particles", kind: "scene", genres: ["dance", "slow"], format: "vertical", animation: "word", style: scene("particles", "#050604", "#8ACE00", "#ffffff"),
            text: { en: ["Particles", "Thousands of sparks that gather into words and burst."], it: ["Particelle", "Migliaia di scintille che diventano parole ed esplodono."],
                ru: ["Частицы", "Тысячи искр складываются в слова и взрываются."], zh: ["粒子", "成千上万的光点聚成文字再爆开。"] } },
        { id: "ferro", kind: "scene", genres: ["rap", "dance"], format: "vertical", animation: "word", style: scene("ferro", "#8ACE00", "#ffffff", "#101010"),
            text: { en: ["Magnetic fluid", "A black liquid that bristles with spikes on every hit."], it: ["Fluido magnetico", "Un liquido nero che tira fuori le punte a ogni colpo."],
                ru: ["Магнитная жидкость", "Чёрная жидкость ощетинивается шипами на каждый удар."], zh: ["磁流体", "每一拍都竖起尖刺的黑色液体。"] } }
    ];
    const TYPES = Object.freeze(LIST.map(type => Object.freeze({ ...type, style: Object.freeze({ ...BASE, ...type.style }) })));
    const byId = new Map(TYPES.map(type => [type.id, type]));
    const get = id => byId.get(id) || null;
    const tongue = document => { const code = String(document?.documentElement?.lang || "en").slice(0, 2); return ["en", "it", "ru", "zh"].includes(code) ? code : "en"; };
    const nameOf = (type, document) => type.text[tongue(document)][0];

    /* Colour sets offered in the style step: background, words, second colour. */
    const PALETTES = Object.freeze([["#8ACE00", "#000000", "#ffffff"], ["#0c0d10", "#ffffff", "#8ACE00"], ["#f4ead9", "#1d1a17", "#e2472f"], ["#1f46d8", "#f8f1e4", "#ffd23f"], ["#ff4b2b", "#fff6e5", "#2b0f0a"],
        ["#7a1d4f", "#ffffff", "#1d3f9c"], ["#ff9ecb", "#3b0a24", "#ffffff"], ["#103b34", "#f2e8c9", "#ff9a5a"]].map(Object.freeze));

    /* The type an existing style belongs to, also for projects made before. */
    function match(style = {}) {
        if (style.lyricsMode === "beautiful") return "cinematic";
        if (style.lyricsMode === "music") return "karaoke";
        if (style.lyricsMode === "kinetic") return "collage";
        if (style.lyricsMode === "poster") return style.posterStyle === "words" ? "words" : "poster";
        if (style.lyricsMode === "scene3d") return byId.has(style.scene3dScene) ? style.scene3dScene : "chrome";
        return style.entrance?.mode === "elastic" ? "elastic" : "brat";
    }

    /* Cards with a still picture and a short loop. options: { onPick(type),
     * current() -> id, base } — returns { refresh, setGenre }. */
    function mountGallery(container, options = {}) {
        const document = container.ownerDocument, base = options.base ?? "assets/types/";
        const calmDown = root.matchMedia?.("(prefers-reduced-motion: reduce)");
        let genre = "all";
        const chips = document.createElement("div"), grid = document.createElement("div");
        chips.className = "type-genres"; chips.setAttribute("role", "group"); grid.className = "type-grid"; grid.setAttribute("role", "list");
        container.classList.add("type-gallery"); container.replaceChildren(chips, grid);
        const cards = new Map(), buttons = new Map();
        for (const key of Object.keys(GENRES)) {
            const chip = document.createElement("button");
            chip.type = "button"; chip.className = "type-genre"; chip.dataset.genre = key;
            chip.addEventListener("click", () => setGenre(key));
            chips.append(chip); buttons.set(key, chip);
        }
        const watcher = typeof root.IntersectionObserver === "function" ? new root.IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) { target.dataset.seen = isIntersecting ? "yes" : ""; move(target); }
        }, { threshold: 0.35 }) : null;
        function move(card) {
            const film = card.querySelector("video");
            if (!film) return;
            const play = card.dataset.seen === "yes" && !calmDown?.matches && !document.hidden;
            if (play) { if (!film.src) film.src = film.dataset.src; film.play?.()?.catch?.(() => {}); } else film.pause?.();
        }
        for (const type of TYPES) {
            const card = document.createElement("div"), button = document.createElement("button"), frame = document.createElement("span"), film = document.createElement("video"), name = document.createElement("strong"), blurb = document.createElement("small");
            card.setAttribute("role", "listitem"); card.className = "type-cell";
            button.type = "button"; button.className = "type-card"; button.dataset.type = type.id;
            frame.className = "type-frame"; frame.style.background = type.style.bgColor;
            Object.assign(film, { muted: true, loop: true, playsInline: true, preload: "none", poster: base + type.id + ".webp", tabIndex: -1 });
            film.setAttribute("aria-hidden", "true"); film.setAttribute("muted", ""); film.setAttribute("playsinline", ""); film.dataset.src = base + type.id + ".mp4";
            name.dataset.userContent = blurb.dataset.userContent = "";
            frame.append(film); button.append(frame, name, blurb); card.append(button); grid.append(card);
            button.addEventListener("click", () => { options.onPick?.(type); refresh(); });
            cards.set(type.id, { card, button, name, blurb }); watcher?.observe(card);
        }
        document.addEventListener?.("visibilitychange", () => cards.forEach(({ card }) => move(card)));
        function setGenre(key) { genre = GENRES[key] ? key : "all"; refresh(); }
        function refresh() {
            const language = tongue(document), chosen = options.current?.();
            buttons.forEach((chip, key) => { chip.textContent = GENRES[key][language]; chip.setAttribute("aria-pressed", String(key === genre)); });
            for (const type of TYPES) {
                const { card, button, name, blurb } = cards.get(type.id);
                name.textContent = type.text[language][0]; blurb.textContent = type.text[language][1];
                card.hidden = genre !== "all" && !type.genres.includes(genre);
                button.setAttribute("aria-pressed", String(type.id === chosen)); button.classList.toggle("is-current", type.id === chosen);
            }
        }
        if (root.MutationObserver) new root.MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
        refresh();
        return Object.freeze({ refresh, setGenre });
    }
    return Object.freeze({ TYPES, GENRES, PALETTES, BASE, get, match, nameOf, mountGallery });
});
