/* Magazine: white space, a large serif and a hairline. One word of each line
 * is set huge, the others small around it; everything slides in from behind
 * its own line, slowly. */
import { open, clamp, css, blend } from "./kit.js";
export const faces = ["fat"];

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, s = g.signal, { bg, accent } = k.colors, ink = k.read(k.colors.ink, bg, 0.35), cam = g.options.camera, scale = Math.min(1.12, g.options.size);
    const layouts = new Map(), drop = -g.options.offsetY * H;
    /* { items: [{ word, x (left), y (baseline), size, hero }], rules } */
    const layout = cue => {
        if (layouts.has(cue)) return layouts.get(cue);
        const words = cue.words, longest = words.reduce((best, w, i) => [...w.text].length > [...words[best].text].length ? i : best, 0), hero = words[longest], margin = W * 0.08, room = W - margin * 2, kind = Math.floor(g.noise("page", cue.index) * 3);
        const box = k.ink(k.label(hero.text, "fat"), "fat"), wide = Math.max(0.3, box.left + box.right), big = Math.min(room / wide, H * (k.wide ? 0.44 : 0.26)) * Math.min(1, scale);
        const small = clamp(big * (k.tall ? 0.50 : 0.42), k.tall ? 84 : 66, k.tall ? 136 : 104) * scale, cap = g.cap("fat");
        const flow = (list, from, size) => {
            const rows = [[]]; let x = 0;
            for (const word of list) { const w = k.em(word.text, "fat") * size, gap = size * 0.30; if (x && x + w > room) { rows.push([]); x = 0; } rows[rows.length - 1].push({ word, x, width: w, size }); x += w + gap; }
            return rows.filter(row => row.length).map((row, i) => ({ row, width: row[row.length - 1].x + row[row.length - 1].width, i }));
        };
        let size = small, before = flow(words.slice(0, longest), 0, size), after = flow(words.slice(longest + 1), 0, size), lead = size * 1.16;
        const tallest = () => before.length * lead + after.length * lead + big * cap + size * 1.5;
        while (tallest() > H * 0.80 && size > 30) { size *= 0.9; lead = size * 1.16; before = flow(words.slice(0, longest), 0, size); after = flow(words.slice(longest + 1), 0, size); }
        const top = (H - tallest()) / 2 + drop, items = [], place = (width, right) => right ? W - margin - width : margin, y0 = top + before.length * lead + size * 0.62 + big * cap;
        before.forEach(({ row, width, i }) => row.forEach(w => items.push({ ...w, x: place(width, kind === 1) + w.x, y: top + (i + 1) * lead - lead * 0.25 })));
        items.push({ word: hero, x: place(wide * big, kind === 2) + box.left * big, y: y0, width: wide * big, size: big, hero: true });
        after.forEach(({ row, width, i }) => row.forEach(w => items.push({ ...w, x: place(width, kind !== 2) + w.x, y: y0 + size * 1.05 + (i + 0.62) * lead })));
        const page = { items, rule: y0 + size * 0.62, top, kind }; layouts.set(cue, page); return page;
    };
    const lean = k.lean((word, cue) => { const item = layout(cue).items.find(i => i.word === word); return item && [item.x + item.width / 2, item.y - item.size * 0.3]; }, 0.5);
    const sheet = k.sheet("type", pen => {
        k.tilt(pen, lean, 0.02, 0.07, 0.02); pen.textAlign = "left"; pen.textBaseline = "alphabetic";
        // The hairline is the voice of the music: it is always there.
        const page = g.cue ? layout(g.cue) : null, old = g.cues[g.current - 1] ? layout(g.cues[g.current - 1]) : null, turn = g.cue ? ease.smooth((time - g.cue.start) / Math.min(0.6, (g.cue.end - g.cue.start) * 0.8)) : 1, y = page ? (old ? old.rule : H * 0.5) + (page.rule - (old ? old.rule : H * 0.5)) * turn : H * 0.5;
        pen.strokeStyle = css(accent); pen.lineWidth = 3.2 + 3 * s.bass; pen.beginPath();
        for (let i = 0; i <= 120; i++) { const u = i / 120, v = s.bands[Math.floor(Math.abs(u - 0.5) * 2 * (s.bands.length - 1))] || 0; pen.lineTo(W * (0.08 + 0.84 * u), y + Math.sin(u * 60 + s.flow * 3) * v * 26 * Math.sin(Math.PI * u) + Math.sin(u * 5 + time * 0.8) * 2.4); }
        pen.stroke();
        for (const cue of g.near(0, 0.5)) {
            const gone = k.gone(cue, 0.45), out = gone * gone;
            for (const item of layout(cue).items) {
                const age = k.since(item.word) + 0.05; if (age <= 0) continue;
                const p = ease.out(clamp(age / k.quick(item.word, item.hero ? 0.75 : 0.5))), high = item.size * 1.15, drift = item.hero ? Math.sin(time * 0.35) * 8 * cam : 0;
                pen.save(); pen.beginPath(); pen.rect(-W, item.y - item.size * 1.02, W * 3, high * 1.12); pen.clip();
                pen.font = k.font("fat", item.size); pen.fillStyle = css(item.hero && layout(cue).kind === 2 ? blend(ink, accent, 1) : ink); pen.globalAlpha = 1 - out;
                pen.translate(item.x + drift, item.y + high * (1 - p) - high * out * 0.9); const live = item.hero ? 1 + 0.02 * s.hit : 1; pen.scale(live, live);
                pen.fillText(k.label(item.word.text, "fat"), 0, 0); pen.restore();
            }
        }
    });
    return k.print(sheet, { grain: 0.9 });
}
