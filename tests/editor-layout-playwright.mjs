// Playwright UI audit for the actual Chrome/Chromium DOM, not CSS snapshots.
// Run from repository root: npm install --no-save --no-package-lock playwright-core
//   CHROME_PATH=/usr/bin/chromium node tests/editor-layout-playwright.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(process.env.LAYOUT_ARTIFACTS || 'artifacts/editor-layout');
await mkdir(output, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (request, response) => {
    const target = path.resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (target !== root && !target.startsWith(root + path.sep)) return void response.writeHead(403).end();
    try {
        const file = target === root || new URL(request.url, 'http://localhost').pathname.endsWith('/')
            ? path.join(target, 'index.html') : target;
        const data = await readFile(file);
        response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        response.end(data);
    } catch { response.writeHead(404).end(); }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');

// An uncompressed 24-bit bitmap of the same dimensions as activity.bmp.
// Distinct pixel values per frame let the test verify playback and ordering.
function bootFixture() {
    const size = 200;
    const frames = 105;
    const frameBytes = size * size * 3;
    const pixels = frameBytes * frames;
    const bmp = Buffer.alloc(54 + pixels);
    bmp.write('BM');
    bmp.writeUInt32LE(bmp.length, 2);
    bmp.writeUInt32LE(54, 10);
    bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(size, 18);
    bmp.writeInt32LE(size * frames, 22);
    bmp.writeUInt16LE(1, 26);
    bmp.writeUInt16LE(24, 28);
    bmp.writeUInt32LE(pixels, 34);
    for (let frame = 0; frame < frames; frame++) {
        const start = 54 + (frames - 1 - frame) * frameBytes;
        bmp.fill(frame, start, start + frameBytes);
    }
    return { name: 'activity.bmp', mimeType: 'image/bmp', buffer: bmp };
}

let browser;
try {
    browser = await chromium.launch({
        headless: true, executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
        args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-background-networking']
    });
    // Theme import, offline boot and desktop/window controls.
    const bootContext = await browser.newContext({
        viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference'
    });
    await bootContext.addInitScript(() => {
        localStorage.setItem('bratAnimator.tutorial.seen.v1', 'true');
    });
    const bootPage = await bootContext.newPage();
    bootPage.on('pageerror', error => { throw error; });
    await bootPage.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'domcontentloaded' });
    assert.equal(await bootPage.evaluate(async () => (await window.BratBoot.ready).reason), 'unavailable');
    assert.equal(await bootPage.locator('#studioBoot').isVisible(), false);
    await bootPage.evaluate(() => window.BratStudio.show('settings'));
    await bootPage.locator('#studioWin7Files').setInputFiles({
        name: 'activity.bmp', mimeType: 'image/bmp', buffer: Buffer.from('invalid')
    });
    await bootPage.waitForFunction(() => document.getElementById('studioWin7AssetsStatus').textContent.includes('non validi'));
    const fixtureImages = await bootPage.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 54;
        canvas.height = 162;
        const orb = canvas.toDataURL('image/png').split(',')[1];
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#286791';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const wallpaper = canvas.toDataURL('image/jpeg').split(',')[1];
        return { orb, wallpaper };
    });
    await bootPage.locator('#studioWin7Files').setInputFiles([
        bootFixture(),
        { name: 'start-orb.png', mimeType: 'image/png', buffer: Buffer.from(fixtureImages.orb, 'base64') },
        { name: 'img0.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(fixtureImages.wallpaper, 'base64') }
    ]);
    await bootPage.waitForFunction(() => document.body.classList.contains('win7-has-orb'));
    await bootPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await bootContext.setOffline(true);
    await bootPage.reload({ waitUntil: 'domcontentloaded' });
    await bootPage.locator('#studioBoot').waitFor({ state: 'visible' });
    await bootPage.waitForFunction(() => document.getElementById('studioBootFrames')
        .getContext('2d').getImageData(0, 0, 1, 1).data[0] > 0);
    await bootPage.keyboard.press('Escape');
    assert.equal(await bootPage.evaluate(async () => (await window.BratBoot.ready).reason), 'skipped');
    assert.equal(await bootPage.locator('#studioBoot').isVisible(), false);
    assert.equal(await bootPage.locator('#studioDesktop').isVisible(), true);
    assert.equal(await bootPage.locator('#studioStartButton').evaluate(button => getComputedStyle(button).backgroundImage.includes('blob:')), true);
    assert.equal(await bootPage.evaluate(() => getComputedStyle(document.body).backgroundImage.includes('blob:')), true);
    await bootContext.setOffline(false);
    await bootPage.locator('#studioDesktopLauncher').dblclick();
    await bootPage.locator('#studioWin7MenuBar > li').first().click();
    assert.equal(await bootPage.locator('#studioWin7MenuBar > li').first().getAttribute('aria-expanded'), 'true');
    assert.equal(await bootPage.locator('#studioWin7MenuBar [data-win7-command="projects"]').isVisible(), true);
    await bootPage.screenshot({ path: path.join(output, 'win7-native-file-menu.png'), fullPage: true });
    await bootPage.keyboard.press('Escape');
    await bootPage.locator('#studioWin7MenuBar > li').last().click();
    await bootPage.locator('#studioWin7MenuBar [data-win7-command="about"]').click();
    assert.equal(await bootPage.locator('#studioAboutDialog').isVisible(), true);
    await bootPage.screenshot({ path: path.join(output, 'win7-about-dialog.png'), fullPage: true });
    await bootPage.locator('#studioAboutClose').click();
    await bootPage.locator('#studioStartButton').click();
    assert.equal(await bootPage.locator('#studioStartMenu').isVisible(), true);
    assert.equal(await bootPage.locator('#studioStartMenu').evaluate(menu => getComputedStyle(menu, '::before').content), '""');
    assert.equal(await bootPage.locator('#studioStartButton').evaluate(button => getComputedStyle(button).backgroundPositionY), '100%');
    const allPrograms = bootPage.locator('#studioStartPrograms');
    const settingsEntry = bootPage.locator('#studioStartResults [data-start-view="settings"]');
    assert.equal(await settingsEntry.isVisible(), false);
    await allPrograms.click();
    assert.equal(await settingsEntry.isVisible(), true);
    await allPrograms.click();
    assert.equal(await settingsEntry.isVisible(), false);
    await bootPage.screenshot({ path: path.join(output, 'win7-start-menu.png'), fullPage: true });
    await bootPage.keyboard.press('Escape');
    await bootPage.locator('#studioShowDesktop').click();
    assert.equal(await bootPage.locator('#studioDesktop').isVisible(), true);
    assert.equal(await bootPage.evaluate(() => window.BratWin7ShellInstance.state().minimized), true);
    await bootPage.screenshot({ path: path.join(output, 'win7-desktop-icons.png'), fullPage: true });
    await bootPage.locator('[data-desktop-view="projects"]').dblclick();
    assert.equal(await bootPage.evaluate(() => window.BratStudio.getView()), 'projects');
    assert.equal(await bootPage.evaluate(() => window.BratWin7ShellInstance.state().minimized), false);
    await bootPage.evaluate(() => window.BratStudio.show('editor'));
    assert.equal(await bootPage.locator('#studioEditorChrome .window.glass.active').isVisible(), true,
        'The editor must also use a real 7.css window caption');
    await bootPage.screenshot({ path: path.join(output, 'win7-video-editor-titlebar.png'), fullPage: true });
    const editorCaption = bootPage.locator('#studioEditorChrome');
    const restoredWidth = (await editorCaption.boundingBox()).width;
    await bootPage.locator('#studioEditorMaximize').click();
    assert.equal(await bootPage.locator('#studioEditorMaximize').getAttribute('aria-label'), 'Restore');
    assert.ok((await editorCaption.boundingBox()).width > restoredWidth);
    assert.equal(await bootPage.evaluate(() => document.body.classList.contains('panel-closed')), false);
    await bootPage.locator('#studioStartButton').click();
    assert.equal(await bootPage.locator('#studioStartMenu').isVisible(), true,
        'Start must remain accessible from the active editor');
    await bootPage.keyboard.press('Escape');
    await bootPage.locator('#studioEditorMinimize').click();
    assert.equal(await bootPage.evaluate(() => window.BratWin7ShellInstance.state().minimized), true);
    assert.equal(await bootPage.locator('#studioDesktop').isVisible(), true);
    assert.equal(await editorCaption.isVisible(), false);
    await bootPage.locator('#studioTaskbarApp').click();
    assert.equal(await bootPage.evaluate(() => window.BratStudio.getView()), 'editor');
    assert.equal(await editorCaption.isVisible(), true);
    await bootPage.locator('#studioShowDesktop').click();
    assert.equal(await editorCaption.isVisible(), false);
    await bootPage.locator('#studioShowDesktop').click();
    assert.equal(await editorCaption.isVisible(), true);
    await bootPage.evaluate(() => window.BratStudio.show('settings'));
    await bootPage.locator('#studioWin7RemoveAssets').click();
    await bootPage.waitForFunction(() => !document.body.classList.contains('win7-has-orb'));
    await bootPage.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await bootPage.evaluate(async () => (await window.BratBoot.ready).reason), 'unavailable');
    await bootContext.close();
    console.log('WINDOWS 7 SHELL PASS: offline theme import, boot frames, 7.css menus, Start and window controls.');
    const tabs = ['type', 'text', 'style', 'export'];
    const summary = [];
    for (const viewport of [
        { width: 1440, height: 900, name: 'desktop' },
        { width: 390, height: 844, name: 'mobile' }
    ]) {
        const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
        await context.addInitScript(() => {
            localStorage.setItem('bratAnimator.tutorial.seen.v1', 'true');
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'load' });
        await page.waitForFunction(() => Boolean(window.BratStudio?.show && window.BratMultitrackHost && window.BratGuidedTour));
        await page.waitForFunction(() => window.BratBoot && !window.BratBoot.isVisible());
        assert.equal(await page.locator('#studioBoot').isVisible(), false);
        assert.equal(await page.locator('#studioMainWindow.window.glass.active').isVisible(), true);
        // A large film first: choosing another changes name, colours and picture, and it can be started as it is.
        const film = () => page.evaluate(() => ({ id: homeHero.dataset.film, name: homeHeroName.textContent, panel: homeHero.style.getPropertyValue('--hero-panel'), poster: homeHero.querySelector('video.is-front')?.poster.split('/').pop() }));
        await page.waitForFunction(() => homeHero.querySelector('video.is-front')?.poster);
        const opening = await film();
        assert.equal(await page.locator('#homeHero .hero-pick').count(), 7);
        await page.locator('#homeHero .hero-pick[data-film="brat"]').click();
        await page.waitForFunction(() => /brat-(wide|tall)\.webp$/.test(homeHero.querySelector('video.is-front')?.poster));
        const chosen = await film();
        assert.equal(chosen.id, 'brat');
        assert.notEqual(chosen.name, opening.name); assert.notEqual(chosen.panel, opening.panel);
        assert.equal(await page.locator('#homeHero .hero-pick[aria-pressed="true"]').count(), 1);
        const hold = await page.locator('#homeHero .hero-hold').getAttribute('data-state');
        await page.locator('#homeHero .hero-hold').click();
        assert.notEqual(await page.locator('#homeHero .hero-hold').getAttribute('data-state'), hold);
        await page.locator('#homeHero .hero-pick[data-film="stretch"]').click();
        await page.locator('#homeHero .hero-start').click();
        await page.waitForFunction(() => window.BratStudio.getView() === 'editor' && BratVideoTypes.match(state.style) === 'stretch');
        // nothing plays behind the editor
        await page.waitForFunction(() => [...homeHero.querySelectorAll('video')].every(node => node.paused));
        await page.evaluate(() => BratStudio.show('home'));
        // Then the types, one strip for each mood; a genre turns the strips into a grid.
        assert.equal(await page.locator('#homeGallery .type-row h3:visible').count(), 5);
        const strip = page.locator('#homeGallery .type-row').first().locator('.type-strip');
        await page.locator('#homeGallery .type-row').first().locator('[data-way="on"]').click();
        await strip.evaluate(node => new Promise(resolve => { const look = () => node.scrollLeft > 40 ? resolve() : setTimeout(look, 50); look(); }));
        assert.equal(await page.locator('#homeGallery .type-card').count(), 31);
        await page.locator('#homeGallery .type-genre[data-genre="rock"]').click();
        assert.ok(await page.locator('#homeGallery .type-cell:visible').count() < 31);
        assert.equal(await page.locator('#homeGallery .type-row h3:visible').count(), 0);
        await page.locator('#homeGallery [data-type="collage"]').click();
        await page.waitForFunction(() => window.BratStudio.getView() === 'editor' && document.getElementById('lyricsDisplayModeSelect').value === 'kinetic');
        assert.equal(await page.locator('#formatPresetSelect').inputValue(), 'vertical');
        await page.evaluate(() => { BratEditorNav.openTab('tracks'); });
        assert.equal(await page.locator('#panel [data-part="tracks"]').isVisible(), true);
        await page.evaluate(() => { applyVideoType('brat', { format: true }); BratStudio.show('home'); });
        assert.equal(await page.locator('.studio-seo-intro').count(), 0, 'Promotional free editor banner must not return');
        assert.ok(!(await page.locator('#studioHomeView').innerText()).includes('Free Brat Video Editor Online'));
        await page.screenshot({ path: path.join(output, viewport.name + '-aero-home.png'), fullPage: true });
        // The help button must open a real interactive 7.css window, with
        // working progress, selectable steps and a demo action on the timeline.
        await page.locator('#studioAddressHelp').click();
        await page.waitForSelector('#tutorialOverlay:not(.hidden)');
        assert.equal(await page.locator('#tutorialStepNav button').count(), 5);
        assert.equal(await page.locator('#tutorialBar').getAttribute('max'), '5');
        for (let step = 0; step < 5; step++) {
            await page.locator('#tutorialStepNav button').nth(step).click();
            await page.waitForFunction(() => document.querySelector('.tutorial-focus')?.getBoundingClientRect().height > 0);
            assert.ok((await page.locator('#tutorialBody').textContent()).length > 40);
        }
        await page.locator('#tutorialStepNav button').nth(2).click();
        await page.locator('#tutorialActionBtn').click();
        assert.match(await page.locator('#lyricsInput').inputValue(), /\[\d\d:\d\d/, 'The example words did not arrive');
        await page.screenshot({ path: path.join(output, viewport.name + '-aero-guided-tour.png'), fullPage: true });
        await page.evaluate(() => { document.getElementById('undoBtn').click(); BratStudio.show('sounds'); });
        assert.equal(await page.locator('#studioSoundPlayerbar').isVisible(), false,
            'Sound Hub must not show its player until an audio track is selected');
        // phones show a plain card: its own Close button, no title bar
        await page.locator('#tutorialWindowClose:visible, #tutorialSkipBtn:visible').first().click();
        assert.equal(await page.locator('#tutorialOverlay').isVisible(), false);
        // Explorer-style empty state must have working, discoverable controls.
        const emptyImport = page.locator('.studio-sound-empty-primary');
        await page.waitForSelector('.studio-sound-empty-workspace');
        assert.equal(await emptyImport.textContent(), 'Importa il primo audio');
        await page.screenshot({ path: path.join(output, viewport.name + '-aero-sound-hub.png'), fullPage: true });
        const chooserPromise = page.waitForEvent('filechooser');
        await emptyImport.click();
        const chooser = await chooserPromise;
        assert.equal(chooser.isMultiple(), true);
        function makeWav(frequency) {
            const sampleRate = 22050;
            const samples = sampleRate;
            const wav = Buffer.alloc(44 + samples * 2);
            wav.write('RIFF', 0);
            wav.writeUInt32LE(wav.length - 8, 4);
            wav.write('WAVE', 8);
            wav.write('fmt ', 12);
            wav.writeUInt32LE(16, 16);
            wav.writeUInt16LE(1, 20);
            wav.writeUInt16LE(1, 22);
            wav.writeUInt32LE(sampleRate, 24);
            wav.writeUInt32LE(sampleRate * 2, 28);
            wav.writeUInt16LE(2, 32);
            wav.writeUInt16LE(16, 34);
            wav.write('data', 36);
            wav.writeUInt32LE(samples * 2, 40);
            for (let i = 0; i < samples; i++) {
                wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * frequency * i / sampleRate) * 3200), 44 + i * 2);
            }
            return wav;
        }
        await chooser.setFiles([
            { name: 'Brat sample 440.wav', mimeType: 'audio/wav', buffer: makeWav(440) },
            { name: 'Brat sample 220.wav', mimeType: 'audio/wav', buffer: makeWav(220) }
        ]);
        await page.waitForFunction(() => document.querySelectorAll('#studioSoundList .studio-sound-row').length === 2);
        assert.equal(await page.locator('#studioSoundPlayerbar').isVisible(), false);
        await page.locator('#studioSoundList .studio-sound-row button[title^="Ascolta"]').first().click();
        await page.waitForFunction(() => !document.getElementById('studioSoundPlayerbar').hidden);
        assert.equal(await page.locator('#studioSoundPlayerbar').isVisible(), true);
        assert.match(await page.locator('#studioSoundNowPlaying').textContent(), /Brat sample/);
        if (viewport.name === 'mobile') {
            const top = await page.locator('.studio-sound-searchbar').evaluate(node => node.getBoundingClientRect().top);
            const bottom = await page.locator('.studio-sound-tree').evaluate(node => node.getBoundingClientRect().bottom);
            assert.ok(Math.abs(top - bottom) <= 5, 'Mobile Sound Hub leaves a gap before search: ' + (top - bottom));
        }
        await page.screenshot({ path: path.join(output, viewport.name + '-aero-sound-hub-playing.png'), fullPage: true });
        await page.locator('#studioSoundStop').click();
        assert.equal(await page.locator('#studioSoundPlayerbar').isVisible(), false);
        // F1 is the Windows Help convention and must reopen the tour.
        await page.keyboard.press('F1');
        await page.waitForSelector('#tutorialOverlay:not(.hidden)');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#tutorialOverlay').isVisible(), false);
        await page.evaluate(() => window.BratStudio.show('editor'));
        await page.waitForSelector('#panel', { state: 'visible' });
        const architecture = await page.evaluate(() => ({
            groupsReady: document.body.dataset.inspectorLayout === 'organized',
            order: [...document.querySelectorAll('.editor-tabs [data-open-tab]')].map(node => node.dataset.openTab),
            moved: {
                clearProject: document.getElementById('clearSavedBtn').closest('.editor-section')?.dataset.editorTab,
                portableExport: document.getElementById('exportProjectBtn').closest('.editor-section')?.dataset.editorTab,
                safeZones: document.getElementById('safeZonesCheckbox').closest('.editor-section')?.dataset.editorTab
            },
            // What has no place in the four steps is a duplicate of a button elsewhere.
            leftOver: [...document.querySelectorAll('#panelParts :is(button, input, select, textarea)')].map(node => node.id).filter(Boolean),
            leftOverVisible: document.getElementById('panelParts').getClientRects().length,
            duplicateIds: [...document.querySelectorAll('[id]')].map(n => n.id)
                .filter((id, index, ids) => ids.indexOf(id) !== index)
        }));
        assert.equal(architecture.groupsReady, true);
        assert.deepEqual(architecture.order, tabs, 'Navigation must match the editor workflow');
        assert.deepEqual(architecture.moved, {
            clearProject: 'export', portableExport: 'export', safeZones: 'style'
        });
        assert.deepEqual(architecture.leftOver, ['startBtn', 'playPauseBtn', 'restartBtn', 'resetBtn', 'lyricsDisplayModeSelect',
            'fullscreenBtn', 'canvasFullscreenBtn', 'sidebarExportProjectBtn', 'sidebarClearSavedBtn']);
        assert.equal(architecture.leftOverVisible, 0);
        assert.deepEqual(architecture.duplicateIds, []);
        console.log('EDITOR IA ' + viewport.name + ': ' + JSON.stringify(architecture));
        for (const name of tabs) {
            const tab = page.locator('[data-open-tab="' + name + '"]');
            await tab.click({ force: true });
            await page.waitForTimeout(80);
            const metrics = await page.evaluate(section => {
                const panel = document.getElementById('panel');
                const active = document.querySelector('.editor-section.active');
                const actives = [...document.querySelectorAll('.editor-section.active')];
                const nodes = actives.flatMap(node => [...node.querySelectorAll('input, select, textarea, button')]).filter(n => {
                    const r = n.getBoundingClientRect(), style = getComputedStyle(n);
                    return r.width > 1 && r.height > 1 && style.visibility !== 'hidden' && style.display !== 'none';
                });
                const overflow = nodes.filter(n => {
                    const box = n.getBoundingClientRect(), sectionBox = active.getBoundingClientRect();
                    return box.left < sectionBox.left - 2 || box.right > sectionBox.right + 2;
                }).map(n => n.id || n.outerHTML.slice(0, 80));
                const headings = actives.flatMap(node => [...node.querySelectorAll('.inspector-group-heading, .section-title')])
                    .filter(n => n.getBoundingClientRect().height > 0).map(n => n.textContent.trim());
                return { section, active: window.BratEditorTabs.groupOf(active.dataset.editorTab),
                    docWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth,
                    panelWidth: Math.round(panel.getBoundingClientRect().width),
                    sectionWidth: Math.round(active.getBoundingClientRect().width),
                    sectionHeight: active.scrollHeight,
                    sectionClientHeight: active.clientHeight,
                    overflow,
                    headings
                };
            }, name);
            assert.equal(metrics.active, name, 'Incorrect active tab');
            console.log('LAYOUT ' + viewport.name + ' ' + name + ': ' + JSON.stringify(metrics));
            summary.push({ viewport: viewport.name, ...metrics });
            await page.screenshot({ path: path.join(output, viewport.name + '-' + name + '.png'), fullPage: true });
            assert.ok(metrics.docWidth <= viewport.width + 3,
                viewport.name + ' document overflows by ' + (metrics.docWidth - viewport.width) + 'px');
            assert.deepEqual(metrics.overflow, [], viewport.name + '/' + name + ' form controls exceed inspector width');
        }
        // Select a text overlay, then an audio clip, and verify that the
        // properties inspector exposes only relevant controls.
        await page.evaluate(() => {
            window.BratMultitrackHost.apply('add-clip', {
                trackId: 'main-overlay', clip: { kind: 'text', name: 'Text for layout test',
                    start: 0, duration: 2, source: { kind: 'text', text: 'Title' } }
            });
        });
        await page.evaluate(() => BratEditorNav.openTab('tracks'));
        assert.equal(await page.locator('[data-layout-group="track-visual"]').isVisible(), true);
        assert.equal(await page.locator('[data-layout-group="track-audio"]').isVisible(), false);
        await page.screenshot({ path: path.join(output, viewport.name + '-visual-properties.png'), fullPage: true });
        await page.evaluate(() => {
            window.BratMultitrackHost.apply('add-clip', {
                trackId: 'main-audio', clip: { kind: 'audio', name: 'Audio for layout test',
                    start: 0, duration: 2, source: { kind: 'audio' } }
            });
        });
        assert.equal(await page.locator('[data-layout-group="track-visual"]').isVisible(), false);
        assert.equal(await page.locator('[data-layout-group="track-audio"]').isVisible(), true);
        await page.screenshot({ path: path.join(output, viewport.name + '-audio-properties.png'), fullPage: true });
        // The advanced editor must remain usable after controls were moved.
        await page.locator('[data-open-tab="style"]').click({ force: true });
        await page.evaluate(() => document.querySelectorAll('#step-style details').forEach(node => { node.open = true; }));
        assert.equal(await page.locator('#entranceSettings').isVisible(), true);
        assert.equal(await page.locator('#textSettings').isVisible(), true);
        await page.screenshot({ path: path.join(output, viewport.name + '-advanced-design.png'), fullPage: true });
        // Real drag, undo/redo, zoom and trim on the same live canvas editor.
        await page.evaluate(() => {
            const host = window.BratMultitrackHost;
            host.replace(window.BratTracks.empty());
            host.apply('add-clip', { trackId: 'main-video', clip: {
                kind: 'image', name: 'Timeline test image', start: 1, duration: 3
            } });
            window.__timelineImageId = host.snapshot().selectedClipId;
            host.apply('add-clip', { trackId: 'main-overlay', clip: {
                kind: 'text', name: 'Timeline marker', start: 8, duration: 2,
                source: { kind: 'text', text: 'Hello' }
            } });
        });
        // su telefono la timeline sta sotto il foglio del pannello: lo si chiude per usarla
        await page.evaluate(() => window.BratEditorWindow?.setSheet(false));
        await page.locator('#studioTlViewport').scrollIntoViewIfNeeded();
        // 7.css nasconde l'input: si clicca la label come farebbe l'utente
        await page.locator('label[for="studioTlSnap"]').click();
        assert.equal(await page.locator('#studioTlSnap').isChecked(), false, 'snap label did not toggle the checkbox');
        await page.waitForFunction(() =>
            document.querySelectorAll('#studioTlLanes .studio-tl-clip').length >= 2);
        const imageId = await page.evaluate(() => window.__timelineImageId);
        const image = page.locator('.studio-tl-clip[data-clip-id="' + imageId + '"]');
        const firstBounds = await image.boundingBox();
        assert.ok(firstBounds && firstBounds.width > 50, 'Timeline clip is too small to drag');
        const centerX = firstBounds.x + firstBounds.width / 2;
        const centerY = firstBounds.y + firstBounds.height / 2;
        await page.mouse.move(centerX, centerY);
        await page.mouse.down();
        await page.mouse.move(centerX + 96, centerY, { steps: 8 });
        await page.mouse.up();
        const at = () => page.evaluate(id => window.BratMultitrackHost.snapshot().tracks
            .flatMap(track => track.clips).find(clip => clip.id === id)?.start, imageId);
        assert.ok(Math.abs((await at()) - 3) < .08, 'Drag did not move clip from 1s to 3s');
        await page.locator('#undoBtn').click();
        assert.equal(await at(), 1, 'Undo failed to restore timeline clip');
        await page.locator('#redoBtn').click();
        assert.ok(Math.abs((await at()) - 3) < .08, 'Redo failed to replay drag');
        const zoomBefore = Number(await page.locator('#studioTlZoom').inputValue());
        await page.locator('#studioTlZoomIn').click();
        assert.ok(Number(await page.locator('#studioTlZoom').inputValue()) > zoomBefore);
        await page.locator('#studioTlFit').click();
        assert.ok(Number(await page.locator('#studioTlZoom').inputValue()) >= 12);
        await page.screenshot({
            path: path.join(output, viewport.name + '-professional-timeline.png'),
            fullPage: true
        });
        // Save a copy of the original timeline graph and verify bounded changes.
        const timelineState = await page.evaluate(() => ({
            graph: window.BratMultitrackHost.snapshot(),
            history: window.BratMultitrackHost.history(),
            width: document.documentElement.scrollWidth
        }));
        assert.ok(timelineState.history.undo > 0, 'Clip edits are missing from undo history');
        assert.ok(timelineState.width <= viewport.width + 3, 'Timeline caused body horizontal overflow');

        // Virtualization must render only clips near the current viewport,
        // even if a project contains hundreds of clips.
        await page.evaluate(() => {
            const Tracks = window.BratTracks;
            let graph = Tracks.empty();
            const lane = graph.tracks.find(track => track.id === 'main-overlay');
            for (let i = 0; i < 180; i++) {
                lane.clips.push({
                    id: 'stress-' + i, kind: 'text', name: 'Text ' + i,
                    start: 2 * i, duration: 1.5,
                    source: { kind: 'text', text: 'Sample' }
                });
            }
            window.BratMultitrackHost.replace(graph);
            document.getElementById('studioTlViewport').scrollLeft = 0;
            window.BratTimelineUI.render();
        });
        const visibleClipNodes = await page.locator('#studioTlLanes .studio-tl-clip').count();
        assert.ok(visibleClipNodes < 45,
            'Timeline virtualization rendered ' + visibleClipNodes + ' nodes from a 180-clip project');
        console.log('TIMELINE STRESS ' + viewport.name + ': 180 clips; ' +
            visibleClipNodes + ' visible DOM nodes');
        console.log('TIMELINE ' + viewport.name + ': ' + JSON.stringify({
            initialDrag: 3, undoRedo: true, zoomBefore,
            zoomAfter: Number(await page.locator('#studioTlZoom').inputValue()),
            undoDepth: timelineState.history.undo, tracks: timelineState.graph.tracks.length
        }));
        assert.deepEqual(errors, [], viewport.name + ' runtime page errors');
        await context.close();
    }
    // Localized SEO landing pages must be indexable, readable and consistent
    // with the actual free-to-use editor and publishing conditions.
    const seoContext = await browser.newContext({ viewport: { width: 1080, height: 800 } });
    const seoPage = await seoContext.newPage();
    for (const item of [
        { locale: 'en', title: 'Brat Video Editor Online', term: 'multitrack timeline' },
        { locale: 'it', title: 'Studio Video Brat Online', term: 'editor video gratuito' }
    ]) {
        await seoPage.goto('http://127.0.0.1:' + server.address().port + '/' + item.locale + '/',
            { waitUntil: 'load' });
        assert.ok((await seoPage.title()).includes(item.title), 'SEO title missing in ' + item.locale);
        assert.equal(await seoPage.locator('h1').isVisible(), true);
        assert.ok((await seoPage.locator('meta[name="description"]').getAttribute('content'))
            .includes(item.term), 'SEO description not in localized language');
        assert.ok((await seoPage.locator('link[rel="canonical"]').getAttribute('href'))
            .endsWith('/' + item.locale + '/'));
        const overflow = await seoPage.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 3, item.locale + ' SEO landing page exceeds viewport by ' + overflow);
        await seoPage.screenshot({ path: path.join(output, 'seo-' + item.locale + '.png'), fullPage: true });
    }
    // The words typed on a language page arrive in the editor, on the type chosen there.
    await seoPage.goto('http://127.0.0.1:' + server.address().port + '/it/', { waitUntil: 'load' });
    await seoPage.locator('.keys button', { hasText: 'Parole giganti' }).click();
    await seoPage.locator('#words').fill('sotto la pioggia ti ho aspettato fino a tardi');
    await seoPage.locator('.deck .slab').click();
    await seoPage.waitForFunction(() => window.BratStudio?.getView() === 'editor' && document.getElementById('lyricsInput')?.value, null, { timeout: 20000 });
    assert.deepEqual(await seoPage.evaluate(() => [lyricsInput.value, BratVideoTypes.match(state.style), location.hash]),
        ['sotto la pioggia\nti ho aspettato\nfino a tardi', 'stretch', ''], 'the words typed on the language page are lost');
    // A video given as the song leaves its song only; one without sound changes nothing.
    const clips = await seoPage.evaluate(async () => {
        const record = async sound => {
            const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), brush = canvas.getContext('2d'), stream = canvas.captureStream(20), audio = new AudioContext();
            const tone = audio.createOscillator(), out = audio.createMediaStreamDestination(); tone.connect(out); tone.start();
            if (sound) stream.addTrack(out.stream.getAudioTracks()[0]);
            const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' }), parts = []; recorder.ondataavailable = event => parts.push(event.data);
            const done = new Promise(resolve => { recorder.onstop = resolve; }); recorder.start();
            for (let n = 0; n < 20; n++) { brush.fillStyle = n % 2 ? '#f0f' : '#0ff'; brush.fillRect(0, 0, 64, 64); await new Promise(resolve => setTimeout(resolve, 50)); }
            recorder.stop(); await done; await audio.close();
            return new File(parts, sound ? 'concerto.webm' : 'muto.webm', { type: 'video/webm' });
        };
        const give = async file => {
            const list = new DataTransfer(); list.items.add(file); audioStatus.textContent = ''; audioFileInput.files = list.files; audioFileInput.dispatchEvent(new Event('change'));
            const from = performance.now(); let seen = '', still = 0;
            while (performance.now() - from < 10000 && still < 10) { await new Promise(resolve => setTimeout(resolve, 100)); still = audioStatus.textContent && audioStatus.textContent === seen ? still + 1 : 0; seen = audioStatus.textContent; }
            return { name: state.audio.name, length: state.audioBuffer?.duration || 0, players: [...syncMediaMount.children].map(node => node.tagName), background: state.background.kind };
        };
        return [await give(await record(true)), await give(await record(false))];
    });
    assert.ok(clips[0].length > 0.5, 'no song was taken from the video');
    assert.deepEqual({ ...clips[0], length: 0 }, { name: 'concerto.webm', length: 0, players: ['AUDIO'], background: 'none' }, 'more than the song was taken from the video');
    assert.deepEqual(clips[1], clips[0], 'a video without sound took the song away');
    await seoContext.close();
    console.log('LAYOUT AUDIT PASS: ' + (summary.length + 18) +
        ' screenshots, Aero dashboard and onboarding, 180-clip virtualization, localized SEO, no horizontal clipping and functional tabs.');
} finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
}
