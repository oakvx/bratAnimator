/* Brat Animator phase 13 — time-indexed, multi-source export engine.
 * No UI, project database or lyric dependencies. The host supplies drawFrame(t).
 * WebCodecs makes the H.264 pictures, Mediabunny writes them in a real MP4 or MOV:
 * index at the front, steady frame rate, AAC sound. Sites such as TikTok refuse
 * the recordings a browser makes by itself, so there is no other way out of here.
 */
(function (root, factory) {
    const api = factory(root);
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratExportEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (scope) {
    "use strict";
    const Plan = scope.BratExportPlan || (typeof require === "function" ? require("./export-plan.js") : null);
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const aborted = signal => { if (signal?.aborted) throw new DOMException("Export cancelled", "AbortError"); };
    const hasAudio = (clips = []) => clips.some(clip => clip && clip.buffer && !clip.muted && clip.volume !== 0);

    // Marks a fault of the encoder itself: only those are worth another try.
    const blame = error => { try { error.encoder = true; } catch (_) { /* a frozen error stays as it is */ } return error; };

    // Keep the encoder pipeline fed without forcing a full codec flush every
    // few frames. Bound waiting so a stalled codec cannot hang export forever.
    async function waitForCapacity(encoder, limit, signal, getFailure) {
        const deadline = Date.now() + 15000;
        while (encoder.encodeQueueSize > limit) {
            aborted(signal);
            const failure = getFailure();
            if (failure) throw failure;
            if (encoder.state === "closed") throw blame(new Error("Encoder closed while draining its queue."));
            if (Date.now() >= deadline) throw blame(new Error("Encoder queue stalled."));
            await wait(4);
        }
        aborted(signal);
        const failure = getFailure();
        if (failure) throw failure;
    }

    // H.264 levels: [name in the codec string, 16×16 blocks per second, blocks per picture].
    // A level too low for the picture is refused by every encoder.
    const LEVELS = [["1f", 108000, 3600], ["20", 216000, 5120], ["28", 245760, 8192], ["2a", 522240, 8704],
        ["32", 589824, 22080], ["33", 983040, 36864], ["34", 2073600, 36864], ["3c", 4177920, 139264], ["3d", 8355840, 139264]];
    const PROFILES = ["6400", "4d00", "42e0"]; // High, Main, Baseline: the first ones look better at the same weight

    function videoConfigs(plan) {
        const blocks = Math.ceil(plan.width / 16) * Math.ceil(plan.height / 16);
        const level = (LEVELS.find(([, speed, size]) => blocks <= size && blocks * plan.fps <= speed) || LEVELS.at(-1))[0];
        return PROFILES.flatMap(profile => {
            const config = { codec: "avc1." + profile + level, width: plan.width, height: plan.height, bitrate: plan.bitrate,
                bitrateMode: "variable", framerate: plan.fps, avc: { format: "avc" } };
            // The graphics card first, it is much faster; then the processor; then whatever the browser likes.
            return [{ ...config, hardwareAcceleration: "prefer-hardware" }, { ...config, hardwareAcceleration: "prefer-software" }, config];
        });
    }

    // Which encoders this device really has for this picture, best first.
    async function probe({ plan, environment = scope }) {
        if (typeof environment.VideoEncoder !== "function" || typeof environment.VideoFrame !== "function") {
            return { ready: false, reason: "no-encoder", videoConfigs: [] };
        }
        const supported = async config => {
            try { return Boolean((await environment.VideoEncoder.isConfigSupported(config))?.supported); }
            catch (_) { return false; } // an unknown hint: the next one goes without
        };
        const found = [];
        for (const config of videoConfigs(plan)) if (await supported(config)) found.push(config);
        if (found.length) return { ready: true, reason: null, videoConfigs: found };
        for (const config of videoConfigs({ ...plan, width: 1280, height: 720, fps: 30 })) {
            if (await supported(config)) return { ready: false, reason: "too-big", videoConfigs: [] };
        }
        return { ready: false, reason: "no-encoder", videoConfigs: [] };
    }

    function gainAt(clip, t) {
        const fadeInFactor = clip.fadeIn > 0 ? (t - clip.clipStart) / clip.fadeIn : 1;
        const fadeOutFactor = clip.fadeOut > 0 ? (clip.clipEnd - t) / clip.fadeOut : 1;
        return clip.volume * Math.max(0, Math.min(1, fadeInFactor, fadeOutFactor));
    }

    // Clip trim, crop and fades, on the timeline of the piece being mixed.
    function scheduleAudio(context, destination, clips, plan, anchor = 0) {
        const sources = [];
        for (const clip of clips) {
            const window = Plan.clipWindow(clip, plan);
            if (!window || window.volume === 0) continue;
            const source = context.createBufferSource();
            source.buffer = clip.buffer;
            if (source.playbackRate) source.playbackRate.value = window.playbackRate;
            const gain = context.createGain();
            source.connect(gain);
            gain.connect(destination);
            const points = [window.overlapStart, window.overlapEnd];
            for (const boundary of [window.clipStart + window.fadeIn, window.clipEnd - window.fadeOut]) {
                if (boundary > window.overlapStart && boundary < window.overlapEnd) points.push(boundary);
            }
            points.sort((a, b) => a - b);
            const at = t => anchor + t - plan.start;
            gain.gain.setValueAtTime(gainAt(window, points[0]), at(points[0]));
            for (const point of points.slice(1)) {
                gain.gain.linearRampToValueAtTime(gainAt(window, point), at(point));
            }
            source.start(at(window.overlapStart), window.sourceOffset, window.duration * window.playbackRate);
            sources.push(source);
        }
        return sources;
    }

    async function mixOffline({ plan, audioClips, environment = scope, sampleRate = 48000 }) {
        const frames = Math.ceil(plan.duration * sampleRate - 1e-6);
        const context = new environment.OfflineAudioContext(2, Math.max(1, frames), sampleRate);
        scheduleAudio(context, context.destination, audioClips, plan);
        return context.startRendering();
    }

    // Raw sound is heavy: a long video is mixed five minutes at a time.
    async function* mixPieces({ plan, audioClips, environment = scope, piece = 300 }) {
        for (let from = 0; from < plan.duration; from += piece) {
            const duration = Math.min(piece, plan.duration - from), start = plan.start + from;
            yield await mixOffline({ plan: { ...plan, start, duration, end: start + duration }, audioClips, environment });
        }
    }

    async function render({ plan, canvas, context, renderFrame, prepareFrame, audioClips = [], format = "mp4",
        loadMuxer, onProgress = () => {}, signal, environment = scope, videoConfig, getFrameKey = null }) {
        const withAudio = hasAudio(audioClips), mov = format === "mov";
        const library = await loadMuxer({ sound: withAudio });
        const options = { fastStart: "in-memory" }, target = new library.BufferTarget();
        const output = new library.Output({ target, format: mov ? new library.MovOutputFormat(options) : new library.Mp4OutputFormat(options) });
        const pictures = new library.EncodedVideoPacketSource("avc");
        output.addVideoTrack(pictures, { frameRate: plan.fps });
        const sound = withAudio ? new library.AudioBufferSource({ codec: "aac", bitrate: 192000 }) : null;
        if (sound) output.addAudioTrack(sound);
        let failure = null, written = Promise.resolve();
        const encoder = new environment.VideoEncoder({
            output(chunk, metadata) {
                written = written.then(() => pictures.add(library.EncodedPacket.fromEncodedChunk(chunk), metadata)).catch(error => { failure ||= error; });
            },
            error(error) { failure ||= blame(error); }
        });
        let renderedFrames = 0, finished = false;
        try {
            aborted(signal);
            try { encoder.configure(videoConfig); } catch (error) { throw blame(error); }
            await output.start();
            if (sound) {
                onProgress({ stage: "mixing-audio", percent: 0 });
                for await (const piece of mixPieces({ plan, audioClips, environment })) {
                    aborted(signal);
                    await sound.add(piece);
                }
                sound.close();
                onProgress({ stage: "encoding-video", percent: 0 });
            }
            let previousKey = null;
            for (let index = 0; index < plan.totalFrames; index++) {
                aborted(signal);
                if (failure) throw failure;
                const frameInfo = Plan.frameAt(plan, index);
                await prepareFrame?.(frameInfo.sourceTime);
                aborted(signal);
                // The caller may certify identical pixels for adjacent frames.
                // Always encode a fresh timestamp; reuse only the canvas pixels.
                // Null/undefined opt out, including the first dynamic frame.
                const key = getFrameKey?.(frameInfo.sourceTime);
                if (key == null || key !== previousKey) {
                    await renderFrame(context, canvas.width, canvas.height, frameInfo.sourceTime);
                    renderedFrames++;
                }
                previousKey = key ?? null;
                aborted(signal);
                const frame = new environment.VideoFrame(canvas, {
                    timestamp: frameInfo.timestamp, duration: frameInfo.duration
                });
                try {
                    encoder.encode(frame, { keyFrame: index === 0 || index % Math.max(plan.fps * 2, 1) === 0 });
                } catch (error) { throw failure || blame(error); }
                finally { frame.close(); }
                if (encoder.encodeQueueSize > 12) await waitForCapacity(encoder, 12, signal, () => failure);
                if (index % Math.max(1, Math.floor(plan.fps / 2)) === 0 || index === plan.totalFrames - 1) {
                    onProgress({ stage: "encoding-video", percent: (index + 1) / plan.totalFrames * 100 });
                    await wait(0);
                }
            }
            await encoder.flush().catch(error => { throw failure || blame(error); });
            await written;
            aborted(signal);
            if (failure) throw failure;
            await output.finalize();
            finished = true;
        } finally {
            if (encoder.state !== "closed") encoder.close();
            if (!finished) await output.cancel().catch(() => {});
        }
        return { blob: new Blob([target.buffer], { type: mov ? "video/quicktime" : "video/mp4" }), extension: mov ? "mov" : "mp4",
            renderedFrames, reusedFrames: plan.totalFrames - renderedFrames };
    }

    async function exportTimeline(options) {
        const { plan, onWarning = () => {}, environment = scope } = options;
        if (!Plan || !plan || !options.canvas || !options.context || typeof options.renderFrame !== "function") {
            throw new TypeError("An export plan, canvas and renderFrame callback are required.");
        }
        if (options.canvas.width !== plan.width || options.canvas.height !== plan.height) {
            throw new RangeError("Export canvas dimensions do not match the plan.");
        }
        const capability = await probe({ plan, environment });
        if (!capability.ready) throw Object.assign(new Error("No H.264 encoder for this video: " + capability.reason), { reason: capability.reason });
        // An encoder can say yes and still fail once at work (often the graphics
        // card's): the video starts again with the next one.
        for (const [at, videoConfig] of capability.videoConfigs.entries()) {
            try { return await render({ ...options, videoConfig }); }
            catch (error) {
                if (options.signal?.aborted || !error?.encoder || at === capability.videoConfigs.length - 1) throw error;
                onWarning(videoConfig.codec + " failed, trying the next encoder: " + error.message);
            }
        }
    }

    return Object.freeze({ videoConfigs, probe, gainAt, scheduleAudio, mixOffline, mixPieces, render, exportTimeline });
});
