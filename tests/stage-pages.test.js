// Lines that share one sheet (or one stretch of sand): how long a page lasts, and how it is laid out.
const test = require("node:test");
const assert = require("node:assert/strict");
const load = () => import("../assets/js/stage/pages.js");

const cuesOf = (lines, step, gap = 0) => {
    let at = 1;
    const cues = lines.map((text, line) => {
        const words = text.split(" "), each = step / words.length, start = at; at += step + gap;
        return { index: line, line, start, end: start + step, words: words.map((word, i) => ({ text: word, start: start + i * each, end: start + (i + 1) * each })) };
    });
    return cues;
};
const rap = Array.from({ length: 16 }, (_, i) => "corro veloce sopra questa strada " + i);

test("on a fast song several lines share a page, so the sheet never changes more than once every five seconds", async () => {
    const { pagesOf } = await load();
    for (const step of [1.4, 1.9, 2.6, 3.4]) {
        const cues = cuesOf(rap, step), pages = pagesOf(cues);
        for (let i = 1; i < pages.length; i++) assert.ok(pages[i].start - pages[i - 1].start >= 3.5, step + " s lines: a page of " + (pages[i].start - pages[i - 1].start));
        const most = Math.max(...pages.map(page => page.words.map(w => w.text).join(" ").length));
        assert.ok(most <= 120, "too much writing on one page: " + most);
        assert.deepEqual(pages.flatMap(page => page.words), cues.flatMap(cue => cue.words), "every word is there once, in order");
        pages.forEach((page, i) => assert.equal(page.index, i));
    }
    const normal = pagesOf(cuesOf(rap, 1.9));
    for (let i = 1; i < normal.length; i++) assert.ok(normal[i].start - normal[i - 1].start >= 5);
});

test("a slow line keeps the page for itself, and a silence always turns the page", async () => {
    const { pagesOf } = await load();
    assert.equal(pagesOf(cuesOf(rap, 5.2)).length, rap.length);
    assert.equal(pagesOf(cuesOf(rap, 1.5, 3)).length, rap.length);
    assert.deepEqual(pagesOf([]), []);
});

test("the same song gives the same pages, also when only single words are shown", async () => {
    const { pagesOf } = await load();
    const cues = cuesOf(rap, 1.9);
    assert.equal(pagesOf(cues), pagesOf(cues));
    const single = cues.flatMap(cue => cue.words.map(word => ({ line: cue.line, start: word.start, end: word.end, words: [word] })));
    assert.equal(pagesOf(single).length, pagesOf(cues).length);
});

test("a page keeps each line on its own rows and inside the box", async () => {
    const { pagesOf, layPage } = await load();
    const measure = word => word.text.length * 0.42, box = { width: 1.24, height: 0.8, max: 0.5 };
    for (const step of [0.9, 1.9, 6]) for (const page of pagesOf(cuesOf(rap, step))) {
        const items = layPage(page, measure, box);
        assert.equal(items.length, page.words.length);
        const rows = new Map();
        items.forEach((item, i) => {
            assert.equal(item.word, page.words[i]);
            assert.ok(Math.abs(item.x) + measure(item.word) * item.size / 2 <= box.width / 2 + 1e-6, "too wide");
            assert.ok(Math.abs(item.y) + item.size / 2 <= box.height / 2 + 0.02, "too tall");
            assert.ok(item.size >= 0.1, "too small to read: " + item.size);
            const line = page.lines.findIndex(words => words.includes(item.word)), key = item.y.toFixed(6);
            if (rows.has(key)) assert.equal(rows.get(key), line, "two lines on one row"); else rows.set(key, line);
        });
        const order = items.map(item => -item.y * 100 + item.x);
        for (let i = 1; i < items.length; i++) assert.ok(items[i].y < items[i - 1].y - 1e-6 || items[i].x > items[i - 1].x, "reading order");
        assert.ok(order.length);
    }
});
