"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), read = file => fs.readFileSync(path.join(root, file), "utf8");
const Types = require("../assets/js/video-types.js"), Landing = require("../assets/js/landing.js"), Link = require("../assets/js/start-link.js");
const CODES = ["it", "en", "ru", "zh"];

const light = hex => { const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("the four language pages are the ones the script writes", async () => {
    const { pageOf, CODES: written } = await import("../scripts/build_landing.mjs");
    assert.deepEqual([...written].sort(), [...CODES].sort());
    for (const code of CODES) assert.equal(read(code + "/index.html"), pageOf(code), code + ": run node scripts/build_landing.mjs");
});

test("everything a language page asks for exists", () => {
    for (const code of CODES) {
        const page = read(code + "/index.html"), files = [...page.matchAll(/(?:src|srcset|href)="\.\.\/((?:assets|vendor)\/[^"]+|[a-z0-9-]+\.[a-z]+)"/g)].map(found => found[1]);
        assert.ok(files.includes("assets/css/landing.css") && files.includes("assets/js/landing.js") && files.includes(`assets/landing/studio-${code}.webp`), code);
        for (const file of files) assert.ok(fs.existsSync(path.join(root, file)), `${code} ${file}`);
    }
    for (const [, url] of read("assets/css/landing.css").matchAll(/url\("\.\.\/([^"]+)"\)/g)) assert.ok(fs.existsSync(path.join(root, "assets", url)), url);
});

test("every class of the page is known to its style sheet: a page never goes back to bare text", () => {
    const style = read("assets/css/landing.css"), free = new Set(["deck-side"]);
    for (const code of CODES) for (const [, names] of read(code + "/index.html").matchAll(/class="([^"]+)"/g))
        for (const name of names.split(" ")) assert.ok(free.has(name) || new RegExp("\\." + name + "(?![\\w-])").test(style), `${code} .${name}`);
});

test("all the types are on the wall, by name, and open the editor on that type", () => {
    for (const code of CODES) {
        const page = read(code + "/index.html");
        for (const type of Types.TYPES) {
            const tile = page.match(new RegExp(`<a class="tile" href="([^"]+)" data-type="${type.id}">.*</a>`));
            assert.ok(tile, `${code} ${type.id}`);
            const address = new URL(tile[1].replace(/&amp;/g, "&"), `https://example.org/${code}/`);
            assert.equal(address.pathname + address.search, "/?lang=" + code);
            assert.deepEqual(Link.read(address.hash), { type: type.id, words: "" });
        }
    }
});

test("the questions on the page are the ones given to search engines", () => {
    for (const code of CODES) {
        const page = read(code + "/index.html"), graph = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
        const asked = graph.find(item => item["@type"] === "FAQPage").mainEntity.map(item => item.name), seen = [...page.slice(page.indexOf('class="asked"')).matchAll(/<h3>([^<]+)<\/h3>/g)].map(found => found[1]);
        assert.ok(seen.length >= 5, code);
        for (const name of seen) assert.ok(asked.includes(name), `${code} ${name}`);
    }
});

test("the page can be read in the colours of every type", () => {
    for (const look of Landing.LOOKS) {
        assert.ok(Types.get(look.id), look.id);
        assert.ok(contrast(look.bar, look.ink) >= 4.5, `${look.id} page ${contrast(look.bar, look.ink).toFixed(2)}`);
        assert.ok(contrast(look.ground, look.text) >= 4.5, `${look.id} picture ${contrast(look.ground, look.text).toFixed(2)}`);
        if (look.key) assert.ok(contrast(look.key, look.text) >= 4.5, `${look.id} button`);
    }
});

test("a sentence becomes short lines of similar length", () => {
    assert.deepEqual(Landing.linesOf("  sotto la pioggia ti ho aspettato fino a tardi "), ["sotto la pioggia", "ti ho aspettato", "fino a tardi"]);
    assert.deepEqual(Landing.linesOf("ciao"), ["ciao"]);
    assert.deepEqual(Landing.linesOf("   "), []);
    const long = "supercalifragilistichespiralidoso e poi basta";
    assert.equal(Landing.linesOf(long).join(" "), long, "a very long word keeps its place");
    const signs = Landing.linesOf("灯光慢慢亮起今晚我留在这里陪你");
    assert.ok(signs.length > 1 && signs.join("").replace(/ /g, "") === "灯光慢慢亮起今晚我留在这里陪你");
    assert.ok(Landing.linesOf("la ".repeat(60)).length <= 8);
    assert.equal(Landing.filled(["a"]).length, 4);
    assert.deepEqual(Landing.filled(["a", "b"]), ["a", "b", "a", "b"]);
});

test("the link to the editor carries a type and some words, and nothing else gets through", () => {
    const words = "perché no?\n100% & #tu=io";
    assert.deepEqual(Link.read(Link.make("pen", words)), { type: "pen", words });
    assert.equal(Link.make("pen", "  \n "), "#new=pen");
    assert.deepEqual(Link.read("#new="), { type: "", words: "" });
    for (const other of ["", "#", "#project=abc", "#bratcode=1", "#new=pen&words=%E0%A4", "#new=pen&other=1", undefined]) assert.equal(Link.read(other), null, String(other));
    assert.ok(Link.read("#new=pen&words=" + "a%0A".repeat(50)).words.split("\n").length <= 8);
});

test("the studio reads the link, clears the address and keeps the project already open", () => {
    const page = read("index.html"), studio = read("assets/js/studio-dashboard.js"), at = name => page.indexOf(`assets/js/${name}.js"`);
    assert.ok(at("start-link") > 0 && at("studio-dashboard") > at("start-link"));
    assert.match(studio, /else if \(startLink\) \{[\s\S]{0,260}replaceState[\s\S]{0,260}createProject\(/);
    assert.match(studio, /editor\.isBlank\(\) \? null : await editor\.createNew\(\)/);
});
