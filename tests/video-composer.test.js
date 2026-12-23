const test = require("node:test");
const assert = require("node:assert/strict");
const Tracks = require("../assets/js/multitrack.js");
const Composer = require("../assets/js/video-composer.js");

test("phase 15 clips have resolution-independent geometry and idempotent normalization", () => {
    const graph = Tracks.apply(Tracks.empty(), "add-clip", { trackId: "main-overlay", clip: {
        kind: "image", source: { kind: "image", assetId: "pink-sticker" },
        transform: { x: .15, y: .7, width: .25, height: .4, rotation: -20, fit: "contain" },
        opacity: .65
    } });
    const clip = graph.tracks[1].clips[0];
    const rect = Composer.rectangle(clip.transform, 1080, 1920);
    assert.equal(rect.x, 162);
    assert.equal(rect.y, 1344);
    assert.equal(rect.width, 270);
    assert.equal(rect.height, 768);
    assert.equal(rect.fit, "contain");
    assert.equal(clip.opacity, .65);
    assert.deepEqual(Tracks.normalize(JSON.parse(JSON.stringify(graph))), graph);
});

test("layer position relative to the lyrics lane respects z-order", () => {
    let graph = Tracks.empty();
    graph = Tracks.apply(graph, "add-clip", { trackId: "main-video", clip: { kind: "video", duration: 4 } });
    graph = Tracks.apply(graph, "add-clip", { trackId: "main-overlay", clip: { kind: "text", name: "under" } });
    graph = Tracks.apply(graph, "add-track", { kind: "overlay", name: "Front" });
    const front = graph.selectedTrackId;
    graph = Tracks.apply(graph, "add-clip", { trackId: front, clip: { kind: "image", name: "above" } });
    assert.deepEqual(Composer.visualClips(graph, 1, "below").map(x => x.clip.kind), ["video", "text"]);
    assert.deepEqual(Composer.visualClips(graph, 1, "above").map(x => x.clip.kind), ["image"]);
    assert.equal(Composer.visualClips(graph, 10).length, 0);
    assert.equal(Composer.hasVisualClips(graph), true);
    graph = Tracks.apply(graph, "set-track", { trackId: "main-video", visible: false });
    assert.deepEqual(Composer.visualClips(graph, 1).map(x => x.clip.kind), ["text", "image"]);
});

test("phase 15 sanitizes imported transforms and enforces finite bounds", () => {
    const clip = Tracks.normalizeClip({
        kind: "image", transform: { x: 10, y: -10, width: Infinity, height: 20,
            fit: "invalid", rotation: 720 }, opacity: 500
    }, "overlay");
    assert.equal(clip.transform.x, 1);
    assert.equal(clip.transform.y, 0);
    assert.equal(clip.transform.width, .52);
    assert.equal(clip.transform.height, 4);
    assert.equal(clip.transform.rotation, 360);
    assert.equal(clip.transform.fit, "cover");
    assert.equal(clip.opacity, 1);
});

test("phase 15 draws images with cover and contain scaling and isolated canvas state", () => {
    const calls = [];
    const context = {
        globalAlpha: 1,
        save() { calls.push("save"); },
        restore() { calls.push("restore"); },
        translate(...x) { calls.push(["translate", ...x]); },
        rotate(n) { calls.push(["rotate", n]); },
        beginPath() {}, rect(...x) { calls.push(["rect", ...x]); },
        clip() {}, drawImage(...x) { calls.push(["image", ...x.slice(1)]); }
    };
    const clip = Tracks.normalizeClip({
        kind: "image", opacity: .4,
        transform: { x: .5, y: .5, width: 1, height: 1, fit: "contain" }
    }, "video");
    Composer.drawMedia(context, { tag: "image" }, { width: 200, height: 100 }, clip, 100, 100);
    assert.ok(calls.some(call => Array.isArray(call) && call[0] === "image"));
    assert.deepEqual(calls.filter(x => x === "save" || x === "restore"), ["save", "restore"]);
});

test("no cross-project source references survive composer synchronization", async () => {
    let next = 0;
    const urls = [];
    const revoked = [];
    class Image {
        naturalWidth = 40; naturalHeight = 20;
        set src(value) { this._src = value; }
        decode() { return Promise.resolve(); }
    }
    const controller = Composer.createController({
        environment: {
            Image,
            URL: {
                createObjectURL() { const url = "blob:test" + (++next); urls.push(url); return url; },
                revokeObjectURL(url) { revoked.push(url); }
            }
        },
        loadAsset: async assetId => ({ name: assetId, blob: { size: 10 } })
    });
    let graph = Tracks.apply(Tracks.empty(), "add-clip", { trackId: "main-video",
        clip: { kind: "image", source: { kind: "image", assetId: "asset-a" } }
    });
    await controller.sync(graph);
    assert.equal(controller.loaded(), 1);
    graph = Tracks.empty();
    await controller.sync(graph);
    assert.equal(controller.loaded(), 0);
    assert.deepEqual(urls, revoked);
    controller.dispose();
});

test("missing local files fail the preflight instead of silently vanishing from exported frames", async () => {
    const composer = Composer.createController({
        loadAsset: async () => null,
        environment: { URL: { createObjectURL() {}, revokeObjectURL() {} } }
    });
    const graph = Tracks.apply(Tracks.empty(), "add-clip", { trackId: "main-video",
        clip: { kind: "image", name: "missing.png", source: { kind: "image", assetId: "missing" } }
    });
    await assert.rejects(() => composer.prepare(graph, 2), /Media asset missing/);
    composer.dispose();
});

test("partitioned visual frames match above/below selection for playback and export", () => {
    let graph = Tracks.empty();
    graph = Tracks.apply(graph, "add-clip", { trackId: "main-video", clip: { kind: "video", duration: 4 } });
    graph = Tracks.apply(graph, "add-clip", { trackId: "main-overlay", clip: { kind: "text", name: "under", duration: 4 } });
    graph = Tracks.apply(graph, "add-track", { kind: "overlay", name: "Front" });
    graph = Tracks.apply(graph, "add-clip", { trackId: graph.selectedTrackId,
        clip: { kind: "image", name: "above", duration: 4 } });
    for (const t of [-1, 0, 1, 4, 20]) {
        const frame = Composer.partitionVisualClips(graph, t);
        assert.deepEqual(frame.below.map(x => x.clip.id), Composer.visualClips(graph, t, "below").map(x => x.clip.id));
        assert.deepEqual(frame.above.map(x => x.clip.id), Composer.visualClips(graph, t, "above").map(x => x.clip.id));
        assert.deepEqual([...frame.below, ...frame.above].map(x => x.clip.id), frame.all.map(x => x.clip.id));
    }
});

test("trusted composer graph paths produce the same result as validated ones", () => {
    let graph = Tracks.empty();
    graph = Tracks.apply(graph, "add-clip", { trackId: "main-overlay",
        clip: { kind: "image", start: 0.5, duration: 4, name: "overlay" } });
    for (const time of [-1, 0, 0.5, 2, 5, 30]) {
        assert.deepEqual(Composer.partitionVisualClipsNormalized(graph, time),
            Composer.partitionVisualClips(graph, time));
    }
    assert.equal(Composer.hasVisualClipsNormalized(graph), Composer.hasVisualClips(graph));
    assert.equal(Composer.hasVisualClipsNormalized(Tracks.empty()), false);
});

test("trusted export preparation reuses loaded media across successive frames and invalidates on graph edits", async () => {
    let calls = 0;
    class Image {
        naturalWidth = 32; naturalHeight = 24;
        set src(value) { this._src = value; }
        decode() { return Promise.resolve(); }
    }
    const urls = { createObjectURL: () => "blob:local", revokeObjectURL() {} };
    const composer = Composer.createController({
        loadAsset: async () => { calls++; return { blob: { size: 12 } }; },
        environment: { Image, URL: urls }
    });
    let graph = Tracks.apply(Tracks.empty(), "add-clip", {
        trackId: "main-overlay", clip: { kind: "image", start: 0, duration: 10,
            source: { assetId: "fixed-image" } }
    });
    const prepared = await composer.prepareTrusted(graph, 0);
    assert.deepEqual(prepared, Composer.partitionVisualClipsNormalized(graph, 0));
    await composer.prepareTrusted(graph, 0.2);
    await composer.prepareTrusted(graph, 0.4);
    assert.equal(calls, 1, "media should not reload for each exported frame");
    assert.equal(composer.loaded(), 1);
    graph = Tracks.apply(graph, "remove-clip", { clipId: graph.selectedClipId });
    await composer.prepareTrusted(graph, 0.6);
    assert.equal(composer.loaded(), 0, "editing project must remove stale media");
    composer.dispose();
});

test("the composer says how many clips it really showed, so words are not drawn twice for an empty one", async () => {
    // A song kept in a video file has a clip but no picture.
    const calls = [], ctx = new Proxy({ globalAlpha: 1 }, { get: (target, key) => key in target ? target[key] : (...args) => { calls.push(key); return { width: 10 }; }, set: (target, key, value) => { target[key] = value; return true; } });
    class Image { set src(value) { this.naturalWidth = value.endsWith("empty") ? 0 : 40; this.naturalHeight = this.naturalWidth; setTimeout(() => this.onload?.(), 0); } decode() { return Promise.resolve(); } }
    let name = "";
    const controller = Composer.createController({ environment: { Image, URL: { createObjectURL: () => "blob:" + name, revokeObjectURL() {} } }, loadAsset: async assetId => { name = assetId; return { name: assetId, blob: { size: 10 } }; } });
    const graphWith = assetId => Tracks.apply(Tracks.empty(), "add-clip", { trackId: "main-video", clip: { kind: "image", duration: 4, source: { kind: "image", assetId } } });
    const full = graphWith("full"), empty = graphWith("empty");
    await controller.sync(full); assert.equal(controller.draw(ctx, 100, 100, full, 1, "below"), 1);
    assert.equal(controller.draw(ctx, 100, 100, full, 20, "below"), 0);
    await controller.sync(empty).catch(() => {}); calls.length = 0;
    assert.equal(controller.draw(ctx, 100, 100, empty, 1, "below"), 0); assert.deepEqual(calls, []);
    controller.dispose();
});
