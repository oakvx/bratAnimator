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
    // Every third-party instance receives a bounded request. A stalled or
    // invalid response must not block switching to the next provider.
    async function fetchJSONFromInstances(path, instances, fetcher = (...args) => fetch(...args), timeoutMs = 8000) {
        if (typeof path !== "string" || !path.startsWith("/api/v1/")) throw new TypeError("Invalid Invidious API path.");
        let lastError = null;
        const timeout = Math.min(15000, Math.max(1, Number(timeoutMs) || 8000));
        for (const instance of instances) {
            let origin;
            try {
                const url = new URL(instance);
                if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) continue;
                origin = url.origin;
            } catch (_) { continue; }
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            try {
                const response = await fetcher(origin + path, {
                    method: "GET", mode: "cors", signal: controller.signal,
                    headers: { Accept: "application/json" }
                });
                if (!response.ok) throw new Error(origin + " HTTP " + response.status);
                return { base: origin, data: await response.json() };
            } catch (error) {
                lastError = error;
            } finally {
                clearTimeout(timer);
            }
        }
        throw lastError || new Error("No usable Invidious instance available.");
    }

    return Object.freeze({ id, escapeHtml, thumbnail, fetchJSONFromInstances });
});
