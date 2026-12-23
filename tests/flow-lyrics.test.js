const test = require("node:test");
const assert = require("node:assert/strict");
const Flow = require("../assets/js/flow-lyrics.js");

/* A canvas that only writes down what is asked of it. */
function paper() {
    const calls = [], stack = [];
    let view = { alpha: 1, scale: 1, dx: 0, dy: 0 };
    const pen = {
        font: "10px x", fillStyle: "", globalAlpha: 1, filter: "none", shadowBlur: 0, shadowColor: "", textAlign: "", textBaseline: "", letterSpacing: "",
        save() { stack.push([{ ...view }, pen.globalAlpha, pen.font, pen.filter]); },
        restore() { [view, pen.globalAlpha, pen.font, pen.filter] = stack.pop(); },
        translate(x, y) { view.dx += x * view.scale; view.dy += y * view.scale; },
        scale(x) { view.scale *= x; },
        measureText(text) { const size = parseFloat(pen.font.match(/([\d.]+)px/)[1]); return { width: Array.from(text).length * size * 0.5 }; },
        createLinearGradient() { return { addColorStop() {} }; },
        fillText(text, x, y) { calls.push({ text, x: view.dx + x * view.scale, y: view.dy + y * view.scale, alpha: pen.globalAlpha, filter: pen.filter, size: parseFloat(pen.font.match(/([\d.]+)px/)[1]) }); },
        beginPath() {}, arc() { calls.push({ dot: true }); }, fill() {}
    };
    return { pen, calls, depth: () => stack.length };
}
const LOOK = { size: 60, x: 40, limit: 640, align: "left", anchor: 0.4, dim: 0.34, rest: 1, blur: 0.7, glow: 0.5, lift: 0.05, haze: 0, fade: 0.1, words: true, word: "progress", force: 0.7,
    accent: "#ffffff", pauses: true, always: true, stagger: 0.045, side: true, tracking: "0px", color: "#ffffff" };
/* A line as the timeline has it: every word with its own share of the time. */
function line(text, from, to, extra = {}) {
    const words = text.trim().split(/\s+/).filter(Boolean), step = (to - from) / Math.max(1, words.length);
    const timedTokens = words.flatMap((word, i) => [...(i ? [{ text: " ", isSpace: true, start: from + i * step, end: from + i * step }] : []), { text: word, start: from + i * step, end: from + (i + 1) * step }]);
    return { text, timedTokens, displayStart: from, displayEnd: to, vocalEnd: to, ...extra };
}
const SONG = [line("stanotte resto qui", 1, 3), line("con te", 3, 4), line("le luci si accendono piano", 4, 7), line("ancora", 14, 16)];
function draw(time, { timeline = SONG, look = {}, translation = () => "" } = {}) {
    const sheet = paper();
    const result = Flow.draw(sheet.pen, { timeline, width: 720, height: 1280, time, pulse: 1, look: { ...LOOK, ...look },
        describe: row => ({ family: "Arial", scale: 1, translation: translation(row), translationScale: 0.6 }), tint: () => ({ color: "#ffffff", extraColor: "#ffffff" }) });
    assert.equal(sheet.depth(), 0, "every save has its restore");
    return { ...result, calls: sheet.calls, of: text => sheet.calls.find(call => call.text === text || call.text?.startsWith(text + " ")) };
}

test("the spring starts at rest, never overshoots and arrives", () => {
    assert.equal(Flow.spring(0), 0);
    assert.equal(Flow.spring(-1), 0);
    let before = 0;
    for (let t = 0.02; t < 6; t += 0.02) { const now = Flow.spring(t); assert.ok(now >= before && now <= 1); before = now; }
    assert.ok(before > 0.999);
});

test("the line being sung sits at the anchor, bright and sharp; the others are dim", () => {
    const frame = draw(3.9);
    const now = frame.of("con"), next = frame.of("le"), old = frame.of("stanotte");
    assert.ok(Math.abs(now.y - 1280 * 0.4) < 60, "at " + now.y);
    assert.ok(old.y < now.y && now.y < next.y);
    assert.ok(now.alpha > next.alpha * 2 && now.alpha > old.alpha * 2);
    assert.equal(now.filter, "none");
    assert.match(old.filter, /blur/);
});

test("the same time gives the same picture, whatever was drawn before", () => {
    const direct = draw(6.2).calls;
    for (const time of [0, 15, 3.1, 5]) draw(time);
    assert.deepEqual(draw(6.2).calls, direct);
});

test("a long pause shows the dots, also before the first line", () => {
    assert.ok(draw(10).calls.some(call => call.dot), "pause of seven seconds");
    assert.ok(!draw(5).calls.some(call => call.dot), "no dots while singing");
    const late = SONG.map(row => line(row.text, row.displayStart + 8, row.displayEnd + 8));
    assert.ok(draw(2, { timeline: late }).calls.some(call => call.dot), "intro");
});

test("long lines go on more rows inside the margins, a huge word becomes smaller", () => {
    const words = "questa riga è davvero molto lunga e continua ancora per un bel pezzo senza mai fermarsi";
    const { items, calls } = draw(1.5, { timeline: [line(words, 1, 4)] });
    assert.ok(items.at(-1).rows.length > 1);
    for (const call of calls) assert.ok(call.x >= 39 && call.x + Array.from(call.text).length * call.size * 0.5 <= 40 + 640 + 8, call.text + " leaves the frame");
    const huge = draw(1.5, { timeline: [line("supercalifragilistichespiralidoso", 1, 4)] }).items.at(-1);
    assert.ok(huge.size < 60 && huge.rows[0].width <= 641);
});

test("the second voice stands on the other side and can be left out", () => {
    const timeline = [line("prima voce", 1, 3), line("seconda voce", 2, 3.6, { role: "side" })];
    const frame = draw(2.5, { timeline });
    assert.ok(frame.of("seconda").x > frame.of("prima").x + 100);
    assert.equal(draw(2.5, { timeline, look: { side: false } }).of("seconda"), undefined);
});

test("translations go below their line, smaller", () => {
    const frame = draw(1.5, { translation: row => (row.text === "stanotte resto qui" ? "tonight I stay here" : "") });
    const small = frame.of("tonight I stay here"), big = frame.of("stanotte");
    assert.ok(small.y > big.y && small.size < big.size);
});

test("a held word swells letter by letter, but emoji and joined letters stay whole", () => {
    const at = word => draw(2, { timeline: [line(word, 1, 4)] }).calls.map(call => call.text);
    assert.deepEqual(at("amore"), ["a", "m", "o", "r", "e"]);
    for (const word of ["👨‍👩‍👧", "❤️", "حبيبي"]) assert.deepEqual(at(word), [word]);
});

test("nothing to sing, or empty lines, draws nothing and does not fail", () => {
    assert.equal(draw(1, { timeline: [] }).calls.length, 0);
    assert.equal(draw(1, { timeline: [line("  ", 0, 2)] }).calls.length, 0);
});
