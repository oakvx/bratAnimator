/* What the video export needs from outside: the vendored Mediabunny, which writes
 * MP4 and MOV files, and its AAC encoder for browsers that have none of their own.
 * Both are plain scripts, asked for at the first export, so they also work from file://.
 */
(function (root, factory) {
    const exportHelpers = factory(root);
    if (typeof module !== "undefined" && module.exports) module.exports = exportHelpers;
    root.BratExport = exportHelpers;
})(typeof globalThis !== "undefined" ? globalThis : window, function (root) {
    "use strict";
    const AAC = Object.freeze({ numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 });
    const asked = new Map();

    function canMakeVideo(scope = root) {
        return typeof scope.VideoEncoder === "function" && typeof scope.VideoFrame === "function";
    }

    function script(file, name) {
        if (root[name]) return Promise.resolve(root[name]);
        if (typeof document === "undefined") return Promise.resolve(require("../../vendor/" + file));
        if (!asked.has(file)) asked.set(file, new Promise((resolve, reject) => {
            const node = document.createElement("script");
            node.src = new URL("vendor/" + file, document.baseURI).href;
            node.onload = () => root[name] ? resolve(root[name]) : reject(new Error(file + " did not start."));
            node.onerror = () => { asked.delete(file); node.remove(); reject(new Error(file + " could not be loaded.")); };
            document.head.append(node);
        }));
        return asked.get(file);
    }

    let ownAac = false;
    async function loadMuxer({ sound = false } = {}) {
        const library = await script("mediabunny.min.js", "Mediabunny");
        if (sound && !ownAac && !await library.canEncodeAudio("aac", AAC)) {
            (await script("mediabunny-aac-encoder.min.js", "MediabunnyAacEncoder")).registerAacEncoder();
            ownAac = true;
        }
        return library;
    }

    return Object.freeze({ canMakeVideo, loadMuxer });
});
