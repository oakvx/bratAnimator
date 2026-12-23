const test = require("node:test");
const assert = require("node:assert/strict");
const tabs = require("../assets/js/editor-tabs.js");

const HISTORIC = ["lyrics", "timing", "tracks", "design", "canvas", "export", "project"];

test("i quattro passi sono in ordine fisso", () => {
    assert.deepEqual(Object.keys(tabs.GROUPS), ["type", "text", "style", "export"]);
    assert.deepEqual([...tabs.ORDER], ["type", "text", "style", "export"]);
    assert.ok(Object.isFrozen(tabs.GROUPS));
});

test("le sezioni storiche finiscono nel passo giusto", () => {
    for (const section of ["lyrics", "timing", "tracks", "music"]) assert.equal(tabs.groupOf(section), "text", section);
    for (const section of ["design", "canvas"]) assert.equal(tabs.groupOf(section), "style", section);
    for (const section of ["export", "project"]) assert.equal(tabs.groupOf(section), "export", section);
});

test("un nome di passo resta se stesso, uno vecchio o sconosciuto trova casa", () => {
    assert.equal(tabs.groupOf("style"), "style");
    assert.equal(tabs.groupOf("type"), "type");
    assert.equal(tabs.sectionOf("timeline"), "tracks", "scheda delle versioni precedenti");
    assert.equal(tabs.groupOf("timeline"), "text");
    assert.equal(tabs.groupOf("boh"), "type");
    assert.equal(tabs.groupOf(undefined), "type");
});

test("ogni sezione storica sta in esattamente un passo", () => {
    const all = Object.keys(tabs.GROUPS).flatMap(group => tabs.sectionsOf(group));
    assert.equal(new Set(all).size, all.length);
    for (const section of HISTORIC) assert.equal(all.filter(name => name === section).length, 1, section);
    assert.deepEqual(tabs.sectionsOf("style"), ["design", "canvas"]);
    assert.deepEqual(tabs.sectionsOf("nope"), []);
});

test("avanti e indietro seguono l'ordine e si fermano ai bordi", () => {
    assert.equal(tabs.neighbour("type", 1), "text");
    assert.equal(tabs.neighbour("tracks", 1), "style");
    assert.equal(tabs.neighbour("export", 1), null);
    assert.equal(tabs.neighbour("type", -1), null);
});
