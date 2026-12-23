/* Handwritten: a blank sheet and a pen. The words are written as they are
 * sung, then underlined, circled, crossed; the line trembles like a drawing
 * made frame by frame. */
import { open, clamp, css, blend, TAU } from "./kit.js";
export const faces = ["brush"];

/* A line drawn by hand: points along f(0…1), drawn as far as p. */
function stroke(pen, f, p, noise, wide, rough = 5) {
    if (p <= 0) return;
    const n = 40; pen.beginPath();
    for (let i = 0; i <= n * p; i++) { const u = i / n, [x, y] = f(u); pen.lineTo(x + (noise(i, "x") - 0.5) * rough, y + (noise(i, "y") - 0.5) * rough); }
    pen.lineWidth = wide; pen.stroke();
}

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, s = g.signal, { bg, accent } = k.colors, ink = k.read(k.colors.ink, bg, 0.30);
    const beat = k.shot(8), layouts = new Map();
    const layout = cue => { if (!layouts.has(cue)) layouts.set(cue, k.fit(cue.words, "brush", { x: W / 2, y: H * (0.48 - g.options.offsetY), w: W * 0.82, h: H * (k.wide ? 0.62 : 0.52), max: k.tall ? 340 : 320 })); return layouts.get(cue); };
    const lean = k.lean((word, cue, i) => { const item = layout(cue)[i]; return [item.x, item.y]; });
    const sheet = k.sheet("type", pen => {
        k.tilt(pen, lean, 0.12, 0.14);
        const wiggle = salt => (i, a) => g.noise(salt + beat, i + a);
        // The pen never rests: a line that follows the music under the page.
        pen.strokeStyle = css(blend(bg, accent, 0.75));
        const live = 14 + 90 * s.level;
        stroke(pen, u => [W * (0.10 + 0.80 * u), H * 0.90 + Math.sin(u * 34 + s.flow * 2.2) * live * (0.15 + (s.bands[Math.floor(u * (s.bands.length - 1))] || 0)) * Math.sin(Math.PI * u) + Math.sin(u * 7 + time) * 7], 1, wiggle("live"), 7 + 5 * s.bass, 3);
        for (const cue of g.near(0, 0.4)) {
            const items = layout(cue), gone = k.gone(cue, 0.35);
            pen.save(); pen.globalAlpha = 1 - gone;
            if (gone) pen.translate(0, -gone * gone * 60);
            const hero = items.reduce((a, b) => b.text.length > a.text.length ? b : a, items[0]);
            for (const item of items) {
                const p = ease.smooth(k.sung(item.word, 0.6) * 1.05);
                if (k.since(item.word) < 0) continue;
                const now = item.word === cue.words[Math.max(0, cue.words.findLastIndex(w => w.start <= time))], grow = 1 + (now ? 0.05 * s.hit + 0.025 * s.word : 0);
                pen.save(); pen.translate(item.x, item.y + items.base); pen.rotate((g.noise("r" + cue.index, item.index) - 0.5) * 0.07); pen.scale(grow, grow); pen.translate(-item.width / 2, 0);
                const edge = (item.width + item.size * 0.5) * p - item.size * 0.2;
                pen.beginPath(); pen.moveTo(-item.size * 0.4, -item.size * 1.4); pen.lineTo(edge + item.size * 0.25, -item.size * 1.4); pen.lineTo(edge - item.size * 0.15, item.size * 0.9); pen.lineTo(-item.size * 0.4, item.size * 0.9); pen.closePath(); pen.clip();
                pen.font = k.font("brush", item.size); pen.textAlign = "left"; pen.fillStyle = pen.strokeStyle = css(ink);
                pen.lineWidth = item.size * (0.022 + 0.014 * s.mid); pen.fillText(item.text, 0, 0); pen.strokeText(item.text, 0, 0);
                pen.restore();
            }
            // One mark for each line, on its longest word.
            const at = clamp((k.since(hero.word) - Math.min(0.30, (hero.word.end - hero.word.start) * 0.7)) / 0.32), kind = Math.floor(g.noise("mark", cue.index) * 5), w = hero.width / 2, h = hero.size * 0.5, x = hero.x, y = hero.y, line = 8 + hero.size * 0.020, tremble = wiggle("m" + cue.index);
            pen.strokeStyle = css(accent);
            if (kind === 0) stroke(pen, u => { const a = -2.3 + u * TAU * 1.12; return [x + Math.cos(a) * w * (1.16 + 0.05 * u), y + Math.sin(a) * h * (1.25 + 0.14 * u)]; }, at, tremble, line);
            else if (kind === 1) { stroke(pen, u => [x - w + 2 * w * u, y + h * 0.98 + Math.sin(u * 3) * 8], clamp(at * 2), tremble, line); stroke(pen, u => [x + w * 0.9 - 1.7 * w * u, y + h * 1.18 + Math.sin(u * 4) * 8], clamp(at * 2 - 1), tremble, line); }
            else if (kind === 2) stroke(pen, u => [x - w * 1.05 + 2.1 * w * u, y + h * 1.08 + Math.sin(u * Math.PI * 9) * h * 0.13], at, tremble, line);
            else if (kind === 3) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) stroke(pen, u => { const a = side > 0 ? -0.5 + i * 0.5 : Math.PI - 0.5 + i * 0.5, r = 1 + 0.42 * u; return [x + side * w * 0.12 + Math.cos(a) * (w + 18) * (0.98 + 0.12 * u), y + Math.sin(a) * h * r * 1.2]; }, clamp(at * 2 - i * 0.3), tremble, line);
            else { stroke(pen, u => [x - w * 1.02 + 2.04 * w * u, y + h * 1.05 - Math.sin(u * Math.PI) * 10], clamp(at * 1.6), tremble, line * 1.3); stroke(pen, u => [x + w * 1.02 - 40 * u, y + h * 1.05 - 26 * u], clamp(at * 3 - 1.6), tremble, line * 1.3); stroke(pen, u => [x + w * 1.02 - 36 * u, y + h * 1.05 + 30 * u], clamp(at * 3 - 2), tremble, line * 1.3); }
            pen.restore();
        }
    });
    return k.print(sheet, { grain: 1.3, shake: 0.0055 });
}
