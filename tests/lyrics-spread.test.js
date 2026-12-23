const test = require("node:test");
const assert = require("node:assert/strict");
const { spread, stateOf } = require("../assets/js/lyrics-spread.js");

/* A song of 20 s that is silent until `from` and after `to`, with an attack every second. */
function song(from, to) {
    const step = 0.02, frames = [];
    for (let i = 0; i < 1000; i++) {
        const time = i * step, loud = time >= from && time <= to;
        frames.push({ time, rms: loud ? 0.5 : 0.01, onset: loud && i % 50 === 0 ? 1 : 0 });
    }
    return { frames, frameDuration: step, duration: 20, lowRms: 0.01, highRms: 0.5, usable: true };
}
const rising = rows => rows.every((row, i) => !i || row.time > rows[i - 1].time);

test("words are recognised as missing, timed or absent", () => {
    assert.equal(stateOf(""), "empty");
    assert.equal(stateOf("  \n\n"), "empty");
    assert.equal(stateOf(null), "empty");
    assert.equal(stateOf("[ti:Song]\n[ar:Someone]"), "empty");
    assert.equal(stateOf("[ti:Song]\nciao\ncome va"), "missing");
    assert.equal(stateOf("[Chorus]\nciao"), "missing");
    assert.equal(stateOf("[00:01.00] ciao"), "timed");
    assert.equal(stateOf("[1:01] ciao\ncome va"), "timed");
});

test("without a song every line gets a time, longer lines last longer", () => {
    const rows = spread("ciao\nquesta riga invece è molto più lunga della prima\nfine\nbasta");
    assert.deepEqual(rows.map(row => row.text), ["ciao", "questa riga invece è molto più lunga della prima", "fine", "basta"]);
    assert.ok(rising(rows));
    assert.ok(rows[2].time - rows[1].time > (rows[1].time - rows[0].time) * 2);
});

test("a blank line is a breath and song tags are skipped", () => {
    const together = spread("uno\ndue"), apart = spread("[ti:Song]\nuno\n\n\ndue");
    assert.equal(apart.length, 2);
    assert.ok(apart[1].time - apart[0].time > together[1].time - together[0].time + 1);
});

test("with a song the words stay where it is loud and start on its attacks", () => {
    const rows = spread(Array.from({ length: 8 }, (_, i) => "riga numero " + i).join("\n"), { audio: song(4, 16) });
    assert.ok(rows[0].time >= 3.5 && rows[0].time <= 4.5, "first at " + rows[0].time);
    assert.ok(rows.at(-1).time < 16, "last at " + rows.at(-1).time);
    assert.ok(rising(rows));
    assert.ok(rows.filter(row => Math.abs(row.time - Math.round(row.time)) < 0.03).length >= 4, "on the attacks: " + rows.map(row => row.time));
});

test("silence, a broken analysis and too many words do not stop it", () => {
    const words = Array.from({ length: 120 }, () => "parola parola parola").join("\n");
    for (const audio of [null, {}, { frames: [] }, { ...song(30, 40) }, { ...song(4, 16), usable: false }, song(4, 5)]) {
        const rows = spread(words, { audio });
        assert.equal(rows.length, 120);
        assert.ok(rising(rows) && rows.every(row => Number.isFinite(row.time) && row.time >= 0));
    }
    assert.deepEqual(spread("\n \n"), []);
});

test("Chinese, Japanese and emoji lines have a length too", () => {
    const rows = spread("你好\n今晚我们一起在月光下跳舞直到天亮\n🎉🎉\nfine");
    assert.equal(rows.length, 4);
    assert.ok(rows[2].time - rows[1].time > rows[1].time - rows[0].time);
    assert.ok(rising(rows));
});
