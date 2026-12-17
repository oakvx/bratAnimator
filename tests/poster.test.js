const test = require("node:test");
const assert = require("node:assert/strict");
const poster = require("../assets/js/poster.js");

function canvasContext() {
    return {
        font: "12px Arial",
        measureText(text) {
            const size = Number(this.font.match(/([\d.]+)px/)?.[1] || 12);
            return { width: Array.from(text).reduce((sum, char) =>
                sum + size * (char === " " ? 0.3 : 0.55), 0) };
        }
    };
}
function line(text, start, end, index) {
    const parts = text.split(/\s+/);
    return {
        sourceRowId: "row-" + index, lineIndex: index, text,
        displayStart: start, displayEnd: end, vocalEnd: end - 0.1,
        timedWords: parts.map((word, i) => ({
            text: word, start: start + i * ((end - start) / parts.length),
            end: start + (i + 1) * ((end - start) / parts.length)
        }))
    };
}
const palette = { stage: "#f7f7f5", text: "#00b4d4" };
const timeline = [
    line("quest'inverno dove andremo", 2, 5, 0),
    line("non importa", 5, 7, 1),
    line("la distanza a volte è solo", 7, 10, 2),
    line("", 10, 10.5, 3),
    line("da vivere", 12, 14, 4)
];
const texts = frame => frame.ops.filter(op => op.op === "text").map(op => op.text);
const bg = frame => frame.ops.find(op => op.op === "bg").color;

test("frames are deterministic and depend on the seed", () => {
    const ctx = canvasContext();
    const a = poster.buildFrame(ctx, timeline, 6.4, 1080, 1920, {}, 7, palette);
    const b = poster.buildFrame(ctx, timeline, 6.4, 1080, 1920, {}, 7, palette);
    assert.deepEqual(a, b);
    const looks = seed => timeline.map((row, i) => poster.buildFrame(ctx, timeline,
        row.displayStart + 0.5, 1080, 1920, {}, seed, palette).look).join();
    assert.ok([1, 2, 3, 4, 5, 6].some(seed => looks(seed) !== looks(7)));
});

test("background and text colours swap on every lyric line", () => {
    const ctx = canvasContext();
    const style = { posterWipe: "off" };
    assert.equal(bg(poster.buildFrame(ctx, timeline, 1, 1080, 1920, style, 1, palette)), palette.stage);
    assert.equal(bg(poster.buildFrame(ctx, timeline, 3, 1080, 1920, style, 1, palette)), palette.text);
    assert.equal(bg(poster.buildFrame(ctx, timeline, 6, 1080, 1920, style, 1, palette)), palette.stage);
    assert.equal(bg(poster.buildFrame(ctx, timeline, 8, 1080, 1920, style, 1, palette)), palette.text);
    // Blank lines do not count, and the colour holds through gaps.
    assert.equal(bg(poster.buildFrame(ctx, timeline, 11, 1080, 1920, style, 1, palette)), palette.text);
    assert.equal(bg(poster.buildFrame(ctx, timeline, 13, 1080, 1920, style, 1, palette)), palette.stage);
    const frame = poster.buildFrame(ctx, timeline, 3, 1080, 1920, style, 1, palette);
    assert.ok(frame.ops.filter(op => op.op === "text").every(op => op.color === palette.stage));
});

test("auto looks follow line length and never repeat back to back", () => {
    const ctx = canvasContext();
    for (let seed = 0; seed < 25; seed += 1) {
        const looks = [2.5, 5.5, 7.5, 12.5].map(t =>
            poster.buildFrame(ctx, timeline, t, 1080, 1920, {}, seed, palette).look);
        assert.ok(["ghost", "stack"].includes(looks[0]));
        assert.ok(["duo", "punch"].includes(looks[1]));
        assert.ok(["ghost", "stack"].includes(looks[2]));
        assert.ok(["duo", "punch"].includes(looks[3]));
    }
    const long = [0, 1, 2, 3, 4, 5].map(i => line("una riga lunga numero " + i, i * 2, i * 2 + 2, i));
    for (let seed = 0; seed < 25; seed += 1) {
        const looks = long.map(row => poster.buildFrame(ctx, long, row.displayStart + 1, 1080, 1920, {}, seed, palette).look);
        looks.slice(1).forEach((look, i) => assert.notEqual(look, looks[i]));
    }
    const fixed = poster.buildFrame(ctx, timeline, 5.5, 1080, 1920, { posterLook: "stack" }, 3, palette);
    assert.equal(fixed.look, "stack");
});

test("revealing words never moves the words already on screen", () => {
    const ctx = canvasContext();
    for (const look of poster.LOOKS) {
        const style = { posterLook: look, posterWipe: "off" };
        const early = poster.buildFrame(ctx, timeline, 7.9, 1080, 1920, style, 2, palette);
        const late = poster.buildFrame(ctx, timeline, 9.9, 1080, 1920, style, 2, palette);
        const position = frame => new Map(frame.ops.filter(op => op.op === "text")
            .map(op => [op.text, [op.x, op.y, op.font]]));
        const before = position(early);
        const after = position(late);
        for (const [text, place] of before) {
            if (after.has(text) && look !== "duo") assert.deepEqual(after.get(text), place, look + ": " + text);
        }
    }
});

test("ghost shows the whole line and fills only the sung word", () => {
    const ctx = canvasContext();
    const frame = poster.buildFrame(ctx, timeline, 3.2, 1080, 1920, { posterLook: "ghost", posterWipe: "off" }, 1, palette);
    const runs = frame.ops.filter(op => op.op === "text");
    assert.deepEqual(runs.map(op => op.text), ["quest’inverno", "dove", "andremo"]);
    assert.deepEqual(runs.map(op => op.mode), ["stroke", "fill", "stroke"]);
});

test("stack fades words in one by one, punch slams the whole line in", () => {
    const ctx = canvasContext();
    const stack = poster.buildFrame(ctx, timeline, 7.6, 1080, 1920, { posterLook: "stack", posterWipe: "off" }, 1, palette);
    assert.deepEqual(texts(stack), ["la", "distanza"]);
    const fading = stack.ops.filter(op => op.op === "text").map(op => op.alpha);
    assert.equal(fading[0], 1);
    assert.ok(fading[1] > 0 && fading[1] < 1);
    const style = { posterLook: "punch", posterWipe: "off" };
    // The whole line lands at once, oversized for two frames at 30 fps.
    const slam = poster.buildFrame(ctx, timeline, 12.04, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(slam), ["DA", "VIVERE"]);
    assert.equal(slam.ops.find(op => op.op === "push").scale, 5);
    const third = poster.buildFrame(ctx, timeline, 12 + 2.5 / 30, 1080, 1920, style, 1, palette);
    assert.equal(third.ops.some(op => op.op === "push"), false);
    const settled = poster.buildFrame(ctx, timeline, 13.5, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(settled), ["DA", "VIVERE"]);
    assert.equal(settled.ops.some(op => op.op === "push"), false);
});

test("duo writes script over pale capitals, all at once", () => {
    const ctx = canvasContext();
    const style = { posterLook: "duo", posterWipe: "off" };
    const early = poster.buildFrame(ctx, timeline, 5.05, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(early), ["NON", "IMPORTA", "importa"]);
    assert.equal(early.ops.some(op => op.op === "clipRect"), false);
    const caps = early.ops.filter(op => op.op === "text" && op.text === op.text.toUpperCase());
    // Pale capitals are a pre-mixed opaque tint of the ink on the background.
    assert.ok(caps.every(op => op.alpha === 1 && op.color !== palette.text && op.color !== palette.stage));
    assert.equal(early.ops.find(op => op.text === "importa").color, palette.text);
    // One word, or three and more: the script covers the whole line.
    const one = [line("oh", 1, 3, 0)];
    assert.deepEqual(texts(poster.buildFrame(ctx, one, 1.5, 1080, 1920, style, 1, palette)), ["OH", "oh"]);
    const three = [line("#fuori c'è il sole", 1, 3, 0)];
    assert.deepEqual(texts(poster.buildFrame(ctx, three, 1.5, 1080, 1920, style, 1, palette)),
        ["#FUORI", "C’È", "IL", "SOLE", "#fuori c’è il sole"]);
});

test("the intro star rises, grows and fills the frame before the first line", () => {
    const ctx = canvasContext();
    // First line at 2 s: the 3 s intro is compressed to fit (factor 2/3).
    const rising = poster.buildFrame(ctx, timeline, 0.005, 1080, 1920, {}, 1, palette);
    assert.equal(bg(rising), palette.stage);
    const star = rising.ops.find(op => op.op === "star");
    assert.equal(star.color, palette.text);
    assert.ok(star.y > 1920 * .82);
    const growing = poster.buildFrame(ctx, timeline, 1.2, 1080, 1920, {}, 1, palette);
    assert.ok(growing.ops.find(op => op.op === "star").r > star.r * 3);
    assert.deepEqual(texts(growing), []);
    const hold = poster.buildFrame(ctx, timeline, 1.8, 1080, 1920, {}, 1, palette);
    assert.deepEqual(hold.ops.map(op => op.op), ["bg"]);
    assert.equal(bg(hold), palette.text);
    const landed = poster.buildFrame(ctx, timeline, 2.01, 1080, 1920, {}, 1, palette);
    assert.ok(texts(landed).length > 0);
    assert.ok(landed.ops.find(op => op.op === "star").r < 1080 * .03);
    // A line at zero leaves no room: its first words are drawn inside the star.
    const tight = [line("subito via", 0, 2, 0)];
    const early = poster.buildFrame(ctx, tight, 0.3, 1080, 1920, {}, 1, palette);
    const clip = early.ops.findIndex(op => op.op === "clipStar");
    const firstText = early.ops.findIndex(op => op.op === "text");
    assert.ok(clip >= 0 && firstText > clip);
    // Second line: hard cut with the default "first" transition.
    const second = poster.buildFrame(ctx, timeline, 5.05, 1080, 1920, {}, 1, palette);
    assert.equal(second.ops.some(op => op.op === "clipStar"), false);
    // Without a gap the wipe overlaps the start of the next line.
    const every = poster.buildFrame(ctx, timeline, 5.3, 1080, 1920, { posterWipe: "every" }, 1, palette);
    assert.ok(every.ops.some(op => op.op === "clipStar"));
});

test("a {look} tag at the start of a line picks its look and is not drawn", () => {
    const ctx = canvasContext();
    const tagged = [line("{punch} da vivere", 1, 3, 0), line("{stack} oh", 3, 5, 1)];
    const a = poster.buildFrame(ctx, tagged, 1.5, 1080, 1920, { posterLook: "ghost", posterWipe: "off" }, 1, palette);
    assert.equal(a.look, "punch");
    assert.deepEqual(texts(a), ["DA", "VIVERE"]);
    const b = poster.buildFrame(ctx, tagged, 4.9, 1080, 1920, { posterWipe: "off" }, 1, palette);
    assert.equal(b.look, "stack");
    assert.deepEqual(texts(b), ["oh"]);
});

test("apostrophes are typographic", () => {
    const ctx = canvasContext();
    const frame = poster.buildFrame(ctx, timeline, 3, 1080, 1920, { posterLook: "ghost", posterWipe: "off" }, 1, palette);
    assert.equal(texts(frame)[0], "quest’inverno");
});

test("star mark can be hidden and the display list draws on a canvas", () => {
    const ctx = canvasContext();
    const noStar = poster.buildFrame(ctx, timeline, 8, 1080, 1920, { posterStar: false, posterWipe: "off" }, 1, palette);
    assert.equal(noStar.ops.some(op => op.op === "star"), false);
    const calls = [];
    const recorder = new Proxy({}, {
        get: (target, key) => key in target ? target[key] : (...args) => calls.push([key, ...args]),
        set: (target, key, value) => { target[key] = value; return true; }
    });
    const frame = poster.buildFrame(ctx, [line("subito via", 0, 2, 0)], 0.3, 540, 960, {}, 1, palette);
    poster.drawOps(recorder, frame.ops, 540, 960);
    const saves = calls.filter(call => call[0] === "save").length;
    assert.equal(saves, calls.filter(call => call[0] === "restore").length);
    assert.ok(calls.some(call => call[0] === "clip"));
    calls.length = 0;
    poster.drawOps(recorder, frame.ops, 540, 960, { textOnly: true });
    assert.equal(calls.some(call => call[0] === "fillRect"), false);
});

test("empty timelines and invalid sizes produce no drawing", () => {
    const ctx = canvasContext();
    assert.deepEqual(poster.buildFrame(ctx, [], 1, 1080, 1920, {}, 1, palette).ops.map(op => op.op), ["bg"]);
    assert.deepEqual(poster.buildFrame(ctx, timeline, 1, 0, 1920, {}, 1, palette).ops, []);
    assert.equal(poster.normalize({ posterLook: "nope", posterWipe: "x" }).look, "auto");
    assert.equal(poster.normalize({ posterWipe: "x" }).wipe, "first");
});

// ---- words style ---------------------------------------------------------
const WORDS = { posterStyle: "words" };
const wordsPalette = { stage: "#ffffff", text: "#8a0091" };
const wordsTimeline = [
    line("per / scappare lonta-", 1, 2.5, 0),
    line("per / scappare lontano", 2.5, 3.5, 1),
    line("amore amore amore", 6, 8, 2)
];
const textOps = frame => frame.ops.filter(op => op.op === "text");

test("words style: the first word shows large for five frames, then words build up", () => {
    const ctx = canvasContext();
    const big = poster.buildFrame(ctx, wordsTimeline, 1.05, 768, 576, WORDS, 1, wordsPalette);
    assert.equal(big.style, "words");
    assert.deepEqual(texts(big), ["per"]);
    const after = poster.buildFrame(ctx, wordsTimeline, 1 + 7 / 30, 768, 576, WORDS, 1, wordsPalette);
    assert.deepEqual(texts(after), ["per"]);
    assert.ok(textOps(big)[0].size > textOps(after)[0].size * 1.8);
    assert.deepEqual(texts(poster.buildFrame(ctx, wordsTimeline, 2.2, 768, 576, WORDS, 1, wordsPalette)),
        ["per", "scappare", "lonta-"]);
});

test("words style: ' / ' forces a new row and rows are centred on visible words", () => {
    const ctx = canvasContext();
    const frame = poster.buildFrame(ctx, wordsTimeline, 2.2, 768, 576, WORDS, 1, wordsPalette);
    const [per, scappare] = textOps(frame);
    assert.ok(scappare.y > per.y);
    assert.ok(Math.abs(per.x + per.width / 2 - 384) < 1 || Math.abs(per.x - (384 - per.size * 0.55 * 3 / 2)) < 1);
    assert.ok(!texts(frame).includes("/"));
});

test("words style: a line completing a hyphenated fragment continues the phrase", () => {
    const ctx = canvasContext();
    const frame = poster.buildFrame(ctx, wordsTimeline, 2.55, 768, 576, WORDS, 1, wordsPalette);
    assert.deepEqual(texts(frame), ["per", "scappare", "lontano"]);
    const sizes = new Set(textOps(frame).map(op => op.size));
    assert.equal(sizes.size, 1);
});

test("words style: background cuts on each word and never repeats", () => {
    const ctx = canvasContext();
    let previous = null;
    let changes = 0;
    for (const t of [1.0, 1.5, 2.2, 2.6, 6.0, 6.7, 7.4]) {
        const color = bg(poster.buildFrame(ctx, wordsTimeline, t, 768, 576, WORDS, 1, wordsPalette));
        if (previous) { assert.notEqual(color, previous); changes += 1; }
        previous = color;
    }
    assert.equal(changes, 6);
    const purple = poster.buildFrame(ctx, wordsTimeline, 1.0, 768, 576, WORDS, 3, wordsPalette);
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const f = poster.buildFrame(ctx, wordsTimeline, 1.0, 768, 576, WORDS, seed, wordsPalette);
        const text = textOps(f)[0].color;
        assert.ok(bg(f) === "#8a0091" ? text === "#ffffff" : text !== "#ffffff");
    }
    assert.ok(purple.ops.length > 1);
});

test("words style: music notes appear one by one in long pauses", () => {
    const ctx = canvasContext();
    const notes = t => poster.buildFrame(ctx, wordsTimeline, t, 768, 576, WORDS, 1, wordsPalette)
        .ops.filter(op => op.op === "note").length;
    assert.equal(notes(3.6), 0);
    assert.equal(notes(3.8), 1);
    assert.equal(notes(4.3), 2);
    assert.equal(notes(5.5), 3);
    assert.equal(poster.buildFrame(ctx, wordsTimeline, 4.3, 768, 576, { ...WORDS, posterNotes: false }, 1, wordsPalette)
        .ops.filter(op => op.op === "note").length, 0);
});

test("words style without flash keeps the background for photos and video and outlines text", () => {
    const ctx = canvasContext();
    const frame = poster.buildFrame(ctx, wordsTimeline, 2.2, 1024, 576, { ...WORDS, posterFlash: false }, 1, palette);
    assert.deepEqual(frame.ops.filter(op => op.op === "bg").map(op => op.media), [true]);
    assert.ok(textOps(frame).every(op => op.outline && op.color === palette.text));
});

test("words style: big word snaps to size with a single blurred trail frame", () => {
    const ctx = canvasContext();
    const trail = textOps(poster.buildFrame(ctx, wordsTimeline, 1 + 5.5 / 30, 768, 576, WORDS, 1, wordsPalette));
    assert.equal(trail.length, 2);
    assert.ok(trail[0].blur > 0 && trail[0].alpha < .5 && trail[0].size > trail[1].size * 1.8);
    assert.ok(!trail[1].blur);
});

test("words style: a word on the same row slides in two frames, a new row snaps", () => {
    const ctx = canvasContext();
    const tl = [line("tell me / now", 1, 4, 0)];   // tell 1.0, me ~1.75, now ~2.5 ("/" time goes to "now")
    const at = t => textOps(poster.buildFrame(ctx, tl, t, 768, 576, { ...WORDS, posterMotion: 0 }, 1, wordsPalette));
    const meStart = tl[0].timedWords[1].start;
    const sliding = at(meStart + 1 / 30).find(op => op.text === "tell");
    const settled = at(meStart + 3 / 30).find(op => op.text === "tell");
    const before = at(meStart - 1 / 30).find(op => op.text === "tell");
    assert.ok(sliding.blur > 0);
    assert.ok(sliding.x < before.x && sliding.x > settled.x);
    assert.ok(!settled.blur);
    const nowStart = tl[0].timedWords[2].start;
    const tellAtRow = at(nowStart + 1 / 30).find(op => op.text === "tell");
    assert.ok(!tellAtRow.blur, "existing rows jump to the new layout");
    const fresh = at(nowStart + 1 / 30).find(op => op.text === "now");
    assert.ok(fresh.skew < 0 && fresh.blur > 0);
    assert.ok(!at(nowStart + 3 / 30).find(op => op.text === "now").skew);
});

test("words style: the camera zooms in, out or holds after each word; motion 0 is still", () => {
    const ctx = canvasContext();
    const tl = [line("uno due tre quattro cinque sei sette otto", 0, 8, 0)];
    const kinds = new Set();
    for (let w = 0; w < 8; w += 1) {
        const size = t => textOps(poster.buildFrame(ctx, tl, t, 768, 576, WORDS, 5, wordsPalette)).at(-1).size;
        const a = size(w + .3), b = size(w + .9);
        kinds.add(Math.abs(b - a) < .01 ? "still" : b > a ? "in" : "out");
        const still = t => textOps(poster.buildFrame(ctx, tl, t, 768, 576, { ...WORDS, posterMotion: 0 }, 5, wordsPalette)).at(-1).size;
        assert.equal(still(w + .3), still(w + .9));
    }
    assert.ok(kinds.size >= 2);
});

test("words style: the flash background flickers frame to frame on light shades", () => {
    const ctx = canvasContext();
    const tl = [line("uno due tre quattro cinque sei", 0, 6, 0)];
    const colors = new Set();
    for (let f = 0; f < 60; f += 1) colors.add(bg(poster.buildFrame(ctx, tl, f / 30, 768, 576, WORDS, 2, wordsPalette)));
    assert.ok(colors.size > 8);
    const calm = new Set();
    for (let f = 0; f < 60; f += 1) calm.add(bg(poster.buildFrame(ctx, tl, f / 30, 768, 576, { ...WORDS, posterMotion: 0 }, 2, wordsPalette)));
    assert.ok(calm.size <= 6);
});
