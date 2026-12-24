/* The four steps of the editor, written as a plan: each step is a list of cards,
 * each card shows the few controls most people need and keeps the others under
 * "More options". Existing nodes are moved out of #panelParts, never cloned, so
 * their ids and listeners stay attached. What nobody asks for stays in there.
 */
(function () {
    "use strict";
    const $ = id => document.getElementById(id);
    const parts = $("panelParts");
    if (!parts || document.body.dataset.inspectorLayout === "organized") return;
    const say = key => window.BratI18n?.t?.(key) || key;

    function make(tag, className, key) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (key) { node.dataset.i18n = key; node.textContent = say(key); }
        return node;
    }
    // Gives an existing node a text of the new dictionary.
    function retext(node, key) {
        if (!node) return node;
        delete node.dataset.v5Key;
        node.dataset.i18n = key;
        node.textContent = say(key);
        return node;
    }
    // One labelled control on its own row: keeps the label and the output it already has.
    function field(id, key, className = "") {
        const control = $(id);
        if (!control) return null;
        const around = control.closest("label"), own = around || document.querySelector(`label[for="${id}"]`);
        const output = document.querySelector(`output[for="${id}"]`), box = make("div", `step-field ${className}`.trim());
        const label = around ? make("label") : own || make("label");
        label.htmlFor = id;
        label.classList.remove("label");
        if (key) retext(label, key);
        else if (around) label.textContent = [...around.childNodes].filter(node => node.nodeType === 3 || node.tagName === "SPAN").map(node => node.childNodes.length > 1 ? node.firstElementChild?.textContent || "" : node.textContent).join(" ").trim();
        const old = around?.querySelector("[data-i18n]")?.dataset.i18n;
        if (!key && old) retext(label, old);
        const head = make("div", "step-label");
        head.append(label);
        if (output) head.append(output);
        box.append(head, control);
        if (around) around.remove();
        return box;
    }
    function tick(id, key) {
        const box = $(id)?.closest(".inline-check");
        if (box && key) retext(box.querySelector("label"), key);
        return box;
    }
    function button(id, key, className) {
        const node = $(id);
        if (node && key) retext(node, key);
        if (node && className) node.classList.add(...className.split(" "));
        return node;
    }
    function row(...children) { const node = make("div", "step-row"); node.append(...children.filter(Boolean)); return node; }
    function pick(...ids) { return ids.map(id => (id[0] === "#" || id[0] === "." ? parts.querySelector(id) : $(id))).filter(Boolean); }
    function more(key, children, { part, group } = {}) {
        const node = make("details", "step-more"), body = make("div", "step-more-body");
        body.append(...children.flat().filter(Boolean));
        node.append(make("summary", "", key), body);
        if (part) node.dataset.part = part;
        if (group) node.dataset.layoutGroup = group;
        return node;
    }
    function card(key, note, children, { part, group, tone } = {}) {
        const node = make("section", `step-card${tone ? ` is-${tone}` : ""}`), title = make("h3", "", key);
        title.id = `card-${key}`;
        node.setAttribute("aria-labelledby", title.id);
        node.append(title);
        if (note) node.append(make("p", "step-note", note));
        node.append(...children.flat().filter(Boolean));
        if (part) node.dataset.part = part;
        if (group) node.dataset.layoutGroup = group;
        return node;
    }
    // An old block that is now the body of a card: its own title would repeat the heading.
    function bare(id) {
        const node = $(id);
        node?.querySelector(":scope > legend")?.classList.add("visually-hidden");
        node?.classList.add("step-bare");
        return node;
    }

    // ---- 1 · Type
    const gallery = make("div"); gallery.id = "typeGallery";
    $("step-type").append(make("h2", "step-title", "typeTitle"), make("p", "step-lead", "typeNote"), gallery);

    // ---- 2 · Words and music
    const songDrop = retext($("audioDropZone"), "musicDrop");
    songDrop.classList.add("step-drop");
    $("audioFileInput").classList.add("visually-hidden"); $("audioFileInput").tabIndex = -1;
    document.querySelector('label[for="audioFileInput"]')?.classList.add("visually-hidden");
    const loadLink = button("loadAudioUrlBtn", "musicLinkLoad");
    const link = field("audioUrlInput", "musicLink"); link.append(loadLink); link.classList.add("has-button");
    parts.querySelector(".audio-url-row")?.remove();
    const music = card("musicTitle", "musicNote", [
        document.querySelector('label[for="audioFileInput"]'), $("audioFileInput"), songDrop, $("audioStatus"), $("syncMediaMount"), $("waveformCanvas"), $("timelineCanvas"),
        more("moreOptions", [link, tick("useAudioTimingCheckbox"), $("beatSettings"),
            more("keepVideo", pick("youtubeStatus", "youtubeResults"), { part: "video" })])
    ], { part: "music" });

    const search = field("searchQueryInput", "wordsFind"); search.append(button("searchSongBtn", "wordsFindButton", "primary")); search.classList.add("has-button");
    const lyricsFile = retext($("lrcDropZone"), "wordsFile");
    lyricsFile.classList.add("step-link");
    const help = parts.querySelector('[data-i18n="lyricsImportHelp"]');
    const words = card("wordsTitle", "", [
        search, $("searchStatus"), $("lrclibResults"), $("searchSourceCredit"),
        field("lyricsInput", "wordsWrite"), lyricsFile, $("lyricsImportStatus"), $("lyricsSourceCredit"),
        more("moreOptions", [field("lyricsProviderSelect", "wordsSource"), row(button("clearResultsBtn")),
            make("h4", "", "cleanTitle"), row(...pick("lowercaseLyricsBtn", "cleanLrcBtn", "normalizeLrcBtn", "copyLrcBtn", "starterLrcBtn")), help])
    ], { part: "lyrics" });

    const syncState = make("p", "sync-state"); syncState.id = "syncState"; syncState.setAttribute("role", "status");
    const spread = make("button", "primary", "syncSpread"); spread.id = "syncSpreadBtn"; spread.type = "button";
    const tapOpen = make("button", "", "syncTap"); tapOpen.id = "syncTapBtn"; tapOpen.type = "button";
    const choices = row(spread, tapOpen); choices.id = "syncChoices"; choices.hidden = true;
    const nudge = make("div", "sync-nudge"); nudge.id = "syncNudge"; nudge.hidden = true;
    nudge.append(make("span", "", "syncNudge"), row(button("shiftBackBtn", "syncEarlier"), button("shiftForwardBtn", "syncLater")));
    const tap = more("tapTitle", [make("p", "step-note", "tapNote"), $("plainLyricsInput"), row(button("startTapSyncBtn", "tapStart"), button("finishTapSyncBtn", "tapDone")),
        button("tapNextLineBtn", "tapNext", "tap-big"), $("tapSyncStatus")], { part: "tap" });
    tap.id = "tapBlock";
    const lines = $("lrcSearchInput").closest("details");
    lines.open = false; lines.className = "step-more"; lines.dataset.part = "timing-lines"; retext(lines.querySelector("summary"), "linesTitle");
    const speed = field("timingSpeedInput", "timingSpeed");
    const sync = card("syncTitle", "", [
        syncState, choices, nudge, tap,
        more("moreOptions", [lines, make("h4", "", "speedTitle"), speed, $("timingSpeedHelp"), tick("startFromZeroCheckbox"), $("translationSettings"), $("meta"), $("timingReport")])
    ], { part: "timing" });

    const add = parts.querySelector('label[for="mtImportMediaInput"]'), addText = make("span", "", "mediaAdd");
    [...add.childNodes].forEach(node => { if (node.nodeType === 3) node.remove(); });
    add.prepend(addText); add.classList.add("step-drop");
    const inside = selector => { let node = parts.querySelector(selector); const root = $("section-tracks"); while (node && node.parentElement !== root) node = node.parentElement; return node; };
    const group = (name, label, selectors) => {
        const node = make("fieldset", "step-group"), title = make("legend"); title.textContent = label;
        node.dataset.layoutGroup = name; node.append(title, ...selectors.map(inside).filter(Boolean));
        return node;
    };
    const media = card("mediaTitle", "mediaNote", [
        add,
        group("track-audio", "Audio properties", ["#mtTrackVolume", "#mtAudioStatus"]),
        group("track-visual", "Visual properties", ["#mtClipText"]),
        more("mediaTracks", [
            group("track-clips", "Select & arrange clips", ["#mtClipList", "#mtClipKind", "#mtAddClip", "#mtSplitClip"]),
            group("track-sources", "Import & organize tracks", ["#mtTrackType", "#mtTrackList", "#mtTrackName"])
        ], { group: "track-manager" }),
        inside("#mtStatus")
    ], { part: "tracks" });
    $("step-text").append(music, words, sync, media);

    // ---- 3 · Style
    const swatches = make("div", "palette-row"); swatches.id = "paletteRow"; swatches.setAttribute("role", "group"); swatches.dataset.i18nAriaLabel = "colorsReady";
    const accent = field("scene3dAccentInput", "colorAccent", "is-colour"), second = field("gradientColorInput", "colorAccent", "is-colour");
    accent.id = "sceneAccentField"; second.id = "secondColourField";
    const colours = row(field("bgColorInput", "colorBack", "is-colour"), field("textColorInput", "colorWords", "is-colour"), second, accent);
    colours.classList.add("colour-pickers");
    const colorsMore = more("moreOptions", [parts.querySelector(".contrast-tool"), parts.querySelector(".effect-settings-grid")]);
    colorsMore.id = "colorsMore";
    const colors = card("colorsTitle", "", [swatches, colours, colorsMore], { part: "design", group: "style-colors" });

    const text = bare("textSettings"), ranges = text.querySelector(".text-settings-ranges"), upload = text.querySelector(".v5-font-upload"), scope = text.querySelector(".v5-scope");
    const appear = field("animationModeSelect", "lettersReveal"); appear.id = "revealField";
    const chunk = field("letterChunkSizeInput"); chunk.id = "chunkField";
    text.querySelector("#textSettingsHelp")?.classList.add("visually-hidden");
    text.querySelector("#textSizeHelp")?.classList.add("visually-hidden");
    parts.append(text.querySelector(".text-size-presets")); // the slider with A− and A+ says it all
    retext(text.querySelector('label[for="fontScaleInput"]'), "lettersSize");
    retext(text.querySelector('label[for="fontFamilySelect"]'), "lettersFont");
    text.append(more("moreOptions", [appear, chunk, make("h4", "", "lettersShape"), ranges, $("resetTextSettingsBtn"), upload, scope, $("entranceSettings")]));
    const letters = card("lettersTitle", "", [text], { part: "text", group: "style-typography" });

    const flow = parts.querySelector(".music-options"), flowBody = make("div", "flow-options");
    flowBody.id = "flowSettings";
    const dynamic = tick("beautifulDynamicBgCheckbox", "flowMove"), side = tick("beautifulSideVocalsCheckbox"), wordTick = tick("wordHighlightCheckbox");
    const only = (node, mode) => { if (node) node.dataset.flowMode = mode; return node; };
    flowBody.append(field("musicAlignSelect", "flowAlign"), only(dynamic, "beautiful"), only(field("beautifulMotionInput", "flowSpeed"), "beautiful"),
        only(field("beautifulDepthInput", "flowBlur"), "beautiful"), only(field("beautifulGlowInput", "flowGlow"), "beautiful"),
        more("moreOptions", [field("wordAnimationModeSelect"), field("wordAnimationColorInput", "", "is-colour"), field("wordAnimationIntensityInput"), wordTick,
            field("musicActiveScaleInput"), field("musicDimOpacityInput"), field("musicScrollPositionInput"), only(field("beautifulEdgeFadeInput"), "beautiful"), side, flow.querySelector(".beautiful-note")]));
    flow.remove();
    for (const node of [$("scene3dSceneSelect"), $("posterStyleSelect")]) node?.closest("label")?.classList.add("is-chosen-in-type");
    const options = card("optionsTitle", "", [$("musicModeNote"), flowBody, bare("scene3dSettings"), bare("kineticSettings"), bare("posterSettings")], { part: "options", group: "style-motion" });
    options.id = "typeOptions";

    const photoInput = $("backgroundFileInput"), photoBlock = photoInput.closest("details"), photoNote = photoBlock.querySelector(".mini-copy");
    const photoDrop = make("label", "step-drop"); photoDrop.append(make("span", "", "photoDrop"), photoInput);
    photoBlock.querySelector('label[for="backgroundFileInput"]')?.remove();
    const photoRanges = photoBlock.querySelector(".range-grid"), photoLink = row(...pick("backgroundUrlInput", "loadBackgroundUrlBtn"));
    const photo = card("photoTitle", "", [photoDrop, $("backgroundStatus"), row(button("clearBackgroundBtn", "photoRemove"), $("useArtworkBgBtn")),
        more("moreOptions", [field("backgroundTargetSelect"), photoRanges, photoLink, photoNote])], { group: "style-background" });
    photoBlock.remove();

    const library = $("presetNameInput").closest("details"), libraryBody = [...library.children].filter(node => node.tagName !== "SUMMARY");
    const looks = more("looksTitle", [row(button("randomStyleBtn", "looksSurprise")), field("themePresetSelect"), ...libraryBody], { group: "style-library" });
    library.remove();
    looks.classList.add("step-card", "is-closed");
    const canvasMore = more("menuView", [tick("safeZonesCheckbox"), field("previewZoomInput"), parts.querySelector(".canvas-summary-grid")], { part: "canvas" });
    canvasMore.classList.add("step-card", "is-closed");
    $("step-style").append(options, colors, letters, photo, looks, canvasMore);

    // ---- 4 · Export
    const exportButton = button("exportVideoBtn", "outButton", "export-big");
    const audioBox = parts.querySelector(".export-audio-option");
    const out = card("outTitle", "outNote", [
        field("exportContainerSelect", "outFile"), row(field("exportSizeSelect", "outQuality"), field("exportFpsSelect", "outFps")),
        tick("includeAudioInExportCheckbox", "outSound"), exportButton, $("exportProgress"), $("exportStatus"), $("exportEstimate"),
        row(button("exportPngBtn", "outStill")),
        more("moreOptions", [$("exportRangeSettings"), field("formatPresetSelect", "outShape"), make("h4", "", "outAudio"), audioBox?.querySelector(".range-grid"), $("exportAudioNote"),
            row(...pick("exportFramesBtn", "exportPreviewClipBtn"))], { group: "export-settings" }),
        more("outChecks", [$("exportPreflight"), $("compatPanel")], { group: "export-preflight" })
    ], { part: "export", group: "export-actions" });

    const jsonOut = $("exportProjectBtn"), jsonIn = $("importProjectInput").closest("label");
    const keep = card("keepTitle", "keepNote", [
        field("snapshotNameInput", "keepName"), row(button("saveSnapshotBtn", "keepSave", "primary")), $("projectFeatureStatus"), $("snapshotList"),
        more("keepFiles", [$("packageSettings")], { part: "bundle" }),
        more("keepMore", [row(...pick("duplicateProjectBtn", "shareProjectLinkBtn", "copyProjectJsonBtn"), jsonOut, jsonIn, $("clearSavedBtn"))])
    ], { part: "project", group: "project-snapshots" });
    $("step-export").append(out, keep);

    function syncTrackPropertyPanels() {
        const host = window.BratMultitrackHost;
        if (!host) return;
        const graph = host.snapshot();
        const track = graph.tracks.find(item => item.id === graph.selectedTrackId);
        const clip = track?.clips.find(item => item.id === graph.selectedClipId);
        const audio = media.querySelector('[data-layout-group="track-audio"]');
        const visual = media.querySelector('[data-layout-group="track-visual"]');
        audio.hidden = !clip || !["audio", "video"].includes(clip.kind);
        visual.hidden = !clip || !["text", "image", "video"].includes(clip.kind);
    }
    window.addEventListener("brat:multitrack-changed", syncTrackPropertyPanels);
    syncTrackPropertyPanels();
    document.body.dataset.inspectorLayout = "organized";
    window.BratI18n?.applyLanguage?.(window.BratI18n.getSavedLanguage());
})();
