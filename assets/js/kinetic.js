/* Kinetic collage: deterministic, resolution-independent word layouts.
   This module has no DOM dependencies and is shared by preview and all exports. */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratKinetic = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
    const finite = (n, fallback) => Number.isFinite(Number(n)) ? Number(n) : fallback;
    function hash(source) {
        let h = 2166136261;
        for (const c of String(source)) {
            h ^= c.codePointAt(0);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }
    function noise(seed, salt) {
        let v = hash(String(seed) + ":" + salt) + 0x6D2B79F5 | 0;
        v = Math.imul(v ^ v >>> 15, v | 1);
        v ^= v + Math.imul(v ^ v >>> 7, v | 61);
        return ((v ^ v >>> 14) >>> 0) / 4294967296;
    }
    function normalize(style) {
        return {
            maxWords: clamp(Math.round(finite(style?.kineticWords, 6)), 2, 9),
            variation: clamp(finite(style?.kineticVariation, 72), 0, 100) / 100,
            motion: clamp(finite(style?.kineticMotion, 55), 0, 100) / 100,
            // "scatter" is the first version, kept for the projects made with it.
            look: style?.kineticLook === "wall" ? "wall" : "scatter",
            faces: style?.kineticFaces === "project" ? "project" : "mixed",
            fontScale: clamp(finite(style?.fontScale, 1), 0.1, 2),
            fontFamily: String(style?.fontFamily || "Arial, Helvetica, sans-serif"),
            positionX: clamp(finite(style?.positionX, 0), -0.25, 0.25),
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
        const duration = Math.max(0.1, finite(line.vocalEnd, start + 2) - start);
        return pieces.map((text, index) => ({
            text, start: start + duration * index / pieces.length,
            end: start + duration * (index + 1) / pieces.length
        }));
    }
    // A compact typographic cluster is built once for each word group.
    // Its geometry NEVER depends on the current playback time: words appear
    // incrementally, without recentering, blur, crossfades or opacity flashing.
    function rowCounts(count, sceneSeed) {
        // Legacy public helper retained for older projects/tests. Rendering no
        // longer uses line/row grouping: boxes are packed in two dimensions.
        if (count < 1) return [];
        if (count <= 2) return Array(count).fill(1);
        return Array.from({ length: Math.ceil(count / 3) }, (_, index) =>
            Math.min(3, count - index * 3));
    }
    function intersects(a, b, gap = 0) {
        return a.x < b.x + b.width + gap && a.x + a.width + gap > b.x
            && a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
    }
    function unionBounds(boxes) {
        const left = Math.min(...boxes.map(box => box.x));
        const right = Math.max(...boxes.map(box => box.x + box.width));
        const top = Math.min(...boxes.map(box => box.y));
        const bottom = Math.max(...boxes.map(box => box.y + box.height));
        return { left, right, top, bottom, width: right - left, height: bottom - top };
    }
    function candidates(box, placed, gap, seed) {
        const choices = [];
        function add(x, y) { choices.push({ x, y, width: box.width, height: box.height }); }
        for (const existing of placed) {
            const horizontal = [
                existing.y,
                existing.y + (existing.height - box.height) * 0.5,
                existing.y + existing.height - box.height
            ];
            const vertical = [
                existing.x,
                existing.x + (existing.width - box.width) * 0.5,
                existing.x + existing.width - box.width
            ];
            for (const y of horizontal) {
                add(existing.x + existing.width + gap, y);
                add(existing.x - box.width - gap, y);
            }
            for (const x of vertical) {
                add(x, existing.y + existing.height + gap);
                add(x, existing.y - box.height - gap);
            }
        }
        return choices.filter(candidate =>
            placed.every(other => !intersects(candidate, other, gap * 0.55)));
    }
    function compactPlacement(measured, seed, shortSide, targetAspect) {
        // Place dominant words first, then dock smaller tokens against the
        // nearest edges. This produces the screenshot-like "interlocked" mass
        // instead of equal-width rows or scattered independent coordinates.
        const order = measured.slice().sort((a, b) =>
            b.width * b.height - a.width * a.height || a.index - b.index);
        const placed = [];
        const gap = Math.max(2, shortSide * 0.006);
        for (const item of order) {
            const box = { ...item, x: 0, y: 0 };
            if (!placed.length) { placed.push(box); continue; }
            const options = candidates(box, placed, gap, seed);
            let winner = null;
            let best = Infinity;
            const previousBounds = unionBounds(placed);
            for (let i = 0; i < options.length; i += 1) {
                const candidate = options[i];
                const left = Math.min(previousBounds.left, candidate.x);
                const right = Math.max(previousBounds.right, candidate.x + candidate.width);
                const top = Math.min(previousBounds.top, candidate.y);
                const bottom = Math.max(previousBounds.bottom, candidate.y + candidate.height);
                const bounds = { left, right, top, bottom, width: right - left, height: bottom - top };
                const area = bounds.width * bounds.height;
                const ratio = bounds.width / Math.max(bounds.height, 1);
                const aspectPenalty = Math.abs(Math.log(ratio / targetAspect));
                const cx = candidate.x + candidate.width / 2;
                const cy = candidate.y + candidate.height / 2;
                const radial = Math.hypot(cx - (bounds.left + bounds.right) / 2,
                    cy - (bounds.top + bounds.bottom) / 2);
                // Candidate jitter is deterministic and small compared to area:
                // randomness shapes the cluster without sacrificing packing.
                const jitter = (noise(seed, "dock:" + item.index + ":" + i) - .5) * .10;
                const score = area * (1 + .20 * aspectPenalty + jitter)
                    + radial * shortSide * .18;
                if (score < best) { best = score; winner = candidate; }
            }
            // The candidate set is nonempty: placement to the right of the
            // rightmost box is always available, even at extreme font sizes.
            placed.push({ ...box, ...(winner || { x: Math.max(...placed.map(p => p.x + p.width)) + gap, y: 0 }) });
        }
        return placed.sort((a, b) => a.index - b.index);
    }
    function measureScene(ctx, chosen, width, height, options, sceneSeed) {
        const shortSide = Math.min(width, height);
        const base = Math.min(width * .17, height * .30) * options.fontScale;
        const patterns = [1.27, .53, 1.03, .62, 1.40, .48, .91, .71, 1.22];
        const measured = chosen.map((word, index) => {
            const randomness = .83 + noise(sceneSeed, "size:" + index + ":" + word.text) * .39;
            const pattern = patterns[(index + Math.floor(noise(sceneSeed, "style") * 4)) % patterns.length];
            const ratio = 1 + (pattern * randomness - 1) * options.variation;
            const size = Math.max(4, base * ratio);
            ctx.font = "400 " + size + "px " + options.fontFamily;
            return {
                index, text: word.text, start: word.start, size,
                width: Math.max(1, ctx.measureText(word.text).width),
                height: size * 1.02
            };
        });
        const boxes = compactPlacement(measured, sceneSeed, shortSide,
            clamp(width / height * .90, .85, 2.25));
        const bounds = unionBounds(boxes);
        // Keep a safe area in every aspect ratio, including portrait TikTok.
        const safeWidth = width * .79;
        const safeHeight = height * .63;
        const scale = Math.min(1, safeWidth / Math.max(bounds.width, 1),
            safeHeight / Math.max(bounds.height, 1));
        const scaledWidth = bounds.width * scale;
        const scaledHeight = bounds.height * scale;
        const cx = clamp(width * (.5 + options.positionX), width * .105 + scaledWidth / 2,
            width * .895 - scaledWidth / 2);
        const cy = clamp(height * (.5 + options.verticalPosition), height * .185 + scaledHeight / 2,
            height * .815 - scaledHeight / 2);
        const left = cx - scaledWidth / 2;
        const top = cy - scaledHeight / 2;
        return boxes.map(box => {
            const x = left + (box.x - bounds.left) * scale;
            const y = top + (box.y - bounds.top) * scale;
            const w = box.width * scale;
            const size = box.size * scale;
            return {
                text: box.text, start: box.start,
                size, x: x + w / 2,
                // Alphabetic baseline, approximately 80% from box top.
                y: y + size * .81,
                width: w,
                bounds: {
                    left: x, right: x + w,
                    top: y, bottom: y + box.height * scale
                }
            };
        });
    }
    // The full verse layout is measured once, not again on every video frame.
    // Cache is bounded and scoped to each CanvasRenderingContext2D.
    let geometryCache = new WeakMap();
    // Only the trusted app path caches by timeline identity. Public callers
    // may edit timeline arrays in place, so their original path stays fresh.
    const timelineCache = new WeakMap();
    function clearGeometryCache() { geometryCache = new WeakMap(); }
    function cachedScene(ctx, words, width, height, options, sceneSeed, wordsKey = null) {
        let cache = geometryCache.get(ctx);
        if (!cache) {
            cache = new Map();
            geometryCache.set(ctx, cache);
        }
        const key = JSON.stringify([sceneSeed, width, height, options,
            wordsKey ?? JSON.stringify(words.map(word => [word.text, word.start, word.end]))]);
        if (cache.has(key)) return cache.get(key);
        const layout = measureScene(ctx, words, width, height, options, sceneSeed);
        if (cache.size >= 12) cache.delete(cache.keys().next().value);
        cache.set(key, layout);
        return layout;
    }
    function buildFrame(ctx, line, time, width, height, style, seed = 1337) {
        if (!ctx || width <= 0 || height <= 0 || !line) return { groups: [], activeIndex: -1 };
        const options = normalize(style);
        const words = getWords(line);
        return renderWords(ctx, line, words, time, width, height, options, seed);
    }

    function renderWords(ctx, line, words, time, width, height, options, seed, wordsKey = null) {
        if (!words.length) return { groups: [], activeIndex: -1 };
        let active = -1;
        for (let i = 0; i < words.length; i += 1) {
            if (time >= words[i].start) active = i;
            else break;
        }
        if (active < 0) return { groups: [], activeIndex: -1 };
        // One entire stanza occupies exactly one canvas composition, regardless
        // of word count. Every word has a fixed position for the whole stanza.
        const sceneSeed = String(seed) + ":" +
            (line.sourceRowId || line.lineIndex || line.displayStart || line.text || "") +
            ":stanza";
        const layout = cachedScene(ctx, words, width, height, options, sceneSeed, wordsKey);
        // Instant, opaque reveal at each word's timestamp. No fade, scale pulse,
        // opacity transition or repeated whole-frame flash for rapid lyrics.
        const revealed = layout.filter(node => time >= node.start);
        return {
            groups: [{ nodes: revealed, alpha: 1, translateY: 0 }],
            activeIndex: active,
            activeWord: words[active].text,
            sceneIndex: 0
        };
    }
    // A stanza is a stable, isolated scene. Blank LRC lines and named section
    // headers produce stanzaIndex in the parser; long pauses are a fallback
    // for providers that strip those separators when importing lyrics.
    function startsNewStanza(previous, next) {
        if (!previous || !next || !String(previous.text || "").trim()
            || !String(next.text || "").trim()) return true;
        if (Number.isInteger(previous.stanzaIndex) && Number.isInteger(next.stanzaIndex)
            && previous.stanzaIndex !== next.stanzaIndex) return true;
        const vocalEnd = finite(previous.vocalEnd, previous.displayEnd);
        return Number.isFinite(vocalEnd) && next.displayStart - vocalEnd >= 3;
    }
    function buildTimelineFrame(ctx, timeline, time, width, height, style, seed = 1337) {
        if (!Array.isArray(timeline)) return { groups: [], activeIndex: -1 };
        // Prefer the newest line when two overlapping singers have active slots.
        const activeIndex = timeline.findLastIndex(line =>
            time >= line.displayStart && time < line.displayEnd);
        if (activeIndex < 0 || !String(timeline[activeIndex].text || "").trim())
            return { groups: [], activeIndex: -1 };
        let first = activeIndex;
        let last = activeIndex;
        while (first > 0 && !startsNewStanza(timeline[first - 1], timeline[first])) first -= 1;
        while (last < timeline.length - 1 && !startsNewStanza(timeline[last], timeline[last + 1])) last += 1;
        const stream = timeline.slice(first, last + 1).flatMap(getWords)
            .sort((a, b) => a.start - b.start);
        const id = timeline[first].sourceRowId || timeline[first].displayStart || first;
        return buildFrame(ctx, { sourceRowId: "kinetic-stanza:" + id, timedWords: stream },
            time, width, height, style, seed);
    }
    // Prepare each stanza lazily, once per immutable timeline revision.
    // Keep the original overlap and gap semantics even for unsorted callers.
    function preparedStanza(timeline, time) {
        if (!Array.isArray(timeline)) return null;
        const activeIndex = timeline.findLastIndex(line =>
            time >= line.displayStart && time < line.displayEnd);
        if (activeIndex < 0 || !String(timeline[activeIndex].text || "").trim()) return null;
        let scenes = timelineCache.get(timeline);
        if (!scenes) {
            scenes = new Map();
            timelineCache.set(timeline, scenes);
        }
        let scene = scenes.get(activeIndex);
        if (!scene) {
            let first = activeIndex, last = activeIndex;
            while (first > 0 && !startsNewStanza(timeline[first - 1], timeline[first])) first--;
            while (last < timeline.length - 1 && !startsNewStanza(timeline[last], timeline[last + 1])) last++;
            const words = timeline.slice(first, last + 1).flatMap(getWords)
                .sort((a, b) => a.start - b.start);
            const id = timeline[first].sourceRowId || timeline[first].displayStart || first;
            // Match buildFrame's normalization exactly, including missing ends.
            const line = { sourceRowId: "kinetic-stanza:" + id, timedWords: words };
            const normalized = getWords(line);
            scene = { first, line, words: normalized,
                wordsKey: JSON.stringify(normalized.map(word => [word.text, word.start, word.end])) };
            for (let i = first; i <= last; i++) scenes.set(i, scene);
        }
        return scene;
    }

    function buildTimelineFrameTrusted(ctx, timeline, time, width, height, style, seed = 1337) {
        const scene = ctx && width > 0 && height > 0 ? preparedStanza(timeline, time) : null;
        if (!scene) return { groups: [], activeIndex: -1 };
        return renderWords(ctx, scene.line, scene.words, time, width, height, normalize(style), seed, scene.wordsKey);
    }

    // Only describes revealed lyrics, not colors, fonts, media or dimensions.
    // The host must include those in its own frame identity.
    function timelineFrameKeyTrusted(timeline, time) {
        const scene = preparedStanza(timeline, time);
        if (!scene) return "blank";
        const words = scene.words;
        let lo = 0, hi = words.length;
        while (lo < hi) {
            const mid = Math.floor((lo + hi) / 2);
            if (time >= words[mid].start) lo = mid + 1;
            else hi = mid;
        }
        return lo ? scene.first + ":" + lo : "blank";
    }
    // ------------------------------------------------------ wall of words
    // Words are cut to fill one solid block, in reading order, like a printed
    // collage: rows, and small stacks inside the rows. The camera starts on
    // the first word and pulls back as the others land.
    const FACES = Object.freeze({
        tall: { css: '900 {size}px "Brat Wall Tall", Impact, "Arial Narrow", "Arial Black", sans-serif', upper: true },
        italic: { css: 'italic 900 {size}px "Brat Wall Italic", "Arial Black", Arial, sans-serif', upper: false },
        serif: { css: '400 {size}px "Brat Wall Serif", Georgia, serif', upper: false },
        wide: { css: '900 {size}px "Brat Wall Wide", "Arial Black", sans-serif', upper: false }
    });
    const FONT_FILES = Object.freeze([
        { family: "Brat Wall Tall", url: "assets/fonts/scene3d/Anton-Latin.woff2", descriptors: { weight: "400 900" } },
        { family: "Brat Wall Italic", url: "assets/fonts/poster/InterTight-BlackItalic.woff2", descriptors: { style: "italic", weight: "900" } },
        { family: "Brat Wall Serif", url: "assets/fonts/poster/YoungSerif-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Wall Wide", url: "assets/fonts/scene3d/Unbounded-Latin.woff2", descriptors: { weight: "900" } },
        { family: "Brat Wall Wide", url: "assets/fonts/scene3d/Unbounded-Cyrillic.woff2", descriptors: { weight: "900", unicodeRange: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116" } }
    ].map(Object.freeze));
    const FULL = 44, PART = 30, PAIR = 24, APART = 6, TRIES = 420, LAND = 0.17, LEAD = 0.2;     // the camera moves just before the word
    const spring = (t, speed = 9) => t <= 0 ? 0 : t > 6 ? 1 : 1 - (1 + speed * t) * Math.exp(-speed * t);

    // One stanza, one sheet: when it ends the next one starts on a clean canvas.
    // Two short stanzas share a sheet; one that could not be read any more (a
    // long rap verse) is cut at its lines into sheets of about the same size.
    const pageCache = new WeakMap();
    function stanzasOf(timeline) {
        const marked = timeline.some(line => line?.stanzaIndex > 0), stanzas = [];
        let last = null;
        for (const line of timeline) {
            const words = String(line?.text || "").trim() ? getWords(line) : [];
            if (!words.length) { last = null; continue; }
            const fresh = !last || (marked ? last.stanzaIndex !== line.stanzaIndex : startsNewStanza(last, line));
            if (fresh) stanzas.push({ lines: [], count: 0 });
            const stanza = stanzas[stanzas.length - 1];
            stanza.lines.push({ words, end: finite(line.displayEnd, words[words.length - 1].end) });
            stanza.count += words.length;
            last = line;
        }
        return stanzas;
    }
    function sheetsOf(stanza) {
        if (stanza.count <= FULL) return [stanza];
        const parts = Math.ceil(stanza.count / PART), sheets = [];
        let before = 0;
        for (const line of stanza.lines) {
            const index = Math.min(parts - 1, Math.floor((before + line.words.length / 2) / stanza.count * parts));
            (sheets[index] ||= { lines: [], count: 0, cut: true }).lines.push(line);
            sheets[index].count += line.words.length;
            before += line.words.length;
        }
        return sheets.filter(Boolean);
    }
    function pagesOf(timeline) {
        if (pageCache.has(timeline)) return pageCache.get(timeline);
        const sheets = [];
        for (const sheet of stanzasOf(timeline).flatMap(sheetsOf)) {
            const last = sheets[sheets.length - 1], end = last && Math.max(...last.lines.map(line => line.end));
            const together = last && !last.paired && !last.cut && !sheet.cut && last.count + sheet.count <= PAIR && sheet.lines[0].words[0].start - end <= APART;
            if (together) { last.lines.push(...sheet.lines); last.count += sheet.count; last.paired = true; } else sheets.push({ ...sheet, lines: [...sheet.lines] });
        }
        const pages = sheets.map((sheet, id) => {
            const words = sheet.lines.flatMap(line => line.words).sort((a, b) => a.start - b.start);
            return { id, words, start: words[0].start, end: Math.max(...sheet.lines.map(line => line.end)) };
        });
        pages.forEach((item, i) => { if (pages[i + 1]) item.end = Math.min(item.end, pages[i + 1].start); });
        pageCache.set(timeline, pages);
        return pages;
    }
    function faceOf(word, index, options, seed) {
        if (options.faces === "project") return { css: "800 {size}px " + options.fontFamily, upper: false };
        const roll = noise(seed, "face:" + index + ":" + word.text) + (0.5 - options.variation) * 0.3;
        return roll < 0.58 ? FACES.tall : roll < 0.75 ? FACES.italic : roll < 0.91 ? FACES.serif : FACES.wide;
    }
    function inkOf(ctx, word, face) {
        const text = face.upper ? word.text.toLocaleUpperCase() : word.text;
        ctx.font = face.css.replace("{size}", 100);
        const box = ctx.measureText(text);
        const left = box.actualBoundingBoxLeft || 0, right = box.actualBoundingBoxRight || box.width || 1, up = box.actualBoundingBoxAscent || 72, down = box.actualBoundingBoxDescent || 0;
        // Thin words such as "e" or "-" keep a reasonable height.
        const height = Math.max(up + down, 46), width = Math.max(left + right, 12);
        return { text, face, width, height, left, up: up + (height - up - down) / 2, aspect: width / height };
    }
    /* Random ways of cutting the block; the best balanced one wins. */
    function cutWall(inks, target, options, seed) {
        const count = inks.length;
        let best = null;
        for (let k = 0; k < TRIES; k++) {
            let salt = 0;
            const roll = () => noise(seed, k + ":" + salt++);
            const rows = [], ideal = 1.2 + roll() * 3.4;
            for (let i = 0; i < count;) {
                const size = Math.min(count - i, 1 + Math.floor(roll() * ideal * 1.4)), units = [];
                for (let j = i; j < i + size;) {
                    const left = i + size - j, stack = size > 2 && left > 1 && roll() < 0.5 ? (left > 2 && roll() < 0.35 ? 3 : 2) : 1;
                    const list = Array.from({ length: stack }, (_, n) => j + n);
                    units.push({ list, aspect: 1 / list.reduce((sum, n) => sum + 1 / inks[n].aspect, 0) });
                    j += stack;
                }
                rows.push({ units, aspect: units.reduce((sum, unit) => sum + unit.aspect, 0) });
                i += size;
            }
            const tall = rows.reduce((sum, row) => sum + 1 / row.aspect, 0);     // height for a width of 1
            const heights = [];
            for (const row of rows) for (const unit of row.units) for (const n of unit.list) heights.push(unit.aspect / row.aspect / inks[n].aspect);
            const logs = heights.map(Math.log), mean = logs.reduce((a, b) => a + b, 0) / count, spread = Math.sqrt(logs.reduce((a, b) => a + (b - mean) ** 2, 0) / count);
            const small = Math.max(0, Math.log(0.052 / Math.min(...heights))), large = Math.max(0, Math.log(Math.max(...heights) / (count < 3 ? 0.9 : 0.55)));
            const score = Math.abs(Math.log(1 / tall / target)) * 2.6 + small * 3 + large + Math.abs(spread - (0.12 + 0.62 * options.variation)) * 0.9 + noise(seed, "tie" + k) * 0.05;
            if (!best || score < best.score) best = { score, rows, tall };
        }
        return best;
    }
    function measureWall(ctx, words, width, height, options, seed) {
        const inks = words.map((word, i) => inkOf(ctx, word, faceOf(word, i, options, seed)));
        const roomW = width * 0.86, roomH = height * (height > width * 1.3 ? 0.74 : 0.82), wall = cutWall(inks, roomW / roomH, options, seed);
        // The cut is close to the frame; a small stretch makes it exact.
        const squeeze = clamp(roomH / (roomW * wall.tall), 0.82, 1.22), full = roomW * wall.tall * squeeze, fit = Math.min(1, roomH / full) * options.fontScale;
        const w = roomW * fit, gap = Math.min(width, height) * 0.011;
        const left = width * (0.5 + options.positionX) - w / 2, nodes = [];
        let y = height * (0.5 + options.verticalPosition) - full * fit / 2;
        const boxed = words.length > 5 ? Math.floor(noise(seed, "boxed") * words.length) : -1;
        for (const row of wall.rows) {
            const h = w / row.aspect * squeeze;
            let x = left;
            for (const unit of row.units) {
                const uw = w * unit.aspect / row.aspect;
                let top = y;
                for (const n of unit.list) {
                    const ink = inks[n], cell = uw / ink.aspect * squeeze, side = Math.max(gap, Math.min(h * 0.09, uw * 0.12)), box = { x: x + side / 2, y: top + gap / 2, width: Math.max(1, uw - side), height: Math.max(1, cell - gap) };
                    const pad = n === boxed ? Math.min(box.height, box.width) * 0.09 : 0;
                    nodes.push({ text: ink.text, start: words[n].start, end: words[n].end, font: ink.face.css.replace("{size}", 100), box, boxed: n === boxed, accent: n !== boxed && noise(seed, "tint:" + n) < 0.16,
                        ink, scaleX: (box.width - pad * 2) / ink.width, scaleY: (box.height - pad * 2) / ink.height, from: noise(seed, "from:" + n) });
                    top += cell;
                }
                x += uw;
            }
            y += h;
        }
        // One camera position for each word: everything said so far, centred and
        // as large as it fits. After the last word the whole wall is shown.
        const views = [], bounds = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
        const closest = 1 + 2.1 * options.motion;
        nodes.map((node, i) => i).sort((a, b) => nodes[a].start - nodes[b].start).forEach(i => {
            const { box } = nodes[i];
            bounds.l = Math.min(bounds.l, box.x); bounds.r = Math.max(bounds.r, box.x + box.width); bounds.t = Math.min(bounds.t, box.y); bounds.b = Math.max(bounds.b, box.y + box.height);
            const zoom = clamp(Math.min(width * 0.84 / (bounds.r - bounds.l), height * 0.8 / (bounds.b - bounds.t)), 1, closest), k = Math.min(1, options.motion * 3);
            views.push({ start: nodes[i].start - LEAD, x: width / 2 + ((bounds.l + bounds.r) / 2 - width / 2) * k, y: height / 2 + ((bounds.t + bounds.b) / 2 - height / 2) * k, zoom });
        });
        views.push({ start: views[views.length - 1].start + LEAD + 0.45, x: width / 2, y: height / 2, zoom: 1 });
        return { nodes, views };
    }
    function buildWallFrame(ctx, timeline, time, width, height, style, seed = 1337) {
        const empty = { nodes: [], camera: { x: width / 2, y: height / 2, zoom: 1, turn: 0 } };
        if (!ctx || !(width > 0) || !(height > 0) || !Array.isArray(timeline)) return empty;
        const options = normalize(style), page = pagesOf(timeline).findLast(item => time >= item.start);
        if (!page || time >= page.end) return empty;
        let cache = geometryCache.get(ctx);
        if (!cache) geometryCache.set(ctx, cache = new Map());
        const key = "wall" + JSON.stringify([seed, page.id, width, height, options, page.words.map(word => [word.text, word.start])]);
        let wall = cache.get(key);
        if (!wall) {
            wall = measureWall(ctx, page.words, width, height, options, seed + ":wall:" + page.id);
            if (cache.size >= 12) cache.delete(cache.keys().next().value);
            cache.set(key, wall);
        }
        const camera = { x: wall.views[0].x, y: wall.views[0].y, zoom: wall.views[0].zoom, turn: options.motion * 0.022 * Math.sin((time - page.start) * 0.55 + page.id) };
        for (let i = 1; i < wall.views.length && wall.views[i].start < time; i++) {
            const a = wall.views[i - 1], b = wall.views[i], s = spring(time - b.start);
            camera.x += (b.x - a.x) * s; camera.y += (b.y - a.y) * s; camera.zoom += (b.zoom - a.zoom) * s;
        }
        const nodes = wall.nodes.filter(node => time >= node.start).map(node => {
            const t = clamp((time - node.start) / LAND, 0, 1), left = options.motion ? Math.pow(1 - t, 3) * options.motion : 0, side = node.from < 0.5 ? -1 : 1;
            return { ...node, sung: time < node.end, pop: 1 + left * 0.55, dx: node.from % 0.5 < 0.25 ? side * left * node.box.width * 0.5 : 0, dy: node.from % 0.5 >= 0.25 ? side * left * node.box.height * 0.6 : 0, turn: side * left * 0.12 };
        });
        return { nodes, camera };
    }
    function drawWall(ctx, frame, width, height, { ink, accent, paper }) {
        const { camera } = frame;
        ctx.save();
        ctx.translate(width / 2, height / 2); ctx.rotate(camera.turn); ctx.scale(camera.zoom, camera.zoom); ctx.translate(-camera.x, -camera.y);
        ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
        for (const node of frame.nodes) {
            const { box } = node;
            ctx.save();
            ctx.translate(box.x + box.width / 2 + node.dx, box.y + box.height / 2 + node.dy); ctx.rotate(node.turn); ctx.scale(node.pop, node.pop);
            if (node.boxed) { ctx.fillStyle = accent; ctx.fillRect(-box.width / 2, -box.height / 2, box.width, box.height); }
            ctx.fillStyle = node.boxed ? paper : node.accent || node.sung ? accent : ink;
            ctx.scale(node.scaleX, node.scaleY);
            ctx.font = node.font;
            ctx.fillText(node.text, node.ink.left - node.ink.width / 2, node.ink.up - node.ink.height / 2);
            ctx.restore();
        }
        ctx.restore();
    }
    return { FONT_FILES, buildWallFrame, drawWall, pagesOf, buildFrame, buildTimelineFrame, buildTimelineFrameTrusted, timelineFrameKeyTrusted,
        clearGeometryCache, getWords, normalize, rowCounts };
});
