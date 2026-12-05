const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const video = require("../assets/js/video-security.js");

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
            keys: async () => ["brat-animator-v31-old", "brat-animator-v33-video-security", "another-site-v1", "oakvx-portfolio-v2"],
            delete: async key => { deleted.push(key); return true; }
        }
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8"), scope);
    let operation;
    listeners.get("activate")({ waitUntil(task) { operation = task; } });
    await operation;
    assert.deepEqual(deleted, ["brat-animator-v31-old"]);
});
