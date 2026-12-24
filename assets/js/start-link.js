/* A link that opens the editor on a new video: #new=<type>&words=<lines>.
 * The language pages write it, the studio reads it. The words travel after the
 * "#", which browsers never send to a server.
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    root.BratStartLink = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";
    const MOST_LINES = 8, MOST_LETTERS = 400;
    const tidy = words => String(words || "").split("\n").map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, MOST_LINES).join("\n").slice(0, MOST_LETTERS);

    function make(type = "", words = "") {
        const lines = tidy(words);
        return "#new=" + encodeURIComponent(type) + (lines ? "&words=" + encodeURIComponent(lines) : "");
    }
    /* { type, words }, or null when the address asks for something else. */
    function read(hash) {
        const found = /^#new=([^&]*)(?:&words=([^&]*))?$/.exec(String(hash || ""));
        if (!found) return null;
        try { return { type: decodeURIComponent(found[1]), words: tidy(decodeURIComponent(found[2] || "")) }; }
        catch { return null; }          // cut or badly copied: the studio opens as usual
    }
    return Object.freeze({ make, read });
});
