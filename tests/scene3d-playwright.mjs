// Scene 3D reattive: ogni scena disegna, si muove, sente la musica ed è ripetibile.
//   CHROME_PATH=/usr/bin/chromium node tests/scene3d-playwright.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.json': 'application/json' };
const only = process.argv.slice(2); // names of scenes: check just those
const server = createServer(async (request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/') return void response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>scene3d</title>');
    const target = path.resolve(root, '.' + pathname);
    if (!target.startsWith(root + path.sep)) return void response.writeHead(403).end();
    try { const body = await readFile(target); response.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
let failures = 0;
const check = async (name, fn) => {
    try { await fn(); console.log('PASS ' + name); }
    catch (error) { failures += 1; console.error('FAIL ' + name + ': ' + (error.stack || error)); }
};
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/');
    for (const file of ['reactive', 'scene3d', 'scene3d-scenes', 'scene3d-moods', 'scene3d-stages']) await page.addScriptTag({ url: base + '/assets/js/' + file + '.js' });
    const supported = await page.evaluate(async () => {
        for (const font of BratScene3D.FONT_FILES) {
            const face = new FontFace(font.family, 'url(' + font.url + ')', font.descriptors);
            document.fonts.add(await face.load());
        }
        const say = (texts, start, step) => {
            const timedWords = texts.map((text, i) => ({ text, start: start + i * step, end: start + (i + 1) * step - 0.02 }));
            return { text: texts.join(' '), timedWords, displayStart: start, vocalEnd: timedWords.at(-1).end, displayEnd: timedWords.at(-1).end };
        };
        window.songs = {
            plain: [say(['brat', 'summer'], 1, 0.6), say(['забудь', '夏天', '🔥🔥', "straordinariamente"], 3, 0.6), say('a b c d e f g h i j k l'.split(' '), 6, 0.07)],
            none: []
        };
        window.renderer = BratScene3D.createRenderer({ document });
        if (!window.renderer) return false;
        const copy = document.createElement('canvas');
        const pen = copy.getContext('2d', { willReadFrequently: true });
        window.shot = ({ scene, time, loud = true, size = [240, 240], song = 'plain', transparent = false, style = {} }) => {
            const options = BratScene3D.normalize({ scene3dScene: scene, bgColor: '#8ACE00', textColor: '#ffffff', backgroundFill: { color2: '#111111' }, ...style });
            const amp = loud ? 1 : 0;
            const signal = { bass: 0.8 * amp, mid: 0.6 * amp, high: 0.5 * amp, level: 0.7 * amp, hit: 0.7 * amp, word: 0, flow: time * 1.2,
                bands: Float32Array.from({ length: 24 }, (_, i) => amp * (0.4 + 0.4 * Math.sin(i))) };
            const drawn = window.renderer.render({ width: size[0], height: size[1], time, cues: BratScene3D.buildCues(songs[song], options.words), signal, options, transparent });
            copy.width = size[0]; copy.height = size[1];
            pen.clearRect(0, 0, ...size);
            pen.drawImage(drawn, 0, 0);
            return pen.getImageData(0, 0, ...size).data;
        };
        window.difference = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]); return sum / a.length; };
        return true;
    });
    assert.ok(supported, 'WebGL2 is required to run this suite');
    const scenes = (await page.evaluate(() => [...BratScene3D.SCENES])).filter(scene => !only.length || only.includes(scene));
    assert.ok(only.length || scenes.length === 24, scenes.length + ' scenes');
    for (const scene of scenes) {
        await check(scene + ' loads', async () => assert.equal(await page.evaluate(scene => renderer.prepare(scene), scene), true));
        for (const size of [[240, 240], [180, 320], [320, 180]]) {
            await check(scene + ' ' + size.join('x') + ' draws, moves, hears the music and repeats exactly', async () => {
                const m = await page.evaluate(({ scene, size }) => {
                    const a = shot({ scene, size, time: 1.3 });
                    let min = 255, max = 0;
                    for (let i = 0; i < a.length; i += 4) { min = Math.min(min, a[i + 1]); max = Math.max(max, a[i + 1]); }
                    const later = shot({ scene, size, time: 1.45 });
                    const silent = shot({ scene, size, time: 1.3, loud: false });
                    const again = shot({ scene, size, time: 1.3 });
                    const words = shot({ scene, size, time: 1.3, song: 'none' });
                    return { range: max - min, moves: difference(a, later), hears: difference(a, silent), repeats: difference(a, again), words: difference(a, words) };
                }, { scene, size });
                assert.ok(m.range > 60, 'flat picture ' + JSON.stringify(m));
                assert.ok(m.moves > 1, 'no movement ' + JSON.stringify(m));
                assert.ok(m.hears > 1, 'no reaction to music ' + JSON.stringify(m));
                assert.ok(m.words > 1, 'words missing ' + JSON.stringify(m));
                assert.equal(m.repeats, 0, 'same time must give the same frame');
            });
        }
        await check(scene + ' copes with Cyrillic, Chinese, emoji, long words and rap', async () => {
            const visible = await page.evaluate(scene => [3.3, 3.95, 4.5, 5.15, 6.5].map(time =>
                difference(shot({ scene, time }), shot({ scene, time, song: 'none' }))), scene);
            for (const value of visible) assert.ok(value > 0.5, 'words missing: ' + visible.join(', '));
        });
        await check(scene + ' keeps moving before the first word and after the last', async () => {
            const idle = await page.evaluate(scene => [0.1, 9].map(time => difference(shot({ scene, time }), shot({ scene, time: time + 0.4 }))), scene);
            for (const value of idle) assert.ok(value > 0.3, 'still: ' + idle.join(', '));
        });
        await check(scene + ' leaves the background transparent for text-only exports', async () => {
            const alpha = await page.evaluate(scene => { const p = shot({ scene, time: scene === 'beach' ? 2.2 : 1.3, transparent: true, loud: false });     // the beach is written letter by letter: wait for the first line
                let clear = 0, solid = 0; for (let i = 3; i < p.length; i += 4) { if (p[i] < 8) clear++; if (p[i] > 200) solid++; } return { clear, solid, total: p.length / 4 }; }, scene);
            assert.ok(alpha.clear > alpha.total * 0.2, 'nothing transparent ' + JSON.stringify(alpha));
            assert.ok(alpha.solid > alpha.total * 0.005, 'nothing drawn ' + JSON.stringify(alpha));
        });
    }
    if (scenes.includes('beach')) await check('beach: the wave takes the writing away and leaves smooth sand', async () => {
        const ink = await page.evaluate(() => {
            const words = ['scritto', 'sulla', 'sabbia'].map((text, i) => ({ text, start: 0.3 + i * 0.4, end: 0.65 + i * 0.4 }));
            const cues = BratScene3D.buildCues([{ text: 'scritto sulla sabbia', displayStart: 0.3, vocalEnd: 1.45, displayEnd: 1.45, timedWords: words }], 'line');
            const signal = { bass: 0, mid: 0, high: 0, level: 0, hit: 0, word: 0, flow: 1, bands: new Float32Array(24) }, options = BratScene3D.normalize({ scene3dScene: 'beach' });
            const copy = document.createElement('canvas'); copy.width = copy.height = 240; const pen = copy.getContext('2d', { willReadFrequently: true });
            return [1.45, 2.0, 5].map(time => { pen.clearRect(0, 0, 240, 240); pen.drawImage(renderer.render({ width: 240, height: 240, time, cues, signal, options, transparent: true }), 0, 0);
                const p = pen.getImageData(0, 0, 240, 240).data; let n = 0; for (let i = 3; i < p.length; i += 4) if (p[i] > 128) n++; return n; });
        });
        assert.ok(ink[0] > 600, 'the phrase must be whole when it ends: ' + ink);
        assert.ok(ink[1] > 200, 'the last word needs time to be read: ' + ink);
        assert.equal(ink[2], 0, 'nothing may be left after the wave: ' + ink);
    });
    if (scenes.includes('beach')) await check('beach: a fast song is written down in peace, and never leaves the picture', async () => {
        const seen = await page.evaluate(() => {
            const lines = Array.from({ length: 12 }, (_, i) => ['no te hagas yo también soy así', 'corro più veloce della strada', 'e non mi fermo mai stanotte'][i % 3].split(' '));
            const cues = BratScene3D.buildCues(lines.map((texts, k) => { const start = 0.5 + k * 1.8, each = 1.8 / texts.length, timedWords = texts.map((text, i) => ({ text, start: start + i * each, end: start + (i + 1) * each - 0.01 })); return { text: texts.join(' '), timedWords, displayStart: start, vocalEnd: start + 1.79, displayEnd: start + 1.79 }; }), 'line');
            const signal = { bass: 0, mid: 0, high: 0, level: 0, hit: 0, word: 0, flow: 1, bands: new Float32Array(24) }, options = BratScene3D.normalize({ scene3dScene: 'beach' });
            const copy = document.createElement('canvas'), pen = copy.getContext('2d', { willReadFrequently: true });
            const look = (time, w, h) => { copy.width = w; copy.height = h; pen.drawImage(renderer.render({ width: w, height: h, time, cues, signal, options, transparent: true }), 0, 0);
                const p = pen.getImageData(0, 0, w, h).data; let ink = 0, edge = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 128) { ink++; if (x < 2 || x > w - 3) edge++; } return { ink, edge }; };
            const out = { edges: [], amounts: [] };
            for (const [w, h] of [[240, 180], [135, 240], [320, 180], [180, 180]]) for (let t = 1; t < 13; t += 0.9) if ((t - 0.5) % 5.4 > 1.4 || t < 5) out.edges.push([w + 'x' + h, t.toFixed(1), look(t, w, h).edge]);
            for (let t = 0.6; t < 12; t += 0.3) out.amounts.push(look(t, 240, 180).ink);
            return out;
        });
        // (While the view goes over to the next page, the old one does leave the picture.)
        assert.deepEqual(seen.edges.filter(([, , edge]) => edge > 0), [], 'words cut by the edge');
        // Every time the writing starts again from little, a wave has passed: six lines of 1.8 s are two pages, not six.
        // (One wave can take two pictures in a row to wash everything away: it counts once.)
        let fresh = 0; seen.amounts.forEach((ink, i, all) => { const falls = k => k > 0 && all[k] < all[k - 1]; if (falls(i) && !falls(i - 1) && Math.min(ink, all[i + 1] ?? ink) < all[i - 1] * 0.6) fresh++; });
        assert.ok(fresh <= 2, fresh + ' changes of page in eleven seconds: ' + seen.amounts);
    });
    const loaded = scenes.find(scene => ['campfire', 'pond', 'vinyl', 'silk', 'cellar', 'drive', 'beach', 'glass'].includes(scene));
    if (loaded) await check('words stay upright in a drawn scene after ' + loaded + ' has only been loaded', async () => {
        const wrong = await page.evaluate(async loaded => {
            const picture = async before => { const own = BratScene3D.createRenderer({ document }); if (before) await own.prepare(before); await own.prepare('ferro');
                const drawn = own.render({ width: 240, height: 240, time: 1.5, cues: BratScene3D.buildCues(songs.plain, 'word'), signal: { bass: 0, mid: 0, high: 0, level: 0, hit: 0, word: 0, flow: 1, bands: new Float32Array(24) }, options: BratScene3D.normalize({ scene3dScene: 'ferro', textColor: '#ffffff' }) });
                const copy = document.createElement('canvas'); copy.width = copy.height = 240; const pen = copy.getContext('2d'); pen.drawImage(drawn, 0, 0); const data = pen.getImageData(0, 0, 240, 240).data; own.dispose(); return data; };
            return difference(await picture(null), await picture(loaded));
        }, loaded);
        assert.equal(wrong, 0, 'the picture changes by ' + wrong);
    });
    await check('sizes can alternate without mixing up pictures', async () => {
        const same = await page.evaluate(() => { const a = shot({ scene: 'chrome', time: 1.3 }); for (const size of [[100, 100], [300, 200], [64, 64], [200, 300]]) shot({ scene: 'city', time: 2, size }); return difference(a, shot({ scene: 'chrome', time: 1.3 })); });
        assert.equal(same, 0);
    });
    await check('a lost graphics context gives null and recovers', async () => {
        const states = await page.evaluate(async () => {
            const wait = name => new Promise(resolve => renderer.canvas.addEventListener(name, () => setTimeout(resolve, 0), { once: true }));
            const render = () => renderer.render({ width: 64, height: 64, time: 1.3, cues: [], signal: { bass: 0, mid: 0, high: 0, level: 0, hit: 0, word: 0, flow: 1, bands: new Float32Array(24) }, options: BratScene3D.normalize({}) });
            const extension = renderer.canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
            const gone = wait('webglcontextlost'); extension.loseContext(); await gone;
            const during = render();
            const back = wait('webglcontextrestored'); extension.restoreContext(); await back;
            return [during === null, render() !== null];
        });
        assert.deepEqual(states, [true, true]);
    });
    await check('no page errors', async () => assert.deepEqual(errors, []));
} finally {
    await browser.close();
    server.close();
}
console.log(failures ? failures + ' FAILED' : 'ALL PASSED');
process.exitCode = failures ? 1 : 0;
