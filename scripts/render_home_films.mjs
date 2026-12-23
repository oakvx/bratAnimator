/* Draws the large films at the top of the home page (assets/home) with the real
 * editor: two lines written for each type, over the first half of its sample
 * tune, so film and tune stay together when the visitor presses Listen.
 * usage: node scripts/render_home_films.mjs [id,id…] [wide|tall] [--stills]
 * Slow without a graphics card: run one process for each type.
 * Needs Playwright with Chromium, and ffmpeg. */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), target = path.join(root, "assets/home");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const FPS = 24, BLEND = 10, SHAPES = { wide: [1280, 720], tall: [720, 810] };
// The words, the moment of the still picture (in lines) and how hard to compress.
const FILMS = {
    campfire: { lines: ["stanotte resto qui con te", "le luci si accendono piano"], still: 0.72, crf: 27 },
    stretch: { lines: ["non dormo mai di lunedì", "la mia città non chiude mai"], still: 0.62, crf: 25 },
    beach: { lines: ["scrivilo sulla sabbia", "il mare lo sa già"], still: 0.8, crf: 30 },
    cellar: { lines: ["alza il volume e salta", "non torno a casa stasera"], still: 0.8, crf: 28 },
    pond: { lines: ["le parole cadono", "piano nell'acqua chiara"], still: 0.72, crf: 29 },
    drive: { lines: ["andiamo via da qui", "finché c'è strada"], still: 0.3, crf: 30 },
    brat: { lines: ["non ho sonno", "metti un'altra canzone"], still: 1.9, crf: 24 }
};
const kinds = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer((request, response) => {
    const file = path.join(root, decodeURIComponent(request.url.split("?")[0]).replace(/\/$/, "/index.html"));
    fs.readFile(file, (error, data) => { if (error) { response.statusCode = 404; return response.end(); } response.setHeader("content-type", kinds[path.extname(file)] || "application/octet-stream"); response.end(data); });
});
// The frames arrive as JPEG, with their own range and matrix. Said here once and for all, or the
// blacks turn grey: the overlay below would otherwise convert the tail and not the body.
const COLOURS = "setparams=range=pc:colorspace=smpte170m,scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709";
const LABELS = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
function encoder(args) {
    const job = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] });
    const ended = new Promise((resolve, reject) => job.on("exit", code => code ? reject(new Error("ffmpeg " + code)) : resolve()));
    return { write: frame => new Promise(resolve => job.stdin.write(frame, resolve)), end: () => { job.stdin.end(); return ended; } };
}

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
fs.mkdirSync(target, { recursive: true });
const ids = process.argv[2]?.split(",") || Object.keys(FILMS), shapes = process.argv[3]?.replace(/^--.*/, "").match(/\w+/g) || Object.keys(SHAPES);
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1366, height: 800 }, locale: "it-IT", serviceWorkers: "block" })).newPage();
page.on("pageerror", error => console.log("page error:", error.message));
await page.addInitScript(() => { try { localStorage.setItem("bratAnimator.tutorial.seen.v1", "true"); } catch {} });
await page.goto(`http://127.0.0.1:${server.address().port}/?lang=it`);
await page.waitForFunction(() => window.BratStudio?.show && window.BratEditorNav && window.BratVideoTypes);
await page.evaluate(() => { BratStudio.show("editor"); state.exportInProgress = true; });

for (const id of ids) {
    const film = FILMS[id];
    // Two bars for each line. The film is the second time round, when the first line follows the second.
    const line = await page.evaluate(async ({ id, lines }) => {
        lyricsInput.value = [...lines, ...lines, ...lines].join("\n");
        lyricsInput.dispatchEvent(new Event("input", { bubbles: true }));
        applyVideoType(id, { format: true });
        await prepareDisplayMode();
        const tune = BratDemoSong.tuneOf(id);
        demoPlayer.prepare(tune);
        while (!demoTracks.has(tune)) await new Promise(resolve => setTimeout(resolve, 50));
        await new Promise(resolve => setTimeout(resolve, 1200));
        await document.fonts.ready;
        return typeDemo().timeline[1].displayStart;
    }, { id, lines: film.lines });
    for (const shape of shapes) {
        const began = Date.now(), [width, height] = SHAPES[shape], long = line * 2, frames = Math.round(long * FPS), total = frames + BLEND, name = path.join(target, `${id}-${shape}`), blend = BLEND / FPS;
        const shot = (time, quality) => page.evaluate(({ time, width, height, quality }) => {
            const canvas = window.__film ??= document.createElement("canvas");
            if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
            const pen = canvas.getContext("2d");
            pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, width, height);
            drawScene(pen, width, height, time, {});
            return canvas.toDataURL("image/jpeg", quality).split(",")[1];
        }, { time, width, height, quality }).then(text => Buffer.from(text, "base64"));
        const input = ["-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-"];
        const still = encoder([...input, "-frames:v", "1", "-c:v", "libwebp", "-quality", "84", name + ".webp"]);
        await still.write(await shot(long + film.still * line, 0.98)); await still.end();
        if (process.argv.includes("--stills")) continue;
        // The tail melts into the beginning, so the loop has no seam.
        const job = encoder([...input, "-filter_complex", `[0]${COLOURS},split[a][b];[a]trim=end_frame=${frames},setpts=PTS-STARTPTS[body];[b]trim=start_frame=${frames},setpts=PTS-STARTPTS,format=yuva420p,fade=t=out:st=0:d=${blend}:alpha=1[tail];[body][tail]overlay=eof_action=pass,format=yuv420p[v]`,
            "-map", "[v]", "-c:v", "libx264", ...LABELS, "-preset", "slow", "-crf", String(film.crf), "-movflags", "+faststart", "-an", name + ".mp4"]);
        for (let i = 0; i < total; i++) await job.write(await shot(long + i / FPS, 0.94));
        await job.end();
        console.log(id, shape, Math.round((Date.now() - began) / 1000) + " s", long.toFixed(3), Math.round(fs.statSync(name + ".mp4").size / 1024) + " KB");
    }
}
await browser.close(); server.close();
