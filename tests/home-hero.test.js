"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), read = file => fs.readFileSync(path.join(root, file), "utf8");
const Types = require("../assets/js/video-types.js"), Hero = require("../assets/js/home-hero.js");

const light = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("every type has its place in the rows of the home page, and only one", () => {
    const placed = Types.MOODS.flatMap(mood => mood.types);
    assert.deepEqual([...placed].sort(), Types.TYPES.map(type => type.id).sort());
    assert.equal(new Set(placed).size, placed.length);
    for (const mood of Types.MOODS) {
        assert.ok(mood.types.length >= 5, mood.id + " fills a row");
        for (const language of ["en", "it", "ru", "zh"]) assert.ok(mood.text[language]?.trim(), `${mood.id} ${language}`);
    }
});

test("each large film exists in both shapes, with its still picture, and is light enough for a phone", () => {
    for (const film of Hero.FILMS) {
        assert.ok(Types.get(film.id), film.id);
        for (const shape of ["wide", "tall"]) {
            const size = kind => fs.statSync(path.join(root, "assets/home", `${film.id}-${shape}.${kind}`)).size;
            assert.ok(size("mp4") > 10000 && size("mp4") < 3.2e6, `${film.id} ${shape} ${size("mp4")}`);
            assert.ok(size("webp") > 5000 && size("webp") < 4e5, `${film.id} ${shape} still`);
        }
    }
});

test("the first film goes with the hour", () => {
    const names = Array.from({ length: 24 }, (_, hour) => Hero.FILMS[Hero.firstFilm(hour)].id);
    assert.deepEqual([3, 9, 15, 20, 23].map(hour => names[hour]), ["drive", "pond", "beach", "campfire", "drive"]);
});

test("the words beside the film can be read on their colour", () => {
    for (const film of Hero.FILMS) {
        assert.ok(contrast(film.panel, film.ink) >= 4.5, `${film.id} text ${contrast(film.panel, film.ink).toFixed(2)}`);
        assert.ok(contrast(film.key, film.keyInk) >= 4.5, `${film.id} button ${contrast(film.key, film.keyInk).toFixed(2)}`);
        assert.match(read("assets/css/home.css"), new RegExp(`\\.home-hero\\[data-face="${film.face}"\\]`));
    }
});

test("the page loads the film after the types and the tunes, and keeps it for offline use", () => {
    const page = read("index.html"), worker = read("sw.js"), at = name => page.indexOf(`assets/js/${name}.js"`);
    assert.ok(at("video-types") > 0 && at("home-hero") > at("video-types") && at("home-hero") > at("demo-song") && at("studio-dashboard") > at("home-hero"));
    assert.match(page, /<section id="homeHero" aria-labelledby="homeHeroName">/);
    for (const file of ["./assets/css/home.css", "./assets/js/home-hero.js"]) assert.ok(worker.includes(`"${file}"`), file);
    assert.doesNotMatch(worker, /assets\/home\//, "the films are not downloaded in advance");
    for (const [, url] of read("assets/css/home.css").matchAll(/url\("\.\.\/([^"]+)"\)/g)) assert.ok(fs.existsSync(path.join(root, "assets", url)), url);
});
