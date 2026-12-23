"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const Song = require("../assets/js/demo-song.js");
const Types = require("../assets/js/video-types.js");
const read = file => readFileSync(path.join(__dirname, "..", file), "utf8");
const LANGUAGES = ["en", "it", "ru", "zh"];

test("every type has a tune, and every tune has a type", () => {
    const ids = Types.TYPES.map(type => type.id);
    assert.deepEqual(Object.keys(Song.BY_TYPE).sort(), [...ids].sort());
    assert.deepEqual([...new Set(Object.values(Song.BY_TYPE))].sort(), [...Song.TUNES].sort());
    assert.equal(Song.tuneOf("something else"), "pop");
});

test("the sample verse is timed word by word, without empty frames, in every language", () => {
    for (const language of LANGUAGES) for (const type of ["campfire", "brat", "echo", "cellar"]) {
        const demo = Song.demo(type, language);
        assert.equal(demo.timeline.length, 4);
        assert.equal(demo.own, false);
        demo.timeline.forEach((line, index) => {
            const next = demo.timeline[index + 1];
            assert.ok(Math.abs(line.displayEnd - (next ? next.displayStart : demo.length)) < 1e-6, `${language} ${type}: a gap after line ${index}`);
        });
        assert.ok(demo.still > 0 && demo.still < demo.length);
        assert.equal(Song.demo(type, language), demo, "built once");
    }
    assert.match(Song.demo("brat", "it-IT").timeline[0].text, /stanotte/);
    assert.match(Song.demo("brat", "xx").timeline[0].text, /tonight/);
});

test("words written but not timed yet are tried on at once", () => {
    const demo = Song.demo("brat", "it", "[ar:someone]\nciao mamma\n\n  guarda come mi diverto  ");
    assert.equal(demo.own, true);
    assert.deepEqual(demo.timeline.map(line => line.text), ["ciao mamma", "guarda come mi diverto"]);
    assert.equal(Song.demo("brat", "it", "a\n".repeat(30)).timeline.length, 8);
    assert.equal(Song.demo("brat", "it", " \n ").own, false);
    const long = Song.demo("brat", "it", Array.from({ length: 40 }, (_, i) => `p${i}`).join(" "));
    assert.ok(long.timeline.length >= 1 && long.timeline.at(-1).displayEnd <= long.length + 1e-6);
});

test("words fall on the beat, in order", () => {
    for (let count = 1; count <= 40; count++) {
        const places = Song.placeWords(count);
        assert.equal(places.length, count);
        assert.equal(places[0], 0);
        assert.ok(places.every((place, i) => place < 6.5 && (!i || place > places[i - 1])), `${count} words`);
        if (count <= 12) assert.ok(places.every(place => Number.isInteger(place * 2)));
    }
});

for (const tune of Song.TUNES) test(`${tune}: a clean loop, as long as its verse, the same every time`, async () => {
    const song = await Song.render(tune), again = await Song.render(tune);
    const type = Object.keys(Song.BY_TYPE).find(id => Song.BY_TYPE[id] === tune);
    assert.ok(Math.abs(song.left.length / song.rate - Song.demo(type, "en").length) < 0.01);
    assert.equal(song.left.length, song.right.length);
    let peak = 0, sum = 0, equal = true;
    for (let i = 0; i < song.left.length; i++) {
        const l = song.left[i], r = song.right[i];
        if (!Number.isFinite(l) || !Number.isFinite(r)) assert.fail(`not a number at ${i}`);
        peak = Math.max(peak, Math.abs(l), Math.abs(r)); sum += l * l;
        if (l !== again.left[i]) equal = false;
    }
    assert.ok(equal, "it changes at every render");
    assert.ok(peak > 0.4 && peak < 0.99, `peak ${peak}`);
    assert.ok(Math.sqrt(sum / song.left.length) > 0.05, "too quiet");
    // no click where the end meets the beginning: the step is no larger than those inside the tune
    let step = 0;
    for (let i = 1; i < song.left.length; i++) step = Math.max(step, Math.abs(song.left[i] - song.left[i - 1]));
    assert.ok(Math.abs(song.left[0] - song.left.at(-1)) <= step);
});

function fakeSound() {
    const log = [];
    class AudioContext {
        constructor() { log.push("context"); this.currentTime = 10; this.destination = {}; AudioContext.last = this; }
        resume() { return Promise.resolve(); }
        createBuffer(channels, length, rate) { return { duration: length / rate, getChannelData: () => new Float32Array(length) }; }
        createGain() { return { gain: { value: 1 }, connect() {} }; }
        createBufferSource() { return { connect() {}, disconnect() {}, start: (when, from) => log.push(["start", from]), stop: () => log.push("stop") }; }
    }
    return { log, AudioContext };
}
const short = async () => ({ rate: 100, duration: 2, left: new Float32Array(200), right: new Float32Array(200) });

test("the player starts, follows its clock and stops", async () => {
    const sound = fakeSound(), changes = [], songs = [];
    const player = Song.createPlayer({ environment: sound, make: short, onChange: () => changes.push([player.tune, player.sounding]), onSong: name => songs.push(name) });
    assert.equal(player.time(), null);
    assert.equal(await player.play("pop"), true);
    assert.deepEqual(changes, [["pop", false], ["pop", true]]);
    sound.AudioContext.last.currentTime = 11.03;
    assert.ok(Math.abs(player.time() - 1) < 1e-9);
    player.stop(); player.stop();
    assert.equal(player.sounding, false);
    assert.equal(player.tune, null);
    assert.equal(changes.length, 3, "stopping twice says it once");
    await player.play("pop");
    assert.deepEqual(songs, ["pop"], "composed once");
});

test("the last press wins, and a failure leaves nothing playing", async () => {
    const sound = fakeSound();
    const player = Song.createPlayer({ environment: sound, make: short });
    const [first, second] = await Promise.all([player.play("pop"), player.play("rock")]);
    assert.deepEqual([first, second, player.tune], [false, true, "rock"]);
    const stopped = player.play("slow"); player.stop();
    assert.equal(await stopped, false);
    assert.equal(player.sounding, false);
    assert.equal(await Song.createPlayer({ environment: {}, make: short }).play("pop"), false);
    const warn = console.warn; console.warn = () => {};
    const broken = Song.createPlayer({ environment: sound, make: async () => { throw new Error("no"); } });
    assert.equal(await broken.play("pop"), false);
    console.warn = warn;
    assert.equal(broken.tune, null);
});

test("the sample is loaded before the app, works offline and never reaches an export", () => {
    const html = read("index.html"), app = read("assets/js/app.js"), worker = read("sw.js");
    assert.ok(html.indexOf("assets/js/demo-song.js") > html.indexOf("assets/js/timing.js"));
    assert.ok(html.indexOf("assets/js/demo-song.js") < html.indexOf("assets/js/app.js"));
    for (const file of ["./assets/js/demo-song.js", "./assets/css/phone.css"]) assert.ok(worker.includes(`"${file}"`), file);
    assert.match(app, /function canPlayWithoutLyrics\(\)/);
    assert.match(app, /demoCanSound = \(\) => Boolean\(typeDemo\(\)\) && !projectHasSound\(\)/);
});

test("phone: one stylesheet, loaded last, that takes the window and the taskbar away", () => {
    const html = read("index.html"), css = read("assets/css/phone.css");
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
    assert.equal(sheets.at(-1), "assets/css/phone.css");
    assert.match(css, /--brat-taskbar-height:0px/);
    assert.match(css, /\.studio-taskbar[^{]*\{ display:none; \}/);
    assert.equal(read("assets/css/win7-editor.css").includes("899px"), false, "phone rules live in one place");
});
