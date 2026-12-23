/* Lines that are read together. A sheet, or a stretch of sand, needs time to be
 * read: on a slow song each line has one of its own, on a fast one the lines are
 * written one below the other until about five seconds have passed. */
const ROW = 1.12, SPACE = 0.3;
const known = new WeakMap();

const lettersOf = words => words.reduce((sum, word) => sum + word.text.length + 1, 0);

/* cues: groups of words in order of time, each with its line. A page is used like
 * a cue: { index, start, end, words }, and has its words divided by line as well. */
export function pagesOf(cues, { least = 5, most = 120, pause = 2.2 } = {}) {
    if (known.has(cues)) return known.get(cues);
    const pages = [];
    let page = null;
    cues.forEach((cue, i) => {
        if (!page) pages.push(page = { index: pages.length, start: cue.start, end: cue.end, first: i, words: [], lines: [], line: null });
        if (page.line !== cue.line) { page.lines.push([]); page.line = cue.line; }
        page.lines[page.lines.length - 1].push(...cue.words);
        page.words.push(...cue.words); page.end = cue.end; page.last = i;
        const next = cues[i + 1]; if (!next) return;
        // A line is never divided, unless on its own it is already too long.
        if (next.line === cue.line && lettersOf(page.words) < most) return;
        let rest = 0; for (let k = i + 1; k < cues.length && cues[k].line === next.line; k++) rest += lettersOf(cues[k].words);
        if (next.start - page.start >= least || next.start - cue.end >= pause || lettersOf(page.words) + rest > most) page = null;
    });
    known.set(cues, pages);
    return pages;
}
export const pageAt = (pages, current) => { let i = pages.length - 1; while (i >= 0 && pages[i].first > current) i--; return i; };

const rowsOf = (widths, limit) => {
    const rows = [[]]; let used = 0;
    widths.forEach((width, i) => {
        const row = rows[rows.length - 1], next = row.length ? used + SPACE + width : width;
        if (row.length && next > limit + 1e-6) { rows.push([i]); used = width; } else { row.push(i); used = next; }
    });
    return rows;
};
/* Every line starts on a new row; all the rows have the same size, the largest
 * that fits. Positions are the middle of each word, as in the engine's layout. */
export function layPage(page, measure, box) {
    const lines = page.lines.map(words => ({ words, widths: words.map(word => Math.max(0.05, measure(word))) }));
    const widest = Math.max(...lines.flatMap(line => line.widths));
    const fits = size => lines.reduce((sum, line) => sum + rowsOf(line.widths, box.width / size).length, 0) * ROW * size <= box.height;
    let low = 0, high = Math.min(box.max || Infinity, box.width / widest, box.height / (ROW * lines.length));
    if (fits(high)) low = high; else for (let i = 0; i < 24; i++) { const middle = (low + high) / 2; if (fits(middle)) low = middle; else high = middle; }
    const size = low, rows = [];
    for (const { words, widths } of lines) {
        // As many rows as needed, filled evenly: no word left alone on the last one.
        const count = rowsOf(widths, box.width / size).length; let from = Math.max(...widths), to = box.width / size;
        for (let i = 0; i < 24; i++) { const middle = (from + to) / 2; if (rowsOf(widths, middle).length <= count) to = middle; else from = middle; }
        for (const row of rowsOf(widths, to)) rows.push(row.map(i => ({ word: words[i], width: widths[i] })));
    }
    const items = [];
    rows.forEach((row, r) => {
        let x = -(row.reduce((sum, item) => sum + item.width, 0) + SPACE * (row.length - 1)) / 2;
        for (const { word, width } of row) { items.push({ word, x: (x + width / 2) * size, y: ((rows.length - 1) / 2 - r) * ROW * size, size, width: width * size }); x += width + SPACE; }
    });
    return items;
}
