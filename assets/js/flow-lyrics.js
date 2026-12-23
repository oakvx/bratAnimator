/* Flowing lyrics, in the manner of a music player's lyrics screen: big lines
 * that glide up like a spring, neighbours out of focus, words that fill softly
 * as they are sung, held notes that swell and shine, three dots in the pauses,
 * and a fluid background made from the cover. Used by the Cinematic type and,
 * without blur and dots, by Karaoke.
 *
 * A frame depends only on the time asked for: motion is a sum of springs
 * started by each line, never a simulation. No DOM access.
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratFlowLyrics = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
    const out = t => 1 - Math.pow(1 - clamp(t), 3);

    const FAMILY = '"Brat Flow", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", system-ui, sans-serif';
    // Bundled OFL font (assets/fonts/flow/Inter-OFL.txt), registered by the host.
    const FONT_FILES = Object.freeze([Object.freeze({ family: "Brat Flow", url: "assets/fonts/flow/InterDisplay-Bold.woff2", descriptors: Object.freeze({ weight: "700" }) })]);

    const PAUSE = 4;            // seconds without words that call for the dots
    const SPEED = 9;            // stiffness of the scroll
    const LONG_NOTE = 1;        // seconds after which a word swells
    const ROLE_SIZE = { side: 0.72, background: 0.62, secondary: 0.66 };

    /* Critically damped spring from 0 to 1. */
    function spring(t, speed = SPEED) {
        if (t <= 0) return 0;
        if (t > 40 / speed) return 1;
        return 1 - (1 + speed * t) * Math.exp(-speed * t);
    }

    /* Colour helpers work on #rrggbb. */
    const rgb = hex => { const n = parseInt(String(hex || "#000000").replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0; return [n >> 16, n >> 8 & 255, n & 255]; };
    const rgba = (hex, alpha) => { const [r, g, b] = rgb(hex); return `rgba(${r}, ${g}, ${b}, ${alpha})`; };
    const blend = (a, b, t) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(mix(v, y[i], t)).toString(16).padStart(2, "0")).join(""); };

    // ------------------------------------------------------------- layout
    function rowsOf(ctx, tokens, limit) {
        const rows = [];
        let row = [], width = 0;
        const close = () => {
            while (row.length && row[0].isSpace) { width -= row[0].width; row.shift(); }
            while (row.length && row[row.length - 1].isSpace) { width -= row[row.length - 1].width; row.pop(); }
            if (row.length) {
                let x = 0;
                rows.push({ width: Math.max(1, width), text: row.map(token => token.text).join(""), tokens: row.map(token => { const item = { ...token, x }; x += token.width; return item; }) });
            }
            row = []; width = 0;
        };
        for (const token of tokens) {
            const w = ctx.measureText(token.text).width;
            if (!token.isSpace && row.some(item => !item.isSpace) && width + w > limit) close();
            if (!row.length && token.isSpace) continue;
            row.push({ ...token, width: w }); width += w;
        }
        close();
        return rows;
    }
    const plain = text => (String(text || "").trim().match(/\s+|\S+/g) || []).map(part => ({ text: part, isSpace: !/\S/.test(part), start: 0, end: 1 }));
    /* Rows of a text, made smaller only when it cannot fit. */
    function fit(ctx, tokens, font, size, limit, most) {
        let rows;
        const floor = size * 0.6;
        for (;;) {
            ctx.font = font(size);
            rows = rowsOf(ctx, tokens, limit);
            if (rows.length <= most || size <= floor) break;
            size = Math.max(floor, size * 0.94);
        }
        const widest = Math.max(0, ...rows.map(row => row.width));
        if (widest > limit) { size *= limit / widest; ctx.font = font(size); rows = rowsOf(ctx, tokens, limit * 1.001); }
        return { size, rows };
    }

    let layouts = new WeakMap();
    function clearCache() { layouts = new WeakMap(); }

    /* frame: { timeline, width, height, look, describe(line) } -> stacked items */
    function arrange(ctx, frame) {
        const { timeline, width, height, look, describe } = frame;
        const infos = timeline.map(line => describe(line));
        const key = JSON.stringify([width, height, look.size, look.align, look.pauses, look.side, look.limit, look.tracking, infos]);
        let known = layouts.get(timeline);
        if (!known) layouts.set(timeline, known = new Map());
        if (known.has(key)) return known.get(key);
        const items = [];
        let y = 0;
        const gap = look.size * 0.62;
        const push = item => { item.top = y; item.middle = y + item.lead / 2; y += item.height + gap; items.push(item); };
        const sung = timeline.map((line, index) => ({ line, index })).filter(({ line }) => String(line.text || "").trim());
        sung.forEach(({ line, index }, order) => {
            const info = infos[index], role = line.role || "lead";
            if (role === "side" || role === "background") { if (!look.side) return; }
            const before = order ? (sung[order - 1].line.vocalEnd ?? sung[order - 1].line.displayEnd) : 0;
            if (look.pauses && line.displayStart - before >= PAUSE)
                push({ dots: true, start: order ? before + 0.35 : 0, end: line.displayStart, height: look.size * 0.9, lead: look.size * 0.9, side: false });
            const tokens = line.timedTokens?.length ? line.timedTokens : plain(line.text).map(token => ({ ...token, start: line.displayStart, end: line.vocalEnd ?? line.displayEnd }));
            const weight = role === "lead" ? 700 : 600, font = size => `${weight} ${size}px ${info.family}`;
            const main = fit(ctx, tokens, font, look.size * info.scale * (ROLE_SIZE[role] || 1), look.limit, 4);
            const pitch = main.size * 1.16;
            let tall = main.rows.length * pitch, extra = null;
            if (info.translation) {
                const face = size => `500 ${size}px ${info.translationFamily || info.family}`;
                extra = fit(ctx, plain(info.translation), face, main.size * clamp(info.translationScale || 0.6, 0.1, 1), look.limit, 4);
                extra.font = face(extra.size); extra.pitch = extra.size * 1.22; extra.top = tall + main.size * 0.16;
                tall = extra.top + extra.rows.length * extra.pitch;
            }
            push({ line, index, start: line.displayStart, end: line.vocalEnd ?? line.displayEnd, rows: main.rows, size: main.size, font: font(main.size), pitch, lead: main.rows.length * pitch, height: tall,
                extra, side: role === "side", dim: role === "lead" ? 1 : 0.8 });
        });
        items.sort((a, b) => a.start - b.start || a.top - b.top);
        if (known.size >= 6) known.delete(known.keys().next().value);
        known.set(key, items);
        return items;
    }

    // --------------------------------------------------------------- words
    function drawWord(ctx, token, x, y, size, color, low, high, time, look, act) {
        const length = Math.max(0.001, token.end - token.start), p = clamp((time - token.start) / length);
        const mode = look.word, sungColor = mode === "color" ? look.accent : color;
        const rise = look.lift * size * (time > token.start ? out((time - token.start) / Math.max(0.5, length)) : 0) * act;
        const live = p > 0 && p < 1;
        let dx = 0, scale = 1;
        if (live && mode === "shake") dx = Math.sin(time * 80) * size * 0.025 * look.force;
        if (live && mode === "scale") scale = 1 + Math.sin(p * Math.PI) * 0.10 * look.force;
        if (live && mode === "pop") scale = 1 + Math.max(0, 1 - p * 2.2) * 0.16 * look.force;
        const paint = () => {
            if (p <= 0) { ctx.globalAlpha = low; ctx.fillStyle = color; }
            else if (p >= 1) { ctx.globalAlpha = high; ctx.fillStyle = sungColor; }
            else if (mode === "fade") { ctx.globalAlpha = mix(low, high, p); ctx.fillStyle = color; }
            else {
                // The light moves along the word with a soft edge.
                const soft = Math.min(size * 0.42, token.width * 0.6), edge = x - soft + (token.width + soft * 2) * p;
                const fill = ctx.createLinearGradient(edge - soft, 0, edge + soft, 0);
                fill.addColorStop(0, rgba(sungColor, high)); fill.addColorStop(1, rgba(color, low));
                ctx.globalAlpha = 1; ctx.fillStyle = fill;
            }
        };
        const letters = Array.from(token.text);
        // Emoji, accents typed apart and joined scripts must not be taken to pieces.
        const whole = /\p{Extended_Pictographic}|\p{M}|[\u0590-\u08ff]/u.test(token.text);
        const held = live && look.glow > 0 && length >= LONG_NOTE && letters.length > 1 && letters.length <= 14 && !whole;
        if (held) {
            // A held note swells letter by letter, like a wave, and shines.
            const power = Math.min(1, 0.45 + (length - LONG_NOTE) * 0.4), step = length / (letters.length + 2);
            let before = "";
            letters.forEach((letter, i) => {
                const at = x + ctx.measureText(before).width, w = ctx.measureText(before + letter).width - (at - x);
                before += letter;
                const t = (time - token.start - i * step) / (step * 3), wave = t > 0 && t < 1.6 ? Math.sin(Math.min(1, t / 1.6) * Math.PI) : 0;
                ctx.save();
                paint();
                ctx.shadowColor = rgba(color, 0.75 * wave * look.glow * power); ctx.shadowBlur = size * 0.32 * wave * look.glow * power;
                const k = 1 + 0.10 * wave * power;
                ctx.translate(at + w / 2, y - rise - size * 0.045 * wave * power); ctx.scale(k, k); ctx.translate(-(at + w / 2), 0);
                ctx.fillText(letter, at, 0);
                ctx.restore();
            });
            return;
        }
        ctx.save();
        paint();
        if (live && look.glow > 0) {
            const shine = (mode === "glow" ? 1 + look.force : 0.4) * look.glow * Math.sin(p * Math.PI);
            ctx.shadowColor = rgba(color, clamp(0.5 * shine)); ctx.shadowBlur = size * 0.24 * shine;
        }
        ctx.translate(x + token.width / 2 + dx, y - rise); ctx.scale(scale, scale); ctx.translate(-(x + token.width / 2), 0);
        ctx.fillText(token.text, x, 0);
        ctx.restore();
    }

    /* Three dots that breathe and light up one after the other. */
    function drawDots(ctx, item, x, y, size, color, time, align) {
        const length = item.end - item.start, t = time - item.start, left = item.end - time;
        if (t < 0 || left < 0) return;
        const show = out(t / 0.5) * smooth(left / 0.35), breath = 1 + 0.10 * Math.sin(time * 2.1) + 0.28 * smooth(1 - (left - 0.35) / 0.5) * smooth(left / 0.35);
        const r = size * 0.14, step = size * 0.46, first = align === "center" ? x - step : align === "right" ? x - step * 2 - r : x + r;
        ctx.save();
        ctx.translate(first + step, y); ctx.scale(breath * show, breath * show);
        ctx.fillStyle = color;
        for (let i = 0; i < 3; i++) {
            ctx.globalAlpha = show * (0.28 + 0.72 * smooth(t / Math.max(0.5, length - 0.6) * 3 - i));
            ctx.beginPath(); ctx.arc((i - 1) * step, 0, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    /* look: size, align, x, limit, anchor, dim, rest, blur, glow, lift, fade, words, word, force, accent,
     *       pauses, side, stagger, always, tracking, haze. pulse: scale of the text on the beat. */
    function draw(ctx, frame) {
        const { width, height, time, look, pulse = 1 } = frame;
        ctx.save();
        ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
        try { ctx.letterSpacing = look.tracking; } catch { /* older browsers */ }
        const items = arrange(ctx, frame);
        let last = -1;
        for (let i = 0; i < items.length && items[i].start <= time; i++) last = i;
        if (!items.length || (last < 0 && !look.always)) { ctx.restore(); return { active: -1, items }; }
        // Springs still moving: only the most recent changes of line matter.
        const recent = [];
        for (let k = Math.max(1, last - 12); k <= last; k++) recent.push(k);
        const settled = Math.max(0, recent.length ? recent[0] - 1 : last);
        let focus = settled;
        for (const k of recent) focus += spring(time - items[k].start);
        const anchor = height * look.anchor;
        items.forEach((item, i) => {
            let scroll = items[settled].middle;
            for (const k of recent) scroll += (items[k].middle - items[k - 1].middle) * spring(time - items[k].start - look.stagger * clamp(i - k, 0, 7));
            const middle = anchor + item.middle - scroll, top = middle - item.lead / 2;
            if (top > height * 1.05 || top + item.height < -height * 0.05) return;
            const on = spring(time - item.start, SPEED * 1.1), off = i + 1 < items.length ? spring(time - items[i + 1].start, SPEED * 1.1) : 0;
            const act = i > last ? 0 : clamp(on - off);
            const align = item.side ? (look.align === "right" ? "left" : "right") : look.align;
            const x = align === "center" ? look.x + look.limit / 2 : align === "right" ? look.x + look.limit : look.x;
            // Lines dissolve near the top and the bottom of the frame.
            const centre = top + item.height / 2, edge = look.fade ? smooth((centre / height + 0.02) / look.fade) * smooth((1.02 - centre / height) / look.fade) : 1;
            if (edge <= 0.01) return;
            if (item.dots) { ctx.save(); ctx.globalAlpha = edge; drawDots(ctx, item, x, middle, look.size, look.color, time, align); ctx.restore(); return; }
            const far = Math.abs(i - focus), scale = mix(look.rest, 1, act) * pulse;
            const haze = look.blur * item.size * clamp(far * 0.05, 0, 0.16) * (1 - act) + look.haze;
            const low = look.dim * item.dim * edge * (1 - 0.35 * clamp((far - 1) / 6));
            ctx.save();
            if (haze > 0.3) ctx.filter = `blur(${haze.toFixed(2)}px)`;
            ctx.translate(x, middle); ctx.scale(scale, scale); ctx.translate(-x, -middle);
            ctx.font = item.font;
            const { color, extraColor } = frame.tint(item.line), words = look.words && act > 0.001 && i <= last;
            item.rows.forEach((row, r) => {
                const y = top + (r + 0.5) * item.pitch + item.size * 0.36, left = align === "center" ? x - row.width / 2 : align === "right" ? x - row.width : x;
                if (!words) {
                    ctx.globalAlpha = mix(low, edge, act); ctx.fillStyle = color;
                    ctx.fillText(row.text, left, y);
                    return;
                }
                const quiet = mix(low, Math.max(low, look.dim * 1.12) * edge, act), bright = mix(low, edge, act);
                for (const token of row.tokens) if (!token.isSpace) drawWord(ctx, token, left + token.x, y, item.size, color, quiet, bright, Math.min(time, item.end), look, act);
            });
            if (item.extra) {
                ctx.font = item.extra.font; ctx.fillStyle = extraColor || color; ctx.globalAlpha = mix(low, 0.82 * edge, act);
                item.extra.rows.forEach((row, r) => ctx.fillText(row.text, align === "center" ? x - row.width / 2 : align === "right" ? x - row.width : x, top + item.extra.top + (r + 0.78) * item.extra.pitch));
            }
            ctx.restore();
        });
        ctx.restore();
        return { active: last, items };
    }

    // ---------------------------------------------------------- background
    /* Slow clouds of colour. They come from the cover when there is one,
     * otherwise from the project colours. sheets: two small canvases to reuse. */
    function backdrop(ctx, { width, height, time, bg, second, cover, motion = 1, sheets }) {
        const [small, tiny] = sheets, w = 96, h = Math.max(24, Math.round(96 * height / width));
        if (small.width !== w || small.height !== h) { small.width = w; small.height = h; }
        const c = small.getContext("2d"), t = time * (0.05 + 0.13 * motion);
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.filter = "none";
        const long = Math.hypot(w, h);
        if (cover) {
            // Copies of the cover, reduced to a few pixels, turning at different speeds.
            if (tiny.width !== 20) { tiny.width = 20; tiny.height = 20; }
            const s = tiny.getContext("2d");
            s.imageSmoothingEnabled = true; s.imageSmoothingQuality = "high";
            const cw = cover.videoWidth || cover.naturalWidth || cover.width, ch = cover.videoHeight || cover.naturalHeight || cover.height, side = Math.min(cw, ch);
            s.drawImage(cover, (cw - side) / 2, (ch - side) / 2, side, side, 0, 0, 20, 20);
            c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
            c.drawImage(tiny, w / 2 - long * 0.6, h / 2 - long * 0.6, long * 1.2, long * 1.2);
            [[0.24, 0.20, 0.95, 1], [0.82, 0.34, 0.8, -1.35], [0.32, 0.86, 1.05, -0.8], [0.76, 0.84, 0.75, 1.7]].forEach(([x, y, size, speed], i) => {
                c.save(); c.globalAlpha = 0.72;
                c.translate(w * (x + 0.08 * Math.sin(t * 1.3 + i * 2)), h * (y + 0.07 * Math.cos(t * 1.1 + i))); c.rotate(t * speed + i * 1.9);
                const d = long * size * 0.62; c.beginPath(); c.arc(0, 0, d / 2, 0, 7); c.clip(); c.drawImage(tiny, -d / 2, -d / 2, d, d); c.restore();
            });
        } else {
            c.fillStyle = blend(bg, "#000000", 0.42); c.fillRect(0, 0, w, h);
            [[0.78, 0.90, 0.60, blend(bg, "#ffffff", 0.10), -0.7], [0.14, 0.12, 0.60, blend(bg, "#ffffff", 0.20), 1], [0.50, 0.46, 0.40, blend(bg, "#000000", 0.45), 1.6], [0.92, 0.22, 0.56, second, -1.2], [0.10, 0.80, 0.60, blend(second, "#ffffff", 0.08), 0.9]].forEach(([x, y, r, color, speed], i) => {
                const px = w * (x + 0.15 * Math.sin(t * speed + i * 1.7)), py = h * (y + 0.12 * Math.cos(t * speed * 0.8 + i)), size = long * r * 0.86, g = c.createRadialGradient(px, py, 0, px, py, size);
                g.addColorStop(0, rgba(color, 0.95)); g.addColorStop(0.45, rgba(color, 0.5)); g.addColorStop(1, rgba(color, 0));
                c.fillStyle = g; c.fillRect(0, 0, w, h);
            });
        }
        ctx.save();
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        const soft = Math.max(width, height) * (cover ? 0.045 : 0.02);
        ctx.filter = `blur(${soft.toFixed(1)}px)` + (cover ? " saturate(1.65)" : "");
        ctx.drawImage(small, -soft * 2, -soft * 2, width + soft * 4, height + soft * 4);
        ctx.filter = "none";
        ctx.fillStyle = `rgba(0, 0, 0, ${cover ? 0.38 : 0.16})`; ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }

    return { FAMILY, FONT_FILES, draw, backdrop, spring, clearCache };
});
