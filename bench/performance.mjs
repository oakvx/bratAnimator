// Local microbenchmark, not a UI FPS or memory benchmark.
// Run: node bench/performance.mjs
// Numbers are machine-dependent. Compare commits on the SAME hardware/browser.
import { performance } from "node:perf_hooks";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const Tracks = require("../assets/js/multitrack.js");
const Composer = require("../assets/js/video-composer.js");
const Timing = require("../assets/js/timing.js");
const Kinetic = require("../assets/js/kinetic.js");

const ROWS = 180, CLIPS = 120, ROUNDS = 4000;
const lyrics = Array.from({ length: ROWS }, (_, index) => {
    const text = "the rhythm always finds its way around us";
    const start = index * 0.8;
    const chars = Array.from(text).map((char, position) => ({
        timestamp: start + position * 0.014,
        startChar: position, endChar: position,
        wordIndex: Math.floor(position / 6)
    }));
    let character = 0;
    const timedWords = (text.match(/\S+/g) || []).map((word, wordIndex) => {
        const result = { text: word, start: start + wordIndex * 0.078,
            end: start + (wordIndex + 1) * 0.078, startChar: character,
            endChar: character + word.length - 1, wordIndex };
        character += word.length + 1;
        return result;
    });
    return { text, displayStart: start, displayEnd: start + 0.78,
        vocalEnd: start + 0.6,
        blocks: [{ displayStart: start, displayEnd: start + 0.78, endChar: text.length - 1 }],
        timedWords, chars };
});

let graph = Tracks.empty();
for (let index = 0; index < CLIPS; index++) {
    const track = graph.tracks[index % 2];
    track.clips.push(Tracks.normalizeClip({ id: "benchmark-" + index,
        kind: index % 2 === 0 ? "video" : "image",
        start: index * 0.7, duration: 12,
        source: { assetId: "asset-" + index } }, track.kind));
}
graph = Tracks.normalize(graph);

function measure(name, callback) {
    // Warm up JIT and verify that the simulated work is not optimized away.
    callback();
    const start = performance.now();
    const checksum = callback();
    const elapsed = performance.now() - start;
    console.log(`${name.padEnd(27)} ${elapsed.toFixed(1)} ms / ${ROUNDS} frames | checksum=${checksum}`);
}
measure("Lyric reveal / letter chunks", () => {
    let count = 0;
    for (let frame = 0; frame < ROUNDS; frame++) {
        const time = (frame % 3600) / 30;
        count += Timing.getVisibleTextAt(lyrics, time, "letter-chunks", 3).text.length;
    }
    return count;
});
measure("Visual clip selection", () => {
    let count = 0;
    for (let frame = 0; frame < ROUNDS; frame++) {
        const time = (frame % 3600) / 30;
        count += Composer.partitionVisualClips(graph, time).all.length;
    }
    return count;
});
const kineticTimeline = lyrics.map((line, index) => ({ ...line, stanzaIndex: Math.floor(index / 2) }));
const mockContext = () => ({ font: "", measureText(text) {
    return { width: text.length * (Number.parseFloat(this.font.split(" ")[1]) || 12) * 0.55 };
} });
for (const [label, build] of [["Kinetic public", Kinetic.buildTimelineFrame],
    ["Kinetic prepared", Kinetic.buildTimelineFrameTrusted]]) {
    measure(label, () => {
        const ctx = mockContext();
        let count = 0;
        for (let frame = 0; frame < ROUNDS; frame++) {
            const result = build(ctx, kineticTimeline, (frame % 3600) / 30, 1080, 1920, {}, 1337);
            count += result.groups[0]?.nodes.length || 0;
        }
        return count;
    });
}
console.log("These are pure-JavaScript traversal measurements, NOT video export speed or screen FPS.");

const frameKeys = Array.from({ length: ROUNDS }, (_, frame) =>
    Kinetic.timelineFrameKeyTrusted(kineticTimeline, (frame % 3600) / 30));
const redraws = frameKeys.filter((key, index) => index === 0 || key !== frameKeys[index - 1]).length;
console.log("Static kinetic sample: " + redraws + " redraws / " + ROUNDS +
    " frames; " + (ROUNDS - redraws) + " eligible for pixel reuse (not a wall-clock speedup).");
