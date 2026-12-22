/* Words as real solids: the outline is traced from the font, then given
 * thickness and a rounded edge. Works with every font and alphabet the
 * browser can draw. Units are ems; the origin is the middle of the ink
 * horizontally and the middle of the capitals vertically. */
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "../../vendor/three/three.module.min.js";

const PIXELS = 150, PAD = 6;

/* Marching squares on the antialiased picture: closed loops, ink on the left. */
function trace(alpha, width, height) {
    const next = new Map(), at = (x, y) => alpha[y * width + x];
    const key = (x, y, vertical) => (y * width + x) * 2 + (vertical ? 1 : 0);
    const point = new Map();
    const cross = (x, y, vertical) => {
        const k = key(x, y, vertical);
        if (!point.has(k)) {
            const a = at(x, y), b = vertical ? at(x, y + 1) : at(x + 1, y), t = (0.5 - a) / (b - a);
            point.set(k, vertical ? [x, y + t] : [x + t, y]);
        }
        return k;
    };
    const link = (a, b) => next.set(a, b);
    for (let y = 0; y < height - 1; y++) for (let x = 0; x < width - 1; x++) {
        const a = at(x, y) > 0.5, b = at(x + 1, y) > 0.5, c = at(x + 1, y + 1) > 0.5, d = at(x, y + 1) > 0.5;
        const code = a | b << 1 | c << 2 | d << 3;
        if (code === 0 || code === 15) continue;
        const top = () => cross(x, y, false), right = () => cross(x + 1, y, true), bottom = () => cross(x, y + 1, false), left = () => cross(x, y, true);
        switch (code) {
            case 1: link(left(), top()); break;
            case 2: link(top(), right()); break;
            case 3: link(left(), right()); break;
            case 4: link(right(), bottom()); break;
            case 5: link(left(), top()); link(right(), bottom()); break;
            case 6: link(top(), bottom()); break;
            case 7: link(left(), bottom()); break;
            case 8: link(bottom(), left()); break;
            case 9: link(bottom(), top()); break;
            case 10: link(top(), right()); link(bottom(), left()); break;
            case 11: link(bottom(), right()); break;
            case 12: link(right(), left()); break;
            case 13: link(right(), top()); break;
            case 14: link(top(), left()); break;
        }
    }
    const loops = [];
    while (next.size) {
        const start = next.keys().next().value, loop = [];
        let k = start;
        while (next.has(k)) { loop.push(point.get(k)); const n = next.get(k); next.delete(k); k = n; }
        if (loop.length > 5) loops.push(loop);
    }
    return loops;
}

/* Removes the staircase left by the pixel grid but keeps the corners. */
function tidy(loop) {
    const n = loop.length, get = i => loop[(i + n) % n];
    const turn = loop.map((p, i) => {
        const a = get(i - 4), b = get(i + 4), u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]);
        return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)));
    });
    const corner = turn.map((t, i) => t > 0.75 && t >= turn[(i + 1) % n] && t >= turn[(i - 1 + n) % n]);
    let points = loop;
    for (let pass = 0; pass < 2; pass++) {
        const from = points;
        points = from.map((p, i) => {
            if (corner[i]) return p;
            const a = from[(i - 1 + n) % n], b = from[(i + 1) % n];
            return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25];
        });
    }
    // Douglas-Peucker between anchors: fewer points on straight strokes.
    const keep = new Uint8Array(n);
    const anchors = corner.flatMap((c, i) => c ? [i] : []);
    if (anchors.length < 2) { anchors.length = 0; anchors.push(0, Math.floor(n / 2)); }
    const split = (from, to) => {
        const a = points[from % n], b = points[to % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        let worst = 0.16, where = -1;
        for (let i = from + 1; i < to; i++) {
            const p = points[i % n], d = Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l;
            if (d > worst) { worst = d; where = i; }
        }
        if (where > 0) { split(from, where); keep[where % n] = 1; split(where, to); }
    };
    anchors.forEach((a, i) => { keep[a] = 1; split(a, i + 1 < anchors.length ? anchors[i + 1] : anchors[0] + n); });
    return points.filter((_, i) => keep[i]);
}

const area = loop => loop.reduce((sum, p, i) => { const q = loop[(i + 1) % loop.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = (p, loop) => {
    let hit = false;
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
        const a = loop[i], b = loop[j];
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
};

/* depth, bevel in ems; steps = rings of the rounded edge. */
export function solid(loops, { depth, bevel, steps = 4 }) {
    const position = [], normal = [];
    const push = (p, z, n) => { position.push(p[0], p[1], z); normal.push(n[0], n[1], n[2]); };
    const outlines = [];
    for (const loop of loops) {
        const n = loop.length, edge = loop.map((p, i) => {
            const q = loop[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9;
            return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, l];
        });
        // Each point knows its miter, and two normals where the outline has a corner.
        const joint = loop.map((p, i) => {
            const a = edge[(i - 1 + n) % n], b = edge[i], sum = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...sum) || 1e-9;
            const m = [sum[0] / l, sum[1] / l], stretch = 1 / Math.max(0.5, m[0] * b[0] + m[1] * b[1]), sharp = a[0] * b[0] + a[1] * b[1] < 0.80;
            return { p, m, stretch, before: sharp ? a : m, after: sharp ? b : m };
        });
        const inset = by => joint.map(j => [j.p[0] - j.m[0] * by * j.stretch, j.p[1] - j.m[1] * by * j.stretch]);
        const rings = [];
        for (let k = 0; k <= steps; k++) {
            const t = k / steps * Math.PI / 2;
            rings.push({ points: inset(bevel * (1 - Math.sin(t))), z: depth / 2 - bevel * (1 - Math.cos(t)), out: Math.sin(t), up: Math.cos(t) });
        }
        rings.push({ points: rings[steps].points, z: -depth / 2, out: 1, up: 0 });
        for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) {
            const a = rings[k], b = rings[k + 1], j = joint[i], h = joint[(i + 1) % n], q = (i + 1) % n;
            const nn = (r, v) => [v[0] * r.out, v[1] * r.out, r.up];
            push(a.points[i], a.z, nn(a, j.after)); push(b.points[i], b.z, nn(b, j.after)); push(b.points[q], b.z, nn(b, h.before));
            push(a.points[i], a.z, nn(a, j.after)); push(b.points[q], b.z, nn(b, h.before)); push(a.points[q], a.z, nn(a, h.before));
        }
        outlines.push({ loop, face: rings[0].points, back: rings[steps].points, area: area(loop) });
    }
    // Faces: every outer outline with the holes that lie inside it.
    const outer = outlines.filter(o => o.area > 0), holes = outlines.filter(o => o.area <= 0);
    for (const o of outer) o.holes = [];
    for (const h of holes) {
        const home = outer.filter(o => inside(h.loop[0], o.loop)).sort((a, b) => a.area - b.area)[0];
        home?.holes.push(h);
    }
    for (const o of outer) for (const [name, z, up] of [["face", depth / 2, 1], ["back", -depth / 2, -1]]) {
        const v = points => points.map(p => new Vector2(p[0], p[1])), contour = v(o[name]), cut = o.holes.map(h => v(h[name]));
        const all = [...contour, ...cut.flat()];
        for (const t of ShapeUtils.triangulateShape(contour, cut)) for (const i of up > 0 ? t : [t[0], t[2], t[1]]) push([all[i].x, all[i].y], z, [0, 0, up]);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
    // Texture coordinates run along the word, for patterned materials.
    geometry.setAttribute("uv", new Float32BufferAttribute(position.flatMap((_, i) => i % 3 === 2 ? [] : [position[i]]), 2));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
}

export function createLetters(document) {
    const canvas = document.createElement("canvas"), pen = canvas.getContext("2d", { willReadFrequently: true });
    const cache = new Map();
    const set = (font, pixels) => { pen.font = font.css.replace("{size}", pixels); pen.textAlign = "left"; pen.textBaseline = "alphabetic"; };
    function build(label, font, options) {
        let pixels = PIXELS;
        set(font, pixels);
        let box = pen.measureText(label);
        if (box.width > 2200) { pixels = Math.max(30, Math.floor(PIXELS * 2200 / box.width)); set(font, pixels); box = pen.measureText(label); }
        const left = Math.ceil(box.actualBoundingBoxLeft ?? 0), right = Math.ceil(box.actualBoundingBoxRight ?? box.width);
        const up = Math.ceil(box.actualBoundingBoxAscent ?? pixels * 0.8), down = Math.ceil(box.actualBoundingBoxDescent ?? pixels * 0.2);
        const cap = pen.measureText("H").actualBoundingBoxAscent || pixels * 0.72;
        const width = Math.max(8, left + right + PAD * 2), height = Math.max(8, up + down + PAD * 2);
        canvas.width = width; canvas.height = height;
        set(font, pixels);
        pen.fillText(label, PAD + left, PAD + up);
        const data = pen.getImageData(0, 0, width, height).data, alpha = new Float32Array(width * height);
        for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3] / 255;
        const cx = width / 2, cy = PAD + up - cap / 2;
        const loops = trace(alpha, width, height).map(tidy).filter(loop => loop.length > 2 && Math.abs(area(loop)) > 3)
            .map(loop => loop.map(p => [(p[0] + 0.5 - cx) / pixels, (cy - p[1] - 0.5) / pixels]).reverse());
        // Outlines turn one way, holes the other: the ink always wins on balance.
        const turned = loops.reduce((sum, loop) => sum + area(loop), 0) >= 0 ? loops : loops.map(loop => loop.reverse());
        return { geometry: solid(turned, options), width: (left + right) / pixels, cap: cap / pixels, advance: box.width / pixels, shift: (right - left) / 2 / pixels };
    }
    function get(text, font, { depth = 0.2, bevel = 0.028, steps = 4 } = {}) {
        const label = font.upper ? text.toLocaleUpperCase() : text, key = [font.css, label, depth, bevel, steps].join("|");
        if (cache.has(key)) { const item = cache.get(key); cache.delete(key); cache.set(key, item); return item; }
        const item = build(label, font, { depth, bevel, steps });
        cache.set(key, item);
        if (cache.size > 220) { const [old, value] = cache.entries().next().value; value.geometry.dispose(); cache.delete(old); }
        return item;
    }
    /* A word cut into its letters, each with its place along the word. */
    function split(text, font, options) {
        const label = font.upper ? text.toLocaleUpperCase() : text;
        const parts = typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(label)].map(s => s.segment) : [...label];
        set(font, PIXELS);
        const total = pen.measureText(label), middle = ((total.actualBoundingBoxRight ?? total.width) - (total.actualBoundingBoxLeft ?? 0)) / 2 / PIXELS;
        let before = "";
        return parts.map(part => {
            set(font, PIXELS);
            const start = pen.measureText(before + part).width / PIXELS - pen.measureText(part).width / PIXELS;
            before += part;
            const item = get(part, { ...font, upper: false }, options);
            return { ...item, text: part, x: start + item.shift - middle };
        }).filter(item => item.geometry.attributes.position.count);
    }
    return { get, split, clear() { for (const item of cache.values()) item.geometry.dispose(); cache.clear(); } };
}
