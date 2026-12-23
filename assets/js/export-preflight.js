/* Phase 7: non-blocking export preflight. It never uploads or changes project data.
 * Uses the same BratCore.parseLRC parser as the renderer; exportVideo remains
 * the final authority for codec, CORS, selected range and recording state.
 */
(function (root, factory) {
    "use strict";
    const api = factory(root);
    if (typeof module === "object" && module.exports) module.exports = api;
    if (root && root.document) {
        root.BratExportPreflight = api;
        root.BratExportPreflightInstance = api.init(root.document, root);
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
    "use strict";

    function assess(settings = {}, parse = () => []) {
        const lyrics = String(settings.lyrics || "");
        let lines = [];
        try {
            if (lyrics.trim()) lines = parse(lyrics, Boolean(settings.startFromZero)) || [];
        } catch (_) { lines = []; }
        const count = Array.isArray(lines) ? lines.length : 0;
        const checks = [];
        if (!lyrics.trim() && !settings.hasVisualClips) {
            checks.push({ status: "error", key: "pfNoWords", text: "Add timed lyrics or a visual clip before exporting.", action: "timing" });
        } else if (!lyrics.trim() && settings.hasVisualClips) {
            checks.push({ status: "ok", key: "pfClips", text: "Visual clips ready: video-only export does not require lyrics." });
        } else if (!count) {
            checks.push({ status: "error", key: "pfNoTimes", text: "No valid timed lyric lines. Check [MM:SS.xx] timestamps in Timing.", action: "timing" });
        } else {
            checks.push({ status: "ok", key: "pfWords", text: count + " timed lyric " + (count === 1 ? "line" : "lines") + " recognized." });
        }
        const hasRecorder = Boolean(settings.hasRecorder);
        const canFast = Boolean(settings.canFast);
        if (!hasRecorder && !canFast) {
            checks.push({ status: "error", key: "pfNoVideo", text: "This browser has no supported video encoding pipeline." });
        } else {
            checks.push({ status: "ok", key: "pfVideo", text: hasRecorder ? "Browser recording is available." : "Fast video encoding is available (codec support is checked when exporting)." });
        }
        if (settings.audioSelected && settings.audioLoaded && !hasRecorder && !canFast) {
            checks.push({ status: "error", key: "pfNoSoundCodec", text: "Audio export requires compatible AAC encoding or MediaRecorder support." });
        } else if (settings.audioSelected && !settings.audioLoaded && !settings.hasTrackAudio) {
            checks.push({ status: "warning", key: "pfSilent", text: "No audio is loaded. Export will be silent unless you import an audio/video file.", action: "timing" });
        } else if (settings.audioSelected && settings.audioLoaded) {
            checks.push({ status: "ok", key: "pfSong", text: "Legacy audio is ready; audio codec support will be verified during export." });
        } else if (settings.hasTrackAudio) {
            checks.push({ status: "ok", key: "pfTracks", text: "Multitrack audio and embedded video soundtracks are selected; codec decoding is verified at export." });
        } else {
            checks.push({ status: "ok", key: "pfMute", text: "Video-only export selected." });
        }
        const size = Number(settings.size);
        const fps = Number(settings.fps);
        if ((Number.isFinite(size) && size >= 1440) || (Number.isFinite(fps) && fps >= 60)) {
            checks.push({ status: "warning", key: "pfHeavy", text: "High resolution or 60 fps may use substantial memory. Consider base 1080 and 30 fps on slower devices." });
        } else {
            checks.push({ status: "ok", key: "pfNormal", text: "Standard resolution and frame-rate settings." });
        }
        const deviceMemoryGB = Number(settings.deviceMemoryGB);
        if (Number.isFinite(deviceMemoryGB) && deviceMemoryGB > 0 && deviceMemoryGB <= 4 && Number.isFinite(size) && size >= 1080) {
            checks.push({ status: "warning", key: "pfMemory", text: "Low-memory device detected. For more reliable export, try 720p or shorter clips and close other tabs." });
        }
        const errors = checks.filter(check => check.status === "error").length;
        const warnings = checks.filter(check => check.status === "warning").length;
        return Object.freeze({ state: errors ? "blocked" : warnings ? "warning" : "ready", errors, warnings, count, checks });
    }

    function createPreflight(document, win = root) {
        const $ = id => document.getElementById(id);
        const panel = $("exportPreflight");
        const list = $("exportPreflightList");
        const summary = $("exportPreflightSummary");
        const refreshButton = $("exportPreflightRefresh");
        const fixButton = $("exportPreflightFix");
        if (!panel || !list || !summary || !refreshButton || !fixButton) return null;

        function readSettings() {
            return {
                lyrics: $("lyricsInput")?.value || "",
                hasVisualClips: Boolean(win.BratComposer?.hasVisualClips(win.BratMultitrackHost?.snapshot?.())),
                hasTrackAudio: Boolean(win.BratAudioMixer?.audible(win.BratMultitrackHost?.snapshot?.()).length),
                startFromZero: $("startFromZeroCheckbox")?.checked,
                hasRecorder: typeof win.MediaRecorder !== "undefined",
                canFast: Boolean(win.BratExport?.canAttemptFastExport?.(win)),
                audioSelected: Boolean($("includeAudioInExportCheckbox")?.checked),
                audioLoaded: Boolean($("includeAudioInExportCheckbox") && !$("includeAudioInExportCheckbox").disabled),
                size: $("exportSizeSelect")?.value || "1080",
                fps: $("exportFpsSelect")?.value || "30",
                deviceMemoryGB: win.navigator?.deviceMemory
            };
        }

        function refresh() {
            const result = assess(readSettings(), (lyrics, startFromZero) =>
                win.BratCore?.parseLRC?.(lyrics, startFromZero) || []);
            panel.dataset.state = result.state;
            const say = (key, fallback) => (win.BratI18n?.t(key) || fallback).replace("{n}", result.count);
            summary.textContent = say(result.errors ? "pfBlocked" : result.warnings ? "pfWarning" : "pfReady", result.state);
            const fragment = document.createDocumentFragment();
            for (const check of result.checks) {
                const item = document.createElement("li");
                item.className = "export-preflight-" + check.status;
                item.dataset.check = check.key;
                item.textContent = say(check.key, check.text);
                fragment.appendChild(item);
            }
            list.replaceChildren(fragment);
            fixButton.hidden = !result.checks.some(check => check.status === "error" && check.action === "timing");
            return result;
        }

        let scheduled = null;
        function schedule() {
            if (scheduled != null) win.clearTimeout(scheduled);
            scheduled = win.setTimeout(() => { scheduled = null; refresh(); }, 120);
        }
        win.addEventListener?.("brat:multitrack-changed", schedule);
        if (typeof win.MutationObserver === "function" && document.documentElement) {
            new win.MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
        }
        refreshButton.addEventListener("click", refresh);
        fixButton.addEventListener("click", () => {
            root.BratEditorNav?.openTab("timing");
            $("lyricsInput")?.focus();
        });
        for (const id of ["lyricsInput", "startFromZeroCheckbox", "includeAudioInExportCheckbox", "exportSizeSelect", "exportFpsSelect"]) {
            const control = $(id);
            control?.addEventListener("input", schedule);
            control?.addEventListener("change", schedule);
        }
        // Audio decoding completes asynchronously, after file input change.
        // Watch only the existing audio-status message, not project/media data.
        const audioNote = $("exportAudioNote");
        if (audioNote && typeof win.MutationObserver === "function") {
            const observer = new win.MutationObserver(schedule);
            observer.observe(audioNote, { subtree: true, childList: true, characterData: true });
        }
        refresh();
        return Object.freeze({ refresh, readSettings });
    }
    return Object.freeze({ assess, createPreflight, init: (document = root.document, win = root) =>
        document ? createPreflight(document, win) : null });
});
