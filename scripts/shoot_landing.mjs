/* Takes the pictures of the editor shown on the language pages (assets/landing),
 * one wide and one small for each language, from the real editor.
 * usage: node scripts/shoot_landing.mjs [it,en…]
 * Needs Playwright with Chromium. */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))), target = path.join(root, "assets/landing"), require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const Link = require("../assets/js/start-link.js"), { VERSES } = require("../assets/js/demo-song.js");
const SHAPES = [{ name: "", width: 1440, height: 900, scale: 1.4 }, { name: "-small", width: 1040, height: 780, scale: 1 }];

const kinds = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer((request, response) => {
    const file = path.join(root, decodeURIComponent(request.url.split("?")[0]).replace(/\/$/, "/index.html"));
    fs.readFile(file, (error, data) => { if (error) { response.statusCode = 404; return response.end(); } response.setHeader("content-type", kinds[path.extname(file)] || "application/octet-stream"); response.end(data); });
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
fs.mkdirSync(target, { recursive: true });
const browser = await chromium.launch(), codes = process.argv[2]?.split(",") || Object.keys(VERSES);

await Promise.all(codes.flatMap(code => SHAPES.map(async shape => {
    // With less movement asked for, the preview rests on one good frame.
    const context = await browser.newContext({ viewport: { width: shape.width, height: shape.height }, deviceScaleFactor: shape.scale, reducedMotion: "reduce", serviceWorkers: "block" }), page = await context.newPage();
    await page.addInitScript(() => { try { localStorage.setItem("bratAnimator.tutorial.seen.v1", "true"); } catch {} });
    await page.goto(`http://127.0.0.1:${server.address().port}/?lang=${code}${Link.make("campfire", VERSES[code].slice(0, 3).join("\n"))}`);
    await page.waitForFunction(() => window.BratStudio?.getView() === "editor" && !window.BratBoot.isVisible() && getSceneView()?.supported, null, { timeout: 60000 });
    await page.evaluate(async () => { await getSceneView().ready(state.style); renderPreviewAt(0); });
    await page.waitForTimeout(2500);
    const box = await page.evaluate(() => { const { x, y, width, height } = document.getElementById("studioEditorChrome").getBoundingClientRect(); return width ? { x, y, width, height } : null; });
    const shot = await page.screenshot(box ? { clip: box } : {});
    const webp = await page.evaluate(async data => {
        const picture = new Image(); picture.src = "data:image/png;base64," + data; await picture.decode();
        const canvas = document.createElement("canvas"); canvas.width = picture.naturalWidth; canvas.height = picture.naturalHeight;
        canvas.getContext("2d").drawImage(picture, 0, 0);
        return { data: canvas.toDataURL("image/webp", 0.82).split(",")[1], width: canvas.width, height: canvas.height };
    }, shot.toString("base64"));
    const file = path.join(target, `studio-${code}${shape.name}.webp`);
    fs.writeFileSync(file, Buffer.from(webp.data, "base64"));
    console.log(path.basename(file), `${webp.width}×${webp.height}`, Math.round(fs.statSync(file).size / 1024) + " KB", box ? "" : "(whole screen)");
    await context.close();
})));
await browser.close(); server.close();
