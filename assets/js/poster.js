/* Poster mode: one lyric line per card, two colours swapping on every line,
   four typographic looks and a star mark. DOM-free and deterministic: the
   frame is a pure function of timeline, time, size, style, seed and palette.
   buildFrame() returns a display list that app.js executes on Canvas 2D,
   so preview, PNG frames and MP4/WebM exports draw the same pixels. */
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
        sans: '"Brat Poster Sans", "Poppins", "Arial Black", Arial, sans-serif',
        condensed: '"Brat Poster Condensed", "Bebas Neue", "Arial Narrow", Impact, sans-serif',
        serif: '"Brat Poster Serif", "Abril Fatface", Georgia, serif',
        script: '"Brat Poster Script", "Great Vibes", "Brush Script MT", cursive'
    });
    // Bundled OFL fonts (see assets/fonts/poster/*-OFL.txt). Paths are
    // relative to the app root; the host registers them with FontFace.
    const FONT_FILES = Object.freeze([
        { family: "Brat Poster Sans", url: "assets/fonts/poster/Poppins-ExtraBoldItalic.woff2", descriptors: { style: "italic", weight: "800" } },
        { family: "Brat Poster Condensed", url: "assets/fonts/poster/BebasNeue-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Poster Serif", url: "assets/fonts/poster/AbrilFatface-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Poster Script", url: "assets/fonts/poster/GreatVibes-Regular.woff2", descriptors: { weight: "400" } }
    ].map(Object.freeze));
    const FONT_OF = {
        ghost: size => "italic 800 " + size + "px " + FONTS.sans,
        stack: size => "400 " + size + "px " + FONTS.serif,
        duo: size => "400 " + size + "px " + FONTS.condensed,
        punch: size => "400 " + size + "px " + FONTS.condensed,
        script: size => "400 " + size + "px " + FONTS.script
    };
    const WIPE_SECONDS = 0.9;
    const PUNCH_SECONDS = 0.32;
    const PUNCH_ZOOM = 7;
    const SCRIPT_SECONDS = 0.55;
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
    const easeOutQuart = p => 1 - Math.pow(1 - p, 4);

    function normalize(style) {
        return {
            look: ["auto", ...LOOKS].includes(style?.posterLook) ? style.posterLook : "auto",
            wipe: WIPES.includes(style?.posterWipe) ? style.posterWipe : "first",
            star: style?.posterStar !== false,
            ghost: clamp(finite(style?.posterGhost, 0.34), 0.1, 0.7),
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
            const words = getWords(line);
            if (!words.length) return;
            const ordinal = entries.length;
            const look = chooseLook(options.look, words, ordinal, previousLook, seed);
            const start = finite(line.displayStart, words[0].start);
            const end = Math.max(start + 0.05, finite(line.displayEnd, words.at(-1).end));
            const wipe = options.wipe === "every" || (options.wipe === "first" && ordinal === 0);
            // The wipe runs in the lead-in when there is room, so the first
            // word is never delayed; otherwise it overlaps the line start and
            // the new line is drawn inside the growing star.
            const wipeStart = Math.max(Math.min(previousEnd, start), start - WIPE_SECONDS, 0);
            const wipeEnd = Math.max(wipeStart + Math.min(WIPE_SECONDS, end - wipeStart), start);
            entries.push({
                id: String(line.sourceRowId ?? line.lineIndex ?? index), index, ordinal, look, words,
                text: words.map(word => word.text).join(" "), start, end, wipe, wipeStart, wipeEnd
            });
            previousLook = look;
            previousEnd = end;
        });
        if (byKey.size >= 6) byKey.delete(byKey.keys().next().value);
        byKey.set(key, entries);
        return entries;
    }

    // Widths scale linearly with the font size: measure once at 100 px.
    function measureTokens(ctx, tokens, fontOf) {
        ctx.font = fontOf(100);
        const space = Math.max(1, ctx.measureText(" ").width);
        return { widths: tokens.map(token => Math.max(1, ctx.measureText(token).width)), space };
    }
    function wrap(widths, space, size, maxWidth) {
        const rows = [];
        let row = null;
        widths.forEach((w100, index) => {
            const width = w100 * size / 100;
            const gap = space * size / 100;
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
        const rows = wrap(widths, space, size, box.maxWidth);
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
    function placeTokens(ctx, tokens, fontOf, box, cx, cy) {
        const { widths, space } = measureTokens(ctx, tokens, fontOf);
        const size = fitSize(widths, space, box);
        const rows = wrap(widths, space, size, box.maxRows === Infinity || fits(widths, space, size, box)
            ? box.maxWidth : Infinity);
        const step = size * box.lineHeight;
        const top = cy - rows.length * step / 2;
        const items = [];
        rows.forEach((row, rowIndex) => {
            let x = cx - row.width / 2;
            const y = top + rowIndex * step + step * .5 + size * .34;
            for (const index of row.items) {
                const width = widths[index] * size / 100;
                items.push({ index, text: tokens[index], x, y, width, size, font: fontOf(size) });
                x += width + space * size / 100;
            }
        });
        return { size, items: items.sort((a, b) => a.index - b.index) };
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
    function measureLook(ctx, entry, width, height, options) {
        const scale = options.fontScale;
        const cx = width / 2;
        const cy = height * (.46 + options.verticalPosition);
        const tokens = entry.words.map(word => word.text);
        if (entry.look === "ghost") {
            return placeTokens(ctx, tokens, FONT_OF.ghost, {
                maxWidth: width * .84, maxHeight: height * .36, lineHeight: 1.04, maxRows: Infinity,
                cap: Math.min(width * .15, height * .088) * scale
            }, cx, cy);
        }
        if (entry.look === "stack") {
            return placeTokens(ctx, tokens, FONT_OF.stack, {
                maxWidth: width * .86, maxHeight: height * .42, lineHeight: 1.02, maxRows: Infinity,
                cap: Math.min(width * .15, height * .088) * scale
            }, cx, cy);
        }
        const caps = tokens.map(token => token.toLocaleUpperCase());
        if (entry.look === "punch") {
            return placeTokens(ctx, caps, FONT_OF.punch, {
                maxWidth: width * .9, maxHeight: height * .26, lineHeight: .92, maxRows: 2,
                cap: Math.min(height * .16, width * .4) * scale
            }, cx, cy);
        }
        // duo: pale condensed capitals with the last word in script on top.
        const base = placeTokens(ctx, caps, FONT_OF.duo, {
            maxWidth: width * .86, maxHeight: height * .3, lineHeight: .92, maxRows: 2,
            cap: Math.min(height * .26, width * .6) * scale
        }, cx, cy);
        const last = base.items.at(-1);
        const scriptText = tokens.at(-1).toLocaleLowerCase();
        ctx.font = FONT_OF.script(100);
        const w100 = Math.max(1, ctx.measureText(scriptText).width);
        const scriptSize = Math.max(4, Math.min(base.size * 1.02, width * .9 * 100 / w100));
        const scriptWidth = w100 * scriptSize / 100;
        const center = clamp(last.x + last.width / 2, width * .05 + scriptWidth / 2, width * .95 - scriptWidth / 2);
        const script = {
            text: scriptText, size: scriptSize, font: FONT_OF.script(scriptSize), width: scriptWidth,
            x: center - scriptWidth / 2, y: last.y - base.size * .1, rotate: -0.07
        };
        return { ...base, script };
    }

    function starOp(op, x, y, r, rot, extra = {}) {
        return { op, x, y, r, rot, ...extra };
    }
    function revealedCount(words, time) {
        let count = 0;
        while (count < words.length && time >= words[count].start) count += 1;
        return count;
    }

    function lineOps(ctx, entry, time, width, height, options, fg) {
        const layout = layoutFor(ctx, entry, width, height, options);
        const shown = revealedCount(entry.words, time);
        const ops = [];
        if (entry.look === "ghost") {
            const active = Math.max(0, shown - 1);
            for (const item of layout.items) {
                const solid = shown > 0 && item.index === active;
                ops.push({
                    op: "text", text: item.text, x: item.x, y: item.y, font: item.font, color: fg,
                    alpha: solid ? 1 : options.ghost, mode: solid ? "fill" : "stroke",
                    lineWidth: Math.max(1, item.size * .024)
                });
            }
            return ops;
        }
        if (entry.look === "stack" || entry.look === "punch") {
            const visible = layout.items.filter(item => item.index < shown);
            if (!visible.length) return ops;
            let zoomed = false;
            if (entry.look === "punch") {
                const p = clamp((time - entry.words[0].start) / PUNCH_SECONDS, 0, 1);
                if (p < 1) {
                    const first = layout.items[0];
                    ops.push({ op: "push", x: first.x + first.width / 2, y: first.y - first.size * .34,
                        scale: PUNCH_ZOOM + (1 - PUNCH_ZOOM) * easeOutQuart(p) });
                    zoomed = true;
                }
            }
            for (const item of visible) ops.push({
                op: "text", text: item.text, x: item.x, y: item.y, font: item.font, color: fg, alpha: 1, mode: "fill"
            });
            if (zoomed) ops.push({ op: "restore" });
            return ops;
        }
        for (const item of layout.items) {
            if (item.index >= shown) continue;
            ops.push({ op: "text", text: item.text, x: item.x, y: item.y, font: item.font, color: fg,
                alpha: options.ghost, mode: "fill" });
        }
        if (shown === entry.words.length) {
            const start = entry.words.at(-1).start;
            const p = easeInOut(clamp((time - start) / SCRIPT_SECONDS, 0, 1));
            if (p > 0) {
                const s = layout.script;
                const pad = s.size * .6;
                const clip = p < 1;
                if (clip) ops.push({ op: "clipRect", x: s.x - pad, y: s.y - s.size * 1.4,
                    w: (s.width + pad * 2) * p, h: s.size * 2.2 });
                ops.push({ op: "text", text: s.text, x: s.x, y: s.y, font: s.font, color: fg, alpha: 1,
                    mode: "fill", rotate: s.rotate, pivotX: s.x + s.width / 2 });
                if (clip) ops.push({ op: "restore" });
            }
        }
        return ops;
    }

    function markOps(width, height, options, fg) {
        if (!options.star) return [];
        return [starOp("star", width / 2, height * .885, Math.min(width, height) * .028, 0, { color: fg })];
    }

    function buildFrame(ctx, timeline, time, width, height, style, seed = 1337, palette = {}) {
        const options = normalize(style);
        const stage = palette.stage || "#f7f7f5";
        const ink = palette.text || "#00b4d4";
        const bgFor = k => k < 0 || k % 2 === 1 ? stage : ink;
        const fgFor = k => k < 0 || k % 2 === 1 ? ink : stage;
        const empty = { ops: [], look: null, lineIndex: -1, ordinal: -1 };
        if (!ctx || !(width > 0) || !(height > 0) || !Array.isArray(timeline)) return empty;
        const entries = prepare(timeline, options, seed);
        let started = -1;
        let current = null;
        let wiping = null;
        for (const entry of entries) {
            if (time >= entry.start) started = entry.ordinal;
            if (time >= entry.start && time < entry.end) current = entry;
            if (entry.wipe && time >= entry.wipeStart && time < entry.wipeEnd) wiping = entry;
        }
        const ops = [];
        const frame = { ops, look: current?.look ?? null, lineIndex: current?.index ?? -1, ordinal: started };
        if (!wiping) {
            ops.push({ op: "bg", color: bgFor(started) });
            if (current) ops.push(...lineOps(ctx, current, time, width, height, options, fgFor(current.ordinal)));
            ops.push(...markOps(width, height, options, fgFor(started)));
            return frame;
        }
        // Star wipe: the star grows from the mark, turns and fills the frame
        // with the next line's background; the new line is drawn inside it.
        const before = wiping.ordinal - 1;
        ops.push({ op: "bg", color: bgFor(before) });
        // The growing star replaces the mark, so the old mark is not drawn.
        if (current && current !== wiping)
            ops.push(...lineOps(ctx, current, time, width, height, options, fgFor(current.ordinal)));
        const p = clamp((time - wiping.wipeStart) / Math.max(0.01, wiping.wipeEnd - wiping.wipeStart), 0, 1);
        const markR = options.star ? Math.min(width, height) * .028 : 0;
        const cover = Math.hypot(width, height) / (STAR_INNER * Math.cos(Math.PI / 5)) * 1.04;
        const move = easeInOut(p);
        const x = width / 2;
        const y = height * .885 + (height * .5 - height * .885) * move;
        const r = markR + (cover - markR) * easeInCubic(p);
        const rot = 0.75 * move;
        ops.push(starOp("star", x, y, r, rot, { color: bgFor(wiping.ordinal), bg: true }));
        ops.push(starOp("clipStar", x, y, r, rot));
        if (current === wiping)
            ops.push(...lineOps(ctx, wiping, time, width, height, options, fgFor(wiping.ordinal)));
        ops.push(...markOps(width, height, options, fgFor(wiping.ordinal)));
        ops.push({ op: "restore" });
        return frame;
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
    // host masks lyrics with media).
    function drawOps(ctx, ops, width, height, drawOptions = {}) {
        let depth = 0;
        ctx.save();
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.filter = "none";
        ctx.shadowBlur = 0;
        for (const item of ops) {
            if (item.op === "bg") {
                if (drawOptions.textOnly) continue;
                ctx.fillStyle = item.color;
                ctx.fillRect(0, 0, width, height);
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
                if (item.rotate) {
                    ctx.translate(item.pivotX ?? item.x, item.y);
                    ctx.rotate(item.rotate);
                    ctx.translate(-(item.pivotX ?? item.x), -item.y);
                }
                if (item.mode === "stroke") {
                    ctx.strokeStyle = item.color;
                    ctx.lineWidth = item.lineWidth || 1;
                    ctx.lineJoin = "round";
                    ctx.strokeText(item.text, item.x, item.y);
                } else {
                    ctx.fillStyle = item.color;
                    ctx.fillText(item.text, item.x, item.y);
                }
                ctx.restore();
            }
        }
        while (depth > 0) { ctx.restore(); depth -= 1; }
        ctx.restore();
    }

    return { LOOKS, WIPES, FONTS, FONT_FILES, buildFrame, drawOps, normalize, getWords, clearCache,
        WIPE_SECONDS, PUNCH_SECONDS };
});
