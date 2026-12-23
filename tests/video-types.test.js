const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Types = require("../assets/js/video-types.js");
const Core = require("../assets/js/core.js");
const { SCENES } = require("../assets/js/scene3d.js");
const file = name => path.join(__dirname, "..", name);

test("thirty-one types, each with a name and a sentence in four languages", () => {
    assert.equal(Types.TYPES.length, 31);
    assert.equal(new Set(Types.TYPES.map(type => type.id)).size, 31);
    for (const type of Types.TYPES) for (const language of ["en", "it", "ru", "zh"]) {
        const [name, blurb] = type.text[language];
        assert.ok(name && blurb.length > 5, `${type.id} ${language}`);
    }
});

test("a type holds only style values: never lyrics, media, timing or credentials", () => {
    for (const type of Types.TYPES) {
        assert.deepEqual(Object.keys(type).sort(), ["animation", "format", "genres", "id", "kind", "style", "text"]);
        for (const key of Object.keys(type.style)) assert.doesNotMatch(key, /^(lyrics|media|audio|file|lines|timeline|cover|title|artist|token)$/i, `${type.id} ${key}`);
        assert.ok(Object.isFrozen(type.style));
        for (const key of ["bgColor", "textColor"]) assert.match(type.style[key], /^#[0-9a-f]{6}$/i);
        assert.match(type.style.backgroundFill.color2, /^#[0-9a-f]{6}$/i);
    }
});

test("every scene of the engine is in the gallery and every scene type has its scene", () => {
    const listed = Types.TYPES.filter(type => type.kind !== "flat").map(type => type.style.scene3dScene).sort();
    assert.deepEqual(listed, [...SCENES].sort());
});

test("choosing a type leaves nothing of the previous one behind", () => {
    const keys = Object.keys(Types.BASE);
    for (const type of Types.TYPES) for (const key of keys) assert.ok(key in type.style, `${type.id} does not state ${key}`);
});

test("format and word animation exist among the native choices", () => {
    const html = fs.readFileSync(file("index.html"), "utf8");
    const options = id => { const start = html.indexOf(`id="${id}"`); return [...html.slice(start, html.indexOf("</select>", start)).matchAll(/value="([^"]+)"/g)].map(match => match[1]); };
    const formats = options("formatPresetSelect"), animations = options("animationModeSelect");
    for (const type of Types.TYPES) { assert.ok(formats.includes(type.format), `${type.id} ${type.format}`); assert.ok(animations.includes(type.animation), `${type.id} ${type.animation}`); }
});

test("the type of an open project is recognised, old projects included", () => {
    for (const type of Types.TYPES) assert.equal(Types.match(type.style), type.id);
    assert.equal(Types.match({}), "brat");
    assert.equal(Types.match({ lyricsMode: "scene3d", scene3dScene: "unknown" }), "chrome");
    assert.equal(Types.match({ lyricsMode: "music" }), "karaoke");
});

test("every genre has several types, and every type at least one genre", () => {
    for (const genre of Object.keys(Types.GENRES).filter(key => !["all", "letters", "scenes"].includes(key))) {
        const found = Types.TYPES.filter(type => type.genres.includes(genre));
        assert.ok(found.length >= 3, `${genre}: ${found.length}`);
        assert.ok(found.some(type => type.kind === "flat"), `${genre} needs one that works without 3D`);
    }
    for (const type of Types.TYPES) assert.ok(type.genres.length && type.genres.every(genre => genre in Types.GENRES), type.id);
});

test("the filters by kind split the gallery in two", () => {
    const show = key => Types.TYPES.filter(type => Types.fits(type, key)).map(type => type.id);
    assert.equal(show("all").length, Types.TYPES.length);
    assert.equal(show("letters").length + show("scenes").length, Types.TYPES.length);
    for (const id of ["brat", "collage", "poster", "stretch", "pen"]) assert.ok(show("letters").includes(id), id);
    for (const id of ["campfire", "beach", "glass"]) assert.ok(show("scenes").includes(id), id);
    assert.deepEqual(show("rock"), Types.TYPES.filter(type => type.genres.includes("rock")).map(type => type.id));
});

test("saved with the project, a type comes back the same", () => {
    for (const type of Types.TYPES) {
        const saved = JSON.parse(JSON.stringify({ style: type.style, lyrics: "" }));
        const style = Core.migrateProjectPayload(saved).style;
        assert.equal(Types.match(style), type.id);
        assert.equal(style.backgroundFill.color2.toLowerCase(), type.style.backgroundFill.color2.toLowerCase(), type.id);
    }
});

test("each card has its picture and its film, light enough for a phone", () => {
    let total = 0;
    for (const { id } of Types.TYPES) {
        const still = fs.statSync(file(`assets/types/${id}.webp`)).size, film = fs.statSync(file(`assets/types/${id}.mp4`)).size;
        assert.ok(still > 500 && still < 60000, `${id}.webp ${still}`);
        assert.ok(film > 2000 && film < 450000, `${id}.mp4 ${film}`);
        total += still;
    }
    assert.ok(total < 900000, `stills ${total}`);
});
