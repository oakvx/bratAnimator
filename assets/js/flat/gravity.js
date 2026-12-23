/* Gravity: each word stands in the middle while it is sung, then its letters
 * drop and pile up on a string stretched along the bottom. The string sounds
 * with the bass and makes the pile jump; when the verse is over it lets go. */
import { open, clamp, css, blend } from "./kit.js";
export const faces = ["block"];

const STEP = 1 / 120, KEEP = 4;                           // physics steps per second; one place kept every 4 steps
const heaps = new WeakMap();

/* Verses as long as the heap has room for, closed earlier by a pause. */
function versesOf(cues, room) {
    const list = [];
    for (const cue of cues) for (const word of cue.words) {
        const last = list[list.length - 1], tail = last?.words[last.words.length - 1];
        if (!last || last.letters + word.text.length > room || word.start - tail.end > 2 || word.start - last.start > 14) list.push({ start: word.start, words: [word], letters: word.text.length, index: list.length });
        else { last.words.push(word); last.letters += word.text.length; }
    }
    list.forEach((verse, i) => { const tail = verse.words[verse.words.length - 1]; verse.drop = Math.min(tail.end + 0.8, list[i + 1] ? list[i + 1].start - 0.05 : Infinity); verse.drop = Math.max(verse.drop, tail.start + 0.05); });
    return list;
}

/* Round bodies falling in a box: always the same result for the same verse. */
function simulate(bodies, W, H, from, until) {
    const steps = Math.min(120 * 18, Math.ceil((until - from) / STEP)), places = bodies.map(() => []);
    for (let n = 0; n <= steps; n++) {
        const t = from + n * STEP;
        for (const b of bodies) {
            if (t < b.at) continue;
            b.vy += 3600 * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.a += b.va * STEP;
            if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0) b.vy *= b.vy > 160 ? -0.30 : 0; b.vx *= 0.96; b.va = b.va * 0.90 + b.vx / b.r * 0.10; }
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.4; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.4; }
        }
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i < bodies.length; i++) {
            const a = bodies[i]; if (t < a.at) continue;
            for (let j = i + 1; j < bodies.length; j++) {
                const b = bodies[j]; if (t < b.at) break;
                const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r; if (Math.abs(dx) > r || Math.abs(dy) > r) continue;
                const d = Math.hypot(dx, dy) || 0.01; if (d >= r) continue;
                const nx = dx / d, ny = dy / d, over = (r - d) * 0.48; a.x -= nx * over; a.y -= ny * over; b.x += nx * over; b.y += ny * over;
                const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const push = v * (v < -200 ? 0.62 : 0.5); a.vx += push * nx; a.vy += push * ny; b.vx -= push * nx; b.vy -= push * ny; const slip = ((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * 0.05; a.va += slip / a.r; b.va += slip / b.r; }
                a.va *= 0.985; b.va *= 0.985;
            }
        }
        if (n % KEEP === 0) bodies.forEach((b, i) => { if (t >= b.at - STEP) places[i].push(b.x, b.y, b.a); else places[i].push(NaN, NaN, NaN); });
    }
    return places;
}

export function draw(g) {
    const k = open(g), { W, H, time, ease } = k, s = g.signal, { bg, accent } = k.colors, ink = k.read(k.colors.ink, bg, 0.3), cam = g.options.camera;
    const middle = [W / 2, H * ((k.wide ? 0.36 : 0.33) - g.options.offsetY)], letterSize = 116 * Math.min(1.15, g.options.size), font = k.font("block", 1);
    const room = Math.max(12, Math.floor(W * H * 0.40 / (letterSize * 0.86) ** 2));
    let store = heaps.get(g.cues);
    if (!store || store.room !== room) heaps.set(g.cues, store = { room, verses: versesOf(g.cues, room), made: new Map() });
    const standing = word => {
        const text = k.label(word.text, "block"), em = Math.max(0.3, k.em(word.text, "block")), size = Math.min(W * 0.86 / em, H * (k.wide ? 0.42 : 0.26), 420) * Math.min(1.1, g.options.size); let x = middle[0] - em * size / 2;
        return { size, letters: k.letters(text).map(letter => { const w = k.em(letter, "block") * size, place = { letter, x: x + w / 2 }; x += w; return place; }) };
    };
    const heapOf = verse => {
        const key = [verse.index, Math.round(W), Math.round(H), Math.round(letterSize), Math.round(middle[1]), font].join("|");
        if (store.made.has(key)) return store.made.get(key);
        const bodies = [];
        verse.words.forEach((word, i) => {
            const next = verse.words[i + 1], at = next ? next.start : verse.drop, whole = standing(word);
            whole.letters.forEach((place, j) => { if (!place.letter.trim()) return; const n = salt => g.noise(verse.index + "/" + i + "/" + j, salt); bodies.push({ letter: place.letter, word: i, at: at + n("late") * 0.05, x: place.x, y: middle[1], a: 0, vx: (n("vx") - 0.5) * 320, vy: 200 + 420 * n("vy"), va: (n("va") - 0.5) * 5, r: letterSize * clamp(k.em(place.letter, "block") * 0.56, 0.30, 0.52), from: whole.size, color: Math.floor(n("color") * 4) }); });
        });
        bodies.sort((a, b) => a.at - b.at);
        const heap = { bodies: bodies.map(b => ({ ...b })), from: verse.start, places: simulate(bodies, W, H - 20, verse.start, verse.drop + 1.4) };
        store.made.set(key, heap); if (store.made.size > 6) store.made.delete(store.made.keys().next().value);
        return heap;
    };
    const verse = store.verses.findLast(v => v.start <= time), looks = [ink, accent, blend(ink, accent, 0.5), blend(ink, bg, 0.28)];
    const sheet = k.sheet("type", pen => {
        pen.textAlign = "center"; pen.textBaseline = "alphabetic"; const cap = g.cap("block");
        const letter = (text, x, y, a, size, rim) => { pen.save(); pen.translate(x, y); pen.rotate(a); pen.font = k.font("block", size); if (rim) { pen.lineWidth = rim; pen.strokeText(text, 0, size * cap / 2); } else pen.fillText(text, 0, size * cap / 2); pen.restore(); };
        // Three full stops play while nobody sings.
        if (!verse || time > verse.drop + 0.6) for (let i = 0; i < 3; i++) { const beat = Math.abs(Math.sin(time * 2.2 + i * 0.7)); pen.fillStyle = css(i === 1 ? accent : ink); pen.beginPath(); pen.arc(W / 2 + (i - 1) * 120, middle[1] + 130 - beat * (70 + 170 * s.level) - s.hit * 40, 34, 0, Math.PI * 2); pen.fill(); }
        const slack = verse ? Math.sin(Math.PI * clamp((time - verse.drop - 0.08) / 0.7)) : 0;
        pen.strokeStyle = css(accent); pen.lineWidth = 11 + 7 * s.bass; pen.beginPath();
        for (let i = 0; i <= 90; i++) { const u = i / 90, hump = Math.sin(Math.PI * u); pen.lineTo(W * (1.04 * u - 0.02), H - 15 + hump * (slack * 90 + Math.sin(time * 21) * 9 * s.bass * cam) - Math.abs(Math.sin(u * 19 + time * 2.4)) * hump * (4 + 26 * (s.bands[Math.floor(u * 0.99 * s.bands.length)] || 0))); }
        pen.stroke();
        for (const v of store.verses) {
            if (v.start > time || time > v.drop + 1.4) continue;
            const heap = heapOf(v), n = Math.max(0, (time - v.start) / STEP / KEEP), open_ = clamp(time - v.drop - 0.12, 0, 9);
            heap.bodies.forEach((b, i) => {
                if (time < b.at) return;
                const list = heap.places[i], last = list.length / 3 - 1, a = Math.min(last, Math.floor(n)), c = Math.min(last, a + 1), f = clamp(n - a), at = j => Number.isNaN(list[a * 3 + j]) ? list[c * 3 + j] : list[a * 3 + j] + (list[c * 3 + j] - list[a * 3 + j]) * f;
                const x = at(0), y = at(1), small = ease.smooth(clamp((time - b.at) / 0.18)), size = b.from + (letterSize - b.from) * small, rest = clamp((time - b.at - 0.5) * 2), hop = s.hit * rest * (0.35 + g.noise(i, "hop")) * 95 * (0.4 + 0.6 * cam) * clamp((y - H * 0.45) / (H * 0.3));
                pen.fillStyle = css(looks[b.color]); letter(b.letter, x, y - hop + open_ * open_ * 3800 * (0.8 + 0.4 * g.noise(i, "fall")), at(2) + hop * 0.002 * (i % 2 ? 1 : -1), size);
            });
        }
        // The word being sung, whole.
        const word = verse?.words.findLast(w => w.start <= time), i = verse ? verse.words.indexOf(word) : -1;
        if (word && time < (verse.words[i + 1]?.start ?? verse.drop)) {
            const whole = standing(word), age = time - word.start, quick = Math.min(0.22, Math.max(0.06, (word.end - word.start) * 0.6)), p = clamp((age + 0.03) / quick), pop = 1 + 0.28 * Math.exp(-age * 12) * Math.cos(age * 26) + 0.05 * s.hit;
            pen.save(); pen.translate(...middle); pen.rotate((g.noise(i, "tilt" + verse.index) - 0.5) * 0.10 * cam + 0.035 * Math.sin(time * 2.2)); pen.scale(pop * (0.6 + 0.4 * p), pop * (0.6 + 0.4 * p)); pen.translate(-middle[0], -middle[1]); pen.fillStyle = css(ink);
            // A rim cut out of the sheet keeps the word clear of the letters falling behind it.
            const say = rim => whole.letters.forEach((place, j) => letter(place.letter, place.x, middle[1] - 26 * Math.sin(time * 4.2 + j * 0.8) * (0.25 + s.level) * cam, 0, whole.size, rim));
            pen.globalCompositeOperation = "destination-out"; say(whole.size * 0.16); pen.globalCompositeOperation = "source-over"; say(0);
            pen.restore();
        }
    });
    return k.print(sheet);
}
