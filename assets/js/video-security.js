/* Keep untrusted Invidious/YouTube metadata out of executable markup. */
(function (root, factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratVideoSecurity = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const VALID_ID = /^[A-Za-z0-9_-]{11}$/;
    const id = value => VALID_ID.test(String(value || "")) ? String(value) : "";
    const escapeHtml = value => String(value ?? "").replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

    function thumbnail(video, trustedInstances = []) {
        const videoId = id(video?.videoId);
        if (!videoId) return "";
        const fallback = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
        const allowed = new Set(["https://i.ytimg.com", "https://img.youtube.com"]);
        for (const base of trustedInstances) {
            try {
                const url = new URL(base);
                if (url.protocol === "https:" && !url.username && !url.password) allowed.add(url.origin);
            } catch (_) { /* Ignore malformed instance URLs. */ }
        }
        const items = Array.isArray(video?.videoThumbnails) ? video.videoThumbnails : [];
        const ordered = ["maxres", "high", "medium"].flatMap(quality => items.filter(item => item?.quality === quality))
            .concat(items.filter(item => !["maxres", "high", "medium"].includes(item?.quality)));
        for (const item of ordered) {
            try {
                const url = new URL(String(item?.url || ""));
                if (url.protocol === "https:" && !url.username && !url.password && allowed.has(url.origin))
                    return url.href;
            } catch (_) { /* Prefer a known-safe thumbnail URL. */ }
        }
        return fallback;
    }
    return Object.freeze({ id, escapeHtml, thumbnail });
});
