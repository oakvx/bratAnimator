"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene3D = require("../assets/js/scene3d.js");

const line = (words, displayEnd) => {
    const timedWords = words.map(([text, start, end]) => ({ text, start, end }));
    return { text: words.map(word => word[0]).join(" "), displayStart: words[0][1], vocalEnd: words.at(-1)[2],
        displayEnd: displayEnd ?? words.at(-1)[2], timedWords };
};

test("the scenes are known and unknown settings fall back to safe values", () => {
    assert.deepEqual([...Scene3D.SCENES], ["chrome", "tunnel", "particles", "ferro", "city", "windows",
        "campfire", "pond", "gulf", "vinyl", "silk", "cellar", "drive", "beach",
        "glass", "groovy", "stretch", "cutout", "pen", "dots", "echo", "gravity", "editorial", "jazz"]);
    const plain = Scene3D.normalize({ scene3dScene: "nope", scene3dReact: "abc", scene3dCamera: 99, scene3dGlow: -4, scene3dWords: 3 });
    assert.equal(plain.scene, "chrome");
    assert.equal(plain.react, 1);
    assert.equal(plain.camera, 2);
    assert.equal(plain.glow, 0);
    assert.equal(plain.words, "auto");
    assert.deepEqual(Scene3D.normalize(undefined), Scene3D.normalize({}));
    assert.equal(Scene3D.normalize({ scene3dScene: "city" }).scene, "city");
});

test("a cue per word at a singing pace, merged when the words are rapped", () => {
    const slow = [line([["one", 0, 0.4], ["two", 0.5, 0.9], ["three", 1, 1.4]])];
    assert.deepEqual(Scene3D.buildCues(slow).map(cue => cue.text), ["one", "two", "three"]);
    const fast = [line([["yo", 0, 0.1], ["check", 0.1, 0.2], ["this", 0.2, 0.3], ["microphone", 0.3, 0.5]])];
    const cues = Scene3D.buildCues(fast);
    assert.deepEqual(cues.map(cue => cue.text), ["yo check this", "microphone"]);
    for (const cue of cues) assert.ok(cue.words.length === 1 || cue.text.length <= 14, cue.text);
});

test("cues never merge across lines and never overlap", () => {
    const timeline = [line([["a", 0, 0.1], ["b", 0.1, 0.2]], 0.6), line([["c", 0.2, 0.3], ["d", 0.3, 0.4]], 0.9)];
    const cues = Scene3D.buildCues(timeline);
    assert.deepEqual(cues.map(cue => cue.text), ["a b", "c d"]);
    assert.deepEqual(cues.map(cue => cue.line), [0, 1]);
    assert.ok(cues[0].end <= cues[1].start + 1e-9);
    assert.deepEqual(cues.map(cue => cue.index), [0, 1]);
});

test("word and line modes do what they say, and missing word times are filled in", () => {
    const timeline = [line([["a", 0, 0.1], ["b", 0.1, 0.2], ["c", 0.2, 0.3]])];
    assert.equal(Scene3D.buildCues(timeline, "word").length, 3);
    assert.equal(Scene3D.buildCues(timeline, "line").length, 1);
    const untimed = Scene3D.buildCues([{ text: "uno due", displayStart: 2, displayEnd: 4 }], "word");
    assert.deepEqual(untimed.map(cue => [cue.text, cue.start]), [["uno", 2], ["due", 3]]);
    assert.deepEqual(Scene3D.buildCues([]), []);
    assert.deepEqual(Scene3D.buildCues(null), []);
    assert.deepEqual(Scene3D.buildCues([{ text: "  " }]), []);
});

test("cueAt finds the cue that is playing", () => {
    const cues = Scene3D.buildCues([line([["one", 1, 1.4], ["two", 2, 2.4]])]);
    assert.deepEqual([0, 1, 1.9, 2, 9].map(time => Scene3D.cueAt(cues, time)), [-1, 0, 0, 1, 1]);
});

test("words are laid out inside their box, as large as possible", () => {
    const words = ["never", "gonna", "give", "you", "up", "straordinariamente"].map(text => ({ text }));
    const measure = word => word.text.length * 0.6;
    for (const box of [{ width: 4, height: 2 }, { width: 2, height: 4 }, { width: 6, height: 1 }]) {
        const place = Scene3D.layoutWords(words, measure, box);
        assert.equal(place.items.length, words.length);
        for (const item of place.items) {
            assert.ok(Math.abs(item.x) + item.width / 2 <= box.width / 2 + 1e-6, item.word.text);
            assert.ok(Math.abs(item.y) + item.size / 2 <= box.height / 2 + 1e-6, item.word.text);
        }
    }
    const single = Scene3D.layoutWords([{ text: "hi" }], measure, { width: 10, height: 10, max: 2 });
    assert.equal(single.size, 2);
    assert.equal(single.items[0].x, 0);
    assert.equal(single.items[0].y, 0);
});

test("the distance field is positive inside, negative outside, and measures pixels", () => {
    const w = 40, h = 40, alpha = new Float32Array(w * h);
    for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) alpha[y * w + x] = 1;
    const field = Scene3D.distanceField(alpha, w, h);
    assert.ok(Math.abs(field[20 * w + 20] - 10) <= 1);
    assert.ok(Math.abs(field[20 * w + 0] + 10) <= 1);
    assert.ok(field.every(Number.isFinite));
    const blank = Scene3D.distanceField(new Float32Array(100), 10, 10);
    assert.ok(blank.every(value => value < 0));
});

test("the outline closes around the shape, holes included", () => {
    const w = 60, h = 60, alpha = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - 30, y - 30);
        alpha[y * w + x] = Math.max(0, Math.min(1, Math.min(20 - d, d - 8) + 0.5));
    }
    const segments = Scene3D.contour(Scene3D.distanceField(alpha, w, h), w, h, 2);
    assert.ok(segments.length > 0 && segments.length % 4 === 0);
    // Every point starts one segment and ends another: no gaps in the walls.
    const seen = new Map();
    for (let i = 0; i < segments.length; i += 2) {
        const key = segments[i].toFixed(3) + "," + segments[i + 1].toFixed(3);
        seen.set(key, (seen.get(key) || 0) + 1);
    }
    for (const [key, count] of seen) assert.equal(count % 2, 0, "open outline at " + key);
    let length = 0;
    for (let i = 0; i < segments.length; i += 4) length += Math.hypot(segments[i] - segments[i + 2], segments[i + 1] - segments[i + 3]);
    assert.ok(Math.abs(length - 2 * Math.PI * 28) < 8, "outline length " + length);
});

test("without WebGL2 the renderer reports it instead of failing", () => {
    const document = { createElement: () => ({ getContext: () => null, addEventListener() {} }) };
    assert.equal(Scene3D.createRenderer({ document }), null);
});

test("bundled scene fonts exist and carry their licence", () => {
    const root = path.join(__dirname, "..");
    for (const font of Scene3D.FONT_FILES) assert.ok(fs.statSync(path.join(root, font.url)).size > 5000, font.url);
    for (const name of ["Anton-OFL.txt", "Unbounded-OFL.txt"]) {
        assert.match(fs.readFileSync(path.join(root, "assets/fonts/scene3d", name), "utf8"), /SIL Open Font License/i);
    }
    // The faces of the drawn scenes: every file has its licence, none is left unused.
    const folder = path.join(root, "assets/fonts/flat"), files = fs.readdirSync(folder), used = Scene3D.FLAT_FONT_FILES.map(font => path.basename(font.url));
    assert.deepEqual([...new Set(used)].sort(), files.filter(name => name.endsWith(".woff2")).sort());
    for (const name of used) {
        const licence = files.find(file => file.endsWith(".txt") && file.split("-")[0] === name.split("-")[0]);
        assert.match(fs.readFileSync(path.join(folder, licence), "utf8"), /SIL Open Font License|Apache License/i, name);
    }
});

test("words leave before the next ones land, and take their time when nothing follows", () => {
    const cues = Scene3D.buildCues([line([["uno", 1, 1.5], ["due", 1.5, 3]]), line([["tre", 3, 3.4]]), line([["quattro", 5, 6]])], "line");
    const [first, second, last] = cues;
    assert.ok(first.leave > 2.5 && first.leave < 3, "leaves at " + first.leave);
    assert.ok(first.leave + first.room > 3 && first.leave + first.room < 3.2, "gone at " + (first.leave + first.room));
    for (const cue of [second, last]) assert.deepEqual([cue.leave, cue.room], [cue.end, Infinity]);
    // Rap: a very short word is still readable for most of its time.
    for (const cue of Scene3D.buildCues([line([["a", 1, 1.1], ["b", 1.1, 1.2], ["c", 1.2, 1.3]])], "word").slice(0, 2))
        assert.ok(cue.leave >= cue.start + (cue.end - cue.start) * 0.69 && cue.room > 0.1);
});
