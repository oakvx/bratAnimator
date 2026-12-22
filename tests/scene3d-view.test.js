"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const SceneView = require("../assets/js/scene3d-view.js");

const tone = (seconds = 1, frequency = 60) => {
    const data = Float32Array.from({ length: 22050 * seconds }, (_, i) => Math.sin(i / 22050 * 2 * Math.PI * frequency) * 0.8);
    return { numberOfChannels: 1, sampleRate: 22050, length: data.length, duration: seconds, getChannelData: () => data };
};
const context = () => ({ calls: [], save() {}, restore() {}, drawImage(...args) { this.calls.push(args); } });
function setup(extra = {}) {
    const renders = [];
    const renderer = { lost: false, clearText() {}, render(frame) { renders.push(frame); return { canvas: true }; } };
    const audio = { source: null, loads: 0, clips: [] };
    let clock = 0;
    const view = SceneView.createController({ document: null, renderer, delay: 0, sources: () => [audio.source],
        loadClips: async () => { audio.loads++; return audio.clips; }, now: () => clock, ...extra });
    return { view, renders, audio, advance: ms => { clock += ms; } };
}
const timeline = SceneView.DEMO_TIMELINE;

test("without audio the scene follows the words", async () => {
    const { view, renders } = setup();
    assert.equal(view.draw(context(), 1080, 1080, 0.35, { style: {}, timeline }), true);
    await view.ready();
    assert.equal(view.reactive, false);
    assert.ok(renders[0].signal.hit > 0.5, "a sung word gives a kick");
});

test("the project's audio is analysed once and again only when it changes", async () => {
    const { view, renders, audio } = setup();
    audio.source = "song"; audio.clips = [{ buffer: tone(), start: 0, offset: 0, duration: 1, volume: 1 }];
    assert.equal(await view.ready(), true);
    assert.equal(view.reactive, true);
    for (let i = 0; i < 5; i++) view.draw(context(), 100, 100, 0.5, { style: {}, timeline: [] });
    await view.ready();
    assert.equal(audio.loads, 1);
    assert.ok(renders.at(-1).signal.level > 0);
    audio.source = "nothing"; audio.clips = [];
    await view.ready();
    assert.equal(audio.loads, 2);
    assert.equal(view.reactive, false);
});

test("a change during the analysis wins over the older result", async () => {
    const { view, audio } = setup();
    let release;
    const slow = new Promise(resolve => { release = resolve; });
    const controller = setup({ loadClips: () => { audio.loads++; return audio.loads === 1 ? slow : Promise.resolve([]); }, sources: () => [audio.source] });
    audio.source = 1;
    const first = controller.view.ready();
    await new Promise(resolve => setTimeout(resolve, 5));
    audio.source = 2;
    controller.view.watch(0);
    release([{ buffer: tone(), start: 0, offset: 0, duration: 1, volume: 1 }]);
    await first;
    assert.equal(controller.view.reactive, false);
    assert.equal(view.reactive, false);
});

test("an unreadable audio file does not stop the scene", async t => {
    t.mock.method(console, "warn", () => {});
    const { view } = setup({ loadClips: async () => { throw new Error("broken"); } });
    assert.equal(await view.ready(), true);
    assert.equal(view.draw(context(), 100, 100, 1, { style: {}, timeline }), true);
});

test("exports are drawn at full size, previews get lighter on slow machines", () => {
    const { view, renders, advance } = setup();
    view.draw(context(), 1080, 1920, 1, { style: {}, timeline });
    assert.deepEqual([renders[0].width, renders[0].height], [1080, 1920]);
    const before = view.previewSize;
    for (let i = 0; i < 30; i++) { advance(16); view.draw(context(), 1080, 1920, i / 60, { style: {}, timeline, preview: true }); }
    assert.equal(view.previewSize, before, "a fast machine keeps its quality");
    for (let i = 0; i < 80; i++) { advance(90); view.draw(context(), 1080, 1920, i / 11, { style: {}, timeline, preview: true }); }
    assert.equal(view.previewSize, 300);
    assert.equal(renders.at(-1).width, 300);
    view.draw(context(), 1080, 1920, 1, { style: {}, timeline });
    assert.equal(renders.at(-1).width, 1080, "slow previews never affect the export");
});

test("no 3D graphics is reported so the caller can draw plain text", async () => {
    const { view } = setup({ renderer: null });
    assert.equal(view.supported, false);
    assert.equal(view.draw(context(), 100, 100, 1, { style: {}, timeline }), false);
    assert.equal(await view.ready(), false);
});

test("the demo is alive, bounded and repeatable", () => {
    for (let time = 0; time < SceneView.DEMO_LENGTH; time += 0.21) {
        const a = SceneView.demoSignal(time), b = SceneView.demoSignal(time);
        assert.deepEqual(a, b);
        for (const value of [a.bass, a.mid, a.high, a.level, a.hit, ...a.bands]) assert.ok(value >= 0 && value <= 1);
    }
    assert.ok(SceneView.DEMO_TIMELINE.at(-1).vocalEnd < SceneView.DEMO_LENGTH);
});

test("a scene that is still loading shows the words, then the scene", async () => {
    const loaded = new Set(), asked = [];
    let arrive;
    const renders = [], drawn = [];
    const renderer = { lost: false, clearText() {}, isReady: name => loaded.has(name), render(frame) { renders.push(frame); return {}; },
        prepare(name) { asked.push(name); return new Promise(resolve => { arrive = ok => { if (ok) loaded.add(name); resolve(ok); }; }); } };
    let refreshed = 0;
    const { view, advance } = setup({ renderer, onReady: () => { refreshed++; } });
    advance(100000);
    const ctx = { ...context(), fillRect() {}, fillText(text) { drawn.push(text); } };
    const draw = () => view.draw(ctx, 100, 100, 1.9, { style: { scene3dScene: "campfire" }, timeline });
    assert.equal(draw(), true); assert.equal(draw(), true);
    assert.deepEqual(asked, ["campfire"], "asked once, not on every frame");
    assert.equal(renders.length, 0);
    assert.equal(drawn[0], "words");
    arrive(false); await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(draw(), false, "after a failure the caller draws plain text");
    assert.equal(asked.length, 1);
    advance(16000); draw(); arrive(true); await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(asked.length, 2, "tried again later");
    assert.ok(refreshed >= 1);
    assert.equal(draw(), true);
    assert.equal(renders.length, 1);
});
