/* Draws the pictures and short loops of the type gallery (assets/types) with
 * the real editor: a made-up song, made-up lines, one film per type.
 * usage: node scripts/render_type_previews.mjs [id,id…]
 * Needs Playwright with Chromium, and ffmpeg. */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), target = path.join(root, "assets/types");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const WIDTH = 288, HEIGHT = 360, SCALE = 2, FPS = 20, SECONDS = 4, BLEND = 10, START = 2.7, STILL = 1.6, STILLS = { beach: 1.2 };

// The frames arrive as JPEG, with their own range and matrix. Said here once and for all, or the
// blacks turn grey: the overlay below would otherwise convert the tail and not the body.
const COLOURS = "setparams=range=pc:colorspace=smpte170m,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709";
const LABELS = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];

/* Eight seconds of drums, bass and a soft chord: enough for the scenes to hear. */
function song() {
    const rate = 22050, length = rate * 16, beat = 60 / 112, samples = new Int16Array(length);
    let seed = 7;
    const noise = () => ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < length; i++) {
        const t = i / rate, k = t % beat, s = (t + beat) % (beat * 2), h = t % (beat / 2), root_ = [55, 43.65, 65.41, 49][Math.floor(t / (beat * 4)) % 4];
        let v = 0.55 * Math.sin(2 * Math.PI * (48 * k + 9 * (1 - Math.exp(-k * 28)))) * Math.exp(-k * 9);
        v += 0.24 * noise() * Math.exp(-s * 16) + 0.10 * noise() * Math.exp(-h * 60) + 0.16 * Math.sin(2 * Math.PI * root_ * t) * (1 - Math.exp(-k * 12));
        for (const n of [4, 5, 6]) v += 0.045 * Math.sin(2 * Math.PI * root_ * n * t) * (0.7 + 0.3 * Math.sin(t * 2.2 + n));
        samples[i] = Math.max(-1, Math.min(1, v)) * 30000;
    }
    const head = Buffer.alloc(44);
    head.write("RIFF", 0); head.writeUInt32LE(36 + length * 2, 4); head.write("WAVEfmt ", 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
    head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write("data", 36); head.writeUInt32LE(length * 2, 40);
    return Buffer.concat([head, Buffer.from(samples.buffer)]);
}
const LYRICS = "[00:00.40]stanotte resto qui con te\n[00:02.60]le luci si accendono piano\n[00:04.90]balliamo ancora\n[00:06.60]fino a domani\n[00:08.60]la città ci guarda\n[00:10.80]da lontano";

const kinds = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer((request, response) => {
    const file = path.join(root, decodeURIComponent(request.url.split("?")[0]).replace(/\/$/, "/index.html"));
    fs.readFile(file, (error, data) => { if (error) { response.statusCode = 404; return response.end(); } response.setHeader("content-type", kinds[path.extname(file)] || "application/octet-stream"); response.end(data); });
});
const encode = (args, frames) => new Promise((resolve, reject) => {
    const job = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] });
    job.on("exit", code => code ? reject(new Error("ffmpeg " + code)) : resolve());
    for (const frame of frames) job.stdin.write(frame);
    job.stdin.end();
});

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
fs.mkdirSync(target, { recursive: true });
const wav = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "brat-types-")), "song.wav");
fs.writeFileSync(wav, song());
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1366, height: 800 }, locale: "it-IT", serviceWorkers: "block" })).newPage();
page.on("pageerror", error => console.log("page error:", error.message));
await page.addInitScript(() => { try { localStorage.setItem("bratAnimator.tutorial.seen.v1", "true"); } catch {} });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.BratStudio?.show && window.BratEditorNav && window.BratVideoTypes);
await page.evaluate(() => BratStudio.show("editor"));
await page.setInputFiles("#audioFileInput", wav);
await page.waitForTimeout(2500);
await page.evaluate(lyrics => { lyricsInput.value = lyrics; lyricsInput.dispatchEvent(new Event("input", { bubbles: true })); }, LYRICS);
await page.waitForTimeout(1200);

const ids = process.argv[2]?.split(",") || await page.evaluate(() => BratVideoTypes.TYPES.map(type => type.id));
for (const id of ids) {
    const began = Date.now(), frames = [], total = FPS * SECONDS + BLEND;
    await page.evaluate(async id => { applyVideoType(id, { format: true }); await prepareDisplayMode(); await new Promise(resolve => setTimeout(resolve, 600)); await document.fonts.ready; }, id);
    for (let from = 0; from < total; from += 6) {
        const part = await page.evaluate(({ from, count, WIDTH, HEIGHT, SCALE, FPS, START }) => {
            const large = window.__large ??= document.createElement("canvas"), small = window.__small ??= document.createElement("canvas");
            large.width = WIDTH * SCALE; large.height = HEIGHT * SCALE; small.width = WIDTH; small.height = HEIGHT;
            const pen = large.getContext("2d"), thin = small.getContext("2d"), out = [];
            thin.imageSmoothingQuality = "high";
            for (let i = from; i < from + count; i++) {
                pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, large.width, large.height);
                drawScene(pen, large.width, large.height, START + i / FPS, {});
                thin.drawImage(large, 0, 0, WIDTH, HEIGHT); out.push(small.toDataURL("image/jpeg", 0.95).split(",")[1]);
            }
            return out;
        }, { from, count: Math.min(6, total - from), WIDTH, HEIGHT, SCALE, FPS, START });
        frames.push(...part.map(text => Buffer.from(text, "base64")));
    }
    const input = ["-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-"], long = SECONDS, blend = BLEND / FPS;
    // The tail melts into the beginning, so the loop has no seam.
    await encode([...input, "-filter_complex", `[0]${COLOURS},split[a][b];[a]trim=0:${long},setpts=PTS-STARTPTS[body];[b]trim=${long}:${long + blend},setpts=PTS-STARTPTS,format=yuva420p,fade=t=out:st=0:d=${blend}:alpha=1[tail];[body][tail]overlay=eof_action=pass,format=yuv420p[v]`,
        "-map", "[v]", "-c:v", "libx264", ...LABELS, "-preset", "veryslow", "-crf", "27", "-movflags", "+faststart", "-an", path.join(target, id + ".mp4")], frames);
    await encode([...input, "-frames:v", "1", "-c:v", "libwebp", "-quality", "82", path.join(target, id + ".webp")], [frames[Math.round((STILLS[id] ?? STILL) * FPS)]]);
    console.log(id, Math.round((Date.now() - began) / 1000) + " s", Math.round(fs.statSync(path.join(target, id + ".mp4")).size / 1024) + " KB");
}
await browser.close(); server.close(); fs.rmSync(path.dirname(wav), { recursive: true });
