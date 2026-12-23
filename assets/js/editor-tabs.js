/* I quattro passi dell'editor e i nomi storici delle sezioni.
 * I nomi storici restano validi: progetti salvati, comandi e guida li usano ancora.
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    if (root) root.BratEditorTabs = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";
    const GROUPS = Object.freeze({
        type: Object.freeze(["type"]),
        text: Object.freeze(["music", "lyrics", "timing", "tracks"]),
        style: Object.freeze(["design", "canvas"]),
        export: Object.freeze(["export", "project"])
    });
    const ORDER = Object.freeze(Object.keys(GROUPS));
    // schede salvate dalle versioni precedenti
    const OLD = Object.freeze({ timeline: "tracks" });
    const owner = new Map();
    for (const [group, sections] of Object.entries(GROUPS)) {
        for (const section of sections) owner.set(section, group);
    }
    const sectionOf = name => (Object.hasOwn(OLD, name) ? OLD[name] : name);
    // "type" ed "export" sono sia passo che sezione: vince il passo, ed è lo stesso
    function groupOf(name) {
        const section = sectionOf(name);
        if (Object.hasOwn(GROUPS, section)) return section;
        return owner.get(section) || ORDER[0];
    }
    function sectionsOf(group) {
        return Object.hasOwn(GROUPS, group) ? [...GROUPS[group]] : [];
    }
    function neighbour(group, step) {
        return ORDER[ORDER.indexOf(groupOf(group)) + step] || null;
    }
    return Object.freeze({ GROUPS, ORDER, groupOf, sectionOf, sectionsOf, neighbour });
});
