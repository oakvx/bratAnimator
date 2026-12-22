/* First guess of when each line starts, for words written without times.
 * Long lines get more time, a blank line is a breath between stanzas, and when
 * a song is loaded the words sit between its first and last loud moment and
 * start on the nearest attack. It is a starting point to listen to and nudge.
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    if (root) root.BratLyricsSpread = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";
    const TIMED = /[\[<]\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?[\]>]/;
    const LABEL = /^\[(?:ar|ti|al|by|offset|length|re|ve|au|la):[^\]]*\]$/i;

    /* "empty" | "missing" (words with no times) | "timed" */
    function stateOf(text) {
        const lines = String(text || "").split("\n").map(line => line.trim()).filter(line => line && !LABEL.test(line));
        if (!lines.length) return "empty";
        return lines.some(line => TIMED.test(line)) ? "timed" : "missing";
    }

    // Chinese and Japanese have no spaces: there every sign counts as a syllable.
    function weight(line) {
        const signs = (line.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length;
        const letters = line.replace(/[^\p{L}\p{N}]/gu, "").length - signs;
        return 0.9 + letters * 0.075 + signs * 0.24;
    }

    function voiced(audio) {
        const frames = audio?.frames || [];
        if (!frames.length || audio.usable === false) return null;
        const floor = audio.lowRms + (audio.highRms - audio.lowRms) * 0.35, step = audio.frameDuration || 0.018, need = Math.max(1, Math.round(0.25 / step));
        const run = list => { let count = 0; for (const index of list) { count = frames[index].rms >= floor ? count + 1 : 0; if (count >= need) return index; } return -1; };
        const order = frames.map((_, index) => index), first = run(order), last = run(order.slice().reverse());
        return first < 0 || last < 0 ? null : { start: Math.max(0, frames[first].time - 0.25), end: Math.min(audio.duration, frames[last].time + 0.25) };
    }

    function attackNear(audio, time, reach) {
        const frames = audio?.frames || [], step = audio?.frameDuration || 0.018;
        let best = time, score = 0;
        for (let index = Math.max(0, Math.floor((time - reach) / step)); index < frames.length && frames[index].time <= time + reach; index++) {
            const value = frames[index].onset * (1 - Math.abs(frames[index].time - time) / reach * 0.6);
            if (value > score) { score = value; best = frames[index].time; }
        }
        return best;
    }

    /* lines: the text as written; returns [{ time, text }] in order. */
    function spread(text, { audio = null } = {}) {
        const items = [];
        let gap = 0;
        for (const raw of String(text || "").split("\n")) {
            const line = raw.trim();
            if (!line) { if (items.length) gap = 1.4; continue; }
            if (LABEL.test(line)) continue;
            items.push({ text: line, gap, length: weight(line) });
            gap = 0;
        }
        if (!items.length) return [];
        const natural = items.reduce((sum, item) => sum + item.gap + item.length, 0), room = voiced(audio);
        const start = room ? room.start : 0.6;
        // Never slower than a held note: a short text on a long song ends early instead of crawling.
        const scale = room ? Math.min(2.2, Math.max(0.35, (room.end - start) / natural)) : 1;
        let at = start, previous = -1;
        return items.map(item => {
            at += item.gap * scale;
            let time = room ? attackNear(audio, at, Math.min(0.35, item.length * scale * 0.3)) : at;
            time = Math.max(time, previous + 0.2);
            previous = time;
            at += item.length * scale;
            return { time: Math.round(time * 100) / 100, text: item.text };
        });
    }

    return Object.freeze({ stateOf, spread });
});
