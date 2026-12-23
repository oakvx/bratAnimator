/* Echo: the word being sung repeated from edge to edge, one line full and the
 * others hollow. The lines slide against each other and each one is a band of
 * the equaliser. */
import { open, clamp, css, legible, light } from "./kit.js";
export const faces = ["block"];

const CJK = /[\u3000-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/;

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, s = g.signal, { bg, accent } = k.colors, ink = k.read(k.colors.ink, bg, 0.3), cam = g.options.camera;
    let word = null, before = null, count = 0;
    for (const cue of g.cues) { if (cue.start > time) break; for (const w of cue.words) if (w.start <= time) { before = word; word = w; count++; } }
    const quiet = !word || time > word.end + 1.2, since = word ? time - word.start : 9, turn = word ? ease.out(clamp(since / Math.min(0.26, Math.max(0.08, (word.end - word.start) * 0.8)))) : 1;
    const middle = 0.5 - g.options.offsetY;
    // The size of a line follows the length of the word.
    const lineOf = w => { const text = k.label(w.text, "block").toLocaleUpperCase(), box = k.ink(text, "block"), wide = Math.max(0.2, box.left + box.right); return { text, box, rise: CJK.test(text) ? (box.up - box.down) / 2 : Math.max(box.up, g.cap("block")) / 2, high: CJK.test(text) ? box.up + box.down : Math.max(box.up, g.cap("block")), size: Math.min(W * 0.90 * Math.min(1.1, g.options.size) / wide, H * (k.wide ? 0.42 : 0.26)) }; };
    const lines = quiet ? 0 : 1, now = word ? lineOf(word) : null, past = before ? lineOf(before) : now;
    const sheet = k.sheet("type", pen => {
        const skew = (0.05 * Math.sin(time * 0.31) + 0.03 * (count % 2 ? 1 : -1)) * cam;
        pen.translate(W / 2, H * middle); pen.rotate(skew); pen.textAlign = "left"; pen.textBaseline = "alphabetic";
        if (!lines) {
            for (let i = -9; i <= 9; i++) { const v = s.bands[Math.abs(i) % s.bands.length] || 0; pen.strokeStyle = css(i ? ink : accent, i ? 0.8 : 1); pen.lineWidth = 3 + 60 * v; pen.beginPath(); const y = i * H * 0.058; for (let j = 0; j <= 60; j++) { const x = -W * 0.7 + W * 1.4 * j / 60; pen.lineTo(x, y + Math.sin(j * 0.32 + time * 1.4 + i * 0.5) * (6 + 26 * s.level)); } pen.stroke(); }
            return;
        }
        const size = past.size + (now.size - past.size) * turn, cap = now.high * size, step = cap * 1.16, half = Math.ceil(H * 0.75 / (step * 0.62)) + 1;
        const tall = i => 0.82 + (0.95 * (s.bands[Math.min(15, Math.abs(i) * 2)] || 0) + (i ? 0 : 0.10 * s.hit)) * (0.45 + 0.55 * cam) - 0.035 * Math.min(6, Math.abs(i));
        const row = (i, y, h) => {
            const shown = i === 0 ? now : (Math.abs(i) <= turn * (half + 1) ? now : past), wide = (shown.box.left + shown.box.right) * size, gap = size * 0.30, slide = i === 0 ? 0 : (Math.sin(time * 0.7 + i * 0.55 + count) * 0.22 + s.flow * 0.045 * (i % 2 ? 1 : -1)) * (wide + gap) * Math.min(1, cam + 0.15);
            const full = wide + gap, from = -wide / 2 + (((slide % full) + full) % full);
            pen.save(); pen.translate(0, y); pen.scale(1, h / cap); pen.font = k.font("block", size);
            {
                pen.strokeStyle = css(i % 3 === 0 ? accent : ink); pen.lineWidth = Math.max(2.4, size * 0.014) * (1 + 0.5 * s.mid); pen.globalAlpha = i % 3 === 0 ? 1 : 0.85;
                for (let x = from - full * Math.ceil((from + W * 0.8) / full); x < W * 0.8; x += full) pen.strokeText(shown.text, x + shown.box.left * size, shown.rise * size);
            }
            pen.restore();
        };
        const heart = cap * tall(0) * (1 + 0.16 * (1 - turn)); let up = -heart / 2 - step * 0.10, low = heart / 2 + step * 0.10;
        for (let i = 1; i <= half; i++) { const h = Math.max(cap * 0.12, cap * tall(i)); row(-i, up - h / 2, h); row(i, low + h / 2, h); up -= h + step * 0.10; low += h + step * 0.10; }
        // A bar of colour behind the full line keeps it apart.
        const wide = (now.box.left + now.box.right) * now.size, say = color => { pen.save(); pen.scale(1, heart / cap); pen.font = k.font("block", now.size); pen.fillStyle = css(color); pen.fillText(now.text, -wide / 2 + now.box.left * now.size, now.rise * now.size); pen.restore(); };
        say(ink);
        pen.beginPath(); pen.rect(-W * turn, -heart / 2 - step * 0.05, W * 2 * turn, heart + step * 0.10); pen.clip(); pen.fillStyle = css(accent); pen.fillRect(-W, -H, W * 2, H * 2);
        say(light(accent) > 0.45 === light(bg) > 0.45 ? legible(ink, accent, 0.4) : legible(bg, accent, 0.4));
    });
    return k.print(sheet);
}
