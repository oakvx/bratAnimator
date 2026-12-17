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
    assert.deepEqual(runs.map(op => op.text), ["quest'inverno", "dove", "andremo"]);
    assert.deepEqual(runs.map(op => op.mode), ["stroke", "fill", "stroke"]);
});

test("stack and punch reveal word by word, punch zooms in on its first word", () => {
    const ctx = canvasContext();
    const stack = poster.buildFrame(ctx, timeline, 7.9, 1080, 1920, { posterLook: "stack", posterWipe: "off" }, 1, palette);
    assert.deepEqual(texts(stack), ["la", "distanza"]);
    const style = { posterLook: "punch", posterWipe: "off" };
    const slam = poster.buildFrame(ctx, timeline, 12.05, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(slam), ["DA"]);
    const push = slam.ops.find(op => op.op === "push");
    assert.ok(push.scale > 2);
    const settled = poster.buildFrame(ctx, timeline, 13.5, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(settled), ["DA", "VIVERE"]);
    assert.equal(settled.ops.some(op => op.op === "push"), false);
});

test("duo writes the last word in script over pale capitals", () => {
    const ctx = canvasContext();
    const style = { posterLook: "duo", posterWipe: "off" };
    const midway = poster.buildFrame(ctx, timeline, 6.2, 1080, 1920, style, 1, palette);
    assert.deepEqual(texts(midway), ["NON", "IMPORTA", "importa"]);
    assert.ok(midway.ops.some(op => op.op === "clipRect"));
    const caps = midway.ops.filter(op => op.op === "text" && op.text === op.text.toUpperCase());
    assert.ok(caps.every(op => op.alpha < 1));
    const done = poster.buildFrame(ctx, timeline, 6.9, 1080, 1920, style, 1, palette);
    assert.equal(done.ops.some(op => op.op === "clipRect"), false);
    assert.equal(done.ops.find(op => op.text === "importa").alpha, 1);
});

test("the intro star wipe runs in the lead-in and clips the first line", () => {
    const ctx = canvasContext();
    const lead = poster.buildFrame(ctx, timeline, 2 - poster.WIPE_SECONDS / 2, 1080, 1920, {}, 1, palette);
    assert.equal(bg(lead), palette.stage);
    const star = lead.ops.find(op => op.op === "star" && op.bg);
    assert.equal(star.color, palette.text);
    assert.ok(lead.ops.some(op => op.op === "clipStar"));
    assert.deepEqual(texts(lead), []);
    // Lines starting at zero draw their first words inside the growing star.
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

test("star mark can be hidden and the display list draws on a canvas", () => {
    const ctx = canvasContext();
    const noStar = poster.buildFrame(ctx, timeline, 8, 1080, 1920, { posterStar: false, posterWipe: "off" }, 1, palette);
    assert.equal(noStar.ops.some(op => op.op === "star"), false);
    const calls = [];
    const recorder = new Proxy({}, {
        get: (target, key) => key in target ? target[key] : (...args) => calls.push([key, ...args]),
        set: (target, key, value) => { target[key] = value; return true; }
    });
    const frame = poster.buildFrame(ctx, timeline, 1.5, 540, 960, {}, 1, palette);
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
    assert.deepEqual(poster.buildFrame(ctx, [], 1, 1080, 1920, {}, 1, palette).ops.map(op => op.op), ["bg", "star"]);
    assert.deepEqual(poster.buildFrame(ctx, timeline, 1, 0, 1920, {}, 1, palette).ops, []);
    assert.equal(poster.normalize({ posterLook: "nope", posterWipe: "x" }).look, "auto");
    assert.equal(poster.normalize({ posterWipe: "x" }).wipe, "first");
});
