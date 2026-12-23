/* Elastic: there is nothing but type, and it always fills the whole canvas.
 * The word being sung pushes the others aside, and each of its letters gets
 * wider and narrower with its own slice of the sound. */
import { open, clamp, css, legible } from "./kit.js";
export const faces = ["block"];

const spring = t => t <= 0 ? 0 : 1 - Math.exp(-11 * t) * Math.cos(15 * t);

/* Words shared out among rows of similar length. */
function rowsOf(words, wide, square) {
    const n = words.length, count = Math.min(n, wide ? Math.max(1, Math.ceil(n / 2.6)) : square ? Math.max(1, Math.ceil(n / 1.7)) : Math.max(1, Math.ceil(n / 1.25)), 8);
    const total = words.reduce((sum, w) => sum + [...w.text].length + 1.5, 0), rows = Array.from({ length: count }, () => []);
    let used = 0;
    words.forEach((word, i) => {
        const size = [...word.text].length + 1.5, row = clamp(Math.floor((used + size / 2) / total * count), 0, count - 1);
        rows[Math.min(row, i)].push({ word, i }); used += size;
    });
    return rows.filter(row => row.length);
}

export function draw(g) {
    const k = open(g), { W, H, time } = k, s = g.signal, { bg, ink, accent } = k.colors;
    const looks = [[bg, ink, accent], [accent, legible(bg, accent), legible(ink, accent)], [ink, legible(bg, ink), legible(accent, ink)]];
    const now = g.cue, old = g.cues[g.current - 1];
    const [paper, plain, strong] = looks[now && !g.transparent ? now.index % 3 : 0];
    const gap = 13, edge = 26 + 8 * Math.sin(time * 1.9) - 10 * s.hit * g.options.camera;
    const groups = [];
    if (old && now) groups.push([old, 1 - spring((time - now.start) * 1.15)]);
    if (now) groups.push([now, 1]);
    const cells = [];
    for (const [cue, share] of groups) {
        if (share <= 0.002) continue;
        rowsOf(cue.words, k.wide, !k.wide && !k.tall).forEach((row, r) => {
            const items = row.map(({ word, i }) => {
                const next = cue.words[i + 1], here = spring(time - word.start + 0.05), focus = here * (next ? 1 - clamp(spring(time - next.start + 0.05)) : cue === now ? 1 : 0);
                const band = s.bands[(i * 3 + r) % s.bands.length] || 0;
                return { word, focus, weight: Math.max(0, here * (0.42 + 1.9 * focus + (0.28 * band + 0.45 * s.hit * focus) * (0.4 + 0.6 * g.options.camera)) * share), long: Math.pow([...word.text].length, 0.62) };
            }).filter(item => item.weight > 0.004);
            if (items.length) cells.push({ items, weight: Math.max(...items.map(i => i.weight)) });
        });
    }
    /* A word filling a rectangle, letter by letter. */
    const write = (pen, text, x, y, w, h, focus) => {
        const letters = k.letters(text), box = k.ink(text, "block"), high = box.up + box.down;
        if (letters.length < 2 || !(high > 0) || w <= 0 || h <= 0) return void k.fill(pen, text, "block", x, y, w, h);
        const parts = letters.map((letter, i) => {
            const ink = k.ink(letter, "block"), wide = Math.max(0.05, ink.left + ink.right), wave = Math.sin(time * 2.6 + i * 1.1) * 0.10 + (s.bands[(i * 2 + 1) % s.bands.length] || 0) * 0.75 * (0.35 + 0.65 * g.options.camera);
            return { letter, ink, wide, room: wide * (1 + wave * (0.35 + 0.65 * focus)) };
        });
        const air = Math.min(w * 0.012, 9), scale = (w - air * (parts.length - 1)) / parts.reduce((sum, part) => sum + part.room, 0);
        pen.font = k.font("block", 200); pen.textAlign = "left"; pen.textBaseline = "alphabetic";
        for (const { letter, ink, wide, room } of parts) {
            pen.save(); pen.translate(x, y + box.up * h / high); pen.scale(room * scale / wide / 200, h / high / 200); pen.fillText(letter, ink.left * 200, 0); pen.restore();
            x += room * scale + air;
        }
    };
    const sheet = k.sheet("type", pen => {
        const size = g.options.size, high = Math.min(1, size), top = H * (1 - high) / 2 - g.options.offsetY * H;
        if (!cells.length) {
            // Nobody sings: bars of the same ink keep the rhythm.
            const n = 7, all = Array.from({ length: n }, (_, i) => 0.35 + 1.6 * (s.bands[i * 2] || 0) + 0.35 * Math.sin(time * 1.3 + i * 1.7)), sum = all.reduce((a, b) => a + Math.max(0.1, b), 0);
            let y = edge;
            all.forEach((v, i) => { const h = Math.max(0.1, v) / sum * (H - edge * 2); pen.fillStyle = css(i % 3 === 1 ? strong : plain); pen.fillRect(edge, y + gap / 2, W - edge * 2, Math.max(1, h - gap)); y += h; });
            return;
        }
        const sum = cells.reduce((a, c) => a + c.weight, 0); let y = edge + top;
        for (const cell of cells) {
            const h = cell.weight / sum * (H * high - edge * 2), wide = cell.items.reduce((a, i) => a + i.weight * i.long, 0); let x = edge;
            const space = Math.min(44, h * 0.28), span = W - edge * 2 - space * (cell.items.length - 1);
            for (const item of cell.items) {
                const w = item.weight * item.long / wide * span;
                pen.fillStyle = css(item.focus > 0.5 ? strong : plain);
                write(pen, k.label(item.word.text, "block").toLocaleUpperCase(), x + gap / 2, y + gap / 2, w - gap, h - gap, item.focus);
                x += w + space;
            }
            y += h;
        }
    });
    return k.print(sheet, { paper });
}
