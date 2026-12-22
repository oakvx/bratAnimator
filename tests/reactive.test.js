const test = require("node:test");
const assert = require("node:assert/strict");
const Reactive = require("../assets/js/reactive.js");

const RATE = 22050;
function buffer(seconds, fill) {
    const data = new Float32Array(Math.round(seconds * RATE));
    for (let i = 0; i < data.length; i++) data[i] = fill(i / RATE);
    return { sampleRate: RATE, length: data.length, duration: seconds, numberOfChannels: 1, getChannelData: () => data };
}
const clip = (source, extra = {}) => ({ buffer: source, start: 0, offset: 0, duration: source.duration, volume: 1, ...extra });
const tone = hz => buffer(2, t => 0.6 * Math.sin(2 * Math.PI * hz * t));
const clicks = buffer(3, t => {
    const phase = t % 0.5;
    return phase < 0.06 ? Math.sin(2 * Math.PI * 70 * phase) * Math.exp(-phase * 40) : 0;
});
const cues = [0.5, 1, 1.5, 2.4].map(start => ({ start, end: start + 0.4, words: [{ text: "a", start, end: start + 0.4 }] }));

test("a low tone moves the bass and a high tone moves the highs", () => {
    const low = Reactive.sample(Reactive.analyzeClips([clip(tone(60))]), 1);
    const high = Reactive.sample(Reactive.analyzeClips([clip(tone(8000))]), 1);
    assert.ok(low.bass > 0.5 && low.high < 0.1, JSON.stringify([low.bass, low.high]));
    assert.ok(high.high > 0.5 && high.bass < 0.1, JSON.stringify([high.bass, high.high]));
});

test("every kick gives a short hit that fades before the next one", () => {
    const track = Reactive.analyzeClips([clip(clicks)]);
    for (const beat of [0.5, 1, 1.5, 2]) {
        const peak = Math.max(...[0, 1, 2, 3].map(frame => Reactive.sample(track, beat + frame / 60).hit));
        assert.ok(peak > 0.7, "hit at " + beat + ": " + peak);
        assert.ok(Reactive.sample(track, beat + 0.32).hit < 0.25, "still up after " + beat);
    }
});

test("flow only moves forward and the same time always gives the same signal", () => {
    const track = Reactive.analyzeClips([clip(clicks)]);
    let previous = -1;
    for (let t = 0; t < 4; t += 0.02) {
        const signal = Reactive.combine(track, cues, t);
        assert.ok(signal.flow >= previous, "flow went back at " + t);
        previous = signal.flow;
    }
    assert.deepEqual(Reactive.combine(track, cues, 1.234), Reactive.combine(track, cues, 1.234));
    const values = Reactive.combine(track, cues, 1.52);
    for (const key of ["bass", "mid", "high", "level", "hit", "word"]) {
        assert.ok(values[key] >= 0 && values[key] <= 1, key + " " + values[key]);
    }
});

test("clips are placed on the project timeline with trim and volume", () => {
    const late = Reactive.analyzeClips([clip(clicks, { start: 2, offset: 0.5, duration: 1 })]);
    assert.ok(Reactive.sample(late, 1).level < 0.01);
    assert.ok(Reactive.sample(late, 2.03).hit > 0.7);
    assert.ok(Reactive.sample(late, 3.6).level < 0.05);
    assert.equal(Reactive.analyzeClips([]), null);
    assert.equal(Reactive.analyzeClips([clip(clicks, { volume: 0 })]), null);
});

test("without audio the scene still moves with the words", () => {
    const quiet = Reactive.combine(null, cues, 0.45);
    const onWord = Reactive.combine(null, cues, 0.51);
    assert.ok(onWord.hit > quiet.hit + 0.4);
    assert.ok(onWord.bass > quiet.bass);
    assert.ok(Reactive.combine(null, cues, 2).flow > onWord.flow);
    assert.equal(onWord.bands.length, Reactive.BANDS);
    // Silent stretches and projects without lyrics keep breathing.
    assert.notDeepEqual(Reactive.combine(null, [], 1).bands, Reactive.combine(null, [], 1.4).bands);
});

test("amount scales the reaction down to a calm scene", () => {
    const track = Reactive.analyzeClips([clip(clicks)]);
    const full = Reactive.combine(track, cues, 1.02, 1);
    const none = Reactive.combine(track, cues, 1.02, 0);
    assert.ok(full.hit > 0.5);
    assert.equal(none.hit, 0);
    assert.equal(none.bass, 0);
    assert.ok(none.flow > 0);
});

test("background analysis gives the same track as the direct one", async () => {
    const direct = Reactive.analyzeClips([clip(clicks)]);
    const later = await Reactive.analyzeClipsAsync([clip(clicks)]);
    assert.deepEqual(Array.from(later.hit), Array.from(direct.hit));
    assert.deepEqual(Array.from(later.bands), Array.from(direct.bands));
});

test("damaged samples do not poison the signal", () => {
    const broken = buffer(1, t => t < 0.2 ? NaN : 0.4 * Math.sin(2 * Math.PI * 90 * t));
    const track = Reactive.analyzeClips([clip(broken)]);
    for (let t = 0; t < 1; t += 0.05) assert.ok(Number.isFinite(Reactive.sample(track, t).flow));
});
