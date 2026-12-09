const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const video = require("../assets/js/video-security.js");
const workerSource = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
const cacheName = /const CACHE_NAME = "([^"]+)";/.exec(workerSource)?.[1];
assert.match(cacheName || "", /^brat-animator-/);

test("untrusted video identifiers never become HTML attributes", () => {
    assert.equal(video.id("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
    for (const value of ['"><img src=x onerror=alert(1)>', "dQw4w9WgXcQ&#39;", "a/bbbbbbbbb", "javascript:", null]) {
        assert.equal(video.id(value), "");
    }
    assert.equal(video.escapeHtml('x" onerror="alert(1) & <img>'), "x&quot; onerror=&quot;alert(1) &amp; &lt;img&gt;");
});

test("thumbnail URLs are restricted to HTTPS trusted origins", () => {
    const target = "dQw4w9WgXcQ";
    const fallback = "https://i.ytimg.com/vi/" + target + "/hqdefault.jpg";
    const data = (url, quality = "high") => ({
        videoId: target, videoThumbnails: [{ url, quality }]
    });
    for (const url of ['javascript:alert(1)', 'data:image/svg+xml,<svg>', 'https://evil.example/track.jpg', 'https://i.ytimg.com.evil.example/a', 'https://i.ytimg.com@evil.example/a', 'http://i.ytimg.com/a']) {
        assert.equal(video.thumbnail(data(url), ["https://yewtu.be"]), fallback);
    }
    assert.equal(video.thumbnail(data("https://i.ytimg.com/vi/" + target + "/maxresdefault.jpg")), "https://i.ytimg.com/vi/" + target + "/maxresdefault.jpg");
    assert.equal(video.thumbnail(data("https://yewtu.be/vi/" + target + "/hqdefault.jpg"), ["https://yewtu.be"]), "https://yewtu.be/vi/" + target + "/hqdefault.jpg");
    assert.equal(video.thumbnail({ videoId: '<img>' }), "");
});

test("service-worker activation deletes only brat-animator caches", async () => {
    const listeners = new Map(), deleted = [];
    const scope = {
        URL, Promise,
        self: {
            addEventListener(name, callback) { listeners.set(name, callback); },
            clients: { claim: async () => true },
            skipWaiting() {},
            registration: { scope: "https://oakvx.github.io/bratAnimator/" },
            location: { origin: "https://oakvx.github.io" }
        },
        caches: {
            keys: async () => ["brat-animator-test-obsolete", cacheName, "another-site-v1", "oakvx-portfolio-v2"],
            delete: async key => { deleted.push(key); return true; }
        }
    };
    vm.runInNewContext(workerSource, scope);
    let operation;
    listeners.get("activate")({ waitUntil(task) { operation = task; } });
    await operation;
    assert.deepEqual(deleted, ["brat-animator-test-obsolete"]);
});

test("Invidious fallback skips failed instances and rejects insecure hosts", async () => {
    const calls = [];
    const result = await video.fetchJSONFromInstances("/api/v1/search?q=test",
        ["http://insecure.example", "https://first.example", "https://second.example"],
        async url => {
            calls.push(url);
            if (url.includes("first")) throw new Error("offline");
            return { ok: true, json: async () => [{ type: "video", videoId: "dQw4w9WgXcQ" }] };
        }, 20);
    assert.deepEqual(calls, [
        "https://first.example/api/v1/search?q=test",
        "https://second.example/api/v1/search?q=test"
    ]);
    assert.equal(result.base, "https://second.example");
    assert.equal(result.data[0].videoId, "dQw4w9WgXcQ");
    await assert.rejects(video.fetchJSONFromInstances("javascript:alert(1)", [], async () => {}), /Invalid Invidious API path/);
});

test("Invidious requests stop waiting on a stalled first instance", async () => {
    let aborted = false;
    const result = await video.fetchJSONFromInstances("/api/v1/search", ["https://stalled.example", "https://backup.example"],
        (url, { signal }) => {
            if (url.includes("stalled")) return new Promise((resolve, reject) => {
                signal.addEventListener("abort", () => { aborted = true; reject(new Error("timed out")); }, { once: true });
            });
            return Promise.resolve({ ok: true, json: async () => ({ recovered: true }) });
        }, 5);
    assert.equal(aborted, true);
    assert.equal(result.base, "https://backup.example");
    assert.equal(result.data.recovered, true);
});

test("service-worker reads only its own cache, not a different app cache", async () => {
    const listeners = new Map(), touched = [];
    const currentResponse = { source: "brat" };
    const scope = {
        URL, Promise,
        self: {
            addEventListener(name, callback) { listeners.set(name, callback); },
            registration: { scope: "https://oakvx.github.io/bratAnimator/" },
            location: { origin: "https://oakvx.github.io" }
        },
        caches: {
            match() { throw new Error("Global cache lookup is unsafe"); },
            open: async name => {
                touched.push(name);
                return { match: async () => currentResponse };
            }
        },
        fetch() { throw new Error("Should serve current cache"); }
    };
    vm.runInNewContext(workerSource, scope);
    let response;
    const event = {
        request: { url: "https://oakvx.github.io/bratAnimator/assets/js/app.js", method: "GET", mode: "cors" },
        respondWith(promise) { response = promise; },
        waitUntil() {}
    };
    listeners.get("fetch")(event);
    assert.deepEqual(await response, currentResponse);
    assert.deepEqual(touched, [cacheName]);
});
