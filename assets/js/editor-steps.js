/* How the four steps behave: the gallery of types, ready-made colours, words
 * without times, Back/Next, the folding timeline and the shape buttons.
 * Every choice goes through the same controls and undo history as before. */
(function () {
    "use strict";
    const $ = id => document.getElementById(id);
    const Types = window.BratVideoTypes, Tabs = window.BratEditorTabs, Spread = window.BratLyricsSpread;
    if (!$("step-type") || !Types || !Tabs) return;
    const say = key => window.BratI18n.t(key);
    const currentType = () => Types.match(state.style);

    // ---- 1 · Type
    const gallery = Types.mountGallery($("typeGallery"), { current: currentType, onPick: type => applyVideoType(type.id) });

    // ---- 3 · Colours
    const palettes = $("paletteRow");
    function paletteList() {
        const type = Types.get(currentType()), own = [type.style.bgColor, type.style.textColor, accentOf(type.style)];
        return [own, ...Types.PALETTES.filter(palette => palette[0].toLowerCase() !== own[0].toLowerCase())];
    }
    function accentOf(style) { return style.backgroundFill?.color2 || style.bgColor; }
    function applyPalette([bg, ink, accent]) {
        commitProjectChange("colours", () => {
            const fill = state.style.backgroundFill || { type: "solid", angle: 135 };
            const next = { ...state.style, bgColor: bg, textColor: ink, backgroundFill: { ...fill, color2: accent } };
            state.style = next;
            writeStyleControls(next, state.animationMode);
            setTheme("custom");
        });
        window.BratEditor?.syncControls();
        renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        saveProjectSettings();
    }
    let paletteKey = "";
    function syncPalettes() {
        const list = paletteList(), chosen = `${state.style.bgColor}${state.style.textColor}`.toLowerCase(), key = JSON.stringify([list, document.documentElement.lang]);
        if (key !== paletteKey) {
            paletteKey = key;
            palettes.replaceChildren(...list.map((palette, index) => {
                const chip = document.createElement("button");
                chip.type = "button"; chip.className = "palette"; chip.dataset.colours = `${palette[0]}${palette[1]}`.toLowerCase();
                chip.style.setProperty("--a", palette[0]); chip.style.setProperty("--b", palette[1]); chip.style.setProperty("--c", palette[2]);
                chip.setAttribute("aria-label", `${say("colorsReady")} ${index + 1}`);
                chip.append(Object.assign(document.createElement("i"), { textContent: "Aa" }));
                chip.addEventListener("click", () => applyPalette(palette));
                return chip;
            }));
        }
        for (const chip of palettes.children) chip.setAttribute("aria-pressed", String(chip.dataset.colours === chosen));
    }

    // Which general controls change the picture of each kind (checked by drawing, in tests/editor-v5-browser.mjs).
    const EFFECT = {
        blurInput: ["brat", "music", "beautiful"], verticalPositionInput: ["brat", "kinetic", "poster", "scene3d"], stretchInput: ["brat"],
        letterSpacingInput: ["brat", "music"], lineSpacingInput: ["brat"], backgroundFillTypeSelect: ["brat", "music", "beautiful", "kinetic"],
        colorSwapEnabledCheckbox: ["brat", "music", "beautiful"]
    };
    function fontMatters(mode) {
        if (mode === "poster") return false;
        if (mode === "beautiful") return Boolean(state.fonts?.length);
        if (mode === "kinetic") return $("kineticLookSelect").value === "scatter" || $("kineticFacesSelect").value === "project";
        return mode !== "scene3d" || $("scene3dFontSelect").value === "project";
    }

    // Only what the chosen type really uses is on screen.
    function syncStyle() {
        const mode = state.style.lyricsMode || "brat", flow = mode === "beautiful" || mode === "music", scene = mode === "scene3d", fill = state.style.backgroundFill?.type || "solid";
        $("flowSettings").hidden = !flow;
        $("flowSettings").querySelectorAll("[data-flow-mode]").forEach(node => { node.hidden = node.dataset.flowMode !== mode; });
        $("typeOptions").hidden = mode === "brat";
        $("typeOptions").querySelector("h3").textContent = `${say("optionsTitle")} · ${Types.nameOf(Types.get(currentType()), document)}`;
        $("musicModeNote")?.toggleAttribute("hidden", true);
        $("revealField").hidden = mode !== "brat";
        $("chunkField").hidden = mode !== "brat" || state.animationMode !== "letter-chunks";
        $("entranceSettings").hidden = mode !== "brat";
        $("editCanvasBtn").hidden = mode !== "brat";
        $("sceneAccentField").hidden = !scene;
        $("sceneCredit").hidden = !scene || state.style.scene3dScene !== "drive";
        $("secondColourField").hidden = scene || fill === "solid";
        for (const [id, modes] of Object.entries(EFFECT)) $(id).closest("fieldset.effect-setting, label").hidden = !modes.includes(mode);
        const font = fontMatters(mode);
        for (const node of [$("fontFamilySelect"), document.querySelector('label[for="fontFamilySelect"]')]) node.hidden = !font;
        document.querySelector(".v5-scope").hidden = !["brat", "music", "beautiful"].includes(mode);
        document.querySelector(".v5-font-upload").hidden = !font && mode !== "beautiful";
        document.querySelector(".contrast-tool").hidden = scene;
        $("colorsMore").hidden = scene;
        syncPalettes();
        gallery.refresh();
        window.dispatchEvent(new Event("brat:style-shown"));
    }

    $("sceneCreditCopy").addEventListener("click", async event => {
        const button = event.currentTarget;
        if (!await copyText($("sceneCreditText").textContent).catch(() => false)) return;
        button.textContent = say("carCreditCopied");
        setTimeout(() => { button.textContent = say("carCreditCopy"); }, 1600);
    });

    // ---- 2 · Words that have no times yet
    function syncWords() {
        const kind = Spread.stateOf(lyricsInput.value), node = $("syncState");
        const count = kind === "timed" ? state.timeline.length || parseLRC(lyricsInput.value, startFromZeroCheckbox.checked).length : 0;
        node.dataset.state = kind;
        node.textContent = kind === "empty" ? say("syncEmpty") : kind === "missing" ? say("syncMissing") : say("syncReady").replace("{n}", count);
        $("syncChoices").hidden = kind !== "missing";
        $("syncNudge").hidden = kind !== "timed";
    }
    $("syncSpreadBtn").addEventListener("click", () => {
        const rows = Spread.spread(lyricsInput.value, { audio: state.audioAnalysis });
        if (!rows.length) return;
        commitRowsChange("spread lyrics", rows);
        syncWords();
        $("syncState").textContent = say("syncSpreadDone");
    });
    $("syncTapBtn").addEventListener("click", () => {
        $("plainLyricsInput").value = lyricsInput.value.split("\n").map(line => line.trim()).filter(Boolean).join("\n");
        $("tapBlock").open = true;
        $("startTapSyncBtn").focus();
        $("tapBlock").scrollIntoView({ block: "nearest" });
    });
    lyricsInput.addEventListener("input", syncWords);

    // A status line earns its place only once it has something to tell.
    const IDLE = { audioStatus: "noAudio", exportStatus: "noExport", exportEstimate: "estimateNA", searchStatus: "noSearch", backgroundStatus: "", projectFeatureStatus: "" };
    const quiet = new Map(Object.entries(IDLE).filter(([id]) => $(id)).map(([id, key]) =>
        [id, new Set(key ? ["en", "it", "ru", "zh"].map(language => window.BratI18n.translate(language, key)) : [$(id).textContent.trim(), window.BratItalianUI?.localize($(id).textContent.trim())])]));
    function syncIdle() {
        for (const [id, texts] of quiet) $(id).classList.toggle("is-idle", texts.has($(id).textContent.trim()));
        for (const id of ["waveformCanvas", "timelineCanvas"]) $(id).hidden = !state.audioAnalysis;
    }
    const watchStatus = new MutationObserver(syncIdle);

    // ---- Back / Next and the numbered steps
    let group = Tabs.groupOf(document.querySelector(".editor-tab.active")?.dataset.openTab || "type");
    function syncFooter() {
        const next = Tabs.neighbour(group, 1);
        $("stepBackBtn").hidden = !Tabs.neighbour(group, -1);
        $("stepNextBtn").hidden = !next;
        if (next) $("stepNextName").textContent = `: ${say(`step${next[0].toUpperCase()}${next.slice(1)}`)}`;
    }
    $("stepBackBtn").addEventListener("click", () => window.BratEditorNav.openTab(Tabs.neighbour(group, -1)));
    $("stepNextBtn").addEventListener("click", () => window.BratEditorNav.openTab(Tabs.neighbour(group, 1)));
    window.addEventListener("brat:editor-tab", event => { group = event.detail.group; syncFooter(); });

    // ---- Shape buttons above the preview
    const shapes = [...document.querySelectorAll(".stage-shapes [data-preset-quick]")];
    function syncShapes() {
        const value = formatPresetSelect.value === "story" ? "vertical" : formatPresetSelect.value === "cover" ? "square" : formatPresetSelect.value;
        shapes.forEach(shape => shape.setAttribute("aria-pressed", String(shape.dataset.presetQuick === value)));
    }
    formatPresetSelect.addEventListener("change", syncShapes);

    // ---- The timeline folds away until there is something in it
    const KEY = "bratAnimator.timeline.open", dock = $("studioTimelineDock"), toggle = $("timelineToggle");
    const clipCount = () => (window.BratMultitrackHost?.snapshot()?.tracks || []).reduce((sum, track) => sum + track.clips.length, 0);
    let wanted = null, clips = 0;
    try { wanted = localStorage.getItem(KEY); } catch (_) { /* The timeline still folds without storage. */ }
    function setTimeline(open, remember) {
        document.body.classList.toggle("timeline-closed", !open);
        toggle.setAttribute("aria-expanded", String(open));
        $("timelineNote").hidden = open || clips > 0;
        document.body.classList.toggle("timeline-empty", !clips);
        if (remember) { wanted = open ? "yes" : "no"; try { localStorage.setItem(KEY, wanted); } catch (_) { /* Same as above. */ } }
        if (open) window.BratTimelineUI?.render();
    }
    function syncTimeline() {
        const before = clips;
        clips = clipCount();
        if (clips > before) setTimeline(true); // something just arrived: show it
        else if (!clips && before) setTimeline(wanted === "yes");
        document.body.classList.toggle("timeline-empty", !clips);
        $("timelineNote").hidden = clips > 0 || toggle.getAttribute("aria-expanded") === "true";
    }
    toggle.addEventListener("click", () => setTimeline(toggle.getAttribute("aria-expanded") !== "true", true));
    dock.addEventListener("dragover", () => { if (document.body.classList.contains("timeline-closed")) setTimeline(true); });
    window.addEventListener("brat:multitrack-changed", syncTimeline);

    // ---- Keep up with changes made anywhere else (undo, opening a project, type)
    let waiting = false;
    function refresh() {
        if (waiting) return;
        waiting = true;
        queueMicrotask(() => { waiting = false; syncStyle(); syncShapes(); });
    }
    const baseWrite = writeStyleControls;
    writeStyleControls = function (...args) { const result = baseWrite(...args); refresh(); return result; };
    const baseRead = readStyleControls;
    readStyleControls = function (...args) { const result = baseRead(...args); refresh(); return result; };
    const baseMeta = updateMeta;
    updateMeta = function (...args) { const result = baseMeta(...args); syncWords(); return result; };
    document.addEventListener("brat:type", refresh);

    const baseLanguage = window.BratI18n.applyLanguage;
    function titles() {
        document.querySelectorAll("[data-i18n-title]").forEach(node => { node.title = say(node.dataset.i18nTitle); });
    }
    window.BratI18n.applyLanguage = function (language) {
        const result = baseLanguage(language);
        titles(); syncStyle(); syncWords(); syncFooter();
        return result;
    };

    clips = clipCount();
    setTimeline(wanted ? wanted === "yes" : clips > 0);
    titles(); syncStyle(); syncWords(); syncFooter(); syncShapes(); syncIdle();
    for (const id of quiet.keys()) watchStatus.observe($(id), { childList: true, characterData: true, subtree: true });
    window.BratEditorSteps = Object.freeze({ refresh, applyPalette, setTimeline });
})();
