/* Tools shared by the drawn (2D) scenes.
 *
 * A drawn scene paints sheets with ordinary 2D canvas (words, paper, figures)
 * and lets one shader turn them into glass, sand, ink, tape… Everything is
 * measured in thousandths of the short side of the frame, y pointing down.
 */
import { follow, stopsOf } from "../stage/follow.js";
export const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

/* Colours as [r, g, b] in 0…255. */
export function rgb(hex) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
    const full = m ? (m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]) : "808080";
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
}
export const css = (c, alpha = 1) => "rgba(" + c.map(v => Math.round(clamp(v, 0, 255))).join(",") + "," + alpha + ")";
export const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const light = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
/* The first of two colours, moved until it can be read on the second. */
export function legible(color, ground, gap = 0.42) {
    const away = light(ground) > 0.5 ? [0, 0, 0] : [255, 255, 255];
    for (let t = 0; t <= 1; t += 0.1) { const c = blend(color, away, t); if (Math.abs(light(c) - light(ground)) >= gap) return c; }
    return away;
}

/* GLSL for the closing shader: colours are handled as they look (sRGB) and
 * handed over in the linear light the engine works in. */
export const GLSL = `
vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
vec3 dsp(vec3 c){ return pow(max(c,0.),vec3(1./2.2)); }
vec4 over(vec4 under, vec4 top){ return top+under*(1.-top.a); }
float luma(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
vec2 side(){ return vec2(max(uAspect,1.),max(1./uAspect,1.)); }
in vec2 vUv; out vec4 frag;
`;

const PRINT = `uniform sampler2D uTop; uniform vec3 uPaper; uniform float uClear, uMove, uGrain, uShake;
void main(){ vec2 s=side(), p=(vUv-.5)*s, uv=vUv; float beat=floor(uTime*8.);
  if(uShake>0.) uv+=uShake*(vec2(vnoise(p*9.+beat*3.1),vnoise(p*9.+beat*5.7+40.))-.5)/s;
  vec4 top=texture(uTop,uv); float fibre=vnoise(p*vec2(310.,420.))*.6+vnoise(p*70.)*.4-.5, light=1.+uGlow*(.05+.12*uBass)*(.5-dot(p,p));
  vec3 paper=uPaper*(1.+fibre*.055*uGrain*(.5+.5*uGlow)); vec4 c=uClear>.5?top:over(vec4(paper,1.),vec4(top.rgb*(1.+fibre*.05*uGrain),top.a));
  if(uClear<.5) c.rgb*=light; frag=vec4(lin(c.rgb/max(c.a,1e-4))*c.a,c.a); }`;
const JOINED = /[\u0590-\u08FF\u0900-\u0DFF]/;

/* Everything a scene needs for one frame. */
export function open(g) {
    const unit = Math.min(g.width, g.height) / 1000, W = g.width / unit, H = g.height / unit;
    const time = g.time, ease = g.ease;
    const k = {
        W, H, unit, time, ease, tall: H > W * 1.15, wide: W > H * 1.15,
        colors: { bg: rgb(g.options.bg), ink: rgb(g.options.ink), accent: rgb(g.options.accent) },
        noise: g.noise,
        /* Between two whole numbers, for choosing among things. */
        pick: (list, ...salt) => list[Math.floor(g.noise(salt.join("/"), "pick") * list.length) % list.length],
        range: (low, high, ...salt) => low + (high - low) * g.noise(salt.join("/"), "range"),
        /* Stop motion: the number of the drawing shown now. */
        shot: fps => Math.floor(time * fps + 1e-4),
        font: (face, size) => g.font(face).css.replace("{size}", size),
        label: (text, face) => g.font(face).upper ? text.toLocaleUpperCase() : text,
        em(text, face) {
            const pen = g.pen;
            pen.font = k.font(face, 100);
            return pen.measureText(k.label(text, face)).width / 100;
        },
        cap: face => g.cap(face),
        /* Words of a cue inside a box { x, y, w, h, max } (x, y: its middle).
         * Each item: text as drawn, x and y of its middle, size, width, row. */
        fit(words, face, box) {
            const done = g.arrange(words, word => k.em(word.text, face), { width: box.w, height: box.h, max: box.max });
            const rows = new Map();
            return Object.assign(done.items.map((item, index) => {
                const y = box.y - item.y;
                if (!rows.has(y)) rows.set(y, rows.size);
                return { word: item.word, text: k.label(item.word.text, face), x: box.x + item.x, y, size: item.size, width: item.width, row: rows.get(y), index };
            }), { size: done.size, rows: done.rows, base: done.size * g.cap(face) / 2 });
        },
        /* How much of a word has been sung, 0…1. */
        sung: (word, most = 0.55) => clamp((time - word.start) / clamp(word.end - word.start, 0.1, most)),
        /* Seconds since a word began, for entrances. */
        since: word => time - word.start,
        /* Entrances keep up with fast singing. */
        quick: (word, seconds) => Math.min(seconds, Math.max(0.07, (word.end - word.start) * 0.9)),
        /* 0 while a cue is there, 1 when it has gone. */
        gone: (cue, seconds) => clamp((time - cue.leave) / Math.min(seconds, cue.room)),
        /* A sheet in the units above. */
        sheet: (slot, paint, options = {}) => g.sheet(slot, (pen, w, h) => { pen.scale(w / W, h / H); pen.lineCap = pen.lineJoin = "round"; paint(pen); },
            options.scale ? { ...options, w: g.width * options.scale, h: g.height * options.scale } : options),
        /* A colour kept apart from the ground; with no ground it stays as chosen. */
        read: (color, ground, gap) => g.transparent ? color : legible(color, ground, gap),
        /* Letters of a word; alphabets whose letters hold together stay whole. */
        letters: text => JOINED.test(text) ? [text] : typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(text)].map(s => s.segment) : [...text],
        /* A text squeezed or pulled until its ink fills a rectangle exactly. */
        fill(pen, text, face, x, y, w, h, stroke = 0) {
            pen.font = k.font(face, 200); pen.textAlign = "left"; pen.textBaseline = "alphabetic";
            const box = pen.measureText(text), left = box.actualBoundingBoxLeft, right = box.actualBoundingBoxRight, up = box.actualBoundingBoxAscent, down = box.actualBoundingBoxDescent;
            if (!(left + right > 0) || !(up + down > 0) || w <= 0 || h <= 0) return;
            pen.save(); pen.translate(x, y); pen.scale(w / (left + right), h / (up + down));
            if (stroke) { pen.lineWidth = stroke / Math.sqrt(w / (left + right) * h / (up + down)); pen.strokeText(text, left, up); } else pen.fillText(text, left, up);
            pen.restore();
        },
        /* Ink of a text, in ems: how wide, how high above and below the line. */
        ink(text, face) {
            g.pen.font = k.font(face, 100);
            const box = g.pen.measureText(text);
            return { left: box.actualBoundingBoxLeft / 100, right: box.actualBoundingBoxRight / 100, up: box.actualBoundingBoxAscent / 100, down: box.actualBoundingBoxDescent / 100 };
        },
        /* Where the eye goes: from 0,0 (the middle) towards the word being sung.
         * place(word, cue, index) answers in sheet units. */
        lean(place, soft = 0.2) {
            const found = follow(stopsOf(g.cues, g.current, (word, cue, i) => { const p = place(word, cue, i); return p && [p[0] / W - 0.5, p[1] / H - 0.5]; }, [0, 0]), time, soft) || [0, 0];
            return found.map(v => v * g.options.camera);
        },
        /* Turns and slides the sheet a little towards that point. */
        tilt(pen, [x, y], turn = 0.10, slide = 0.16, zoom = 0.05) {
            pen.translate(W / 2, H / 2); pen.rotate(-x * turn); pen.transform(1, y * turn * 0.8, x * y * turn, 1, 0, 0);
            pen.scale(1 + zoom * Math.hypot(x, y), 1 + zoom * Math.hypot(x, y)); pen.translate(-W / 2 - x * W * slide, -H / 2 - y * H * slide);
        },
        /* Ink on paper: the sheet as it is, over a plain ground. */
        print(sheet, { paper = k.colors.bg, grain = 1, shake = 0 } = {}) {
            k.finish("print", PRINT, { uTop: sheet, uPaper: paper.map(v => v / 255), uGrain: grain, uShake: shake });
            return { exact: true, bloom: 0, vignette: 0 };
        },
        /* The closing shader. */
        finish(name, fragment, values) {
            g.state({ depth: false });
            g.use("flat-" + name, "layout(location=0) in vec2 aPos; out vec2 vUv; void main(){ vUv=vec2(aPos.x,1.-aPos.y); gl_Position=vec4(aPos*2.-1.,0.,1.); }",
                GLSL + fragment, { uClear: g.transparent ? 1 : 0, uMove: g.options.camera, ...values });
            g.draw(g.quad());
            g.state();
        }
    };
    return k;
}

/* The cues of one sung line together: [{ start, end, leave, room, words, index }]. */
const lineCache = new WeakMap();
export function linesOf(cues) {
    if (lineCache.has(cues)) return lineCache.get(cues);
    const lines = [];
    for (const cue of cues) {
        const open = lines[lines.length - 1];
        if (open && open.line === cue.line) { open.words.push(...cue.words); Object.assign(open, { end: cue.end, leave: cue.leave, room: cue.room }); }
        else lines.push({ line: cue.line, start: cue.start, end: cue.end, leave: cue.leave, room: cue.room, words: [...cue.words], index: lines.length });
    }
    lineCache.set(cues, lines);
    return lines;
}
export const lastAt = (list, time) => { let found = -1; for (let i = 0; i < list.length && list[i].start <= time; i++) found = i; return found; };
