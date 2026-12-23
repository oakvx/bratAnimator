/* WebGL2 engine for the reactive 3D video types.
 * A frame is a pure function of time, words, audio signal, size and options:
 * no animation state is kept, so preview, PNG and video exports match.
 *
 * Letters are real geometry. Each word is rasterised once, turned into a
 * signed distance field, and its outline becomes the side walls of a solid;
 * the same field shapes the bevel on the front. Any script the browser can
 * draw works, with no font parsing.
 *
 * The scenes themselves live in scene3d-scenes.js and call register().
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratScene3D = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const SCENES = Object.freeze(["chrome", "tunnel", "particles", "ferro", "city", "windows",
        "campfire", "pond", "gulf", "vinyl", "silk", "cellar", "drive",
        "beach", "glass", "groovy", "stretch", "cutout", "pen", "dots", "echo", "gravity", "editorial", "jazz"]);
    const WORD_MODES = Object.freeze(["auto", "word", "line"]);
    const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
    const finite = (n, fallback) => Number.isFinite(Number(n)) ? Number(n) : fallback;
    const mix = (a, b, t) => a + (b - a) * t;

    const FONTS = Object.freeze({
        wide: { css: '900 {size}px "Brat Scene Wide", "Arial Black", Impact, sans-serif', upper: false },
        tall: { css: '900 {size}px "Brat Scene Tall", "Brat Scene Wide", Impact, "Arial Black", sans-serif', upper: true },
        serif: { css: '400 {size}px "Brat Scene Serif", Georgia, "Times New Roman", serif', upper: false },
        script: { css: '400 {size}px "Brat Scene Script", "Brush Script MT", "Segoe Script", cursive', upper: false },
        slim: { css: '400 {size}px "Brat Scene Slim", "Brat Scene Tall", Impact, sans-serif', upper: true },
        italic: { css: 'italic 900 {size}px "Brat Scene Italic", "Arial Black", Arial, sans-serif', upper: false },
        // Faces of the drawn scenes (assets/js/flat), loaded with the scene that asks for them.
        hand: { css: '700 {size}px "Brat Hand", "Segoe Print", "Comic Sans MS", cursive', upper: false },
        marker: { css: '400 {size}px "Brat Marker", "Brat Hand", "Segoe Print", cursive', upper: false },
        comic: { css: '400 {size}px "Brat Comic", "Brat Block", Impact, "Arial Black", sans-serif', upper: true },
        groovy: { css: '400 {size}px "Brat Groovy", "Brat Block", "Cooper Black", Georgia, serif', upper: false },
        block: { css: '400 {size}px "Brat Block", "Arial Black", Impact, sans-serif', upper: false },
        fat: { css: '400 {size}px "Brat Fat", "Bodoni 72", Didot, Georgia, serif', upper: false },
        chunky: { css: '400 {size}px "Brat Chunky", "Brat Block", "Arial Black", sans-serif', upper: false },
        typed: { css: '400 {size}px "Brat Typed", "Courier New", monospace', upper: false },
        brush: { css: '400 {size}px "Brat Brush", "Brat Hand", "Brush Script MT", cursive', upper: false }
    });
    // Bundled open fonts (licences beside the files), registered by the host.
    const FONT_FILES = Object.freeze([
        { family: "Brat Scene Wide", url: "assets/fonts/scene3d/Unbounded-Latin.woff2", descriptors: { weight: "900" } },
        { family: "Brat Scene Wide", url: "assets/fonts/scene3d/Unbounded-Cyrillic.woff2",
            descriptors: { weight: "900", unicodeRange: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116" } },
        { family: "Brat Scene Tall", url: "assets/fonts/scene3d/Anton-Latin.woff2", descriptors: { weight: "400 900" } },
        // The softer scenes share the fonts bundled for the poster type.
        { family: "Brat Scene Serif", url: "assets/fonts/poster/YoungSerif-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Scene Script", url: "assets/fonts/poster/Allura-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Scene Slim", url: "assets/fonts/poster/StintUltraCondensed-Regular.woff2", descriptors: { weight: "400" } },
        { family: "Brat Scene Italic", url: "assets/fonts/poster/InterTight-BlackItalic.woff2", descriptors: { style: "italic", weight: "900" } }
    ].map(Object.freeze));
    const CYRILLIC = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";
    const flatFont = (face, family, name, unicodeRange, weight = "400") => Object.freeze({ face, family, url: "assets/fonts/flat/" + name + ".woff2",
        descriptors: Object.freeze({ weight, ...(unicodeRange && { unicodeRange }) }) });
    const FLAT_FONT_FILES = Object.freeze([
        flatFont("hand", "Brat Hand", "Caveat-Latin", null, "700"), flatFont("hand", "Brat Hand", "Caveat-Cyrillic", CYRILLIC, "700"),
        flatFont("marker", "Brat Marker", "PermanentMarker-Latin"),
        flatFont("comic", "Brat Comic", "Bangers-Latin"), flatFont("groovy", "Brat Groovy", "Shrikhand-Latin"),
        flatFont("block", "Brat Block", "ArchivoBlack-Latin"), flatFont("block", "Brat Block", "DelaGothicOne-Cyrillic", CYRILLIC),
        flatFont("fat", "Brat Fat", "AbrilFatface-Latin"), flatFont("fat", "Brat Fat", "PlayfairDisplay-Cyrillic", CYRILLIC), flatFont("chunky", "Brat Chunky", "Chango-Latin"), flatFont("typed", "Brat Typed", "SpecialElite-Latin"),
        flatFont("brush", "Brat Brush", "MarckScript-Latin"), flatFont("brush", "Brat Brush", "MarckScript-Cyrillic", CYRILLIC)
    ]);

    // ------------------------------------------------------------- options
    function normalize(style) {
        return {
            scene: SCENES.includes(style?.scene3dScene) ? style.scene3dScene : "chrome",
            react: clamp(finite(style?.scene3dReact, 1), 0, 2),
            camera: clamp(finite(style?.scene3dCamera, 1), 0, 2),
            glow: clamp(finite(style?.scene3dGlow, 1), 0, 2),
            words: WORD_MODES.includes(style?.scene3dWords) ? style.scene3dWords : "auto",
            font: style?.scene3dFont === "project" ? "project" : "scene",
            fontFamily: String(style?.fontFamily || "Arial, sans-serif"),
            size: clamp(finite(style?.fontScale, 1), 0.3, 1.6),
            offsetY: clamp(finite(style?.verticalPosition, 0), -0.25, 0.25),
            bg: style?.bgColor || "#8ACE00",
            ink: style?.textColor || "#ffffff",
            accent: style?.backgroundFill?.color2 || "#111111"
        };
    }

    // --------------------------------------------------------------- words
    function lineWords(line) {
        const timed = (Array.isArray(line?.timedWords) ? line.timedWords : [])
            .filter(word => String(word.text || "").trim() && Number.isFinite(word.start));
        if (timed.length) {
            return timed.map(word => ({ text: String(word.text).trim(), start: word.start,
                end: Number.isFinite(word.end) ? word.end : word.start + 0.3 }));
        }
        const pieces = String(line?.text || "").match(/\S+/gu) || [];
        const start = finite(line?.displayStart, 0);
        const span = Math.max(0.1, finite(line?.vocalEnd, finite(line?.displayEnd, start + 2)) - start);
        return pieces.map((text, index) => ({ text, start: start + span * index / pieces.length,
            end: start + span * (index + 1) / pieces.length }));
    }

    const FAST_WORD = 0.3;      // words closer than this share a cue…
    const CUE_LETTERS = 14;     // …as long as the group stays this short
    const cueCache = new WeakMap();
    function buildCues(timeline, mode = "auto") {
        if (!Array.isArray(timeline)) return [];
        let byMode = cueCache.get(timeline);
        if (!byMode) cueCache.set(timeline, byMode = new Map());
        if (byMode.has(mode)) return byMode.get(mode);
        const cues = [];
        timeline.forEach((line, lineIndex) => {
            const words = lineWords(line);
            if (!words.length) return;
            const groups = [];
            for (const word of words) {
                const open = groups[groups.length - 1];
                const letters = open ? open.reduce((sum, item) => sum + item.text.length + 1, 0) + word.text.length : 0;
                const join = open && (mode === "line" ||
                    (mode === "auto" && word.start - open[0].start < FAST_WORD && letters <= CUE_LETTERS));
                if (join) open.push(word); else groups.push([word]);
            }
            const lineEnd = Math.max(finite(line.displayEnd, 0), finite(line.vocalEnd, 0), words[words.length - 1].end);
            groups.forEach((group, position) => {
                const next = groups[position + 1];
                cues.push({ start: group[0].start, end: next ? next[0].start : lineEnd, words: group,
                    text: group.map(word => word.text).join(" "), line: lineIndex, position, last: !next });
            });
        });
        cues.sort((a, b) => a.start - b.start);
        cues.forEach((cue, index) => {
            const next = cues[index + 1];
            if (next) cue.end = Math.min(cue.end, next.start);
            cue.end = Math.max(cue.end, cue.start + 0.04);
            cue.index = index;
            // When the next words follow at once, these start to go during their
            // last syllable and are gone (after `room` seconds) as the others land.
            const word = cue.words[cue.words.length - 1], tight = next && next.start - cue.end < 0.3;
            cue.leave = tight ? Math.max(cue.end - 0.3, cue.end - (cue.end - Math.max(word.start, cue.start)) * 0.3) : cue.end;
            cue.room = tight ? cue.end + 0.12 - cue.leave : Infinity;
        });
        byMode.set(mode, cues);
        return cues;
    }
    function cueAt(cues, time) {
        let low = 0, high = cues.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (cues[middle].start <= time) low = middle + 1; else high = middle;
        }
        return low - 1;
    }

    // Fits words into a box: tries every row count and keeps the largest size.
    // measure(word) returns the width in ems. Positions are word centres.
    const ROW = 1.12;
    const SPACE = 0.3;
    function layoutWords(words, measure, box) {
        const widths = words.map(word => Math.max(0.05, measure(word)));
        let best = null;
        for (let rows = 1; rows <= words.length; rows++) {
            // Smallest row width that still wraps into this many rows.
            let low = Math.max(...widths), high = widths.reduce((sum, w) => sum + w + SPACE, 0);
            const wrap = limit => {
                const out = [[]];
                let used = 0;
                widths.forEach((width, index) => {
                    const row = out[out.length - 1];
                    const next = row.length ? used + SPACE + width : width;
                    if (row.length && next > limit + 1e-6) { out.push([index]); used = width; }
                    else { row.push(index); used = next; }
                });
                return out;
            };
            for (let i = 0; i < 24; i++) {
                const middle = (low + high) / 2;
                if (wrap(middle).length <= rows) high = middle; else low = middle;
            }
            const wrapped = wrap(high);
            const size = Math.min(box.width / high, box.height / (wrapped.length * ROW), box.max || Infinity);
            if (!best || size > best.size + 1e-6) best = { size, wrapped };
        }
        const items = [];
        best.wrapped.forEach((row, rowIndex) => {
            const total = row.reduce((sum, index) => sum + widths[index], 0) + SPACE * (row.length - 1);
            let x = -total / 2;
            for (const index of row) {
                items[index] = { word: words[index], x: (x + widths[index] / 2) * best.size,
                    y: ((best.wrapped.length - 1) / 2 - rowIndex) * ROW * best.size, size: best.size, width: widths[index] * best.size };
                x += widths[index] + SPACE;
            }
        });
        return { size: best.size, items, rows: best.wrapped.length };
    }

    // ----------------------------------------------- distance field, outline
    const FAR = 1e10;
    function transform1d(f, d, v, z, n) {
        v[0] = 0; z[0] = -FAR; z[1] = FAR;
        for (let q = 1, k = 0; q < n; q++) {
            let s;
            do {
                const r = v[k];
                s = (f[q] - f[r] + q * q - r * r) / (2 * (q - r));
            } while (s <= z[k] && --k > -1);
            k++;
            v[k] = q; z[k] = s; z[k + 1] = FAR;
        }
        for (let q = 0, k = 0; q < n; q++) {
            while (z[k + 1] < q) k++;
            const r = v[k];
            d[q] = f[r] + (q - r) * (q - r);
        }
    }
    function transform2d(grid, w, h) {
        const n = Math.max(w, h);
        const f = new Float64Array(n), d = new Float64Array(n), z = new Float64Array(n + 1), v = new Uint16Array(n);
        for (let x = 0; x < w; x++) {
            for (let y = 0; y < h; y++) f[y] = grid[y * w + x];
            transform1d(f, d, v, z, h);
            for (let y = 0; y < h; y++) grid[y * w + x] = d[y];
        }
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) f[x] = grid[y * w + x];
            transform1d(f, d, v, z, w);
            for (let x = 0; x < w; x++) grid[y * w + x] = d[x];
        }
    }
    // alpha 0..1 coverage in, signed distance in pixels out (positive inside).
    function distanceField(alpha, w, h) {
        const outer = new Float64Array(w * h), inner = new Float64Array(w * h);
        for (let i = 0; i < alpha.length; i++) {
            const a = alpha[i];
            if (a >= 0.999) { outer[i] = 0; inner[i] = FAR; }
            else if (a <= 0.001) { outer[i] = FAR; inner[i] = 0; }
            else {
                const d = 0.5 - a;
                outer[i] = d > 0 ? d * d : 0;
                inner[i] = d < 0 ? d * d : 0;
            }
        }
        transform2d(outer, w, h);
        transform2d(inner, w, h);
        const field = new Float32Array(w * h);
        for (let i = 0; i < field.length; i++) field[i] = Math.max(-1e4, Math.min(1e4, Math.sqrt(inner[i]) - Math.sqrt(outer[i])));
        return field;
    }
    // Marching squares at distance 0. Returns [x1, y1, x2, y2, …] in pixels.
    function contour(field, w, h, step = 2) {
        const out = [];
        const at = (x, y) => field[Math.min(h - 1, y) * w + Math.min(w - 1, x)];
        for (let y = 0; y < h - 1; y += step) {
            for (let x = 0; x < w - 1; x += step) {
                const a = at(x, y), b = at(x + step, y), c = at(x + step, y + step), d = at(x, y + step);
                const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
                if (code === 0 || code === 15) continue;
                const top = [x + step * a / (a - b), y], right = [x + step, y + step * b / (b - c)];
                const bottom = [x + step * d / (d - c), y + step], left = [x, y + step * a / (a - d)];
                const add = (p, q) => out.push(p[0], p[1], q[0], q[1]);
                switch (code) {
                case 1: case 14: add(left, top); break;
                case 2: case 13: add(top, right); break;
                case 3: case 12: add(left, right); break;
                case 4: case 11: add(right, bottom); break;
                case 6: case 9: add(top, bottom); break;
                case 7: case 8: add(left, bottom); break;
                default:
                    // Saddle: the centre decides which corners are joined.
                    if (((a + b + c + d) > 0) === (code === 5)) { add(left, bottom); add(top, right); }
                    else { add(left, top); add(right, bottom); }
                }
            }
        }
        return out;
    }
    // Rounded edge on the front face, softened so reflections stay clean.
    function bevel(field, w, h, radius) {
        let height = new Float32Array(field.length);
        for (let i = 0; i < field.length; i++) {
            const x = 1 - clamp(field[i] / radius);
            height[i] = Math.sqrt(Math.max(0, 1 - x * x)) * radius;
        }
        const size = Math.max(1, Math.round(radius * 0.22));
        for (let pass = 0; pass < 2; pass++) {
            for (const [step, count, lines, jump] of [[1, w, h, w], [w, h, w, 1]]) {
                const next = new Float32Array(field.length);
                for (let line = 0; line < lines; line++) {
                    const base = line * jump;
                    let sum = 0;
                    for (let i = -size; i <= size; i++) sum += height[base + clamp(i, 0, count - 1) * step];
                    for (let i = 0; i < count; i++) {
                        next[base + i * step] = sum / (2 * size + 1);
                        sum += height[base + Math.min(count - 1, i + size + 1) * step] - height[base + Math.max(0, i - size) * step];
                    }
                }
                height = next;
            }
        }
        return height;
    }

    // ------------------------------------------------------------ helpers
    function hash(source) {
        let h = 2166136261;
        for (const c of String(source)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15;
        return h >>> 0;
    }
    const noise = (seed, salt) => hash(seed + ":" + salt) / 4294967296;
    const ease = Object.freeze({
        smooth: p => { p = clamp(p); return p * p * (3 - 2 * p); },
        out: p => 1 - Math.pow(1 - clamp(p), 3),
        in: p => Math.pow(clamp(p), 3),
        back: p => { p = clamp(p) - 1; return 1 + 2.7 * p * p * p + 1.7 * p * p; },
        elastic: p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * Math.cos(p * 15) * (1 - p)
    });
    function toLinear(color) {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || "").trim());
        const hex = m ? (m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]) : "808080";
        return [0, 2, 4].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
    }
    const luminance = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

    // Column-major 4×4 matrices.
    const M = Object.freeze({
        identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
        multiply(a, b) {
            const o = new Float32Array(16);
            for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
                o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
            }
            return o;
        },
        chain: (...list) => list.reduce((a, b) => M.multiply(a, b)),
        translate: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
        scale: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
        rotateX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
        rotateY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
        rotateZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
        // The short side of the frame always spans the same angle, so a scene
        // keeps its composition in square, vertical and wide formats.
        perspective(halfShort, aspect, near, far) {
            const f = 1 / Math.tan(halfShort);
            const x = aspect >= 1 ? f / aspect : f, y = aspect >= 1 ? f : f * aspect;
            return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
        },
        lookAt(eye, target, up = [0, 1, 0]) {
            const z = V.unit(V.sub(eye, target)), x = V.unit(V.cross(up, z)), y = V.cross(z, x);
            return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]);
        }
    });
    const V = Object.freeze({
        sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
        dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        unit(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
        mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
    });

    // ------------------------------------------------------------- shaders
    // Shared by every program: signal, palette and a procedural photo studio
    // that shiny materials reflect. No image files involved.
    const COMMON = `
precision highp float; precision highp int; precision highp sampler2D;
uniform float uTime, uFlow, uBass, uMid, uHigh, uLevel, uHit, uWord, uGlow, uAspect, uEnvTurn;
uniform float uBands[24];
uniform vec3 uBg, uInk, uAccent, uCam;
uniform vec2 uSize;
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 h33(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return s; }
float box2(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
vec3 studio(vec3 d){
  float s=sin(uEnvTurn), c=cos(uEnvTurn); d.xz=mat2(c,-s,s,c)*d.xz;
  vec3 low=uBg*.10, high=mix(uBg,vec3(1.),.35)*.9;
  vec3 col=mix(low,high,smoothstep(-.7,.95,d.y));
  col*=1.-.8*exp(-pow((d.y+.02)/.13,2.));
  vec2 p=d.xy/(abs(d.z)+.32);
  col+=vec3(2.6)*smoothstep(.10,.0,box2(p-vec2(-.75,.95),vec2(.42,.16)));
  col+=vec3(1.7)*smoothstep(.08,.0,box2(p-vec2(1.05,.25),vec2(.07,.75)));
  col+=mix(uAccent,vec3(1.),.45)*1.5*smoothstep(.14,.0,box2(p-vec2(.15,-1.05),vec2(.85,.07)));
  col+=vec3(.55)*pow(.5+.5*sin(d.x*4.+d.y*7.5+uFlow*.9),10.);
  return col;
}
`;
    const TEXT_VS = `
layout(location=0) in vec2 aPos; layout(location=1) in vec2 aNormal; layout(location=2) in float aFront;
uniform mat4 uVP, uModel; uniform float uDepth; uniform vec4 uRect; uniform int uFace;
out vec3 vPos, vNormal; out vec2 vUv; out float vFront;
void main(){
  vec3 p; vec3 n;
  if(uFace==1){ p=vec3(mix(uRect.xy,uRect.zw,aPos),uDepth*.5); n=vec3(0,0,1); vUv=vec2(aPos.x,1.-aPos.y); }
  else { p=vec3(aPos,(aFront-.5)*uDepth); n=vec3(aNormal,0); vUv=vec2(0); }
  vec4 w=uModel*vec4(p,1.); vPos=w.xyz; vNormal=mat3(uModel)*n; vFront=aFront; gl_Position=uVP*w;
}`;
    const TEXT_FS = `
in vec3 vPos, vNormal; in vec2 vUv; in float vFront; out vec4 frag;
uniform sampler2D uField; uniform mat4 uModel; uniform int uFace; uniform vec2 uTexel; uniform float uEm;
uniform vec3 uColor, uSide; uniform float uMetal, uEmit, uSideEmit, uBevel, uAlpha, uFog, uFloor; uniform vec3 uFogColor;
void main(){
  if(vPos.y<uFloor) discard;
  vec3 n=normalize(vNormal); float cover=1.;
  if(uFace==1){
    float d=texture(uField,vUv).r; float w=max(fwidth(d),1e-5);
    cover=clamp(d/w+.5,0.,1.); if(cover<.02) discard;
    vec2 e=uTexel*1.5;
    float gx=texture(uField,vUv+vec2(e.x,0)).g-texture(uField,vUv-vec2(e.x,0)).g;
    float gy=texture(uField,vUv-vec2(0,e.y)).g-texture(uField,vUv+vec2(0,e.y)).g;
    n=normalize(mat3(uModel)*normalize(vec3(-vec2(gx,gy)/(3.*uEm)*uBevel,1.)));
  }
  vec3 v=normalize(uCam-vPos); if(dot(n,v)<0. && uFace==0) n=-n;
  vec3 r=reflect(-v,n);
  float fres=pow(1.-clamp(dot(n,v),0.,1.),5.);
  vec3 base=uFace==1?uColor:uSide;
  vec3 metal=studio(r)*mix(base,vec3(1.),.12+.5*fres);
  vec3 key=normalize(vec3(-.45,.8,.65)), rim=normalize(vec3(.8,.15,-.4));
  float diff=.42+.62*max(dot(n,key),0.)+.18*max(dot(n,rim),0.);
  float spec=pow(max(dot(r,key),0.),42.);
  vec3 solid=base*diff+vec3(spec*.35)+studio(r)*.05;
  vec3 col=mix(solid,metal,uMetal)+base*(uFace==1?uEmit:uSideEmit*(.25+.75*vFront));
  col=mix(col,uFogColor,uFog);
  frag=vec4(col*uAlpha,uAlpha*cover);
}`;
    const MESH_VS = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
uniform mat4 uVP, uModel; out vec3 vPos, vNormal;
void main(){ vec4 w=uModel*vec4(aPos,1.); vPos=w.xyz; vNormal=mat3(uModel)*aNormal; gl_Position=uVP*w; }`;
    const MESH_FS = `
in vec3 vPos, vNormal; out vec4 frag; uniform vec3 uColor; uniform float uMetal, uEmit;
void main(){
  vec3 n=normalize(vNormal), v=normalize(uCam-vPos), r=reflect(-v,n);
  float fres=pow(1.-clamp(dot(n,v),0.,1.),4.);
  vec3 key=normalize(vec3(-.45,.8,.65));
  vec3 solid=uColor*(.35+.65*max(dot(n,key),0.))+pow(max(dot(r,key),0.),50.)*.7+studio(r)*(.06+.5*fres);
  frag=vec4(mix(solid,studio(r)*mix(uColor,vec3(1.),.1+.6*fres),uMetal)+uColor*uEmit,1.);
}`;
    const QUAD_VS = `layout(location=0) in vec2 aPos; out vec2 vUv; void main(){ vUv=aPos; gl_Position=vec4(aPos*2.-1.,0.,1.); }`;
    const BRIGHT_FS = `in vec2 vUv; out vec4 frag; uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut;
void main(){ vec3 c=vec3(0); for(int x=0;x<2;x++)for(int y=0;y<2;y++) c+=texture(uTex,vUv+uStep*(vec2(x,y)-.5)).rgb;
  c=min(c*.25,vec3(12.)); float l=max(c.r,max(c.g,c.b)); frag=vec4(c*max(0.,l-uCut)/max(l,1e-4),1.); }`;
    const DOWN_FS = `in vec2 vUv; out vec4 frag; uniform sampler2D uTex; uniform vec2 uStep;
void main(){ vec3 c=texture(uTex,vUv).rgb*4.; for(int x=-1;x<=1;x+=2)for(int y=-1;y<=1;y+=2) c+=texture(uTex,vUv+uStep*vec2(x,y)).rgb; frag=vec4(c/8.,1.); }`;
    const UP_FS = `in vec2 vUv; out vec4 frag; uniform sampler2D uTex, uBase; uniform vec2 uStep; uniform float uSpread;
void main(){ vec3 c=vec3(0); float t=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=w*texture(uTex,vUv+uStep*vec2(x,y)).rgb; t+=w; }
  frag=vec4(texture(uBase,vUv).rgb+c/t*uSpread,1.); }`;
    const POST_FS = `in vec2 vUv; out vec4 frag; uniform sampler2D uTex, uBloom; uniform float uBloomAmount, uShift, uVignette, uFlash, uFilm, uExact; uniform int uTransparent;
// Film response (ACES, fit by Stephen Hill), as used in most 3D packages.
vec3 film(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
vec3 scene(vec2 uv){ return texture(uTex,uv).rgb; }
void main(){
  vec2 c=vUv-.5; float r2=dot(c,c); vec2 o=c*r2*uShift*.12;
  vec4 mid=texture(uTex,vUv);
  vec3 col=vec3(scene(vUv+o).r,mid.g,scene(vUv-o).b);
  col+=texture(uBloom,vUv).rgb*uBloomAmount;
  col*=1.+uFlash;
  col*=1.-uVignette*r2*1.7;
  if(uFilm>0.) col=film(col*uFilm/.6); else if(uExact<.5) { vec3 over=max(col-.82,0.); col=min(col,.82)+.18*(1.-exp(-over/.18)); }
  float a=uTransparent==1?clamp(max(mid.a,max(col.r,max(col.g,col.b))),0.,1.):1.;
  col=pow(max(col,0.),vec3(1./2.2));
  col+=(h21(gl_FragCoord.xy)-.5)/255.;
  frag=vec4(uTransparent==1?min(col,vec3(a)):col,a);
}`;

    // ------------------------------------------------------------ renderer
    const factories = new Map();
    function register(name, draw) { factories.set(name, draw); }
    // Scenes with 3D models live in assets/js/stage and load when first needed.
    const STAGE_HOST = "assets/js/stage/host.js";
    const stages = new Map();
    function registerStage(name, path) { stages.set(name, path); }
    // Drawn (2D) scenes live in assets/js/flat: modules with draw(g) and the
    // names of the faces they write with. They, too, load when first needed.
    const sketches = new Map();
    function registerSketch(name, path) { sketches.set(name, path); }

    function createRenderer({ document, canvas = document.createElement("canvas") }) {
        const attributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
            preserveDrawingBuffer: false, powerPreference: "high-performance" };
        const gl = canvas.getContext("webgl2", attributes);
        if (!gl) return null;
        let lost = false;
        let assets = null;
        // Host of the model scenes: made on demand, forgotten with the context.
        let host = null;
        const built = new Map(), jobs = new Map();
        const address = path => new URL(path, document.baseURI).href;
        function forgetStages() {
            host?.then(item => item.dispose()).catch(() => {});
            host = null; built.clear(); jobs.clear();
        }
        /* Resolves to true when the scene can be drawn at once. */
        function prepare(name) {
            if (sketches.has(name)) return prepareSketch(name);
            if (!stages.has(name)) return Promise.resolve(factories.has(name));
            if (jobs.has(name)) return jobs.get(name);
            host = host || import(address(STAGE_HOST)).then(module => module.createHost({ gl, canvas, document }));
            const owner = host;
            const job = owner.then(item => item.build(address(stages.get(name))).then(async stage => {
                await loadFaces(stage.faces);
                if (owner !== host) return false;
                built.set(name, { host: item, stage });
                return true;
            })).catch(error => {
                console.warn("3D scene unavailable: " + name, error);
                if (jobs.get(name) === job) jobs.delete(name);
                if (owner === host && !built.size) host = null;
                return false;
            });
            jobs.set(name, job);
            return job;
        }
        const faces = new Map();
        function loadFace(file) {
            if (!faces.has(file)) {
                const face = new FontFace(file.family, "url(" + address(file.url) + ")", file.descriptors);
                faces.set(file, face.load().then(ready => { document.fonts.add(ready); }).catch(error => {
                    faces.delete(file);
                    console.warn("Font unavailable, using a fallback: " + file.url, error);
                }));
            }
            return faces.get(file);
        }
        function loadFaces(names) {
            if (!names || typeof FontFace === "undefined" || !document.fonts) return null;
            return Promise.all(FLAT_FONT_FILES.filter(file => names.includes(file.face)).map(loadFace));
        }
        function prepareSketch(name) {
            if (factories.has(name) && sketchFaces.has(name)) return Promise.resolve(true);
            if (jobs.has(name)) return jobs.get(name);
            const job = import(address(sketches.get(name))).then(async module => {
                await loadFaces(module.faces);
                factories.set(name, module.draw);
                sketchFaces.add(name);
                return true;
            }).catch(error => {
                console.warn("Drawn scene unavailable: " + name, error);
                return false;
            }).finally(() => { jobs.delete(name); });
            jobs.set(name, job);
            return job;
        }
        const sketchFaces = new Set();
        const isReady = name => stages.has(name) ? built.has(name) : sketches.has(name) ? sketchFaces.has(name) : factories.has(name);
        canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); lost = true; assets = null; forgetStages(); });
        canvas.addEventListener("webglcontextrestored", () => { lost = false; });
        const raster = document.createElement("canvas");
        const pen = raster.getContext("2d", { willReadFrequently: true });

        function setup() {
            const float = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
            const format = float ? gl.RGBA16F : gl.RGBA8;
            const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
            return { float, format, samples: supported?.length ? Math.min(4, supported[0]) : 0,
                programs: new Map(), targets: new Map(), store: new Map(), meshes: new Map(), sheets: new Map() };
        }

        function program(name, vertex, fragment) {
            const known = assets.programs.get(name);
            if (known) return known;
            const compile = (type, source) => {
                const shader = gl.createShader(type);
                gl.shaderSource(shader, "#version 300 es\n" + COMMON + source);
                gl.compileShader(shader);
                if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
                    throw new Error("3D shader " + name + ": " + gl.getShaderInfoLog(shader));
                }
                return shader;
            };
            const handle = gl.createProgram();
            gl.attachShader(handle, compile(gl.VERTEX_SHADER, vertex));
            gl.attachShader(handle, compile(gl.FRAGMENT_SHADER, fragment));
            gl.linkProgram(handle);
            if (!gl.getProgramParameter(handle, gl.LINK_STATUS) && !gl.isContextLost()) {
                throw new Error("3D program " + name + ": " + gl.getProgramInfoLog(handle));
            }
            const uniforms = new Map();
            const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) || 0;
            let unit = 0;
            for (let i = 0; i < count; i++) {
                const info = gl.getActiveUniform(handle, i);
                const key = info.name.replace(/\[0\]$/, "");
                uniforms.set(key, { at: gl.getUniformLocation(handle, info.name), type: info.type, size: info.size,
                    unit: info.type === gl.SAMPLER_2D ? unit++ : -1 });
            }
            const entry = { handle, uniforms };
            assets.programs.set(name, entry);
            return entry;
        }

        function set(entry, values) {
            for (const [name, value] of Object.entries(values)) {
                const uniform = entry.uniforms.get(name);
                if (!uniform || value === undefined) continue;
                switch (uniform.type) {
                case gl.FLOAT: if (uniform.size > 1) gl.uniform1fv(uniform.at, value); else gl.uniform1f(uniform.at, value); break;
                case gl.FLOAT_VEC2: gl.uniform2fv(uniform.at, value); break;
                case gl.FLOAT_VEC3: gl.uniform3fv(uniform.at, value); break;
                case gl.FLOAT_VEC4: gl.uniform4fv(uniform.at, value); break;
                case gl.FLOAT_MAT4: gl.uniformMatrix4fv(uniform.at, false, value); break;
                case gl.INT: gl.uniform1i(uniform.at, value); break;
                case gl.SAMPLER_2D:
                    gl.activeTexture(gl.TEXTURE0 + uniform.unit);
                    gl.bindTexture(gl.TEXTURE_2D, value);
                    gl.uniform1i(uniform.at, uniform.unit);
                    break;
                default: throw new Error("Unsupported uniform " + name);
                }
            }
        }

        function texture({ width, height, internal, format, type, data = null, filter = gl.LINEAR }) {
            const handle = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, handle);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texImage2D(gl.TEXTURE_2D, 0, internal, width, height, 0, format, type, data);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return handle;
        }

        // attributes: [[location, size], …] interleaved floats; optional index.
        function mesh(data, layout, indices = null) {
            const vao = gl.createVertexArray();
            gl.bindVertexArray(vao);
            const buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            const stride = layout.reduce((sum, [, size]) => sum + size, 0);
            let offset = 0;
            for (const [location, size] of layout) {
                gl.enableVertexAttribArray(location);
                gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
                offset += size;
            }
            let elements = null;
            if (indices) {
                elements = gl.createBuffer();
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
            }
            gl.bindVertexArray(null);
            return { vao, buffer, elements, count: indices ? indices.length : data.length / stride, indexed: Boolean(indices) };
        }
        function freeMesh(item) {
            gl.deleteVertexArray(item.vao);
            gl.deleteBuffer(item.buffer);
            if (item.elements) gl.deleteBuffer(item.elements);
        }
        function shape(name, build) {
            if (!assets.meshes.has(name)) assets.meshes.set(name, build());
            return assets.meshes.get(name);
        }
        const quad = () => shape("quad", () => mesh(new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), [[0, 2]]));
        const cube = () => shape("cube", () => {
            const out = [];
            for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
                const u = (axis + 1) % 3, v = (axis + 2) % 3;
                const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
                if (sign < 0) corners.reverse();
                for (const [a, b] of corners) {
                    const p = [0, 0, 0], n = [0, 0, 0];
                    p[axis] = sign * 0.5; p[u] = a * 0.5; p[v] = b * 0.5; n[axis] = sign;
                    out.push(...p, ...n);
                }
            }
            return mesh(new Float32Array(out), [[0, 3], [1, 3]]);
        });
        const sphere = (detail = 24) => shape("sphere" + detail, () => {
            const out = [], index = [];
            for (let y = 0; y <= detail; y++) for (let x = 0; x <= detail * 2; x++) {
                const a = x / (detail * 2) * Math.PI * 2, b = y / detail * Math.PI;
                const p = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
                out.push(...p, ...p);
                if (y < detail && x < detail * 2) {
                    const i = y * (detail * 2 + 1) + x, j = i + detail * 2 + 1;
                    index.push(i, i + 1, j, i + 1, j + 1, j);
                }
            }
            return mesh(new Float32Array(out), [[0, 3], [1, 3]], new Uint32Array(index));
        });
        const torus = tube => shape("torus" + tube, () => {
            const out = [], index = [], ring = 96, side = 16;
            for (let i = 0; i <= ring; i++) for (let j = 0; j <= side; j++) {
                const a = i / ring * Math.PI * 2, b = j / side * Math.PI * 2;
                const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
                out.push(Math.cos(a) + n[0] * tube, n[1] * tube, Math.sin(a) + n[2] * tube, ...n);
                if (i < ring && j < side) {
                    const k = i * (side + 1) + j, m = k + side + 1;
                    index.push(k, k + 1, m, k + 1, m + 1, m);
                }
            }
            return mesh(new Float32Array(out), [[0, 3], [1, 3]], new Uint32Array(index));
        });
        function draw(item, { instances = 0, mode = gl.TRIANGLES } = {}) {
            gl.bindVertexArray(item.vao);
            if (item.indexed) {
                if (instances) gl.drawElementsInstanced(mode, item.count, gl.UNSIGNED_INT, 0, instances);
                else gl.drawElements(mode, item.count, gl.UNSIGNED_INT, 0);
            } else if (instances) gl.drawArraysInstanced(mode, 0, item.count, instances);
            else gl.drawArrays(mode, 0, item.count);
        }

        // Small least-recently-used cache: words and window pictures repeat a
        // lot inside a song, but a long one must not fill the GPU memory.
        function remember(key, limit, build, free) {
            const store = assets.store;
            const kind = key.split("|", 1)[0];
            if (store.has(key)) {
                const value = store.get(key);
                store.delete(key); store.set(key, value);
                return value.item;
            }
            const same = [...store.keys()].filter(other => other.split("|", 1)[0] === kind);
            if (same.length >= limit) {
                const oldest = store.get(same[0]);
                store.delete(same[0]);
                oldest.free(oldest.item);
            }
            const item = build();
            store.set(key, { item, free });
            return item;
        }

        const PIXELS = 128;
        function fontOf(face, options) {
            if (options.font === "project") return { css: "700 {size}px " + options.fontFamily, upper: false };
            return FONTS[face] || FONTS.wide;
        }
        // One word as a solid: distance field texture, front rectangle, walls.
        function glyph(text, face, options) {
            const font = fontOf(face, options);
            const label = font.upper ? text.toLocaleUpperCase() : text;
            return remember("glyph|" + font.css + "|" + label, 96, () => {
                let pixels = PIXELS;
                pen.font = font.css.replace("{size}", pixels);
                let box = pen.measureText(label);
                const rough = box.width;
                if (rough > 1500) {
                    pixels = Math.max(24, Math.floor(PIXELS * 1500 / rough));
                    pen.font = font.css.replace("{size}", pixels);
                    box = pen.measureText(label);
                }
                const pad = Math.ceil(pixels * 0.1);
                const left = Math.ceil(box.actualBoundingBoxLeft ?? 0), right = Math.ceil(box.actualBoundingBoxRight ?? box.width);
                const up = Math.ceil(box.actualBoundingBoxAscent ?? pixels * 0.8), down = Math.ceil(box.actualBoundingBoxDescent ?? pixels * 0.2);
                const width = Math.max(4, left + right + pad * 2), height = Math.max(4, up + down + pad * 2);
                raster.width = width; raster.height = height;
                pen.font = font.css.replace("{size}", pixels);
                pen.textBaseline = "alphabetic"; pen.textAlign = "left"; pen.fillStyle = "#fff";
                pen.fillText(label, pad + left, pad + up);
                const image = pen.getImageData(0, 0, width, height).data;
                const alpha = new Float32Array(width * height);
                for (let i = 0; i < alpha.length; i++) alpha[i] = image[i * 4 + 3] / 255;
                const cap = capHeight(font, pixels);
                const field = distanceField(alpha, width, height);
                const height2 = bevel(field, width, height, pixels * 0.1);
                const packed = new Float32Array(width * height * 2);
                for (let i = 0; i < field.length; i++) { packed[i * 2] = field[i] / pixels; packed[i * 2 + 1] = height2[i] / pixels; }
                // Origin: middle of the ink horizontally, middle of the capitals vertically.
                const cx = width / 2, cy = pad + up - cap / 2;
                const toX = x => (x + 0.5 - cx) / pixels, toY = y => (cy - y - 0.5) / pixels;
                const lines = contour(field, width, height, 2);
                const walls = new Float32Array(lines.length / 4 * 6 * 5);
                const slope = (x, y) => {
                    const px = clamp(Math.round(x), 1, width - 2), py = clamp(Math.round(y), 1, height - 2);
                    const gx = field[py * width + px + 1] - field[py * width + px - 1];
                    const gy = field[(py + 1) * width + px] - field[(py - 1) * width + px];
                    const l = Math.hypot(gx, gy) || 1;
                    return [-gx / l, gy / l];
                };
                let at = 0;
                for (let i = 0; i < lines.length; i += 4) {
                    const a = [toX(lines[i]), toY(lines[i + 1]), ...slope(lines[i], lines[i + 1])];
                    const b = [toX(lines[i + 2]), toY(lines[i + 3]), ...slope(lines[i + 2], lines[i + 3])];
                    for (const [point, front] of [[a, 0], [b, 0], [a, 1], [a, 1], [b, 0], [b, 1]]) {
                        walls.set(point, at); walls[at + 4] = front; at += 5;
                    }
                }
                return {
                    texture: texture({ width, height, internal: gl.RG16F, format: gl.RG, type: gl.FLOAT, data: packed }),
                    walls: mesh(walls, [[0, 2], [1, 2], [2, 1]]),
                    rect: [toX(-0.5), toY(height - 0.5), toX(width - 0.5), toY(-0.5)],
                    texel: [1 / width, 1 / height], em: 1 / pixels, width: (left + right) / pixels, cap: cap / pixels,
                    field, fieldWidth: width, fieldHeight: height, pixels, toX, toY
                };
            }, item => { gl.deleteTexture(item.texture); freeMesh(item.walls); });
        }
        function capHeight(font, pixels) {
            pen.font = font.css.replace("{size}", pixels);
            return pen.measureText("H").actualBoundingBoxAscent || pixels * 0.72;
        }

        function target(width, height) {
            const key = width + "x" + height;
            if (assets.targets.has(key)) return assets.targets.get(key);
            // Preview, thumbnails and an export may alternate; keep three sizes.
            if (assets.targets.size >= 3) {
                const oldest = assets.targets.keys().next().value;
                freeTarget(assets.targets.get(oldest));
                assets.targets.delete(oldest);
            }
            const plain = (w, h) => {
                const tex = texture({ width: w, height: h, internal: assets.format, format: gl.RGBA,
                    type: assets.float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE });
                const fbo = gl.createFramebuffer();
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
                return { tex, fbo, width: w, height: h };
            };
            const main = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, main);
            const color = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
            gl.bindRenderbuffer(gl.RENDERBUFFER, color);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, assets.samples, assets.format, width, height);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
            gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER, assets.samples, gl.DEPTH_COMPONENT24, width, height);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
            const levels = [];
            for (let i = 1; i <= 5; i++) levels.push(plain(Math.max(2, width >> i), Math.max(2, height >> i)));
            const item = { main, color, depth, resolved: plain(width, height), levels,
                sums: levels.slice(0, 4).map(level => plain(level.width, level.height)), width, height };
            assets.targets.set(key, item);
            return item;
        }
        function freeTarget(item) {
            gl.deleteFramebuffer(item.main);
            gl.deleteRenderbuffer(item.color); gl.deleteRenderbuffer(item.depth);
            for (const part of [item.resolved, ...item.levels, ...item.sums]) { gl.deleteTexture(part.tex); gl.deleteFramebuffer(part.fbo); }
        }

        // The scenes with models share this context, and work in it also between two frames,
        // while they load: without this, words rasterised next would be kept upside down.
        function tidy() {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
            gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD);
        }
        function render({ width, height, time, cues, signal, options, transparent = false }) {
            if (lost || gl.isContextLost()) return null;
            if (!assets) assets = setup();
            const scene = factories.get(options.scene), model = built.get(options.scene);
            if (!scene && !model) return null;
            tidy();
            width = Math.max(2, Math.round(width)); height = Math.max(2, Math.round(height));
            if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
            const out = target(width, height);
            const colors = { bg: toLinear(options.bg), ink: toLinear(options.ink), accent: toLinear(options.accent) };
            const aspect = width / height;
            const shared = {
                uTime: time, uFlow: signal.flow, uBass: signal.bass, uMid: signal.mid, uHigh: signal.high, uLevel: signal.level,
                uHit: signal.hit, uWord: signal.word, uBands: signal.bands, uGlow: options.glow, uAspect: aspect,
                uBg: colors.bg, uInk: colors.ink, uAccent: colors.accent, uSize: [width, height],
                uEnvTurn: Math.sin(signal.flow * 0.55) * 0.7, uCam: [0, 0, 6], uVP: M.identity()
            };
            const current = cueAt(cues, time);
            const arrange = (words, measure, box) => layoutWords(words, measure, { width: box.width * clamp(options.size, 0.3, 1.12),
                height: box.height * Math.min(1.12, options.size), max: (box.max || Infinity) * options.size });
            const HALF = 0.42;      // half the field of view on the short side, in radians
            const g = {
                gl, M, V, ease, clamp, mix, noise, signal, options, colors, time, width, height, aspect, transparent, cues, luminance,
                current, cue: cues[current] || null, float: assets.float,
                /* Cues close enough to be on screen: entering, held or leaving. */
                near(before, after) {
                    const list = [];
                    for (let i = Math.max(0, current - 12); i < cues.length; i++) {
                        if (cues[i].start - before > time) break;
                        if (cues[i].end + after >= time) list.push(cues[i]);
                    }
                    return list;
                },
                camera(eye, look, { roll = 0, near = 0.1, far = 200, mirror = false, half = HALF } = {}) {
                    const up = [Math.sin(roll), Math.cos(roll), 0];
                    let view = M.lookAt(eye, look, up);
                    if (mirror) view = M.multiply(view, M.scale(1, -1, 1));
                    shared.uVP = M.multiply(M.perspective(half, aspect, near, far), view);
                    shared.uCam = mirror ? [eye[0], -eye[1], eye[2]] : eye;
                },
                /* World position of a point given on screen (−0.5…0.5) at a distance. */
                place(eye, look, distance, x, y, half = HALF) {
                    const forward = V.unit(V.sub(look, eye)), right = V.unit(V.cross(forward, [0, 1, 0])), up = V.cross(right, forward);
                    const size = g.view(distance, half);
                    return [0, 1, 2].map(i => eye[i] + forward[i] * distance + right[i] * x * size.width + up[i] * y * size.height);
                },
                /* Visible size of the frame at a distance from the camera. */
                view(distance, half = HALF) {
                    const short = 2 * distance * Math.tan(half);
                    return { width: aspect >= 1 ? short * aspect : short, height: aspect >= 1 ? short : short / aspect, short };
                },
                program, texture, mesh, remember, freeMesh, shape, draw, quad, cube, sphere, torus,
                use(name, vertex, fragment, values = {}) {
                    const entry = program(name, vertex, fragment);
                    gl.useProgram(entry.handle);
                    set(entry, shared);
                    set(entry, values);
                    return entry;
                },
                set,
                state({ depth = true, write = depth, blend = null } = {}) {
                    (depth ? gl.enable : gl.disable).call(gl, gl.DEPTH_TEST);
                    gl.depthMask(write);
                    if (!blend) { gl.disable(gl.BLEND); return; }
                    gl.enable(gl.BLEND);
                    gl.blendFunc(gl.ONE, blend === "add" ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
                },
                backdrop(name, fragment, values) {
                    if (transparent) return;
                    g.state({ depth: false });
                    g.use(name, QUAD_VS, fragment, values);
                    draw(quad());
                    g.state();
                },
                solid(item, model, { color = colors.ink, metal = 0, emit = 0 } = {}) {
                    g.use("mesh", MESH_VS, MESH_FS, { uModel: model, uColor: color, uMetal: metal, uEmit: emit });
                    draw(item);
                },
                glyph: (text, face) => glyph(text, face, options),
                /* Words of a cue placed inside a box, in world units. */
                layout(cue, face, box) {
                    return arrange(cue.words, word => glyph(word.text, face, options).width, box);
                },
                arrange,
                /* A picture painted once with 2D canvas and kept as a texture. */
                picture(key, limit, w, h, paint) {
                    return remember(key, limit, () => {
                        const sheet = document.createElement("canvas");
                        sheet.width = w; sheet.height = h;
                        paint(sheet.getContext("2d"), w, h);
                        const handle = gl.createTexture();
                        gl.bindTexture(gl.TEXTURE_2D, handle);
                        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
                        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
                        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                        gl.generateMipmap(gl.TEXTURE_2D);
                        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                        return handle;
                    }, handle => gl.deleteTexture(handle));
                },
                /* Something painted once with 2D canvas and used by other paintings. */
                bitmap(key, limit, w, h, paint) {
                    return remember(key, limit, () => {
                        const sheet = document.createElement("canvas");
                        sheet.width = Math.max(1, Math.ceil(w)); sheet.height = Math.max(1, Math.ceil(h));
                        paint(sheet.getContext("2d"), sheet.width, sheet.height);
                        return sheet;
                    }, () => {});
                },
                /* A sheet painted anew for every frame. Row 0 is the top. */
                sheet(slot, paint, { w = width, h = height, mips = false, pixels = false } = {}) {
                    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
                    let item = assets.sheets.get(slot);
                    if (!item) {
                        const canvas = document.createElement("canvas");
                        assets.sheets.set(slot, item = { canvas, pen: canvas.getContext("2d"), handle: gl.createTexture() });
                    }
                    if (item.canvas.width !== w || item.canvas.height !== h) { item.canvas.width = w; item.canvas.height = h; }
                    else { item.pen.setTransform(1, 0, 0, 1, 0, 0); item.pen.clearRect(0, 0, w, h); }
                    item.pen.save();
                    paint(item.pen, w, h);
                    item.pen.restore();
                    gl.bindTexture(gl.TEXTURE_2D, item.handle);
                    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, item.canvas);
                    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pixels ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, pixels ? gl.NEAREST : gl.LINEAR);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                    return item.handle;
                },
                /* Signed distance from the edge of a painted shape, positive
                 * inside, as a share of the short side. Row 0 is the top. */
                field(key, limit, w, h, paint) {
                    return remember(key, limit, () => {
                        raster.width = w; raster.height = h;
                        pen.save(); paint(pen, w, h); pen.restore();
                        const image = pen.getImageData(0, 0, w, h).data, alpha = new Float32Array(w * h), packed = new Float32Array(w * h * 2);
                        for (let i = 0; i < alpha.length; i++) alpha[i] = image[i * 4 + 3] / 255;
                        const far = distanceField(alpha, w, h), side = Math.min(w, h);
                        for (let i = 0; i < far.length; i++) { packed[i * 2] = clamp(far[i] / side, -4, 4); packed[i * 2 + 1] = alpha[i]; }
                        return texture({ width: w, height: h, internal: gl.RG16F, format: gl.RG, type: gl.FLOAT, data: packed });
                    }, handle => gl.deleteTexture(handle));
                },
                font: face => fontOf(face, options),
                cap: (face, size = 100) => capHeight(fontOf(face, options), size) / size,
                /* A canvas for reading pixels back, shared by every caller. */
                pen, raster,
                /* One word: front face with bevel plus extruded walls. */
                word(text, face, model, { color = colors.ink, side = color, metal = 0, emit = 0, sideEmit = 0, depth = 0.25,
                    bevel: round = 1, alpha = 1, fog = 0, fogColor = [0, 0, 0], floor = -1e6 } = {}) {
                    const item = glyph(text, face, options);
                    const values = { uModel: model, uField: item.texture, uTexel: item.texel, uEm: item.em, uRect: item.rect, uDepth: depth,
                        uColor: color, uSide: side, uMetal: metal, uEmit: emit, uSideEmit: sideEmit, uBevel: round, uAlpha: alpha, uFog: fog, uFogColor: fogColor, uFloor: floor };
                    const entry = g.use("text", TEXT_VS, TEXT_FS, values);
                    set(entry, { uFace: 0 });
                    draw(item.walls);
                    set(entry, { uFace: 1 });
                    if (assets.samples) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
                    draw(quad());
                    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
                    return item;
                }
            };

            gl.bindFramebuffer(gl.FRAMEBUFFER, out.main);
            gl.viewport(0, 0, width, height);
            g.state();
            gl.clearColor(...(transparent ? [0, 0, 0, 0] : [...colors.bg, 1]));
            gl.clearDepth(1);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            let look, picture = out.resolved.tex;
            if (model) {
                const done = model.host.render(model.stage, { time, signal, options, colors, cues, current, cue: g.cue, width, height, aspect, transparent,
                    near: g.near, view: g.view, noise, font: face => fontOf(face, options),
                    layout: (words, measure, box) => arrange(words, measure, box) });
                look = done.look; picture = done.texture;
                tidy();
            } else {
                look = scene(g) || {};
                gl.bindFramebuffer(gl.READ_FRAMEBUFFER, out.main);
                gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.resolved.fbo);
                gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
            }

            // Bloom, finish.
            g.state({ depth: false });
            const pass = (where, name, fragment, values) => {
                gl.bindFramebuffer(gl.FRAMEBUFFER, where ? where.fbo : null);
                gl.viewport(0, 0, where ? where.width : width, where ? where.height : height);
                g.use(name, QUAD_VS, fragment, values);
                draw(quad());
            };
            const step = item => [1 / item.width, 1 / item.height];
            const bloom = (look.bloom ?? 0.35) * options.glow;
            let glow = out.levels[4];
            if (bloom > 0) {
                pass(out.levels[0], "bright", BRIGHT_FS, { uTex: picture, uStep: step(out.resolved), uCut: assets.float ? (look.cut ?? 1) : 0.85 });
                for (let i = 1; i < out.levels.length; i++) pass(out.levels[i], "down", DOWN_FS, { uTex: out.levels[i - 1].tex, uStep: step(out.levels[i - 1]) });
                for (let i = 3; i >= 0; i--) {
                    pass(out.sums[i], "up", UP_FS, { uTex: glow.tex, uBase: out.levels[i].tex, uStep: step(glow), uSpread: 0.85 });
                    glow = out.sums[i];
                }
            }
            pass(null, "post", POST_FS, { uTex: picture, uFilm: look.film ?? 0, uBloom: glow.tex, uBloomAmount: bloom, uExact: look.exact ? 1 : 0,
                uShift: look.shift ?? 0, uVignette: look.vignette ?? 0.25, uFlash: look.flash ?? 0, uTransparent: transparent ? 1 : 0 });
            gl.bindVertexArray(null);
            return canvas;
        }

        /* Forget rasterised words, e.g. after a font has finished loading. */
        function clearText() {
            if (!assets) return;
            for (const [key, value] of [...assets.store]) { value.free(value.item); assets.store.delete(key); }
            for (const { host: item } of built.values()) item.clearText();
        }
        function dispose() {
            lost = true;
            assets = null;
            forgetStages();
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
        return Object.freeze({ canvas, render, prepare, isReady, clearText, dispose, get lost() { return lost || gl.isContextLost(); } });
    }

    return Object.freeze({ SCENES, WORD_MODES, FONT_FILES, normalize, buildCues, cueAt, layoutWords, distanceField, contour, bevel,
        createRenderer, register, registerStage, registerSketch, FLAT_FONT_FILES, toLinear, COMMON });
});
