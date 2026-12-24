// Optional actual-file browser regression audit: node tests/export-format-browser.mjs
// Requires Chrome, no npm packages. Uses an isolated TEMP browser profile.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifacts = await mkdtemp(path.join(tmpdir(), 'brat-export-format-audit-'));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
    const target = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (target !== root && !target.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    try {
        const filename = target === root ? path.join(root, 'index.html') : target;
        res.writeHead(200, { 'Content-Type': mime[path.extname(filename)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(await readFile(filename));
    } catch { res.writeHead(404).end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-networking', '--remote-debugging-port=0',
    `--user-data-dir=${path.join(artifacts, 'profile')}`, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
let ws;
let closeBrowser;
let failures = 0;
const runtimeErrors = [];

try {
    let devtoolsPort;
    for (let retry = 0; retry < 120; retry += 1) {
        try { devtoolsPort = (await readFile(path.join(artifacts, 'profile', 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; }
        catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    }
    assert.ok(devtoolsPort, 'Chrome DevTools did not start');
    const target = await (await fetch(`http://127.0.0.1:${devtoolsPort}/json/new?about:blank`, { method: 'PUT' })).json();
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.id) {
            const request = pending.get(message.id);
            if (!request) return;
            pending.delete(message.id);
            clearTimeout(request.timeout);
            message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result);
        } else if (message.method === 'Runtime.exceptionThrown') {
            runtimeErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
        }
    });
    const cdp = (method, params = {}) => new Promise((resolve, reject) => {
        const id = nextId++;
        const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 90000);
        pending.set(id, { resolve, reject, timeout });
        ws.send(JSON.stringify({ id, method, params }));
    });
    closeBrowser = () => cdp('Browser.close');
    const evaluate = async (fn, ...args) => {
        const result = await cdp('Runtime.evaluate', { expression: `(${fn.toString()})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
        return result.result.value;
    };
    const test = async (name, fn) => {
        try { console.log(`PASS ${name}: ${JSON.stringify(await fn())}`); }
        catch (error) { failures += 1; console.error(`FAIL ${name}: ${error.stack || error}`); }
    };
    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('bratAnimator.tutorial.seen.v1','true');` });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: origin });
    let ready = false;
    for (let retry = 0; retry < 100; retry += 1) {
        ready = await evaluate(() => typeof exportVideo === 'function' && typeof BratTiming !== 'undefined' && document.readyState === 'complete');
        if (ready) break;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, 'app did not load');
    await evaluate(() => window.BratStudio.show('editor'));
    await evaluate(() => {
        window.auditAssert = (condition, detail) => { if (!condition) throw new Error(detail); };
        window.auditSelect = (preset, base = 1080, quick = false) => {
            exportSizeSelect.value = String(base);
            exportSizeSelect.dispatchEvent(new Event('change', { bubbles: true }));
            if (quick) document.querySelector(`[data-preset-quick="${preset}"]`).click();
            else {
                formatPresetSelect.value = preset;
                formatPresetSelect.dispatchEvent(new Event('change', { bubbles: true }));
            }
            return { selected: formatPresetSelect.value, dimensions: getExportDimensions(), preview: { width: previewCanvas.width, height: previewCanvas.height }, label: statusFormat.textContent, shape: document.querySelector('.stage-shapes [aria-pressed="true"]')?.dataset.presetQuick };
        };
        window.auditDecode = async ({ blob, filename }) => {
            auditAssert(blob.size > 0, `empty export ${filename}`);
            if (blob.type === 'image/png') {
                const image = await createImageBitmap(blob);
                const result = { filename, type: blob.type, bytes: blob.size, width: image.width, height: image.height };
                image.close();
                return result;
            }
            const video = document.createElement('video');
            const url = URL.createObjectURL(blob);
            try {
                const loaded = new Promise((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error(`metadata timed out: ${filename}`)), 15000);
                    video.onloadedmetadata = () => { clearTimeout(timer); resolve(); };
                    video.onerror = () => { clearTimeout(timer); reject(new Error(`video decode failed ${filename}: ${video.error?.message}`)); };
                });
                video.src = url;
                await loaded;
                return { filename, type: blob.type, bytes: blob.size, width: video.videoWidth, height: video.videoHeight };
            } finally { video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url); }
        };
        window.auditExport = async kind => {
            const captured = new Promise((resolve, reject) => {
                window.auditDownloadTimeout = setTimeout(() => reject(new Error(`${kind} did not export: ${exportStatus.textContent}`)), 60000);
                downloadBlob = (blob, filename) => { clearTimeout(window.auditDownloadTimeout); resolve({ blob, filename }); };
            });
            const operation = kind === 'png' ? exportCurrentFramePng() : kind === 'preview' ? exportPreviewClip() : exportVideo();
            await operation;
            const actualDownload = await captured;
            window.auditLastExportBlob = actualDownload.blob;
            const result = await auditDecode(actualDownload);
            auditAssert(!state.exportInProgress, 'export flag not reset');
            return result;
        };
        stopPlayback();
        state.audioBuffer = null;
        state.audioAnalysis = null;
        state.background.kind = 'none';
        state.backgroundElement = null;
        state.backgroundExportSafe = true;
        includeAudioInExportCheckbox.checked = false;
        useAudioTimingCheckbox.checked = false;
        startFromZeroCheckbox.checked = false;
        state.animationMode = 'line';
        animationModeSelect.value = 'line';
        state.style.lyricsMode = 'brat';
        state.style.safeZones = false;
        exportFpsSelect.value = '24';
        lyricsInput.value = '[00:00.00] Ciao\n[00:00.10]';
        rebuildTimelineFromCurrentInputs();
        state.pausedElapsedSec = 0.05;
    });
    for (const [preset, base, width, height] of [
        ['vertical', 1080, 1080, 1920], ['story', 1080, 1080, 1920],
        ['landscape', 1080, 1920, 1080], ['square', 1080, 1080, 1080],
        ['vertical', 720, 720, 1280], ['landscape', 720, 1280, 720], ['square', 720, 720, 720]
    ]) {
        await test(`${preset} ${base} PNG has actual selected dimensions`, () => evaluate(async (preset, base, width, height) => {
            const selected = auditSelect(preset, base);
            const output = await auditExport('png');
            auditAssert(output.width === width && output.height === height, JSON.stringify({ selected, output, expected: [width, height] }));
            return { selected, output };
        }, preset, base, width, height));
        if (base === 1080) {
            await test(`${preset} ${base} encoded video has actual selected dimensions`, () => evaluate(async (preset, base, width, height) => {
                const selected = auditSelect(preset, base);
                const output = await auditExport('video');
                auditAssert(output.width === width && output.height === height, JSON.stringify({ selected, output, expected: [width, height] }));
                return { selected, output };
            }, preset, base, width, height));
        }
    }
    await test('changing only base size immediately resizes preview and exports', () => evaluate(async () => {
        auditSelect('vertical', 1080);
        exportSizeSelect.value = '720';
        exportSizeSelect.dispatchEvent(new Event('change', { bubbles: true }));
        const output = await auditExport('png');
        auditAssert(output.width === 720 && output.height === 1280, JSON.stringify(output));
        auditAssert(previewCanvas.width === 720 && previewCanvas.height === 1280, JSON.stringify({ preview: [previewCanvas.width, previewCanvas.height], output }));
        return { preview: [previewCanvas.width, previewCanvas.height], output };
    }));
    for (const [preset, width, height] of [['square', 720, 720], ['vertical', 720, 1280], ['landscape', 1280, 720]]) {
        await test(`${preset} quick preset affects real PNG export`, () => evaluate(async (preset, width, height) => {
            const selected = auditSelect(preset, 720, true);
            const output = await auditExport('png');
            auditAssert(output.width === width && output.height === height, JSON.stringify({ selected, output }));
            return { selected, output };
        }, preset, width, height));
    }
    await test('quick preset immediately refreshes the visible format label', () => evaluate(() => {
        auditSelect('square', 1080);
        const selected = auditSelect('vertical', 1080, true);
        auditAssert(selected.label === `${selected.dimensions.width}×${selected.dimensions.height}`, JSON.stringify(selected));
        return selected;
    }));
    await test('vertical 5-second preview is an MP4 and has actual selected dimensions', () => evaluate(async () => {
        auditSelect('vertical', 720);
        const output = await auditExport('preview');
        auditAssert(output.type === 'video/mp4' && output.filename.endsWith('.mp4') && output.width === 720 && output.height === 1280, JSON.stringify(output));
        return output;
    }));
    await test('cover PNG is always 3000 by 3000', () => evaluate(async () => {
        auditSelect('cover', 720);
        const output = await auditExport('png');
        auditAssert(output.width === 3000 && output.height === 3000, JSON.stringify(output));
        return output;
    }));
    await test('phase 13 exports a real audio track alongside composited frames', () => evaluate(async () => {
        auditSelect('square', 720);
        lyricsInput.value = '[00:00.00] exported audio\n[00:00.20] synchronized video';
        rebuildTimelineFromCurrentInputs();
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const buffer = ctx.createBuffer(2, 48000, 48000);
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            for (let index = 0; index < data.length; index++) {
                data[index] = Math.sin(index * 2 * Math.PI * 440 / 48000) * 0.1;
            }
        }
        await ctx.close();
        state.audioBuffer = buffer;
        includeAudioInExportCheckbox.checked = true;
        const results = [];
        try {
            // What a site such as TikTok wants: index first, one piece, H.264 with its description, AAC sound.
            for (const [format, type, brand] of [['mp4', 'video/mp4', 'isom'], ['mov', 'video/quicktime', 'qt  ']]) {
                exportContainerSelect.value = format;
                const output = await auditExport('video');
                auditAssert(output.width === 720 && output.height === 720, 'unexpected output dimensions');
                auditAssert(output.type === type && output.filename.endsWith('.' + format), JSON.stringify(output));
                const content = new TextDecoder('latin1').decode(await auditLastExportBlob.arrayBuffer());
                const at = name => content.indexOf(name), size = name => [0, 1, 2, 3].reduce((sum, i) => sum * 256 + content.charCodeAt(at(name) - 4 + i), 0);
                auditAssert(content.slice(8, 12) === brand, 'wrong brand ' + content.slice(8, 12));
                auditAssert(at('moov') > 0 && at('moov') < at('mdat') && at('moof') < 0, 'the index is not at the front in one piece');
                auditAssert(at('avc1') > 0 && size('avcC') > 20, 'H.264 description missing');
                auditAssert(at('mp4a') > 0 && at('esds') > 0, 'AAC sound missing');
                results.push(output);
            }
            return results;
        } finally {
            exportContainerSelect.value = 'mp4';
            state.audioBuffer = null;
            includeAudioInExportCheckbox.checked = false;
        }
    }));
    await test('phase 15 composites two independent MP4s plus PNG overlay without LRC', () => evaluate(async () => {
        auditSelect('square', 720);
        includeAudioInExportCheckbox.checked = false;
        state.audioBuffer = null;
        lyricsInput.value = '[00:00.00] source video\n[00:00.15] end';
        rebuildTimelineFromCurrentInputs();
        await auditExport('video');
        const source = new File([auditLastExportBlob], 'video-source.mp4', { type: 'video/mp4' });
        const imported = await BratMultitrackHost.importMedia(source, 'main-video');
        auditAssert(imported.kind === 'video', 'video file was not accepted');
        // Encode a second, independently seekable blue video layer with the same engine.
        const blueCanvas = document.createElement('canvas');
        blueCanvas.width = blueCanvas.height = 96;
        const blueCtx = blueCanvas.getContext('2d');
        const bluePlan = BratExportPlan.create({ width: 96, height: 96, fps: 12, start: 0, end: .5 });
        const blueVideo = await BratExportEngine.exportTimeline({
            plan: bluePlan, canvas: blueCanvas, context: blueCtx,
            audioClips: [], loadMuxer: BratExport.loadMuxer,
            renderFrame(context) { context.fillStyle = '#00bbff'; context.fillRect(0, 0, 96, 96); }
        });
        auditAssert(blueVideo.extension === 'mp4', 'secondary video must use MP4 in this browser');
        await BratMultitrackHost.importMedia(new File([blueVideo.blob], 'second-layer.mp4', { type: 'video/mp4' }), 'main-overlay');
        const blueId = BratMultitrackHost.snapshot().selectedClipId;
        BratMultitrackHost.apply('set-clip', { clipId: blueId,
            transform: { x: .25, y: .25, width: .3, height: .3, fit: 'cover' } });

        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = 64; overlayCanvas.height = 64;
        const overlayCtx = overlayCanvas.getContext('2d');
        overlayCtx.fillStyle = '#fa1241';
        overlayCtx.fillRect(0, 0, 64, 64);
        const png = await new Promise(resolve => overlayCanvas.toBlob(resolve, 'image/png'));
        const sticker = await BratMultitrackHost.importMedia(new File([png], 'sticker.png', { type: 'image/png' }), 'main-overlay');
        auditAssert(sticker.kind === 'image', 'image overlay was not accepted');
        const stickerId = BratMultitrackHost.snapshot().selectedClipId;
        BratMultitrackHost.apply('set-clip', { clipId: stickerId,
            transform: { x: 0.5, y: 0.5, width: .4, height: .4, fit: 'contain' }, opacity: 1 });
        lyricsInput.value = '';
        rebuildTimelineFromCurrentInputs();
        await BratMultitrackHost.composer().prepare(BratMultitrackHost.snapshot(), .1);
        renderPreviewAt(.1);
        const ctx = previewCanvas.getContext('2d');
        const center = [...ctx.getImageData(previewCanvas.width / 2, previewCanvas.height / 2, 1, 1).data];
        auditAssert(center[0] > 225 && center[1] < 80 && center[2] < 110, 'PNG overlay missing from video composite: ' + center);
        const blue = [...ctx.getImageData(180, 180, 1, 1).data];
        auditAssert(blue[0] < 70 && blue[1] > 140 && blue[2] > 180, 'second video layer not composited: ' + blue);

        const snapshot = await auditExport('png');
        auditAssert(snapshot.width === 720 && snapshot.height === 720, 'wrong PNG output');
        const movie = await auditExport('video');
        auditAssert(movie.width === 720 && movie.height === 720, 'wrong video output');
        const trackGraph = BratMultitrackHost.snapshot();
        auditAssert(trackGraph.tracks[0].clips.length === 1 && trackGraph.tracks[1].clips.length === 2,
            'visual clips not retained');
        BratMultitrackHost.replace(BratTracks.empty());
        lyricsInput.value = '[00:00.00] restored';
        rebuildTimelineFromCurrentInputs();
        return { video: movie.type, center, blue, clips: trackGraph.tracks[1].clips.length };
    }));
    await test('phase 16 exports sound from a video clip plus an independent audio track', () => evaluate(async () => {
        auditSelect('square', 720);
        state.audioBuffer = null;
        includeAudioInExportCheckbox.checked = false;
        BratMultitrackHost.replace(BratTracks.empty());
        lyricsInput.value = '';
        rebuildTimelineFromCurrentInputs();

        const context = new (window.AudioContext || window.webkitAudioContext)();
        const sampleRate = 48000, frames = sampleRate;
        const embedded = context.createBuffer(2, frames, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const samples = embedded.getChannelData(channel);
            for (let index = 0; index < frames; index++) {
                samples[index] = Math.sin(index * 2 * Math.PI * 440 / sampleRate) * 0.16;
            }
        }
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        const videoWithSound = await BratExportEngine.exportTimeline({
            plan: BratExportPlan.create({ width: 96, height: 96, fps: 12, start: 0, end: 1 }),
            canvas, context: canvas.getContext('2d'),
            audioClips: [{ buffer: embedded, start: 0, duration: 1, volume: 1 }],
            loadMuxer: BratExport.loadMuxer,
            renderFrame(ctx) { ctx.fillStyle = '#4275ef'; ctx.fillRect(0, 0, 96, 96); }
        });
        await context.close();

        await BratMultitrackHost.importMedia(new File([videoWithSound.blob], 'dialogue.' +
            videoWithSound.extension, { type: videoWithSound.blob.type }), 'main-video');
        const videoClipId = BratMultitrackHost.snapshot().selectedClipId;
        BratMultitrackHost.apply('set-clip', { clipId: videoClipId, volume: .65, fadeIn: .05, fadeOut: .1 });

        const bytes = new ArrayBuffer(44 + frames * 2), view = new DataView(bytes);
        function write(offset, value) { for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index)); }
        write(0, 'RIFF'); view.setUint32(4, bytes.byteLength - 8, true);
        write(8, 'WAVE'); write(12, 'fmt '); view.setUint32(16, 16, true);
        view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        write(36, 'data'); view.setUint32(40, frames * 2, true);
        for (let index = 0; index < frames; index++) {
            view.setInt16(44 + index * 2, Math.sin(index * 2 * Math.PI * 880 / sampleRate) * 6000, true);
        }
        await BratMultitrackHost.importMedia(new File([bytes], 'sfx.wav', { type: 'audio/wav' }), 'main-audio');
        const audioClipId = BratMultitrackHost.snapshot().selectedClipId;
        BratMultitrackHost.apply('set-track', { trackId: 'main-audio', volume: .6 });
        BratMultitrackHost.apply('set-clip', { clipId: audioClipId, volume: .4, fadeIn: .06, fadeOut: .08 });

        const preflight = await BratMultitrackHost.mixer().prepare(BratMultitrackHost.snapshot());
        auditAssert(preflight.clips.length === 2,
            'expected embedded video audio + SFX; found ' + preflight.clips.length + '; warnings: ' + preflight.warnings.join('; '));
        const preview = await BratMultitrackHost.mixer().play(BratMultitrackHost.snapshot(), () => 0);
        auditAssert(preview.clips.length === 2, 'preview mixer did not schedule both sound sources');
        BratMultitrackHost.mixer().stop();
        const movie = await auditExport('video');
        const encoded = new TextDecoder('latin1').decode(await auditLastExportBlob.arrayBuffer());
        auditAssert(encoded.includes('A_OPUS') || encoded.includes('A_AAC') || encoded.includes('soun'),
            'exported movie lacks an audio track');
        const graph = BratMultitrackHost.snapshot();
        auditAssert(graph.tracks[0].clips.length === 1 && graph.tracks[3].clips.length === 1,
            'two audio-bearing clips were not persisted');

        BratMultitrackHost.apply('set-track', { trackId: 'main-video', muted: true });
        const muted = await BratMultitrackHost.mixer().prepare(BratMultitrackHost.snapshot());
        auditAssert(muted.clips.length === 1, 'muted video track still contributes audio');
        BratMultitrackHost.replace(BratTracks.empty());
        lyricsInput.value = '[00:00.00] restored';
        rebuildTimelineFromCurrentInputs();
        return { container: movie.type, sourceVideo: videoWithSound.extension, soundtracks: preflight.clips.length };
    }));

    await test('no uncaught JavaScript errors', async () => { assert.deepEqual(runtimeErrors, []); return runtimeErrors; });
} catch (error) {
    failures += 1;
    console.error(error.stack || error);
} finally {
    await closeBrowser?.().catch(() => {});
    ws?.close();
    browser.kill();
    server.close();
    console.log(`Browser artifacts: ${artifacts}`);
}
process.exitCode = failures ? 1 : 0;
