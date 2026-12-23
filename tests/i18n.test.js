const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const italian = require("../assets/js/italian-ui.js");
const source = fs.readFileSync(require.resolve("../assets/js/i18n.js"), "utf8");

function loadI18n({ language = "en-US", saved = null, search = "", unavailableStorage = false } = {}) {
    const storage = new Map(saved ? [["bratAnimator.language", saved]] : []);
    const window = { navigator: { language }, location: { search } };
    const document = { documentElement: {}, querySelectorAll: () => [] };
    const localStorage = {
        getItem(key) { if (unavailableStorage) throw new Error("Storage unavailable"); return storage.get(key) ?? null; },
        setItem(key, value) { if (unavailableStorage) throw new Error("Storage unavailable"); storage.set(key, value); }
    };
    vm.runInNewContext(source, { window, document, localStorage, URLSearchParams });
    return { i18n: window.BratI18n, document, storage };
}

test("Italian browser locale is used only when no saved or URL preference exists", () => {
    assert.equal(loadI18n({ language: "it-IT" }).i18n.getSavedLanguage(), "it");
    assert.equal(loadI18n({ language: "it" }).i18n.getSavedLanguage(), "it");
    // senza preferenze l'editor parte in italiano come lo studio
    assert.equal(loadI18n({ language: "fr-FR" }).i18n.getSavedLanguage(), "it");
    assert.equal(loadI18n({ language: "en-US" }).i18n.getSavedLanguage(), "it");
    for (const saved of ["en", "ru", "zh", "it"]) {
        assert.equal(loadI18n({ language: "it-IT", saved }).i18n.getSavedLanguage(), saved);
    }
    assert.equal(loadI18n({ language: "it-IT", saved: "ru", search: "?lang=en" }).i18n.getSavedLanguage(), "en");
    assert.equal(loadI18n({ language: "en-US", saved: "zh", search: "?lang=it" }).i18n.getSavedLanguage(), "it");
    const withUrl = loadI18n({ language: "en-US", search: "?lang=it" });
    withUrl.i18n.applyLanguage("en");
    assert.equal(withUrl.i18n.getSavedLanguage(), "en", "a language chosen in the session should take effect immediately");
});

test("Italian contains every existing translation key and persists a selected language", () => {
    const { i18n, document, storage } = loadI18n({ language: "it-IT" });
    assert.deepEqual(Object.keys(i18n.translations.it).sort(), Object.keys(i18n.translations.en).sort());
    assert.equal(i18n.t("settings"), "impostazioni");
    assert.equal(i18n.applyLanguage("it"), "it");
    assert.equal(document.documentElement.lang, "it");
    assert.equal(storage.get("bratAnimator.language"), "it");
    i18n.applyLanguage("zh");
    assert.equal(document.documentElement.lang, "zh-CN");
    assert.equal(i18n.getSavedLanguage(), "zh");
});

test("language remains usable when browser storage is unavailable", () => {
    const { i18n, document } = loadI18n({ language: "it-IT", unavailableStorage: true });
    assert.equal(i18n.getSavedLanguage(), "it");
    assert.equal(i18n.applyLanguage("it"), "it");
    assert.equal(document.documentElement.lang, "it");
    i18n.applyLanguage("en");
    assert.equal(i18n.getSavedLanguage(), "en");
});

test("Italian UI translates tutorial, accessibility and status copy without replacing user suffixes", () => {
    assert.equal(italian.translate("  play preview  "), "  riproduci anteprima  ");
    assert.equal(italian.translate("step 3 of 6"), "passaggio 3 di 6");
    assert.equal(italian.translate("save snapshot"), "salva una copia");
    assert.equal(italian.translate("Line 2: Invalid word timestamp"), "Riga 2: Timestamp di parola non valido");
    assert.equal(italian.translate("loaded: artist $& / $` / $' - green"), "caricato: artist $& / $` / $' - green");
    assert.equal(italian.translate("saved preset: my font - green"), "stile salvato: my font - green");
    assert.equal(italian.translate("This is a user lyric with the word green"), "This is a user lyric with the word green");
    assert.equal(italian.translate("fast MP4 export: 20% • estimated remaining 0:03"), "esportazione MP4 rapida: 20% • tempo rimanente stimato 0:03");
});

test("ogni intestazione dei gruppi dell'editor ha la traduzione italiana", () => {
    const layout = fs.readFileSync(require.resolve("../assets/js/editor-layout.js"), "utf8");
    const strings = [...layout.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/"([A-Z][^"]{3,})"/g)].map(match => match[1].trim())
        .filter(text => !text.endsWith("·") && text !== "SUMMARY" && text !== "SPAN");
    assert.ok(strings.length >= 3, "unexpected layout string count");
    const missing = strings.filter(text => italian.translate(text) === text);
    assert.deepEqual(missing, []);
});

test("i quattro passi e la home parlano quattro lingue, con le stesse chiavi", () => {
    const tables = { en: {}, it: {}, ru: {}, zh: {} };
    const source = fs.readFileSync(require.resolve("../assets/js/i18n-steps.js"), "utf8");
    require("node:vm").runInNewContext(source, { BRAT_TRANSLATIONS: tables });
    const keys = Object.keys(tables.en);
    assert.ok(keys.length > 100);
    for (const [language, table] of Object.entries(tables)) for (const key of keys) assert.ok(table[key]?.trim(), `${key} manca in ${language}`);
    // Ogni etichetta della pagina e dei pannelli esiste nel dizionario.
    const i18n = fs.readFileSync(require.resolve("../assets/js/i18n.js"), "utf8");
    const known = key => key in tables.en || new RegExp(`\\b${key}\\s*:`).test(i18n);
    const html = fs.readFileSync(require("node:path").join(__dirname, "../index.html"), "utf8");
    const layout = fs.readFileSync(require.resolve("../assets/js/editor-layout.js"), "utf8");
    const used = [...html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g), ...layout.matchAll(/(?:field|make|retext)\([^)]*?"([a-z]+[A-Z][A-Za-z0-9]+)"\)/g)].map(match => match[1]);
    assert.deepEqual([...new Set(used)].filter(key => !known(key) && /^[a-z]+[A-Z]/.test(key) && !/(Input|Select|Btn|Checkbox|Color|Zone)$/.test(key)), []);
});

test("la descrizione dei gruppi è testo d'interfaccia traducibile", () => {
    const source = fs.readFileSync(require.resolve("../assets/js/italian-ui.js"), "utf8");
    assert.match(source, /\.inspector-group-description/);
});

test("i bottoni della barra del titolo tengono l'aria-label inglese che 7.css usa per le icone", () => {
    const source = fs.readFileSync(require.resolve("../assets/js/italian-ui.js"), "utf8");
    assert.match(source, /attribute === "aria-label" && element\.closest\("\.title-bar-controls"\)/);
});

test("stato dell'archivio locale e messaggi fissi della timeline hanno la traduzione italiana", () => {
    for (const text of ["local workspace ready", "unsaved changes", "saving locally…", "saved locally", "local save cleared",
        "saved in browser fallback", "save failed — export a backup", "Projects stay on this device; signing in does not synchronize them.",
        "Drag clips to move or trim · scroll horizontally to navigate · drop local media onto a track",
        "Clip updated • one undo step", "Select a clip to split.", "Unlock the track before editing its clips.", "Unlock this track first."]) {
        assert.notEqual(italian.translate(text), text, text);
    }
});

test("il pannello tracce ha le scritte in italiano", () => {
    for (const text of ["Cannot edit clip.", "Select track", "Toggle track visibility", "visible", "hidden", "Toggle track mute", "muted", "sound", "Toggle track lock", "locked", "unlocked", "Select clip", "No clips in this track.", "Select or add a track.", "No imported media (planning only)", "Deletes all clips in this track", "Select an unlocked Video, Overlay or Audio track first.", "Importing", "Media import failed.", "Up to 512 MiB per file · stored locally", "track type", "add track", "Multitrack tracks", "selected track", "track name", "rename", "delete track", "clips", "Clips in selected track", "imported media", "name", "clip name", "start (seconds)", "duration (seconds)", "playback speed", "set track volume", "fade in (s)", "fade out (s)", "apply clip audio", "overlay text", "Title or sticker text", "apply visual settings", "add clip", "apply start / duration", "delete clip", "split at (seconds)", "split selected clip", "Multitrack metadata is saved with this project.", "import video / image / audio", "move up", "move down"]) {
        assert.notEqual(italian.translate(text), text, text);
    }
});
