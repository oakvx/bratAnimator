/* Cut-out letters: every letter is snipped from a different paper and stuck on
 * the sheet, like a punk flyer. Stop motion, and the beat makes them jump. */
import { open, clamp, css, blend, light, legible, TAU } from "./kit.js";
export const faces = ["block", "fat", "typed", "comic", "chunky", "marker"];

export function draw(g) {
    const k = open(g), { W, H, time } = k, s = g.signal, { bg, ink, accent } = k.colors;
    const beat = k.shot(8), white = [246, 243, 234], news = [222, 214, 194], black = [22, 21, 22];
    const papers = [[white, black], [black, white], [accent, legible(white, accent)], [news, black], [ink, legible(bg, ink)], [white, accent], [accent, black]];
    const layouts = new Map(), layout = cue => { if (!layouts.has(cue)) layouts.set(cue, k.fit(cue.words, "block", { x: W / 2, y: H * (0.5 - g.options.offsetY), w: W * 0.80, h: H * (k.wide ? 0.66 : 0.58), max: k.tall ? 330 : 300 })); return layouts.get(cue); };
    const lean = k.lean((word, cue, i) => { const item = layout(cue)[i]; return [item.x, item.y]; });
    const sheet = k.sheet("type", pen => {
        // Scraps of tape and paper live on the sheet even when nobody sings.
        pen.save(); k.tilt(pen, lean, 0.05, 0.05, 0.02);
        for (let i = 0; i < 9; i++) {
            const n = salt => g.noise("scrap" + i, salt), wob = (g.noise("w" + beat, i) - 0.5) * 14, sway = Math.sin(time * (0.7 + n("speed")) + i * 2) * (10 + 26 * s.level), [paper] = papers[i % papers.length];
            pen.save(); pen.translate(W * n("x") * 1.1 - W * 0.05 + sway, (n("y") < 0.5 ? n("h") * 0.16 : 0.84 + n("h") * 0.16) * H + wob * 0.5); pen.rotate(n("r") * TAU + wob * 0.010 + sway * 0.006 + s.hit * 0.16 * (i % 2 ? 1 : -1));
            pen.fillStyle = css(blend(paper, bg, 0.30)); const w = 50 + 130 * n("w"), h = 26 + 60 * n("t");
            pen.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, r = 0.8 + 0.35 * n("p" + j); pen.lineTo(Math.cos(a) * w * r + wob * 0.4, Math.sin(a) * h * r); } pen.closePath(); pen.fill(); pen.restore();
        }
        pen.restore();
        k.tilt(pen, lean);
        for (const cue of g.near(0, 0.35)) {
            const gone = k.gone(cue, 0.30), items = layout(cue);
            for (const item of items) {
                const age = k.since(item.word);
                if (age < -0.02) continue;
                const letters = k.letters(item.text), widths = letters.map(l => Math.max(0.30, k.em(l, "block"))), total = widths.reduce((a, b) => a + b, 0);
                let x = item.x - item.width / 2;
                letters.forEach((letter, j) => {
                    const id = cue.index + "/" + item.index + "/" + j, n = salt => g.noise(id, salt), w = widths[j] / total * item.width, cx = x + w / 2; x += w;
                    const late = Math.min(0.05, k.quick(item.word, 0.4) / letters.length) * j, p = clamp((age - late + 0.03) / 0.11);
                    if (p <= 0 || !letter.trim()) return;
                    const face = k.pick(["block", "fat", "typed", "comic", "chunky", "marker", "block"], id, "face"), [paper, type] = papers[Math.floor(n("paper") * papers.length)], caps = n("caps") < 0.55 ? letter.toLocaleUpperCase() : letter;
                    const box = k.ink(caps, face), iw = Math.max(0.12, box.left + box.right), ih = Math.max(0.12, box.up + box.down), high = item.size * (0.80 + 0.22 * n("size")), scale = Math.min(high / ih, (w * 1.02) / iw), pw = Math.max(w * 0.98, iw * scale * 1.16), ph = Math.max(high * 0.80, ih * scale) * 1.20;
                    const jig = (g.noise(id + beat, "jig") - 0.5), hop = s.hit * (0.5 + n("hop")) * (0.4 + 0.6 * g.options.camera), fall = gone * gone;
                    pen.save(); pen.translate(cx + jig * item.size * 0.02 + fall * (n("fx") - 0.5) * 500, item.y + (n("y") - 0.5) * item.size * 0.12 - hop * item.size * 0.12 + fall * H * 0.75);
                    pen.rotate((n("turn") - 0.5) * 0.26 + jig * 0.045 + hop * (n("side") - 0.5) * 0.5 + fall * (n("spin") - 0.5) * 5); const pop = 1 + 0.75 * (1 - p) ** 2; pen.scale(pop, pop); pen.globalAlpha = clamp(p * 3) * (1 - clamp(gone * 1.4 - 0.4));
                    const path = () => { pen.beginPath(); for (const [px, py, e] of [[-1, -1, 0], [0.1, -1, 1], [1, -1, 2], [1, 0.2, 3], [1, 1, 4], [-0.2, 1, 5], [-1, 1, 6], [-1, -0.1, 7]]) pen.lineTo(px * pw / 2 * (0.90 + 0.18 * n("c" + e)), py * ph / 2 * (0.90 + 0.16 * n("d" + e))); pen.closePath(); };
                    pen.save(); pen.translate(item.size * 0.030 * pop, item.size * 0.045 * pop); pen.fillStyle = "rgba(0,0,0,.34)"; path(); pen.fill(); pen.restore();
                    pen.fillStyle = css(paper); path(); pen.fill();
                    if (n("print") < 0.30) { pen.save(); path(); pen.clip(); pen.strokeStyle = css(blend(paper, light(paper) > 0.5 ? black : white, 0.16)); pen.lineWidth = item.size * 0.012; for (let y = -ph; y < ph; y += item.size * 0.055) { pen.beginPath(); pen.moveTo(-pw, y + n("ls") * 20); pen.lineTo(pw, y - n("le") * 20); pen.stroke(); } pen.restore(); }
                    pen.fillStyle = css(type); pen.font = k.font(face, scale); pen.textAlign = "left"; pen.textBaseline = "alphabetic"; pen.fillText(caps, (box.left - iw / 2) * scale, (box.up - ih / 2) * scale);
                    pen.restore();
                });
            }
        }
    });
    return k.print(sheet, { grain: 1.6 });
}
