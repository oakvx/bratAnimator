/* Record sleeve: flat colour, heavy type and a row of bars that plays like a
 * keyboard. The page is cut again for every line. */
import { open, clamp, css, blend, mix } from "./kit.js";
export const faces = ["block"];

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, s = g.signal, { bg, ink, accent } = k.colors, cam = g.options.camera;
    const cue = g.cue, old = g.cues[g.current - 1] || null, n = k.wide ? 14 : 9;
    /* How the page is cut: which side the keys stand on, how long they are. */
    const cut = c => { const kind = c ? c.index % 4 : 0, side = k.wide ? [0, 1, 0, 1][kind] : [0, 1, 0, 1][kind], share = k.wide ? 0.34 : 0.30; return { flip: side, share: share + 0.05 * (c ? g.noise("share", c.index) - 0.5 : 0), color: kind }; };
    const turn = cue ? ease.smooth((time - cue.start) / Math.min(0.40, (cue.end - cue.start) * 0.7)) : 1, a = cut(old), b = cut(cue), flip = mix(old ? a.flip : b.flip, b.flip, turn), share = mix(a.share, b.share, turn);
    const layouts = new Map(), layout = c => {
        if (layouts.has(c)) return layouts.get(c);
        const { flip: f, share: q } = cut(c), top = f ? 0 : H * q, room = H * (1 - q);
        const items = k.fit(c.words, "block", { x: W / 2, y: top + room / 2 - g.options.offsetY * H * 0.6, w: W * 0.88, h: room * 0.80, max: k.tall ? 330 : 300 });
        layouts.set(c, items); return items;
    };
    const lean = k.lean((word, c, i) => { const item = layout(c)[i]; return [item.x, item.y]; });
    const looks = [ink, accent, blend(ink, accent, 0.5)].map(c => k.read(c, bg, 0.24));
    const sheet = k.sheet("type", pen => {
        k.tilt(pen, lean, 0.03, 0.06, 0.02);
        const gap = 10, w = (W * 1.16) / n;
        for (let i = 0; i < n; i++) {
            const v = s.bands[Math.floor(i / n * s.bands.length)] || 0, strike = Math.exp(-1.4 * (((s.flow * 1.1) % n + n) % n - i) ** 2) * 0.4 * s.level, h = H * share * clamp(0.42 + 0.62 * v + strike + 0.10 * Math.sin(time * 1.1 + i * 1.9) + 0.12 * s.hit * (i % 2), 0.08, 1.02);
            // The keys hang from the top or stand on the floor, and change side together.
            pen.fillStyle = css((i + b.color) % 4 === 1 ? accent : (i + b.color) % 4 === 3 ? blend(ink, bg, 0.55) : ink);
            const x = -W * 0.08 + i * w; if (flip < 0.999) pen.fillRect(x + gap / 2, -60, w - gap, 60 + h * (1 - flip)); if (flip > 0.001) pen.fillRect(x + gap / 2, H - h * flip, w - gap, 60 + h * flip);
        }
        pen.textAlign = "left"; pen.textBaseline = "alphabetic";
        for (const c of g.near(0, 0.35)) {
            const items = layout(c), gone = ease.smooth(k.gone(c, 0.30));
            for (const item of items) {
                const age = k.since(item.word) + 0.04; if (age <= 0) continue;
                const p = ease.out(clamp(age / k.quick(item.word, 0.28))), from = item.row % 2 ? 1 : -1, live = item.word.end > time - 0.05;
                pen.save(); pen.beginPath(); pen.rect(item.x - item.width / 2 - item.size * 0.1, item.y - item.size * 0.75, (item.width + item.size * 0.2), item.size * 1.45); pen.clip();
                pen.translate(item.x - item.width / 2 + from * (item.width + 40) * ((1 - p) - gone), item.y + items.base); pen.font = k.font("block", item.size); pen.fillStyle = css(looks[(item.index + c.index) % 3]);
                if (live) { const z = 1 + (0.03 * s.hit + 0.02 * s.word) * cam; pen.translate(item.width / 2, -items.base); pen.scale(z, z); pen.translate(-item.width / 2, items.base); }
                pen.fillText(item.text, 0, 0); pen.restore();
            }
        }
    });
    return k.print(sheet, { grain: 1.5 });
}
