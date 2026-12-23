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

test("capability probing never promises fast MP4 without required codecs", async () => {
    const plan = Plan.create({ width: 720, height: 1280, fps: 30, start: 0, end: 1 });
    const unavailable = await Engine.probe({
        plan, environment: { MediaRecorder: class {} }, loadMuxer: async () => ({})
    });
    assert.equal(unavailable.fast, false);
    assert.equal(unavailable.fallback, true);
    class VideoEncoder { static async isConfigSupported() { return { supported: true }; } }
    const audioUnsupported = await Engine.probe({
        plan, audioClips: [{ buffer: { duration: 2 } }], environment: {
            VideoEncoder, VideoFrame: class {}, MediaRecorder: class {}
        }, loadMuxer: async () => ({})
    });
    assert.equal(audioUnsupported.fast, false);
    const videoSupported = await Engine.probe({
        plan, environment: { VideoEncoder, VideoFrame: class {} }, loadMuxer: async () => ({})
    });
    assert.equal(videoSupported.fast, true);
});

test("MediaRecorder MIME selection respects audio tracks", () => {
    const environment = { MediaRecorder: { isTypeSupported: type => type === "video/webm;codecs=vp8,opus" } };
    assert.equal(Engine.chooseMime(environment, true), "video/webm;codecs=vp8,opus");
    assert.equal(Engine.chooseMime(environment, false), "");
});

test("offline PCM memory guard prevents unsafe large audio allocation", async () => {
    const engine = require("../assets/js/export-engine.js");
    const environment = { OfflineAudioContext: class { constructor() { throw new Error("should not allocate"); } } };
    await assert.rejects(
        engine.mixOffline({ plan: { duration: 3600 }, audioClips: [], environment }),
        /512 MiB/
    );
});

test("export prefers supported GPU encoding but falls back to standard H264 config", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 });
    const requested = [];
    class Hardware {
        static async isConfigSupported(config) {
            requested.push(config);
            return { supported: true };
        }
    }
    const hardware = await Engine.probe({ plan, environment: {
        VideoEncoder: Hardware, VideoFrame: class {}
    }, loadMuxer: async () => ({}) });
    assert.equal(hardware.fast, true);
    assert.equal(hardware.videoConfig.hardwareAcceleration, "prefer-hardware");
    assert.equal(requested[0].hardwareAcceleration, "prefer-hardware");
    class Software {
        static async isConfigSupported(config) {
            if (config.hardwareAcceleration) throw new TypeError("not supported here");
            return { supported: true };
        }
    }
    const software = await Engine.probe({ plan, environment: {
        VideoEncoder: Software, VideoFrame: class {}
    }, loadMuxer: async () => ({}) });
    assert.equal(software.fast, true);
    assert.equal(software.videoConfig.hardwareAcceleration, undefined);
});


test("fast export retries default configuration and applies backpressure without intermediate flushes", async () => {
    const plan = Plan.create({ width: 720, height: 720, fps: 30, start: 0, end: 1 });
    const configs = [];
    let flushes = 0, encoded = 0, drawn = 0, maxQueue = 0, closed = 0;
    class VideoEncoder {
        state = "unconfigured";
        encodeQueueSize = 0;
        static async isConfigSupported() { return { supported: true }; }
        configure(config) {
            configs.push(config);
            if (config.hardwareAcceleration) throw new Error("GPU unavailable at allocation");
            this.state = "configured";
        }
        encode() {
            encoded++;
            this.encodeQueueSize++;
            maxQueue = Math.max(maxQueue, this.encodeQueueSize);
            setTimeout(() => { this.encodeQueueSize--; }, 1);
        }
        async flush() {
            flushes++;
            while (this.encodeQueueSize) await new Promise(resolve => setTimeout(resolve, 1));
        }
        close() { this.state = "closed"; closed++; }
    }
    const result = await Engine.exportTimeline({
        plan, canvas: { width: plan.width, height: plan.height }, context: {},
        renderFrame() { drawn++; },
        environment: { VideoEncoder, VideoFrame: class { close() {} } },
        loadMuxer: async () => ({
            Muxer: class { finalize() {} },
            ArrayBufferTarget: class { buffer = new ArrayBuffer(1); }
        })
    });
    assert.equal(result.mode, "fast");
    assert.equal(configs.length, 2);
    assert.equal(configs[0].hardwareAcceleration, "prefer-hardware");
    assert.equal(configs[1].hardwareAcceleration, undefined);
    assert.equal(drawn, plan.totalFrames);
    assert.equal(encoded, plan.totalFrames);
    assert.ok(maxQueue <= 13);
    assert.equal(flushes, 1);
    assert.equal(closed, 2);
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
    await assert.rejects(Engine.renderFast({
        plan, canvas: { width: plan.width, height: plan.height }, context: {},
        prepareFrame() { controller.abort(); },
        renderFrame() { assert.fail("cancelled frame must not be drawn"); },
        signal: controller.signal,
        environment: { VideoEncoder, VideoFrame: class {} },
        loadMuxer: async () => ({ Muxer: class {}, ArrayBufferTarget: class {} })
    }), { name: "AbortError" });
    assert.equal(closed, true);
});


test("fast export reuses certified canvas pixels without skipping timestamps or keyframes", async () => {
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
    const result = await Engine.renderFast({
        plan, canvas, context: {},
        getFrameKey: t => keys[Math.round(t * plan.fps)],
        renderFrame(ctx, width, height, t) {
            const index = Math.round(t * plan.fps);
            draws.push(index);
            canvas.pixels = keys[index] ?? "dynamic-" + index;
        },
        environment: { VideoEncoder, VideoFrame },
        loadMuxer: async () => ({ Muxer: class { finalize() {} }, ArrayBufferTarget: class { buffer = new ArrayBuffer(1); } })
    });
    assert.deepEqual(draws, [0, 3, 4, 5, 7, 10, 11]);
    assert.equal(result.renderedFrames, 7);
    assert.equal(result.reusedFrames, 5);
    assert.deepEqual(encoded, keys.map((key, index) => [
        Plan.frameAt(plan, index).timestamp, key ?? "dynamic-" + index, index % 8 === 0
    ]));
});

test("the fallback recording keeps pace with the music on a slow computer and draws every frame on a fast one", async () => {
    class MediaRecorder {
        constructor() { this.state = "inactive"; this.mimeType = "video/webm"; }
        start() { this.state = "recording"; }
        stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["x"]) }); this.onstop?.(); }
        static isTypeSupported() { return true; }
    }
    const canvas = { width: 64, height: 64, captureStream: () => ({ addTrack() {}, getTracks: () => [] }) };
    const record = async cost => {
        const plan = Plan.create({ width: 64, height: 64, fps: 20, start: 2, end: 3 }), times = [], told = [];
        const began = performance.now();
        const result = await Engine.renderRealtime({ plan, canvas, context: {}, environment: { MediaRecorder }, onProgress: step => told.push(step.percent),
            renderFrame: async (_, width, height, time) => { times.push(time); await new Promise(resolve => setTimeout(resolve, cost)); } });
        assert.equal(result.extension, "webm");
        return { times: times.slice(1), told, took: performance.now() - began };
    };
    const fast = await record(0), slow = await record(180);
    assert.ok(fast.times.length >= 17, fast.times.length + " frames"); // 20 when nothing else keeps the computer busy
    assert.ok(slow.times.length < 10, slow.times.length + " frames");
    assert.ok(slow.took < 1900, "one second of music took " + slow.took + " ms");
    for (const run of [fast, slow]) {
        assert.equal(run.times[0], 2);
        assert.equal(run.times.at(-1), 2.95);
        assert.ok(run.times.every((time, i) => !i || time > run.times[i - 1]));
        assert.equal(run.told.at(-1), 100);
    }
});
