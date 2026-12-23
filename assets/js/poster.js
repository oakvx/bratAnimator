/* Poster mode: one lyric line per card, two colours swapping on every line,
   four typographic looks and a star mark. DOM-free and deterministic: the
   frame is a pure function of timeline, time, size, style, seed and palette.
   buildFrame() returns a display list that app.js executes on Canvas 2D,
   so preview, PNG frames and MP4/WebM exports draw the same pixels.

   Timings and proportions were measured frame by frame (30 fps) on the
   reference clip: see docs/phase-18-poster-mode.md. */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratPoster = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
    const finite = (n, fallback) => Number.isFinite(Number(n)) ? Number(n) : fallback;
    const LOOKS = Object.freeze(["ghost", "duo", "stack", "punch"]);
    const WIPES = Object.freeze(["first", "every", "off"]);
    const FONTS = Object.freeze({
        sans: '"Brat Poster Sans", "Inter Tight", "Arial Black", Arial, sans-serif',
        condensed: '"Brat Poster Condensed", "Stint Ultra Condensed", "Arial Narrow", Impact, sans-serif',
        serif: '"Brat Poster Serif", "Young Serif", Georgia, serif',
        script: '"Brat Poster Script", "Allura", "Brush Script MT", cursive',
        narrow: '"Brat Poster Narrow", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif'
    });
    const STYLES = Object.freeze(["cards", "words"]);
    // Bundled OFL fonts (see assets/fonts/poster/*-OFL.txt). Paths are
    // relative to the app root; the host registers them with FontFace.
    const FONT_FILES = Object.freeze([
        { family: "Brat Poster Sans", url: "assets/fonts/poster/InterTight-BlackItalic.woff2", descriptors: { style: "italic", weight: "900" } },
        { family: "Brat Poster Condensed", url: "assets/fonts/poster/StintUltraCondensed-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Poster Serif", url: "assets/fonts/poster/YoungSerif-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Poster Script", url: "assets/fonts/poster/Allura-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Poster Narrow", url: "assets/fonts/poster/RobotoCondensed-Regular.woff2", descriptors: { weight: "400" } }
    ].map(Object.freeze));
    const TYPE = {
        ghost: { font: size => "italic 900 " + size + "px " + FONTS.sans, tracking: -0.035 },
        stack: { font: size => "400 " + size + "px " + FONTS.serif, tracking: 0 },
        caps: { font: size => "400 " + size + "px " + FONTS.condensed, tracking: 0.01, bold: 0.035 },
        script: { font: size => "400 " + size + "px " + FONTS.script, tracking: 0 }
    };
    // Measured on the reference clip (30 fps).
    const INTRO = Object.freeze({ total: 3.0, rise: 0.87, growStart: 0.9, growEnd: 2.2 });
    const WIPE_SECONDS = 0.9;          // star wipe between lines ("every")
    const PUNCH_SECONDS = 2 / 30;      // two oversized frames, then a hard snap
    const PUNCH_ZOOM = 5;
    const FADE_SECONDS = 0.2;          // stack: each word fades in
    const MARK_POP_SECONDS = 0.35;     // star mark spins in with the first line
    const STAR_INNER = 0.47;

    function hash(source) {
        let h = 2166136261;
        for (const c of String(source)) {
            h ^= c.codePointAt(0);
            h = Math.imul(h, 16777619);
        }
        h ^= h >>> 16;
        h = Math.imul(h, 0x7feb352d);
        h ^= h >>> 15;
        return h >>> 0;
    }
    const noise = (seed, salt) => hash(String(seed) + ":" + salt) / 4294967296;
    const easeInCubic = p => p * p * p;
    const easeInOut = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const easeOutBack = p => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
    const easeOutCubic = p => 1 - Math.pow(1 - p, 3);
    // Typographic apostrophes, as in the reference (quest’inverno, UN’ESTATE).
    const display = text => String(text).replace(/'/g, "\u2019");

    function parseHex(color) {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || "").trim());
        if (!m) return null;
        const hex = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1];
        return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
    }
    // Pale tints are drawn opaque (pre-mixed with the background), so the
    // emboldening stroke never doubles the alpha at glyph edges.
    function mix(background, ink, amount) {
        const a = parseHex(background);
        const b = parseHex(ink);
        if (!a || !b) return null;
        return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, "0")).join("");
    }

    function normalize(style) {
        return {
            style: STYLES.includes(style?.posterStyle) ? style.posterStyle : "cards",
            flash: style?.posterFlash !== false,
            notes: style?.posterNotes !== false,
            motion: clamp(finite(style?.posterMotion, 1), 0, 2),
            look: ["auto", ...LOOKS].includes(style?.posterLook) ? style.posterLook : "auto",
            wipe: WIPES.includes(style?.posterWipe) ? style.posterWipe : "first",
            star: style?.posterStar !== false,
            ghost: clamp(finite(style?.posterGhost, 0.26), 0.1, 0.7),
            fontScale: clamp(finite(style?.fontScale, 1), 0.4, 1.6),
            verticalPosition: clamp(finite(style?.verticalPosition, 0), -0.25, 0.25)
        };
    }

    function getWords(line) {
        if (!line) return [];
        const native = Array.isArray(line.timedWords) ? line.timedWords : [];
        const clean = native.filter(w => String(w.text || "").trim() && Number.isFinite(w.start));
        if (clean.length) return clean.map(w => ({
            text: String(w.text).trim(), start: w.start, end: Number.isFinite(w.end) ? w.end : w.start + 0.3
        }));
        const pieces = String(line.text || "").match(/\S+/gu) || [];
        const start = finite(line.displayStart, 0);
        const duration = Math.max(0.1, finite(line.vocalEnd, finite(line.displayEnd, start + 2)) - start);
        return pieces.map((text, index) => ({
            text, start: start + duration * index / pieces.length,
            end: start + duration * (index + 1) / pieces.length
        }));
    }

    function chooseLook(fixed, words, ordinal, previous, seed) {
        if (fixed !== "auto") return fixed;
        const pair = words.length <= 2 ? ["duo", "punch"] : ["ghost", "stack"];
        const text = words.map(word => word.text).join(" ");
        let pick = pair[noise(seed, "look:" + ordinal + ":" + text) < .5 ? 0 : 1];
        if (pick === previous) pick = pair[pick === pair[0] ? 1 : 0];
        return pick;
    }

    // Lines are prepared once per timeline revision and option set.
    const timelineCache = new WeakMap();
    function prepare(timeline, options, seed) {
        let byKey = timelineCache.get(timeline);
        if (!byKey) {
            byKey = new Map();
            timelineCache.set(timeline, byKey);
        }
        const key = options.look + "|" + options.wipe + "|" + seed;
        if (byKey.has(key)) return byKey.get(key);
        const entries = [];
        let previousLook = null;
        let previousEnd = 0;
        timeline.forEach((line, index) => {
            if (!String(line?.text || "").trim()) return;
            let words = getWords(line);
            // An optional {ghost} / {duo} / {stack} / {punch} tag at the start
            // of a lyric line picks its look; the tag itself is never drawn.
            const tag = /^\{(ghost|duo|stack|punch)\}$/i.exec(words[0]?.text || "");
            if (tag) words = words.slice(1);
            if (!words.length) return;
            const ordinal = entries.length;
            const look = tag ? tag[1].toLowerCase() : chooseLook(options.look, words, ordinal, previousLook, seed);
            const start = finite(line.displayStart, words[0].start);
            const end = Math.max(start + 0.05, finite(line.displayEnd, words.at(-1).end));
            const wipe = options.wipe === "every" || (options.wipe === "first" && ordinal === 0);
            const entry = {
                id: String(line.sourceRowId ?? line.lineIndex ?? index), index, ordinal, look, words,
                text: words.map(word => word.text).join(" "), start, end, wipe, intro: null,
                wipeStart: 0, wipeEnd: 0
            };
            if (wipe && ordinal === 0 && start >= 0.6) {
                // Intro: the star rises from the bottom edge, waits, then grows
                // and turns until it fills the frame, all before the first line.
                const k = Math.min(1, start / INTRO.total);
                entry.intro = { start: start - INTRO.total * k, scale: k };
                entry.wipeStart = entry.intro.start;
                entry.wipeEnd = entry.intro.start + INTRO.growEnd * k;
            } else if (wipe) {
                // No room before the line: a shorter wipe overlaps its start
                // and the line is drawn inside the growing star.
                entry.wipeStart = Math.max(Math.min(previousEnd, start), start - WIPE_SECONDS, 0);
                entry.wipeEnd = Math.max(entry.wipeStart + Math.min(WIPE_SECONDS, end - entry.wipeStart), start);
            }
            entries.push(entry);
            previousLook = look;
            previousEnd = end;
        });
        if (byKey.size >= 6) byKey.delete(byKey.keys().next().value);
        byKey.set(key, entries);
        return entries;
    }

    // Widths scale linearly with the font size: measure once at 100 px.
    function setTracking(ctx, px) {
        if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px";
    }
    function measureTokens(ctx, tokens, type) {
        ctx.font = type.font(100);
        setTracking(ctx, type.tracking * 100);
        const space = Math.max(1, ctx.measureText(" ").width);
        const widths = tokens.map(token => Math.max(1, ctx.measureText(token).width));
        setTracking(ctx, 0);
        return { widths, space };
    }
    function wrap(widths, space, size, maxWidth, wordGap) {
        const rows = [];
        let row = null;
        widths.forEach((w100, index) => {
            const width = w100 * size / 100;
            const gap = space * size / 100 * wordGap;
            if (row && row.width + gap + width <= maxWidth) {
                row.items.push(index);
                row.width += gap + width;
            } else {
                row = { items: [index], width };
                rows.push(row);
            }
        });
        return rows;
    }
    function fits(widths, space, size, box) {
        const rows = wrap(widths, space, size, box.maxWidth, box.wordGap);
        return rows.length <= box.maxRows && rows.every(row => row.width <= box.maxWidth)
            && rows.length * size * box.lineHeight <= box.maxHeight;
    }
    function fitSize(widths, space, box) {
        let low = 4;
        let high = Math.max(low, box.cap);
        if (fits(widths, space, high, box)) return high;
        if (!fits(widths, space, low, box)) {
            if (box.maxRows === Infinity) return low;
            return fitSize(widths, space, { ...box, maxRows: Infinity });
        }
        for (let i = 0; i < 22; i += 1) {
            const mid = (low + high) / 2;
            if (fits(widths, space, mid, box)) low = mid;
            else high = mid;
        }
        return low;
    }
    function placeTokens(ctx, tokens, type, box, cx, cy) {
        box = { wordGap: 1, ...box };
        const { widths, space } = measureTokens(ctx, tokens, type);
        const size = fitSize(widths, space, box);
        const rows = wrap(widths, space, size, box.maxRows === Infinity || fits(widths, space, size, box)
            ? box.maxWidth : Infinity, box.wordGap);
        const step = size * box.lineHeight;
        const top = cy - rows.length * step / 2;
        const items = [];
        rows.forEach((row, rowIndex) => {
            let x = cx - row.width / 2;
            const y = top + rowIndex * step + step * .5 + size * .34;
            for (const index of row.items) {
                const width = widths[index] * size / 100;
                items.push({ index, text: tokens[index], x, y, width, size, row: rowIndex,
                    font: type.font(size), tracking: type.tracking * size });
                x += width + space * size / 100 * box.wordGap;
            }
        });
        return { size, rows: rows.length, items: items.sort((a, b) => a.index - b.index) };
    }

    // Timeline entries stay valid when fonts load; only measured geometry
    // depends on them, so clearCache() just invalidates every layout cache.
    const layoutCache = new WeakMap();
    let layoutCacheGeneration = 0;
    function clearCache() { layoutCacheGeneration += 1; }
    function layoutFor(ctx, entry, width, height, options) {
        let cache = layoutCache.get(ctx);
        if (!cache || cache.generation !== layoutCacheGeneration) {
            cache = { generation: layoutCacheGeneration, map: new Map() };
            layoutCache.set(ctx, cache);
        }
        const key = JSON.stringify([entry.id, entry.text, entry.look, width, height,
            options.fontScale, options.verticalPosition]);
        if (cache.map.has(key)) return cache.map.get(key);
        const layout = measureLook(ctx, entry, width, height, options);
        if (cache.map.size >= 48) cache.map.delete(cache.map.keys().next().value);
        cache.map.set(key, layout);
        return layout;
    }
    function bounds(items) {
        const left = Math.min(...items.map(item => item.x));
        const right = Math.max(...items.map(item => item.x + item.width));
        const top = Math.min(...items.map(item => item.y - item.size * .72));
        const bottom = Math.max(...items.map(item => item.y));
        return { left, right, top, bottom, cx: (left + right) / 2, cy: (top + bottom) / 2 };
    }
    function measureLook(ctx, entry, width, height, options) {
        const scale = options.fontScale;
        const short = Math.min(width, height);
        const cx = width / 2;
        const cy = height * (.45 + options.verticalPosition);
        const tokens = entry.words.map(word => display(word.text));
        if (entry.look === "ghost") {
            return placeTokens(ctx, tokens, TYPE.ghost, {
                maxWidth: width * .8, maxHeight: height * .36, lineHeight: 1.0, maxRows: Infinity,
                cap: short * .135 * scale, wordGap: 1.45
            }, cx, cy);
        }
        if (entry.look === "stack") {
            return placeTokens(ctx, tokens, TYPE.stack, {
                maxWidth: width * .8, maxHeight: height * .5, lineHeight: 1.05, maxRows: Infinity,
                cap: short * .15 * scale, wordGap: 1.25
            }, cx, cy);
        }
        const caps = tokens.map(token => token.toLocaleUpperCase("it"));
        if (entry.look === "punch") {
            const layout = placeTokens(ctx, caps, TYPE.caps, {
                maxWidth: width * .88, maxHeight: height * .3, lineHeight: .95, maxRows: 2,
                cap: short * .3 * scale, wordGap: 1.6
            }, cx, cy);
            return { ...layout, center: bounds(layout.items) };
        }
        // duo: pale condensed capitals; the script runs over the last word of
        // a two-word line, otherwise over the whole line (oh / #fuori c’è il sole).
        const base = placeTokens(ctx, caps, TYPE.caps, {
            maxWidth: width * .9, maxHeight: height * (tokens.length === 1 ? .62 : .32),
            lineHeight: .95, maxRows: 2, cap: short * (tokens.length === 1 ? .62 : .3) * scale, wordGap: 1.6
        }, cx, cy);
        const covered = tokens.length === 2 ? base.items.slice(1) : base.items;
        const span = bounds(covered);
        const scriptText = (tokens.length === 2 ? tokens.slice(1) : tokens).join(" ").toLocaleLowerCase("it");
        ctx.font = TYPE.script.font(100);
        const w100 = Math.max(1, ctx.measureText(scriptText).width);
        const scriptSize = Math.max(4, Math.min((span.right - span.left) * .9 * 100 / w100,
            base.size * (tokens.length === 1 ? .95 : 1.15), width * .92 * 100 / w100));
        const scriptWidth = w100 * scriptSize / 100;
        const scriptX = clamp(span.cx - scriptWidth / 2, width * .04, width * .96 - scriptWidth);
        const script = {
            text: scriptText, size: scriptSize, font: TYPE.script.font(scriptSize), width: scriptWidth,
            x: scriptX, y: span.cy + scriptSize * .22, rotate: -0.03
        };
        return { ...base, script };
    }

    function revealedCount(words, time) {
        let count = 0;
        while (count < words.length && time >= words[count].start) count += 1;
        return count;
    }
    function textOp(item, color, extra = {}) {
        return { op: "text", text: item.text, x: item.x, y: item.y, font: item.font, color, alpha: 1,
            mode: "fill", tracking: item.tracking || 0, shadow: Math.round(item.size * .22), ...extra };
    }

    function lineOps(ctx, entry, time, width, height, options, fg, bg) {
        const layout = layoutFor(ctx, entry, width, height, options);
        const ops = [];
        if (entry.look === "ghost") {
            const shown = revealedCount(entry.words, time);
            const active = shown - 1;
            for (const item of layout.items) {
                ops.push(item.index === active
                    ? textOp(item, fg)
                    : textOp(item, fg, { mode: "stroke", alpha: .88, shadow: 0,
                        lineWidth: Math.max(1, item.size * .026) }));
            }
            return ops;
        }
        if (entry.look === "stack") {
            for (const item of layout.items) {
                const start = entry.words[item.index].start;
                if (time < start) continue;
                ops.push(textOp(item, fg, { alpha: easeOutCubic(clamp((time - start) / FADE_SECONDS, 0, 1)) }));
            }
            return ops;
        }
        const bold = item => Math.max(1, item.size * TYPE.caps.bold);
        if (entry.look === "punch") {
            // The whole line lands at once: two oversized frames around its
            // centre, then a hard snap to the final size.
            const zoomed = time - entry.start < PUNCH_SECONDS;
            if (zoomed) ops.push({ op: "push", x: layout.center.cx, y: layout.center.cy, scale: PUNCH_ZOOM });
            for (const item of layout.items) ops.push(textOp(item, fg, { embolden: bold(item) }));
            if (zoomed) ops.push({ op: "restore" });
            return ops;
        }
        const tint = mix(bg, fg, options.ghost);
        for (const item of layout.items) ops.push(textOp(item, tint || fg,
            { alpha: tint ? 1 : options.ghost, embolden: bold(item), shadow: 0 }));
        const s = layout.script;
        ops.push(textOp({ ...s, tracking: 0 }, fg, { rotate: s.rotate, pivotX: s.x + s.width / 2 }));
        return ops;
    }

    function markOps(width, height, options, fg, time, pop) {
        if (!options.star) return [];
        const r = Math.min(width, height) * .03;
        // A slow continuous wobble, plus a spin-in when the first line lands.
        let scale = 1;
        let spin = 0;
        if (pop !== null && time - pop < MARK_POP_SECONDS) {
            const p = clamp((time - pop) / MARK_POP_SECONDS, 0, 1);
            scale = easeOutBack(p);
            spin = (1 - p) * -1.2;
        }
        const rot = 0.28 * Math.sin(time * Math.PI * 2 / 2.4) + spin;
        if (scale <= 0) return [];
        return [{ op: "star", x: width / 2, y: height * .885, r: r * scale, rot, color: fg }];
    }

    function introOps(entry, time, width, height, options, colors) {
        const { scale: k, start } = entry.intro;
        const t = (time - start) / k;
        const short = Math.min(width, height);
        const r0 = short * .085;
        const restY = height * .5;
        const ops = [{ op: "bg", color: colors.before }];
        if (t < INTRO.growStart) {
            // Glide up from below the frame to the centre, easing out.
            const p = clamp(t / INTRO.rise, 0, 1);
            const y = height + r0 + (restY - height - r0) * (1 - Math.pow(1 - p, 3));
            ops.push({ op: "star", x: width / 2, y, r: r0, rot: 0.05 * Math.sin(t * 6), color: colors.after, bg: true });
            return ops;
        }
        const p = clamp((t - INTRO.growStart) / (INTRO.growEnd - INTRO.growStart), 0, 1);
        const cover = Math.hypot(width, height) / (STAR_INNER * Math.cos(Math.PI / 5)) * 1.04;
        const y = restY;
        ops.push({ op: "star", x: width / 2, y, r: r0 + (cover - r0) * easeInCubic(p),
            rot: 1.1 * easeInOut(p), color: colors.after, bg: true });
        return ops;
    }

    function buildFrame(ctx, timeline, time, width, height, style, seed = 1337, palette = {}) {
        const options = normalize(style);
        const stage = palette.stage || "#fdfdfd";
        const ink = palette.text || "#10cbd0";
        const bgFor = k => k < 0 || k % 2 === 1 ? stage : ink;
        const fgFor = k => k < 0 || k % 2 === 1 ? ink : stage;
        const empty = { ops: [], look: null, lineIndex: -1, ordinal: -1 };
        if (!ctx || !(width > 0) || !(height > 0) || !Array.isArray(timeline)) return empty;
        if (options.style === "words") return buildWordsFrame(ctx, timeline, time, width, height, options, seed, stage, ink);
        const entries = prepare(timeline, options, seed);
        let started = -1;
        let current = null;
        let wiping = null;
        for (const entry of entries) {
            if (time >= entry.start) started = entry.ordinal;
            if (time >= entry.start && time < entry.end) current = entry;
            if (entry.wipe && time >= entry.wipeStart && time < entry.wipeEnd) wiping = entry;
        }
        const pop = entries.length ? entries[0].start : null;
        const ops = [];
        const frame = { ops, look: current?.look ?? null, lineIndex: current?.index ?? -1, ordinal: started };
        const first = entries[0];
        if (first?.intro && time >= first.intro.start && time < first.start) {
            // Intro, then the frame holds the first line's colour until it starts.
            if (time < first.wipeEnd) ops.push(...introOps(first, time, width, height, options,
                { before: bgFor(-1), after: bgFor(0) }));
            else ops.push({ op: "bg", color: bgFor(0) });
            return frame;
        }
        if (!wiping || wiping.intro) {
            ops.push({ op: "bg", color: bgFor(started) });
            if (current) ops.push(...lineOps(ctx, current, time, width, height, options,
                fgFor(current.ordinal), bgFor(current.ordinal)));
            if (started >= 0) ops.push(...markOps(width, height, options, fgFor(started), time, pop));
            return frame;
        }
        // Star wipe: the star grows from the mark, turns and fills the frame
        // with the next line's background; the new line is drawn inside it.
        const before = wiping.ordinal - 1;
        ops.push({ op: "bg", color: bgFor(before) });
        if (current && current !== wiping)
            ops.push(...lineOps(ctx, current, time, width, height, options, fgFor(current.ordinal), bgFor(current.ordinal)));
        const p = clamp((time - wiping.wipeStart) / Math.max(0.01, wiping.wipeEnd - wiping.wipeStart), 0, 1);
        const markR = Math.min(width, height) * .03;
        const cover = Math.hypot(width, height) / (STAR_INNER * Math.cos(Math.PI / 5)) * 1.04;
        const move = easeInOut(p);
        const x = width / 2;
        const y = height * .885 + (height * .45 - height * .885) * move;
        const r = markR + (cover - markR) * easeInCubic(p);
        const rot = 1.1 * move;
        ops.push({ op: "star", x, y, r, rot, color: bgFor(wiping.ordinal), bg: true });
        ops.push({ op: "clipStar", x, y, r, rot });
        if (current === wiping)
            ops.push(...lineOps(ctx, wiping, time, width, height, options, fgFor(wiping.ordinal), bgFor(wiping.ordinal)));
        ops.push(...markOps(width, height, options, fgFor(wiping.ordinal), time, pop));
        ops.push({ op: "restore" });
        return frame;
    }


    /* ---- "words" style -------------------------------------------------
       Measured on three more reference clips (30 fps): one condensed sans,
       words added one by one as they are sung, rows re-centred on what is
       visible. The first word of a phrase shows about 2.6x larger for five
       frames, then snaps to size. With "flash" the background cuts on every
       word between the text colour (with a vignette) and light greys;
       without it the text sits on the background (or a photo / video) with
       a dark outline. Music notes appear one at a time in long pauses. */
    const WORDS = Object.freeze({ bigSeconds: 5 / 30, bigSize: .34, size: .145, maxWidth: .72,
        noteGap: 1.2, noteLead: .25, noteStep: .5,
        // Measured frame by frame: what snaps and what moves.
        slideSeconds: 2 / 30,   // a word added on the same row: the row slides, motion-blurred
        enterSeconds: 2 / 30,   // a new word settles from a slight slant and blur
        ghostSeconds: 1 / 30,   // big word -> normal size: a snap with a one-frame blur trail
        zoomIn: .25,            // "camera" after each word: slow push-in per second ...
        zoomOut: .3,            // ... or a pull-back that eases out ...
        zoomOutTau: .5,         // ... or still
        calmMotion: .17,        // without colour flash (text over video) the camera barely moves
        flickerHz: 30 });
    const WORD_TYPE = { font: size => "400 " + size + "px " + FONTS.narrow, tracking: 0 };
    const LIGHT_SHADES = Object.freeze([0, .05, .1, .16]);
    const stripHyphen = text => String(text).replace(/[-\u2010\u2013]$/u, "");
    const darken = (color, amount) => mix(color, "#000000", amount) || color;

    // A line continues the previous one when it follows it without a pause
    // and repeats its words (the last one may be a hyphenated fragment:
    // "per scappare lonta-" -> "per scappare lontano"). Those words show at
    // once and the new ones keep their timing: the phrase keeps building.
    function sharedPrefix(previous, words) {
        if (!previous || words.length < previous.length) return 0;
        let grew = words.length > previous.length;
        for (let i = 0; i < previous.length; i += 1) {
            const a = previous[i].text.toLocaleLowerCase("it");
            const b = words[i].text.toLocaleLowerCase("it");
            const last = i === previous.length - 1;
            if (a === b) continue;
            if (last && a !== stripHyphen(a) && b.startsWith(stripHyphen(a))) { grew = true; continue; }
            return 0;
        }
        return grew ? previous.length : 0;
    }

    const wordsCache = new WeakMap();
    function prepareWords(timeline, options, seed) {
        let byKey = wordsCache.get(timeline);
        if (!byKey) { byKey = new Map(); wordsCache.set(timeline, byKey); }
        const key = options.flash + "|" + seed;
        if (byKey.has(key)) return byKey.get(key);
        const entries = [];
        let previous = null;
        timeline.forEach((line, index) => {
            if (!String(line?.text || "").trim()) return;
            let words = getWords(line).filter(word => !/^\{(ghost|duo|stack|punch)\}$/i.test(word.text));
            const breaks = new Set();
            const kept = [];
            let slash = null;
            words.forEach(word => {
                if (word.text === "/" || word.text === "|") {
                    // The break takes no time of its own: the next word gets it.
                    breaks.add(kept.length);
                    slash = slash ?? word.start;
                } else {
                    kept.push({ ...word, start: slash === null ? word.start : Math.min(word.start, slash) });
                    slash = null;
                }
            });
            words = kept;
            if (!words.length) return;
            const start = finite(line.displayStart, words[0].start);
            const end = Math.max(start + 0.05, finite(line.displayEnd, words.at(-1).end));
            const glued = previous && start - previous.end <= 0.15
                ? sharedPrefix(previous.words.map(w => ({ text: w.text })), words) : 0;
            words.forEach((word, i) => {
                word.start = i < glued ? start : Math.max(start, word.start);
            });
            if (glued) {
                // Natural timing spread the whole line; give the new words
                // the time that the repeated ones were holding.
                const fresh = words.slice(glued);
                const from = start;
                const to = Math.max(from + 0.05, finite(line.vocalEnd, (fresh.at(-1) || words.at(-1)).end));
                fresh.forEach((word, i) => { word.start = from + (to - from) * i / fresh.length; });
                if (!fresh.length) words.forEach(word => { word.start = start; });
            }
            const entry = { id: String(line.sourceRowId ?? line.lineIndex ?? index), index, ordinal: entries.length,
                words, breaks, start, end, big: !glued, text: words.map(w => w.text).join(" ") };
            entries.push(entry);
            previous = entry;
        });
        // Every word that appears is a cut: one background per cut, never
        // the same twice in a row (text colour about half of the time).
        let last = -1;
        let cut = 0;
        for (const entry of entries) {
            entry.shades = entry.words.map((word, i) => {
                if (i > 0 && word.start === entry.words[i - 1].start) return entry.shades?.[i - 1] ?? last;
                let pick = noise(seed, "flash:" + cut) < .5 ? 0 : 1 + Math.floor(noise(seed, "shade:" + cut) * LIGHT_SHADES.length);
                if (pick === last) pick = pick === 0 ? 1 + (cut % LIGHT_SHADES.length) : 0;
                cut += 1;
                last = pick;
                return pick;
            });
            entry.motions = entry.words.map((word, i) => {
                const roll = noise(seed, "move:" + entry.ordinal + ":" + i);
                return roll < .4 ? "in" : roll < .6 ? "out" : "still";
            });
        }
        if (byKey.size >= 6) byKey.delete(byKey.keys().next().value);
        byKey.set(key, entries);
        return entries;
    }

    function wordsLayout(ctx, entry, width, height, options) {
        let cache = layoutCache.get(ctx);
        if (!cache || cache.generation !== layoutCacheGeneration) {
            cache = { generation: layoutCacheGeneration, map: new Map() };
            layoutCache.set(ctx, cache);
        }
        const key = JSON.stringify(["words", entry.id, entry.text, [...entry.breaks], width, height,
            options.fontScale, options.verticalPosition]);
        if (cache.map.has(key)) return cache.map.get(key);
        const tokens = entry.words.map(word => display(word.text));
        const { widths, space } = measureTokens(ctx, tokens, WORD_TYPE);
        const maxWidth = width * WORDS.maxWidth;
        let size = height * WORDS.size * options.fontScale;
        const rowsFor = sz => {
            const rows = [];
            let row = null;
            widths.forEach((w, i) => {
                const wpx = w * sz / 100;
                const gap = space * sz / 100;
                if (!row || entry.breaks.has(i) || (row.items.length && row.width + gap + wpx > maxWidth)) {
                    row = { items: [], width: 0 };
                    rows.push(row);
                }
                row.width += (row.items.length ? gap : 0) + wpx;
                row.items.push(i);
            });
            return rows;
        };
        let rows = rowsFor(size);
        // Shrink only when a single word is wider than the frame allows or
        // the rows would not fit vertically.
        for (let i = 0; i < 30 && (rows.some(r => r.width > width * .9) || rows.length * size * 1.12 > height * .8); i += 1) {
            size *= .94;
            rows = rowsFor(size);
        }
        const rowOf = [];
        rows.forEach((row, r) => row.items.forEach(i => { rowOf[i] = r; }));
        const layout = { size, rows, rowOf, widths: widths.map(w => w * size / 100), space: space * size / 100,
            bigWidth: widths[0] * size / 100 };
        if (cache.map.size >= 48) cache.map.delete(cache.map.keys().next().value);
        cache.map.set(key, layout);
        return layout;
    }

    // Zoom of the "camera" dt seconds after a word event.
    function zoomAt(kind, dt, amount) {
        if (kind === "in") return 1 + WORDS.zoomIn * amount * Math.max(0, dt);
        if (kind === "out") return 1 + WORDS.zoomOut * amount * Math.exp(-Math.max(0, dt) / WORDS.zoomOutTau);
        return 1;
    }
    // Positions of a set of visible words, centred row by row, scaled by
    // `scale` around the block centre.
    function placeWords(layout, set, width, cy, scale) {
        const shown = layout.rows.map(row => row.items.filter(i => set.has(i))).filter(items => items.length);
        const step = layout.size * 1.12;
        const top = cy - shown.length * step / 2;
        const cx = width / 2;
        const out = new Map();
        shown.forEach((items, r) => {
            const rowWidth = items.reduce((sum, i, k) => sum + layout.widths[i] + (k ? layout.space : 0), 0);
            let x = cx - rowWidth / 2;
            const y = top + r * step + step / 2 + layout.size * .36;
            for (const i of items) {
                out.set(i, { x: cx + (x - cx) * scale, y: cy + (y - cy) * scale, size: layout.size * scale,
                    width: layout.widths[i] * scale, row: r });
                x += layout.widths[i] + layout.space;
            }
        });
        return out;
    }

    function wordsTextOps(ctx, entry, time, width, height, options, color, outline) {
        const layout = wordsLayout(ctx, entry, width, height, options);
        const cy = height * (.5 + options.verticalPosition);
        const amount = (options.flash ? 1 : WORDS.calmMotion) * options.motion;
        const base = { color, tracking: 0, outline: outline ? darken(color, .82) : null };
        // The current word event: the latest word that has started.
        let ev = 0;
        entry.words.forEach((word, i) => { if (time >= word.start) ev = i; });
        while (ev > 0 && entry.words[ev - 1].start === entry.words[ev].start) ev -= 1;
        const evTime = ev === 0 ? entry.start : entry.words[ev].start;
        const visible = new Set(entry.words.map((w, i) => i).filter(i => i === 0 || time >= entry.words[i].start));
        let scale = zoomAt(entry.motions[ev], time - evTime, amount);
        let ghost = 0;
        if (entry.big && ev === 0) {
            // The large first word has a near-constant height on screen
            // (measured), not a fixed multiple of the normal size.
            const fit = Math.max(1, Math.min(WORDS.bigSize * height * options.fontScale / layout.size,
                width * .86 / Math.max(1, layout.bigWidth)));
            const dt = time - entry.start;
            if (dt < WORDS.bigSeconds) scale *= fit;
            else if (dt < WORDS.bigSeconds + WORDS.ghostSeconds) ghost = fit;  // snap, one blurred trail frame
        }
        const now = placeWords(layout, visible, width, cy, scale);
        const ops = [];
        const push = (i, at, extra = {}) => ops.push({ op: "text", ...base, text: display(entry.words[i].text),
            font: WORD_TYPE.font(at.size), x: at.x, y: at.y, size: at.size, lineWidth: at.size * .07, ...extra });
        if (ghost) {
            const trail = placeWords(layout, visible, width, cy, ghost);
            for (const [i, at] of trail) push(i, at, { alpha: .22, blur: at.size * .12, outline: null });
        }
        // Word added: rows that only gained words slide (motion blur); a
        // new row is a snap. The new word settles from a slant and blur.
        const since = time - evTime;
        let before = null;
        if (ev > 0 && since < Math.max(WORDS.slideSeconds, WORDS.enterSeconds)) {
            const prevSet = new Set([...visible].filter(i => entry.words[i].start < evTime || i === 0));
            let prevEv = 0;
            entry.words.forEach((word, i) => { if (word.start < evTime) prevEv = i; });
            while (prevEv > 0 && entry.words[prevEv - 1].start === entry.words[prevEv].start) prevEv -= 1;
            const prevTime = prevEv === 0 ? entry.start : entry.words[prevEv].start;
            before = placeWords(layout, prevSet, width, cy, zoomAt(entry.motions[prevEv], evTime - prevTime, amount));
        }
        const newRows = new Set();
        if (before) for (const i of visible) if (!before.has(i) && ![...before.keys()].some(k => layout.rowOf[k] === layout.rowOf[i])) newRows.add(layout.rowOf[i]);
        for (const [i, at] of now) {
            if (!before) { push(i, at); continue; }
            const fresh = !before.has(i);
            const rowGrew = !newRows.has(layout.rowOf[i]) && [...visible].some(k => !before.has(k) && layout.rowOf[k] === layout.rowOf[i]);
            if (!fresh && rowGrew && since < WORDS.slideSeconds) {
                const q = easeOutCubic(since / WORDS.slideSeconds);
                const from = before.get(i);
                push(i, { ...at, x: from.x + (at.x - from.x) * q, y: from.y + (at.y - from.y) * q },
                    { blur: Math.min(at.size * .07, Math.abs(at.x - from.x) * .08) * (1 - q) });
            } else if (fresh && since < WORDS.enterSeconds) {
                // A new row enters slanted for a frame; a word joining a row
                // only carries the row's motion blur.
                const q = since / WORDS.enterSeconds;
                const ownRow = newRows.has(layout.rowOf[i]);
                push(i, at, { skew: ownRow ? -.28 * (1 - q) : 0, blur: at.size * (ownRow ? .05 : .07) * (1 - q) });
            } else {
                push(i, at);
            }
        }
        return ops;
    }

    function notesOps(entries, time, width, height, options, color, outline) {
        if (!options.notes) return [];
        // Pauses: before the first line and between lines.
        let gapStart = 0;
        let gapEnd = Infinity;
        for (const entry of entries) {
            if (entry.start > time) { gapEnd = entry.start; break; }
            gapStart = Math.max(gapStart, entry.end);
        }
        if (gapEnd === Infinity || gapEnd - gapStart < WORDS.noteGap || time < gapStart) return [];
        const count = clamp(Math.floor((time - gapStart - WORDS.noteLead) / WORDS.noteStep) + 1, 0, 3);
        if (!count) return [];
        const size = height * WORDS.size * options.fontScale * 1.25;
        const kinds = ["single", "beamed", "single"];
        const widths = { single: size * .55, beamed: size * .9 };
        const gap = size * .35;
        const total = kinds.slice(0, count).reduce((sum, k, i) => sum + widths[k] + (i ? gap : 0), 0);
        let x = width / 2 - total / 2;
        const y = height * (.5 + options.verticalPosition);
        const ops = [];
        for (let i = 0; i < count; i += 1) {
            ops.push({ op: "note", kind: kinds[i], x, y, size, color, outline: outline ? darken(color, .82) : null });
            x += widths[kinds[i]] + gap;
        }
        return ops;
    }

    function buildWordsFrame(ctx, timeline, time, width, height, options, seed, stage, ink) {
        const empty = { ops: [], look: null, lineIndex: -1, ordinal: -1 };
        if (!ctx || !(width > 0) || !(height > 0) || !Array.isArray(timeline)) return empty;
        const entries = prepareWords(timeline, options, seed);
        let current = null;
        let shade = -1;
        for (const entry of entries) {
            if (time < entry.start) break;
            entry.words.forEach((word, i) => { if (time >= word.start || i === 0) shade = entry.shades[i]; });
            if (time < entry.end) current = entry;
        }
        const ops = [];
        const frame = { ops, look: current ? "words" : null, lineIndex: current?.index ?? -1,
            ordinal: current?.ordinal ?? -1, style: "words" };
        let fg = ink;
        if (options.flash) {
            const onInk = shade === 0;
            // The flash background also flickers frame to frame: light
            // shades jump between greys, the colour pulses in brightness.
            const tick = Math.floor(time * WORDS.flickerHz);
            const jitter = noise(seed, "flicker:" + tick);
            const bg = shade < 0 ? stage : onInk ? ink
                : darken(stage, clamp(LIGHT_SHADES[shade - 1] + (jitter - .5) * .14 * options.motion, 0, .3));
            ops.push({ op: "bg", color: bg, vignette: onInk ? .26 + .14 * jitter * options.motion : .07 });
            fg = onInk ? stage : darken(ink, .2);
        } else {
            ops.push({ op: "bg", color: stage, media: true });
        }
        const outline = !options.flash;
        if (current) ops.push(...wordsTextOps(ctx, current, time, width, height, options, fg, outline));
        else ops.push(...notesOps(entries, time, width, height, options, fg, outline));
        return frame;
    }

    function notePath(ctx, kind, x, y, size) {
        // Eighth note (♪) or two beamed eighths (♫), baseline-centred on y.
        const head = (cx, cy) => {
            ctx.moveTo(cx + size * .17, cy);
            ctx.ellipse(cx, cy, size * .17, size * .12, -.35, 0, Math.PI * 2);
        };
        const stem = size * .06;
        const headY = y + size * .32;
        const topY = y - size * .55;
        ctx.beginPath();
        if (kind === "beamed") {
            const right = x + size * .9;
            head(x + size * .17, headY);
            head(right - size * .17, headY);
            ctx.rect(x + size * .28, topY, stem, headY - topY);
            ctx.rect(right - size * .06 - stem + size * .0, topY, stem, headY - topY);
            ctx.rect(x + size * .28, topY, right - size * .06 - (x + size * .28), size * .16);
        } else {
            head(x + size * .17, headY);
            ctx.rect(x + size * .28, topY, stem, headY - topY);
            ctx.moveTo(x + size * .28 + stem, topY);
            ctx.quadraticCurveTo(x + size * .62, topY + size * .25, x + size * .5, topY + size * .55);
            ctx.quadraticCurveTo(x + size * .52, topY + size * .3, x + size * .28 + stem, topY + size * .22);
        }
    }

    function starPath(ctx, x, y, r, rot) {
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
            const radius = i % 2 ? r * STAR_INNER : r;
            const angle = -Math.PI / 2 + rot + i * Math.PI / 5;
            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
        }
        ctx.closePath();
    }

    // Executes a display list. textOnly skips background fills (used when the
    // host masks lyrics with media or draws clips underneath).
    // Letters of bundled fonts are made of overlapping pieces: a plain stroke
    // shows the seams inside them. Drawing twice the line and then cutting out
    // the letter leaves only the outer contour.
    let sheet = null;
    function drawOutline(ctx, item) {
        const line = item.lineWidth || 1, page = ctx.canvas?.ownerDocument;
        ctx.strokeStyle = item.color;
        if (!page || !ctx.getTransform) { ctx.lineWidth = line; ctx.strokeText(item.text, item.x, item.y); return; }
        sheet = sheet || page.createElement("canvas");
        const { width, height } = ctx.canvas;
        if (sheet.width !== width || sheet.height !== height) { sheet.width = width; sheet.height = height; }
        const s = sheet.getContext("2d");
        s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = "source-over"; s.clearRect(0, 0, width, height);
        s.setTransform(ctx.getTransform());
        s.font = ctx.font; s.textAlign = ctx.textAlign; s.textBaseline = ctx.textBaseline; s.lineJoin = "round";
        if ("letterSpacing" in ctx) s.letterSpacing = ctx.letterSpacing;
        s.strokeStyle = item.color; s.lineWidth = line * 2; s.strokeText(item.text, item.x, item.y);
        s.globalCompositeOperation = "destination-out"; s.fillStyle = "#000"; s.fillText(item.text, item.x, item.y);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet, 0, 0); ctx.restore();
    }

    function drawOps(ctx, ops, width, height, drawOptions = {}) {
        let depth = 0;
        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.filter = "none";
        ctx.shadowBlur = 0;
        for (const item of ops) {
            if (item.op === "bg") {
                if (drawOptions.textOnly || (item.media && drawOptions.media)) continue;
                ctx.fillStyle = item.color;
                ctx.fillRect(0, 0, width, height);
                if (item.vignette) {
                    const g = ctx.createRadialGradient(width / 2, height * .45, 0, width / 2, height * .45, Math.hypot(width, height) * .6);
                    g.addColorStop(0, "rgba(255,255,255," + (item.vignette * .25) + ")");
                    g.addColorStop(.45, "rgba(0,0,0,0)");
                    g.addColorStop(1, "rgba(0,0,0," + item.vignette + ")");
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, width, height);
                }
            } else if (item.op === "note") {
                ctx.save();
                notePath(ctx, item.kind, item.x, item.y, item.size);
                if (item.outline) {
                    ctx.strokeStyle = item.outline;
                    ctx.lineWidth = item.size * .09;
                    ctx.lineJoin = "round";
                    ctx.stroke();
                }
                ctx.fillStyle = item.color;
                ctx.fill();
                ctx.restore();
            } else if (item.op === "star") {
                if (item.bg && drawOptions.textOnly) continue;
                ctx.fillStyle = item.color;
                starPath(ctx, item.x, item.y, item.r, item.rot);
                ctx.fill();
            } else if (item.op === "clipStar") {
                ctx.save(); depth += 1;
                starPath(ctx, item.x, item.y, item.r, item.rot);
                ctx.clip();
            } else if (item.op === "clipRect") {
                ctx.save(); depth += 1;
                ctx.beginPath();
                ctx.rect(item.x, item.y, Math.max(0, item.w), item.h);
                ctx.clip();
            } else if (item.op === "push") {
                ctx.save(); depth += 1;
                ctx.translate(item.x, item.y);
                ctx.scale(item.scale, item.scale);
                ctx.translate(-item.x, -item.y);
            } else if (item.op === "restore") {
                if (depth > 0) { ctx.restore(); depth -= 1; }
            } else if (item.op === "text") {
                ctx.save();
                ctx.globalAlpha = item.alpha ?? 1;
                ctx.font = item.font;
                setTracking(ctx, item.tracking || 0);
                if (item.blur > .3) ctx.filter = "blur(" + item.blur.toFixed(1) + "px)";
                if (item.skew) {
                    // Slant around the glyph baseline (a one-frame entry move).
                    ctx.translate(item.x, item.y);
                    ctx.transform(1, 0, item.skew, 1, 0, 0);
                    ctx.translate(-item.x, -item.y);
                }
                if (item.rotate) {
                    ctx.translate(item.pivotX ?? item.x, item.y);
                    ctx.rotate(item.rotate);
                    ctx.translate(-(item.pivotX ?? item.x), -item.y);
                }
                if (item.shadow) {
                    // Soft, faint shadow under solid lyrics, as in the reference.
                    ctx.shadowColor = "rgba(0, 0, 0, 0.13)";
                    ctx.shadowBlur = item.shadow;
                    ctx.shadowOffsetY = item.shadow * .12;
                }
                ctx.lineJoin = "round";
                if (item.mode === "stroke") {
                    drawOutline(ctx, item);
                } else {
                    if (item.outline) {
                        // Text over photos and video: dark outline and shadow.
                        ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
                        ctx.shadowBlur = item.size * .12;
                        ctx.shadowOffsetY = item.size * .03;
                        ctx.strokeStyle = item.outline;
                        ctx.lineWidth = item.lineWidth || item.size * .07;
                        ctx.strokeText(item.text, item.x, item.y);
                        ctx.shadowColor = "transparent";
                    }
                    ctx.fillStyle = item.color;
                    if (item.embolden) {
                        ctx.strokeStyle = item.color;
                        ctx.lineWidth = item.embolden;
                        ctx.strokeText(item.text, item.x, item.y);
                        ctx.shadowColor = "transparent";
                    }
                    ctx.fillText(item.text, item.x, item.y);
                }
                ctx.restore();
            }
        }
        while (depth > 0) { ctx.restore(); depth -= 1; }
        ctx.restore();
    }

    return { LOOKS, WIPES, STYLES, WORDS, FONTS, FONT_FILES, INTRO, buildFrame, drawOps, normalize, getWords, clearCache,
        WIPE_SECONDS, PUNCH_SECONDS, FADE_SECONDS };
});
