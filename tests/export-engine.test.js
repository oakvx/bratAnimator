const test = require("node:test");
const assert = require("node:assert/strict");
const Plan = require("../assets/js/export-plan.js");
const Engine = require("../assets/js/export-engine.js");

test("phase 13 plan normalizes dimensions and produces deterministic microsecond frames", () => {
    const plan = Plan.create({ width: 1081, height: 1921, fps: 30, start: 1.8, end: 2.3 });
    assert.deepEqual([plan.width, plan.height, plan.fps, plan.totalFrames], [1082, 1922, 30, 15]);
    assert.equal(Plan.frameAt(plan, 0).sourceTime, 1.8);
    assert.ok(Math.abs(Plan.frameAt(plan, 14).sourceTime - (1.8 + 14 / 30)) < 1e-9);
    assert.equal(Plan.frameAt(plan, 0).timestamp, 0);
    assert.equal(Plan.frameAt(plan, 14).timestamp, 466667);
    assert.ok(Object.isFrozen(plan));
    assert.throws(() => Plan.frameAt(plan, 15), RangeError);
});

test("phase 13 rejects impossible export settings", () => {
    for (const config of [
        { width: 0, height: 1080, fps: 30, start: 0, end: 1 },
        { width: 1920, height: 1080, fps: 0, start: 0, end: 1 },
        { width: 1920, height: 1080, fps: 30, start: 5, end: 4 },
        { width: Infinity, height: 1080, fps: 30, start: 0, end: 1 },
        { width: 1920, height: 1080, fps: 30, start: -1, end: 1 }
    ]) assert.throws(() => Plan.create(config), RangeError);
});

test("clip crop retains absolute source offset instead of restarting audio", () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 24, start: 5, end: 9 });
    const buffer = { duration: 20 };
    const clip = { buffer, start: 3, duration: 10, offset: 2, volume: 0.6 };
    assert.deepEqual(Plan.clipWindow(clip, plan), {
        sourceOffset: 4, playbackRate: 1, destinationOffset: 0, duration: 4,
        clipStart: 3, clipEnd: 13, overlapStart: 5, overlapEnd: 9,
        volume: 0.6, fadeIn: 0, fadeOut: 0
    });
    assert.equal(Plan.clipWindow({ buffer, start: 12, duration: 2 }, plan), null);
    assert.equal(Plan.clipWindow({ buffer, start: 5, muted: true }, plan), null);
});

test("clip start, fade and end values survive export cropping", () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 24, start: 2, end: 8 });
    const window = Plan.clipWindow({
        buffer: { duration: 20 }, start: 1, duration: 8, fadeIn: 2, fadeOut: 2, volume: 0.8
    }, plan);
    assert.ok(Math.abs(Engine.gainAt(window, 2) - 0.4) < 1e-9);
    assert.equal(Engine.gainAt(window, 3), 0.8);
    assert.equal(Engine.gainAt(window, 7), 0.8);
    assert.ok(Math.abs(Engine.gainAt(window, 8) - 0.4) < 1e-9);
});

test("mixed tracks are scheduled separately in the same export timebase", () => {
    const events = [];
    const destination = {};
    const context = {
        createBufferSource: () => ({
            connect() {}, start(...args) { events.push(["start", ...args]); }
        }),
        createGain: () => ({
            connect() {}, gain: {
                setValueAtTime(...args) { events.push(["gain", ...args]); },
                linearRampToValueAtTime(...args) { events.push(["ramp", ...args]); }
            }
        })
    };
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 4, end: 8 });
    const clips = [
        { buffer: { duration: 20 }, start: 0, offset: 2, volume: 0.5 },
        { buffer: { duration: 20 }, start: 6, duration: 3, offset: 1, volume: 1 }
    ];
    const nodes = Engine.scheduleAudio(context, destination, clips, plan, 0.25);
    assert.equal(nodes.length, 2);
    assert.deepEqual(events.filter(e => e[0] === "start"), [
        ["start", 0.25, 6, 4],
        ["start", 2.25, 1, 2]
    ]);
});

test("phase 16 source time and crop duration follow playbackRate for audio and embedded video", () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 24, start: 5, end: 9 });
    const buffer = { duration: 12 };
    const clip = { buffer, start: 2, duration: 6, offset: 1, playbackRate: 2, volume: .5 };
    const window = Plan.clipWindow(clip, plan);
    // Audio is consumed at 2x speed, so only five seconds of project time
    // are available from (12 - 1) seconds of source after the crop.
    assert.equal(window.playbackRate, 2);
    assert.equal(window.sourceOffset, 7);
    assert.equal(window.overlapStart, 5);
    assert.equal(window.overlapEnd, 7.5);
    assert.equal(window.duration, 2.5);
    const events = [];
    const context = {
        createBufferSource: () => ({
            playbackRate: { value: 1 }, connect() {},
            start(...args) { events.push(args); events.push(this.playbackRate.value); }
        }),
        createGain: () => ({ connect() {}, gain: {
            setValueAtTime() {}, linearRampToValueAtTime() {}
        } })
    };
    const nodes = Engine.scheduleAudio(context, {}, [clip], plan);
    assert.equal(nodes.length, 1);
    assert.deepEqual(events, [[0, 7, 5], 2]);
});

// The library as the engine uses it: it only takes notes.
function notebook() {
    const notes = { video: [], sound: [], finalized: 0, cancelled: 0 };
    const library = {
        BufferTarget: class { buffer = new ArrayBuffer(1); }, Mp4OutputFormat: class { constructor(options) { Object.assign(this, { name: "mp4" }, options); } },
        MovOutputFormat: class { constructor(options) { Object.assign(this, { name: "mov" }, options); } },
        EncodedPacket: { fromEncodedChunk: chunk => chunk },
        EncodedVideoPacketSource: class { constructor(codec) { notes.codec = codec; } async add(chunk) { notes.video.push(chunk); } },
        AudioBufferSource: class { constructor(options) { notes.audio = options; } async add(piece) { notes.sound.push(piece); } close() {} },
        Output: class { constructor(options) { notes.format = options.format; } addVideoTrack(source, options) { notes.track = options; } addAudioTrack() {} async start() {} async finalize() { notes.finalized++; } async cancel() { notes.cancelled++; } }
    };
    return { notes, loadMuxer: async options => { notes.asked = options; return library; } };
}

test("the H.264 level fits the picture: Full HD was refused by every encoder with level 3.1", () => {
    const first = (width, height, fps) => Engine.videoConfigs(Plan.create({ width, height, fps, start: 0, end: 1 }))[0].codec;
    assert.equal(first(720, 1280, 30), "avc1.64001f");
    assert.equal(first(1080, 1920, 30), "avc1.640028");
    assert.equal(first(1080, 1920, 60), "avc1.64002a");
    assert.equal(first(1440, 2560, 30), "avc1.640032");
    for (const config of Engine.videoConfigs(Plan.create({ width: 1080, height: 1920, fps: 30, start: 0, end: 1 }))) {
        assert.deepEqual(config.avc, { format: "avc" }, "an MP4 needs the description that Annex B leaves out");
    }
});

test("files are light: Full HD stays within 4 Mbit/s and a minute within 32 MB", () => {
    const rate = (width, height, fps) => Plan.create({ width, height, fps, start: 0, end: 60 }).bitrate;
    assert.equal(rate(1080, 1920, 30), 4_000_000);
    assert.ok(rate(720, 1280, 30) <= 2_100_000);
    assert.ok(rate(1080, 1920, 60) < rate(1080, 1920, 30) * 1.5);
    assert.ok((rate(1080, 1920, 30) + 192_000) * 60 / 8e6 < 32);
});

test("every frame of the video lasts the same, the last one too", () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 6.601 });
    assert.equal(plan.totalFrames, 199);
    assert.equal(new Set(Array.from({ length: 199 }, (_, index) => Plan.frameAt(plan, index).duration)).size, 1);
});

test("probing says which encoders are there, or why the video cannot be made", async () => {
    const plan = Plan.create({ width: 1080, height: 1920, fps: 30, start: 0, end: 1 }), VideoFrame = class {};
    const ask = (isConfigSupported, picture = plan) => Engine.probe({ plan: picture, environment: { VideoFrame, VideoEncoder: class { static isConfigSupported = isConfigSupported; } } });
    assert.deepEqual(await Engine.probe({ plan, environment: { MediaRecorder: class {} } }), { ready: false, reason: "no-encoder", videoConfigs: [] });
    const all = await ask(async () => ({ supported: true }));
    assert.equal(all.ready, true);
    assert.equal(all.videoConfigs[0].hardwareAcceleration, "prefer-hardware");
    const plain = await ask(async config => { if (config.hardwareAcceleration) throw new TypeError("not supported here"); return { supported: config.codec.startsWith("avc1.42") }; });
    assert.deepEqual(plain.videoConfigs.map(config => config.codec), ["avc1.42e028"]);
    assert.equal((await ask(async () => ({ supported: false }))).reason, "no-encoder");
    const small = async config => ({ supported: config.width <= 1920 && config.height <= 1920 });
    assert.equal((await ask(small, Plan.create({ width: 3000, height: 3000, fps: 30, start: 0, end: 1 }))).reason, "too-big");
});

test("a video that cannot be made as MP4 or MOV is not made at all", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 });
    await assert.rejects(Engine.exportTimeline({ plan, canvas: { width: 720, height: 720 }, context: {}, renderFrame() { assert.fail("nothing to draw"); },
        environment: { MediaRecorder: class { constructor() { assert.fail("no recording"); } } }, loadMuxer: async () => assert.fail("nothing to load") }), error => error.reason === "no-encoder");
});

test("a long video is mixed in pieces that follow each other", async () => {
    const made = [];
    class OfflineAudioContext {
        constructor(channels, frames, rate) { made.push({ frames, rate, starts: [] }); this.note = made.at(-1); }
        createBufferSource() { const note = this.note; return { connect() {}, start: (...args) => note.starts.push(args) }; }
        createGain() { return { connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } }; }
        async startRendering() { return made.length; }
    }
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 10, end: 760 }), pieces = [];
    for await (const piece of Engine.mixPieces({ plan, audioClips: [{ buffer: { duration: 900 } }], environment: { OfflineAudioContext } })) pieces.push(piece);
    assert.deepEqual(pieces, [1, 2, 3]);
    assert.deepEqual(made.map(piece => piece.frames / piece.rate), [300, 300, 150]);
    assert.deepEqual(made.map(piece => piece.starts), [[[0, 10, 300]], [[0, 310, 300]], [[0, 610, 150]]]);
});

test("an encoder that fails at work hands over to the next one, with backpressure and one flush each", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 });
    const configs = [], { notes, loadMuxer } = notebook();
    let flushes = 0, drawn = 0, maxQueue = 0, closed = 0;
    class VideoEncoder {
        state = "unconfigured";
        encodeQueueSize = 0;
        constructor(callbacks) { this.callbacks = callbacks; }
        static async isConfigSupported() { return { supported: true }; }
        configure(config) {
            configs.push(config);
            if (config.hardwareAcceleration === "prefer-hardware") throw new Error("GPU unavailable at allocation");
            this.state = "configured";
        }
        encode(frame) {
            this.encodeQueueSize++;
            maxQueue = Math.max(maxQueue, this.encodeQueueSize);
            setTimeout(() => { this.encodeQueueSize--; this.callbacks.output(frame.timestamp); }, 1);
        }
        async flush() {
            flushes++;
            while (this.encodeQueueSize) await new Promise(resolve => setTimeout(resolve, 1));
        }
        close() { this.state = "closed"; closed++; }
    }
    const warnings = [];
    const result = await Engine.exportTimeline({
        plan, canvas: { width: plan.width, height: plan.height }, context: {}, format: "mov",
        renderFrame() { drawn++; }, onWarning: message => warnings.push(message),
        environment: { VideoEncoder, VideoFrame: class { constructor(_, options) { this.timestamp = options.timestamp; } close() {} } }, loadMuxer
    });
    assert.deepEqual([result.extension, result.blob.type, notes.format.name, notes.format.fastStart], ["mov", "video/quicktime", "mov", "in-memory"]);
    assert.deepEqual(configs.map(config => config.hardwareAcceleration), ["prefer-hardware", "prefer-software"]);
    assert.equal(warnings.length, 1);
    assert.equal(drawn, plan.totalFrames);
    assert.deepEqual(notes.video, Array.from({ length: plan.totalFrames }, (_, index) => Plan.frameAt(plan, index).timestamp));
    assert.deepEqual(notes.track, { frameRate: 30 });
    assert.deepEqual([notes.finalized, notes.cancelled, flushes, closed], [1, 1, 1, 2]);
    assert.ok(maxQueue <= 13);
});

test("a fault of the scene is told at once, not tried again with every encoder", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 }), { notes, loadMuxer } = notebook();
    let tries = 0;
    class VideoEncoder { state = "configured"; static async isConfigSupported() { return { supported: true }; } configure() { tries++; } close() { this.state = "closed"; } }
    await assert.rejects(Engine.exportTimeline({ plan, canvas: { width: 720, height: 720 }, context: {}, renderFrame() { throw new Error("no scene"); },
        environment: { VideoEncoder, VideoFrame: class {} }, loadMuxer }), /no scene/);
    assert.deepEqual([tries, notes.finalized, notes.cancelled], [1, 0, 1]);
});

test("cancelled frame preparation cannot submit another video frame", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 });
    const controller = new AbortController();
    let closed = false;
    class VideoEncoder {
        state = "configured";
        configure() {}
        encode() { assert.fail("cancelled frame must not be encoded"); }
        close() { closed = true; this.state = "closed"; }
    }
    await assert.rejects(Engine.render({
        plan, canvas: { width: plan.width, height: plan.height }, context: {},
        prepareFrame() { controller.abort(); },
        renderFrame() { assert.fail("cancelled frame must not be drawn"); },
        signal: controller.signal,
        environment: { VideoEncoder, VideoFrame: class {} }, loadMuxer: notebook().loadMuxer
    }), { name: "AbortError" });
    assert.equal(closed, true);
});

test("export reuses certified canvas pixels without skipping timestamps or keyframes", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 4, start: 0, end: 3 });
    const canvas = { width: plan.width, height: plan.height, pixels: null };
    const encoded = [], draws = [];
    class VideoEncoder {
        state = "configured";
        encodeQueueSize = 0;
        configure() {}
        encode(frame, options) { encoded.push([frame.timestamp, frame.pixels, options.keyFrame]); }
        async flush() {}
        close() { this.state = "closed"; }
    }
    class VideoFrame {
        constructor(canvas, options) { this.pixels = canvas.pixels; this.timestamp = options.timestamp; }
        close() {}
    }
    const keys = ["A", "A", "A", null, null, "A", "A", "B", "B", "B", undefined, "B"];
    const result = await Engine.render({
        plan, canvas, context: {},
        getFrameKey: t => keys[Math.round(t * plan.fps)],
        renderFrame(ctx, width, height, t) {
            const index = Math.round(t * plan.fps);
            draws.push(index);
            canvas.pixels = keys[index] ?? "dynamic-" + index;
        },
        environment: { VideoEncoder, VideoFrame }, loadMuxer: notebook().loadMuxer
    });
    assert.deepEqual(draws, [0, 3, 4, 5, 7, 10, 11]);
    assert.equal(result.renderedFrames, 7);
    assert.equal(result.reusedFrames, 5);
    assert.deepEqual(encoded, keys.map((key, index) => [
        Plan.frameAt(plan, index).timestamp, key ?? "dynamic-" + index, index % 8 === 0
    ]));
});
