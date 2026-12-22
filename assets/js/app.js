const LINE_TIMESTAMP_RE = /\[(\d+):(\d{2}(?:[.,]\d{1,3})?)\]/g;
        const INLINE_WORD_TIMESTAMP_RE = /<(\d+):(\d{2}(?:[.,]\d{1,3})?)>/g;
        const META_TAG_RE = /^\[(ar|ti|al|by|offset):([^\]]*)\]$/i;

        const INVIDIOUS_BASES = [
            "https://yewtu.be",
            "https://invidious.nerdvpn.de"
        ];

        const APPLE_LIKE_FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "SF Pro Rounded", "Helvetica Neue", "Segoe UI", system-ui, sans-serif';
        const BratCore = window.BratCore || {};
        const BratTiming = window.BratTiming;
        const BratMedia = window.BratMedia || {};
        const BratExport = window.BratExport || {};
        const BratMotion = window.BratMotion;
        const BratVideoSecurity = window.BratVideoSecurity;
        const BratKinetic = window.BratKinetic;
        const BratPoster = window.BratPoster;
        const BratTracks = window.BratTracks;
        const BratComposer = window.BratComposer;
        const BratAudioMixer = window.BratAudioMixer;
        const PROJECT_VERSION = BratCore.PROJECT_VERSION || 5;

        const previewCanvas = document.getElementById("previewCanvas");
        const previewCtx = previewCanvas.getContext("2d", {
            alpha: false
        });
        const panel = document.getElementById("panel");

        const togglePanelBtn = document.getElementById("togglePanelBtn");
        const loadDemoBtn = document.getElementById("loadDemoBtn");
        const startBtn = document.getElementById("startBtn");
        const playPauseBtn = document.getElementById("playPauseBtn");
        const restartBtn = document.getElementById("restartBtn");
        const resetBtn = document.getElementById("resetBtn");
        const bgBtn = document.getElementById("bgBtn");
        const darkBtn = document.getElementById("darkBtn");

        const searchQueryInput = document.getElementById("searchQueryInput");
        const searchSongBtn = document.getElementById("searchSongBtn");
        const clearResultsBtn = document.getElementById("clearResultsBtn");
        const searchStatus = document.getElementById("searchStatus");
        const lyricsProviderSelect = document.getElementById("lyricsProviderSelect");
        const lyricsImportStatus = document.getElementById("lyricsImportStatus");
        const lyricsSources = window.BratLyricsSources.createClient();
        let lyricsRequest = null;
        let lyricsRequestVersion = 0;
        const lrclibResults = document.getElementById("lrclibResults");
        const youtubeResults = document.getElementById("youtubeResults");
        const youtubeStatus = document.getElementById("youtubeStatus");

        const playerWrap = document.getElementById("playerWrap");
        const playerBox = document.getElementById("playerBox");
        const closePlayerBtn = document.getElementById("closePlayerBtn");

        const lyricsInput = document.getElementById("lyricsInput");
        const audioFileInput = document.getElementById("audioFileInput");
        const audioUrlInput = document.getElementById("audioUrlInput");
        const loadAudioUrlBtn = document.getElementById("loadAudioUrlBtn");
        const audioStatus = document.getElementById("audioStatus");
        const useAudioTimingCheckbox = document.getElementById("useAudioTimingCheckbox");
        const timingSpeedInput = document.getElementById("timingSpeedInput");
        const timingSpeedValue = document.getElementById("timingSpeedValue");
        const startFromZeroCheckbox = document.getElementById("startFromZeroCheckbox");

        const exportVideoBtn = document.getElementById("exportVideoBtn");
        const exportPngBtn = document.getElementById("exportPngBtn");
        const exportSizeSelect = document.getElementById("exportSizeSelect");
        const exportFpsSelect = document.getElementById("exportFpsSelect");
        const includeAudioInExportCheckbox = document.getElementById("includeAudioInExportCheckbox");
        const exportAudioVolumeInput = document.getElementById("exportAudioVolumeInput");
        const exportAudioFadeInInput = document.getElementById("exportAudioFadeInInput");
        const exportAudioFadeOutInput = document.getElementById("exportAudioFadeOutInput");
        const exportAudioNote = document.getElementById("exportAudioNote");
        const exportStatus = document.getElementById("exportStatus");
        const exportEstimate = document.getElementById("exportEstimate");

        const meta = document.getElementById("meta");
        const clearSavedBtn = document.getElementById("clearSavedBtn");
        const lrcDropZone = document.getElementById("lrcDropZone");
        const audioDropZone = document.getElementById("audioDropZone");
        const exportProgress = document.getElementById("exportProgress");
        const compatFastMp4 = document.getElementById("compatFastMp4");
        const compatMediaRecorder = document.getElementById("compatMediaRecorder");
        const compatRecommendation = document.getElementById("compatRecommendation");
        const langButtons = document.querySelectorAll(".lang-btn");
        const stageWrap = document.querySelector(".stage-wrap");
        const formatPresetSelect = document.getElementById("formatPresetSelect");
        const themePresetSelect = document.getElementById("themePresetSelect");
        const animationModeSelect = document.getElementById("animationModeSelect");
        const lyricsDisplayModeSelect = document.getElementById("lyricsDisplayModeSelect");
        const musicAlignSelect = document.getElementById("musicAlignSelect");
        const wordHighlightCheckbox = document.getElementById("wordHighlightCheckbox");
        const musicActiveScaleInput = document.getElementById("musicActiveScaleInput");
        const musicDimOpacityInput = document.getElementById("musicDimOpacityInput");
        const musicScrollPositionInput = document.getElementById("musicScrollPositionInput");
        const wordAnimationModeSelect = document.getElementById("wordAnimationModeSelect");
        const wordAnimationIntensityInput = document.getElementById("wordAnimationIntensityInput");
        const wordAnimationColorInput = document.getElementById("wordAnimationColorInput");
        const beautifulDynamicBgCheckbox = document.getElementById("beautifulDynamicBgCheckbox");
        const beautifulSideVocalsCheckbox = document.getElementById("beautifulSideVocalsCheckbox");
        const beautifulMotionInput = document.getElementById("beautifulMotionInput");
        const beautifulDepthInput = document.getElementById("beautifulDepthInput");
        const beautifulGlowInput = document.getElementById("beautifulGlowInput");
        const beautifulEdgeFadeInput = document.getElementById("beautifulEdgeFadeInput");
        const bgColorInput = document.getElementById("bgColorInput");
        const textColorInput = document.getElementById("textColorInput");
        const backgroundFillTypeSelect = document.getElementById("backgroundFillTypeSelect");
        const gradientOptions = document.getElementById("gradientOptions");
        const gradientColorInput = document.getElementById("gradientColorInput");
        const gradientAngleInput = document.getElementById("gradientAngleInput");
        const colorSwapEnabledCheckbox = document.getElementById("colorSwapEnabledCheckbox");
        const colorSwapOptions = document.getElementById("colorSwapOptions");
        const colorSwapUnitSelect = document.getElementById("colorSwapUnitSelect");
        const colorSwapIntervalInput = document.getElementById("colorSwapIntervalInput");
        const colorSwapHint = document.getElementById("colorSwapHint");
        const fontFamilySelect = document.getElementById("fontFamilySelect");
        const fontScaleInput = document.getElementById("fontScaleInput");
        const fontScaleValue = document.getElementById("fontScaleValue");
        const textSizeDecreaseBtn = document.getElementById("textSizeDecreaseBtn");
        const textSizeIncreaseBtn = document.getElementById("textSizeIncreaseBtn");
        const resetTextSettingsBtn = document.getElementById("resetTextSettingsBtn");
        const blurInput = document.getElementById("blurInput");
        const verticalPositionInput = document.getElementById("verticalPositionInput");
        const stretchInput = document.getElementById("stretchInput");
        const letterSpacingInput = document.getElementById("letterSpacingInput");
        const letterChunkSizeInput = document.getElementById("letterChunkSizeInput");
        const lineSpacingInput = document.getElementById("lineSpacingInput");
        const randomStyleBtn = document.getElementById("randomStyleBtn");
        const safeZonesCheckbox = document.getElementById("safeZonesCheckbox");
        const fullscreenBtn = document.getElementById("fullscreenBtn");
        const backgroundFileInput = document.getElementById("backgroundFileInput");
        const backgroundTargetSelect = document.getElementById("backgroundTargetSelect");
        const backgroundUrlInput = document.getElementById("backgroundUrlInput");
        const loadBackgroundUrlBtn = document.getElementById("loadBackgroundUrlBtn");
        const clearBackgroundBtn = document.getElementById("clearBackgroundBtn");
        const useArtworkBgBtn = document.getElementById("useArtworkBgBtn");
        const bgMediaOpacityInput = document.getElementById("bgMediaOpacityInput");
        const bgMediaBlurInput = document.getElementById("bgMediaBlurInput");
        const bgMediaBrightnessInput = document.getElementById("bgMediaBrightnessInput");
        const bgMediaSaturationInput = document.getElementById("bgMediaSaturationInput");
        const bgMediaScaleInput = document.getElementById("bgMediaScaleInput");
        const bgMediaPositionXInput = document.getElementById("bgMediaPositionXInput");
        const bgMediaPositionYInput = document.getElementById("bgMediaPositionYInput");
        const backgroundStatus = document.getElementById("backgroundStatus");
        const presetNameInput = document.getElementById("presetNameInput");
        const savePresetBtn = document.getElementById("savePresetBtn");
        const userPresetSelect = document.getElementById("userPresetSelect");
        const loadPresetBtn = document.getElementById("loadPresetBtn");
        const deletePresetBtn = document.getElementById("deletePresetBtn");
        const exportPresetBtn = document.getElementById("exportPresetBtn");
        const importPresetInput = document.getElementById("importPresetInput");
        const presetStatus = document.getElementById("presetStatus");
        const lrcRows = document.getElementById("lrcRows");
        const lrcSearchInput = document.getElementById("lrcSearchInput");
        const refreshEditorBtn = document.getElementById("refreshEditorBtn");
        const applyEditorBtn = document.getElementById("applyEditorBtn");
        const addLrcRowBtn = document.getElementById("addLrcRowBtn");
        const syncCurrentRowBtn = document.getElementById("syncCurrentRowBtn");
        const splitLrcRowBtn = document.getElementById("splitLrcRowBtn");
        const mergeLrcRowBtn = document.getElementById("mergeLrcRowBtn");
        const moveLrcUpBtn = document.getElementById("moveLrcUpBtn");
        const moveLrcDownBtn = document.getElementById("moveLrcDownBtn");
        const duplicateLrcRowBtn = document.getElementById("duplicateLrcRowBtn");
        const playSelectedRowBtn = document.getElementById("playSelectedRowBtn");
        const timingOffsetInput = document.getElementById("timingOffsetInput");
        const shiftSelectedBackBtn = document.getElementById("shiftSelectedBackBtn");
        const shiftSelectedForwardBtn = document.getElementById("shiftSelectedForwardBtn");
        const shiftAllByInputBtn = document.getElementById("shiftAllByInputBtn");
        const undoBtn = document.getElementById("undoBtn");
        const redoBtn = document.getElementById("redoBtn");
        const plainLyricsInput = document.getElementById("plainLyricsInput");
        const startTapSyncBtn = document.getElementById("startTapSyncBtn");
        const tapNextLineBtn = document.getElementById("tapNextLineBtn");
        const finishTapSyncBtn = document.getElementById("finishTapSyncBtn");
        const tapSyncStatus = document.getElementById("tapSyncStatus");
        const syncMediaMount = document.getElementById("syncMediaMount");
        const waveformCanvas = document.getElementById("waveformCanvas");
        const timelineCanvas = document.getElementById("timelineCanvas");
        const cleanLrcBtn = document.getElementById("cleanLrcBtn");
        const lowercaseLyricsBtn = document.getElementById("lowercaseLyricsBtn");
        const normalizeLrcBtn = document.getElementById("normalizeLrcBtn");
        const shiftBackBtn = document.getElementById("shiftBackBtn");
        const shiftForwardBtn = document.getElementById("shiftForwardBtn");
        const exportFramesBtn = document.getElementById("exportFramesBtn");
        const exportPreviewClipBtn = document.getElementById("exportPreviewClipBtn");
        const exportProjectBtn = document.getElementById("exportProjectBtn");
        const importProjectInput = document.getElementById("importProjectInput");
        const copyLrcBtn = document.getElementById("copyLrcBtn");
        const starterLrcBtn = document.getElementById("starterLrcBtn");
        const snapshotNameInput = document.getElementById("snapshotNameInput");
        const saveSnapshotBtn = document.getElementById("saveSnapshotBtn");
        const duplicateProjectBtn = document.getElementById("duplicateProjectBtn");
        const shareProjectLinkBtn = document.getElementById("shareProjectLinkBtn");
        const copyProjectJsonBtn = document.getElementById("copyProjectJsonBtn");
        const projectFeatureStatus = document.getElementById("projectFeatureStatus");
        const snapshotList = document.getElementById("snapshotList");
        const previewZoomInput = document.getElementById("previewZoomInput");
        const commandPalette = document.getElementById("commandPalette");
        const commandPaletteInput = document.getElementById("commandPaletteInput");
        const commandPaletteList = document.getElementById("commandPaletteList");
        const recoveryBanner = document.getElementById("recoveryBanner");
        const recoveryKeepBtn = document.getElementById("recoveryKeepBtn");
        const recoveryDiscardBtn = document.getElementById("recoveryDiscardBtn");

        const SNAPSHOT_STORAGE_KEY = "bratAnimator.snapshots.v1";
        const USER_PRESET_STORAGE_KEY = "bratAnimator.presets.v1";
        const MEDIA_DB_NAME = "bratAnimator.media.v1";
        const MEDIA_STORE_NAME = "media";
        const UNDO_LIMIT = 60;

        // Phase 1: persist the active guest workspace in IndexedDB. Account switching
        // and multi-project library navigation are introduced in later phases.
        let workspaceOwner = "guest";
        const ACTIVE_PREFIX = "bratAnimator.workspace.active.";
        function lastProjectId(owner) {
            try { return localStorage.getItem(ACTIVE_PREFIX + owner) === "temporary" ? "temporary" : "current"; }
            catch (_) { return "current"; }
        }
        let workspaceProjectId = lastProjectId(workspaceOwner);
        function setWorkspaceProjectId(projectId) {
            workspaceProjectId = projectId === "temporary" ? "temporary" : "current";
            try { localStorage.setItem(ACTIVE_PREFIX + workspaceOwner, workspaceProjectId); } catch (_) {}
        }
        function makeWorkspaceAutosave() {
            return window.BratWorkspace.createAutosave({
                store: workspaceStore,
                ownerId: workspaceOwner,
                projectId: workspaceProjectId,
                delay: 700,
                onStatus: announceWorkspaceStatus,
                onError: (error, payload) => {
                    console.warn("IndexedDB autosave failed", error);
                    writeLegacyFallback(payload, error);
                }
            });
        }
        let workspaceBootPromise = null;
        const isGuestOwner = () => workspaceOwner === "guest";
        const getFallbackKey = () => workspaceProjectId === "temporary" ? "bratAnimator.workspace.tempFallback." + workspaceOwner : isGuestOwner() ? WORKSPACE_LEGACY_KEYS[0] : "bratAnimator.workspace.fallback." + workspaceOwner;
        const getFallbackTimeKey = () => workspaceProjectId === "temporary" ? "bratAnimator.workspace.tempFallbackAt." + workspaceOwner : isGuestOwner() ? WORKSPACE_FALLBACK_TIME_KEY : "bratAnimator.workspace.fallbackAt." + workspaceOwner;
        const WORKSPACE_LEGACY_KEYS = ["bratAnimator.project.v5", "bratAnimator.project.v4", "bratAnimator.project.v3", "bratAnimator.project.v2"];
        const WORKSPACE_FALLBACK_TIME_KEY = "bratAnimator.workspace.fallbackAt.v1";
        const WORKSPACE_HAS_SAVED_KEY = "bratAnimator.workspace.hasSaved.v1";
        const workspaceStore = window.BratWorkspace?.createStore() || null;
        let workspaceAutosave = null;
        let workspaceReady = false;
        let workspaceTouchedDuringBoot = false;
        let workspaceEarlyDirty = null;
        let workspaceDiscardGeneration = 0;
        let workspaceResetting = false;

        ["input", "pointerdown", "keydown"].forEach(type => {
            document.addEventListener(type, () => {
                if (!workspaceReady) workspaceTouchedDuringBoot = true;
            }, { capture: true });
        });

        function announceWorkspaceStatus(status, error = null) {
            const badge = document.getElementById("autosaveBadge");
            if (!badge) return;
            const labels = {
                ready: "local workspace ready",
                pending: "unsaved changes",
                saving: "saving locally…",
                saved: "saved locally",
                cleared: "local save cleared",
                fallback: "saved in browser fallback",
                error: "save failed — export a backup"
            };
            badge.textContent = labels[status] || status;
            badge.dataset.workspaceStatus = status;
            badge.title = error?.message || "Projects stay on this device; signing in does not synchronize them.";
            if (status === "saved") {
                try {
                    localStorage.setItem(WORKSPACE_HAS_SAVED_KEY, "1");
                    window.dispatchEvent(new CustomEvent("brat:local-save", { detail: { ownerId: workspaceOwner, projectId: workspaceProjectId } }));
                    if (isGuestOwner() && workspaceProjectId === "current") {
                        for (const key of WORKSPACE_LEGACY_KEYS) localStorage.removeItem(key);
                    } else {
                        // A temporary save must never erase the guest's active
                        // permanent-project recovery copy.
                        localStorage.removeItem(getFallbackKey());
                    }
                    localStorage.removeItem(getFallbackTimeKey());
                } catch (_) {}
            }
        }

        function writeLegacyFallback(payload, error = null) {
            try {
                localStorage.setItem(getFallbackKey(), JSON.stringify(payload));
                localStorage.setItem(getFallbackTimeKey(), String(Date.now()));
                announceWorkspaceStatus("fallback", error);
                return true;
            } catch (fallbackError) {
                console.warn("local recovery fallback failed", fallbackError);
                announceWorkspaceStatus("error", fallbackError);
                return false;
            }
        }

        async function initializeLocalWorkspace(sharedProject, legacyProject) {
            if (!workspaceStore) {
                workspaceReady = true;
                announceWorkspaceStatus("fallback");
                return;
            }
            const generation = workspaceDiscardGeneration;
            let existing = null;
            let readError = null;
            try {
                existing = await workspaceStore.getProject(workspaceOwner, workspaceProjectId);
            } catch (error) {
                readError = error;
                console.warn("IndexedDB workspace could not be read; localStorage recovery remains available", error);
            }
            if (generation !== workspaceDiscardGeneration) return;

            const fallbackAt = Number(localStorage.getItem(getFallbackTimeKey())) || 0;
            const fallbackIsNewer = Boolean(legacyProject && existing && fallbackAt > existing.updatedAt);
            const toRestore = fallbackIsNewer ? legacyProject : existing?.payload;
            const hadEarlyEdits = Boolean(workspaceEarlyDirty);
            workspaceAutosave = makeWorkspaceAutosave();
            workspaceReady = true;

            if (!sharedProject && !hadEarlyEdits && toRestore) {
                if (restoreProjectSettings(toRestore)) {
                    showRecoveryBanner();
                    syncEffectControlState();
                    renderLrcRows();
                    applyFormatPreset();
                    applyPreviewZoom();
                    syncExportAudioOption();
                    updateBackgroundStatus();
                    updateMeta();
                    updateExportEstimate();
                    renderTimeline();
                    renderPreviewAt(0);
                }
            }
            if (workspaceEarlyDirty) {
                workspaceAutosave.schedule(workspaceEarlyDirty);
                workspaceEarlyDirty = null;
            } else if (!sharedProject && legacyProject && workspaceProjectId === "current" && (!existing || fallbackIsNewer)) {
                // A successful IndexedDB write removes the legacy copy; failures retain it.
                workspaceAutosave.schedule(legacyProject);
            } else if (readError) {
                announceWorkspaceStatus("fallback", readError);
            } else {
                announceWorkspaceStatus("ready");
            }
        }

        const state = {
            multitrack: BratTracks.empty(),
            lyricRows: [],
            seed: 1337,
            fonts: [],
            beatEffects: { enabled: false, source: "audio", bpm: 120, offset: 0, pulse: 0.03, textPulse: true, backgroundZoom: false, colorCycle: false },
            exportRange: { enabled: false, start: 0, end: null },
            timeline: [],
            isPlaying: false,
            animationFrame: null,
            playStartMs: null,
            pausedElapsedSec: 0,
            selectedSong: null,
            selectedVideoId: null,
            selectedVideoBase: null,
            audioBuffer: null,
            audioAnalysis: null,
            timing: { speed: 1 },
            audioFileName: "",
            audioObjectUrl: "",
            audioRemoteUrl: "",
            theme: "green",
            language: "en",
            formatPreset: "square",
            animationMode: "typewriter",
            includeAudioInExport: true,
            selectedLrcRowIndex: 0,
            selectedLrcRowIndexes: new Set(),
            lrcClipboardRows: [],
            undoStack: [],
            redoStack: [],
            dragEdit: null,
            previewZoom: 1,
            audio: {
                includeInExport: true,
                volume: 1,
                fadeIn: 0,
                fadeOut: 0,
                source: "local",
                url: "",
                mediaKind: "audio"
            },
            metadata: {
                trackName: "",
                artistName: "",
                albumName: "",
                duration: 0,
                artworkUrl: "",
                thumbnailUrl: "",
                source: ""
            },
            background: {
                kind: "none",
                target: "background",
                assetId: "",
                url: "",
                name: "",
                opacity: 1,
                blur: 0,
                brightness: 1,
                saturation: 1,
                scale: 1,
                positionX: 0.5,
                positionY: 0.5
            },
            backgroundElement: null,
            backgroundObjectUrl: "",
            backgroundExportSafe: true,
            dirty: {
                timeline: true,
                render: true,
                waveform: true
            },
            tapSync: {
                active: false,
                startedAt: 0,
                lines: [],
                stamps: [],
                index: 0
            },
            style: {
                bgColor: "#8ACE00",
                textColor: "#000000",
                backgroundFill: {
                    type: "solid",
                    color2: "#315f4b",
                    angle: 135
                },
                colorSwap: {
                    enabled: false,
                    unit: "line",
                    interval: 1
                },
                fontFamily: "Arial Narrow, Arial, Helvetica Neue Condensed, sans-serif",
                fontScale: 1,
                blur: 1.05,
                verticalPosition: 0,
                stretch: 0.94,
                letterSpacing: 0,
                letterChunkSize: 2,
                lineSpacing: 0.92,
                lyricsMode: "brat",
                kineticWords: 6,
                kineticVariation: 72,
                kineticMotion: 55,
                posterLook: "auto",
                posterWipe: "first",
                posterStar: true,
                posterStyle: "cards",
                posterFlash: true,
                posterNotes: true,
                posterMotion: 1,
                scene3dScene: "chrome",
                scene3dReact: 1,
                scene3dCamera: 1,
                scene3dGlow: 1,
                scene3dWords: "auto",
                scene3dFont: "scene",
                musicAlign: "left",
                musicWordHighlight: true,
                musicActiveScale: 1.16,
                musicDimOpacity: 0.34,
                musicScrollPosition: 0.50,
                wordAnimation: {
                    mode: "progress",
                    intensity: 0.7,
                    color: "#ffffff"
                },
                beautifulDynamicBg: true,
                beautifulSideVocals: true,
                beautifulMotion: 0.72,
                beautifulDepth: 0.86,
                beautifulGlow: 0.84,
                beautifulEdgeFade: 0.82,
                safeZones: false
            },
            exportInProgress: false
        };

        const demoLyrics = `[00:21.62] y dime que me amas aunque no lo digas con palabras
[00:24.48] yo sé que en esa pausa también hay algo
[00:27.28] aunque no haya puntuación la frase respira igual
[00:29.56] y por eso no quiero que tutta la línea salga junta`;

        let sharedAudioContext = null;
        let syncAudio = null;

        function clamp(value, min, max) {
            return Math.min(max, Math.max(min, value));
        }

        function migrateProjectPayload(payload) {
            if (BratCore.migrateProjectPayload) {
                return BratCore.migrateProjectPayload(payload);
            }
            const audioName = payload?.audio?.name || "";
            const audioUrl = payload?.audio?.url || "";
            return {
                ...(payload || {}),
                version: PROJECT_VERSION,
                audio: {
                    includeInExport: payload?.audio?.includeInExport ?? payload?.includeAudioInExport ?? true,
                    volume: clamp(Number(payload?.audio?.volume ?? 1), 0, 2),
                    fadeIn: clamp(Number(payload?.audio?.fadeIn ?? 0), 0, 30),
                    fadeOut: clamp(Number(payload?.audio?.fadeOut ?? 0), 0, 30),
                    source: payload?.audio?.source || "local",
                    url: audioUrl,
                    assetId: payload?.audio?.assetId || "",
                    name: audioName,
                    mediaKind: payload?.audio?.mediaKind || inferAudioMediaKind(audioName, audioUrl)
                },
                metadata: payload?.metadata || {},
                background: payload?.background || { kind: "none" },
                style: {
                    ...(payload?.style || {}),
                    backgroundFill: BratCore.normalizeBackgroundFill
                        ? BratCore.normalizeBackgroundFill(payload?.style?.backgroundFill)
                        : { type: "solid", color2: "#315f4b", angle: 135 },
                    colorSwap: BratCore.normalizeColorSwap
                        ? BratCore.normalizeColorSwap(payload?.style?.colorSwap)
                        : { enabled: false, unit: "line", interval: 1 },
                    wordAnimation: payload?.style?.wordAnimation || { mode: "progress", intensity: 0.7, color: "#ffffff" }
                }
            };
        }

        function getAudioSettingsFromControls() {
            state.audio = {
                includeInExport: includeAudioInExportCheckbox?.checked !== false,
                volume: clamp((Number(exportAudioVolumeInput?.value) || 100) / 100, 0, 2),
                fadeIn: clamp((Number(exportAudioFadeInInput?.value) || 0) / 100, 0, 10),
                fadeOut: clamp((Number(exportAudioFadeOutInput?.value) || 0) / 100, 0, 10),
                source: state.audio?.source || "local",
                url: state.audio?.url || state.audioRemoteUrl || "",
                assetId: state.audio?.assetId || "",
                name: state.audio?.name || state.audioFileName || "",
                mediaKind: state.audio?.mediaKind || inferAudioMediaKind(state.audio?.name || state.audioFileName || "", state.audio?.url || state.audioRemoteUrl || "")
            };
            state.includeAudioInExport = state.audio.includeInExport;
            return state.audio;
        }

        function writeAudioControls(audio = state.audio) {
            const next = migrateProjectPayload({ audio }).audio;
            state.audio = next;
            state.includeAudioInExport = next.includeInExport;
            if (includeAudioInExportCheckbox) includeAudioInExportCheckbox.checked = next.includeInExport !== false;
            if (exportAudioVolumeInput) exportAudioVolumeInput.value = Math.round((next.volume ?? 1) * 100);
            if (exportAudioFadeInInput) exportAudioFadeInInput.value = Math.round((next.fadeIn ?? 0) * 100);
            if (exportAudioFadeOutInput) exportAudioFadeOutInput.value = Math.round((next.fadeOut ?? 0) * 100);
        }

        function getBackgroundSettingsFromControls() {
            state.background = {
                ...state.background,
                target: backgroundTargetSelect?.value || "background",
                opacity: clamp(Number(bgMediaOpacityInput?.value ?? 100) / 100, 0, 1),
                blur: clamp(Number(bgMediaBlurInput?.value) || 0, 0, 40),
                brightness: clamp(Number(bgMediaBrightnessInput?.value ?? 100) / 100, 0, 2),
                saturation: clamp(Number(bgMediaSaturationInput?.value ?? 100) / 100, 0, 2),
                scale: clamp((Number(bgMediaScaleInput?.value) || 100) / 100, 0.25, 3),
                positionX: clamp(Number(bgMediaPositionXInput?.value ?? 50) / 100, 0, 1),
                positionY: clamp(Number(bgMediaPositionYInput?.value ?? 50) / 100, 0, 1)
            };
            return state.background;
        }

        function writeBackgroundControls(background = state.background) {
            const next = migrateProjectPayload({ background }).background;
            state.background = { ...state.background, ...next };
            if (backgroundTargetSelect) backgroundTargetSelect.value = next.target || "background";
            if (bgMediaOpacityInput) bgMediaOpacityInput.value = Math.round((next.opacity ?? 1) * 100);
            if (bgMediaBlurInput) bgMediaBlurInput.value = Math.round(next.blur ?? 0);
            if (bgMediaBrightnessInput) bgMediaBrightnessInput.value = Math.round((next.brightness ?? 1) * 100);
            if (bgMediaSaturationInput) bgMediaSaturationInput.value = Math.round((next.saturation ?? 1) * 100);
            if (bgMediaScaleInput) bgMediaScaleInput.value = Math.round((next.scale ?? 1) * 100);
            if (bgMediaPositionXInput) bgMediaPositionXInput.value = Math.round((next.positionX ?? 0.5) * 100);
            if (bgMediaPositionYInput) bgMediaPositionYInput.value = Math.round((next.positionY ?? 0.5) * 100);
            updateBackgroundStatus();
        }

        function updateUndoRedoState() {
            if (undoBtn) undoBtn.disabled = !state.undoStack.length;
            if (redoBtn) redoBtn.disabled = !state.redoStack.length;
        }

        function commitProjectChange(label, mutator) {
            const before = buildProjectPayload();
            mutator();
            const after = buildProjectPayload();
            if (JSON.stringify(before) !== JSON.stringify(after)) {
                state.undoStack.push({ label, payload: before });
                if (state.undoStack.length > UNDO_LIMIT) state.undoStack.shift();
                state.redoStack = [];
            }
            updateUndoRedoState();
        }

        function undoProjectChange() {
            if (!state.undoStack.length) return;
            const current = buildProjectPayload();
            const entry = state.undoStack.pop();
            state.redoStack.push({ label: entry.label, payload: current });
            restoreProjectSettings(entry.payload, { skipHistory: true });
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            saveProjectSettings();
            setProjectFeatureStatus(`undid ${entry.label}`);
            updateUndoRedoState();
        }

        function redoProjectChange() {
            if (!state.redoStack.length) return;
            const current = buildProjectPayload();
            const entry = state.redoStack.pop();
            state.undoStack.push({ label: entry.label, payload: current });
            restoreProjectSettings(entry.payload, { skipHistory: true });
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            saveProjectSettings();
            setProjectFeatureStatus(`redid ${entry.label}`);
            updateUndoRedoState();
        }

        function openMediaDb() {
            if (!("indexedDB" in window)) return Promise.resolve(null);
            return new Promise((resolve) => {
                const request = indexedDB.open(MEDIA_DB_NAME, 1);
                request.onupgradeneeded = () => {
                    request.result.createObjectStore(MEDIA_STORE_NAME, { keyPath: "id" });
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => resolve(null);
            });
        }

        async function storeMediaBlob(blob, name, kind) {
            const db = await openMediaDb();
            const id = `${kind}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
            if (!db) return id;
            await new Promise((resolve) => {
                const tx = db.transaction(MEDIA_STORE_NAME, "readwrite");
                tx.objectStore(MEDIA_STORE_NAME).put({ id, blob, name, kind, savedAt: new Date().toISOString() });
                tx.oncomplete = resolve;
                tx.onerror = resolve;
            });
            db.close?.();
            return id;
        }

        async function loadMediaBlob(assetId) {
            const db = await openMediaDb();
            if (!db || !assetId) return null;
            return new Promise((resolve) => {
                const tx = db.transaction(MEDIA_STORE_NAME, "readonly");
                const request = tx.objectStore(MEDIA_STORE_NAME).get(assetId);
                request.onsuccess = () => {
                    db.close?.();
                    resolve(request.result || null);
                };
                request.onerror = () => {
                    db.close?.();
                    resolve(null);
                };
            });
        }

        function percentile(values, q) {
            if (!values.length) return 0;
            const sorted = [...values].sort((a, b) => a - b);
            const index = (sorted.length - 1) * q;
            const lower = Math.floor(index);
            const upper = Math.ceil(index);
            if (lower === upper) return sorted[lower];
            const weight = index - lower;
            return sorted[lower] * (1 - weight) + sorted[upper] * weight;
        }

        function normalizeLRCText(text) {
            return String(text || "")
                .replace(/^\uFEFF/, "")
                .replace(/\r/g, "")
                .replace(/\u00A0/g, " ");
        }

        function parseTimeTag(minutesStr, secondsStr) {
            const minutes = Number(minutesStr);
            const seconds = Number(String(secondsStr).replace(",", "."));
            if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return null;
            return minutes * 60 + seconds;
        }

        function extractEnhancedLrcLine(lineBody, offsetSeconds = 0) {
            const matches = [...String(lineBody || "").matchAll(INLINE_WORD_TIMESTAMP_RE)];
            const cleanText = String(lineBody || "")
                .replace(INLINE_WORD_TIMESTAMP_RE, "")
                .replace(/\s+/g, " ")
                .trim();

            if (!matches.length) {
                return { cleanText, wordTimings: [] };
            }

            const wordTimings = [];
            for (let i = 0; i < matches.length; i += 1) {
                const match = matches[i];
                const next = matches[i + 1];
                const rawTime = parseTimeTag(match[1], match[2]);
                const rawSegment = String(lineBody).slice(match.index + match[0].length, next ? next.index : undefined);
                const token = rawSegment.replace(INLINE_WORD_TIMESTAMP_RE, "").replace(/\s+/g, " ").trim();
                if (rawTime == null || !token) continue;
                wordTimings.push({
                    timestamp: Math.max(0, rawTime + offsetSeconds),
                    text: token
                });
            }

            return { cleanText: cleanText || wordTimings.map(item => item.text).join(" "), wordTimings };
        }

        function parseVocalRoleAndText(text) {
            const raw = String(text || "").trim();
            const match = raw.match(/^(?:\[(lead|main|bg|background|backing|side|adlib|romanized|rom|translation|trans)\]|\((lead|main|bg|background|backing|side|adlib|romanized|rom|translation|trans)\))\s*/i);
            if (!match) {
                return { role: "lead", text: raw };
            }

            const roleText = String(match[1] || match[2] || "lead").toLowerCase();
            let role = "lead";
            if (["bg", "background", "backing"].includes(roleText)) role = "background";
            if (["side", "adlib"].includes(roleText)) role = "side";
            if (["romanized", "rom", "translation", "trans"].includes(roleText)) role = "secondary";

            return { role, text: raw.slice(match[0].length).trim() };
        }

        function hexToRgb(hex) {
            const clean = String(hex || "").replace("#", "").trim();
            if (![3, 6].includes(clean.length)) return { r: 0, g: 0, b: 0 };
            const full = clean.length === 3 ? clean.split("").map(ch => ch + ch).join("") : clean;
            const value = parseInt(full, 16);
            if (!Number.isFinite(value)) return { r: 0, g: 0, b: 0 };
            return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
        }

        function rgbaFromHex(hex, alpha = 1) {
            const rgb = hexToRgb(hex);
            return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
        }

        function mixHex(a, b, amount = 0.5) {
            const x = hexToRgb(a);
            const y = hexToRgb(b);
            const t = clamp(amount, 0, 1);
            const r = Math.round(x.r + (y.r - x.r) * t);
            const g = Math.round(x.g + (y.g - x.g) * t);
            const bb = Math.round(x.b + (y.b - x.b) * t);
            return `#${[r, g, bb].map(value => value.toString(16).padStart(2, "0")).join("")}`;
        }

        function easeOutCubic(t) {
            const x = clamp(t, 0, 1);
            return 1 - Math.pow(1 - x, 3);
        }

        function easeInOutCubic(t) {
            const x = clamp(t, 0, 1);
            return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        }


        async function getAudioContext() {
            if (!sharedAudioContext) {
                sharedAudioContext = new(window.AudioContext || window.webkitAudioContext)();
            }
            return sharedAudioContext;
        }

        async function decodeUploadedAudio(file) {
            const audioContext = await getAudioContext();
            const arrayBuffer = await file.arrayBuffer();
            return audioContext.decodeAudioData(arrayBuffer);
        }

        function bindSyncMediaEvents(element) {
            element.addEventListener("timeupdate", () => {
                if (!state.isPlaying) {
                    state.pausedElapsedSec = Math.max(0, element.currentTime - getAudioTimelineOffset());
                    renderPreviewAt(state.pausedElapsedSec);
                    drawWaveform();
                    renderTimeline();
                }
            });
            element.addEventListener("ended", () => {
                if (state.isPlaying) {
                    state.pausedElapsedSec = Math.max(0, element.currentTime - getAudioTimelineOffset());
                    state.playStartMs = performance.now();
                }
            });
            element.addEventListener("pause", () => {
                if (state.isPlaying && !element.ended) {
                    const elapsed = Math.max(0, element.currentTime - getAudioTimelineOffset());
                    stopPlayback(true);
                    state.pausedElapsedSec = elapsed;
                    renderPreviewAt(state.pausedElapsedSec);
                }
            });
        }

        function clearSyncMediaSource() {
            syncAudio?.pause?.();
            syncAudio = null;
            if (syncMediaMount) {
                syncMediaMount.replaceChildren();
                syncMediaMount.classList.add("hidden");
            }
        }

        function setSyncMediaSource(src, mediaKind) {
            if (!syncMediaMount) return;
            clearSyncMediaSource();
            const element = mediaKind === "video" ? document.createElement("video") : document.createElement("audio");
            element.controls = true;
            element.preload = "metadata";
            element.playsInline = true;
            element.className = mediaKind === "video" ? "sync-media-player is-video" : "sync-media-player";
            element.src = src;
            bindSyncMediaEvents(element);
            syncAudio = element;
            syncMediaMount.appendChild(element);
            syncMediaMount.classList.remove("hidden");
        }

        function analyzeAudioEnergy(buffer, frameMs = 18) {
            return BratTiming.analyzeAudioEnergy(buffer, frameMs);
        }

        function getActiveAudioAnalysis() {
            return useAudioTimingCheckbox.checked ? state.audioAnalysis : null;
        }

        function parseLRC(text, startFromZero, audioAnalysis = null) {
            if (BratCore.reconcileLyricRows) state.lyricRows = BratCore.reconcileLyricRows(BratCore.lrcToRows(text), state.lyricRows);
            return BratTiming.buildTimeline(BratCore.parseLRC(text, startFromZero, state.lyricRows), audioAnalysis, {
                ...state.timing,
                mediaDuration: state.audioBuffer?.duration || (Number.isFinite(syncAudio?.duration) ? syncAudio.duration : undefined)
            });
        }

        function writeTimingControls(settings = { speed: 1 }) {
            state.timing = BratCore.normalizeTimingSettings(settings);
            if (timingSpeedInput) {
                timingSpeedInput.value = String(state.timing.speed);
                timingSpeedInput.setAttribute("aria-valuetext", `${state.timing.speed.toFixed(2)}×`);
            }
            if (timingSpeedValue) timingSpeedValue.textContent = `${state.timing.speed.toFixed(2)}×`;
        }

        function getElapsedSeconds() {
            if (state.playStartMs == null) return state.pausedElapsedSec;
            if (syncAudio && !syncAudio.paused && !state.tapSync?.active) {
                return Math.max(0, syncAudio.currentTime - getAudioTimelineOffset());
            }
            return state.pausedElapsedSec + (performance.now() - state.playStartMs) / 1000;
        }

        function getAudioTimelineOffset(timeline = state.timeline) {
            const first = timeline[0];
            return first ? Math.max(0, first.sourceTimestamp - first.timestamp) : 0;
        }

        function getAudioExportDuration(timeline = state.timeline) {
            return Math.max(0, (state.audioBuffer?.duration || 0) - getAudioTimelineOffset(timeline));
        }

        function legacyAudioTracked() {
            const id = state.audio?.assetId;
            return Boolean(id && state.multitrack?.tracks.some(track =>
                track.clips.some(clip => ["audio", "video"].includes(clip.kind) && clip.source?.assetId === id)));
        }

        function startPreviewAudio() {
            if (state.exportInProgress || state.tapSync?.active) return;
            // New audio clips (including video soundtracks) share the same
            // absolute timeline clock as the visual compositor.
            trackAudioMixer.play(state.multitrack, () => state.isPlaying ? getElapsedSeconds() : NaN)
                .then(result => { if (result.warnings.length) updateTrackAudioStatus(result.warnings.join(" ")); })
                .catch(error => updateTrackAudioStatus(error.message, true));
            if (!syncAudio) return;
            if (legacyAudioTracked()) {
                syncAudio.pause();
                return;
            }
            const target = state.pausedElapsedSec + getAudioTimelineOffset();
            if (!Number.isFinite(syncAudio.duration) || target >= syncAudio.duration) return;
            syncAudio.currentTime = Math.max(0, target);
            syncAudio.play().catch(() => {});
        }

        function cancelAnimation() {
            if (state.animationFrame != null) {
                cancelAnimationFrame(state.animationFrame);
                state.animationFrame = null;
            }
        }


        function getTimelineDuration() {
            return state.timeline.reduce((end, line) => Math.max(end, line.displayEnd), 0);
        }

        function getPlaybackDuration() {
            const mediaDuration = state.audioBuffer?.duration || state.audioAnalysis?.duration || (Number.isFinite(syncAudio?.duration) ? syncAudio.duration : 0);
            return Math.max(getTimelineDuration(), mediaDuration - getAudioTimelineOffset(), BratTracks.endTimeNormalized(state.multitrack), 0);
        }

        function getVisibleTextAt(timeSec) {
            return BratTiming.getVisibleTextAt(
                state.timeline, timeSec, state.animationMode || "typewriter", state.style.letterChunkSize || 2
            );
        }

        function getThemeColors() {
            return {
                page: state.theme === "dark" ? "#111111" : "#e9e9e9",
                stage: state.style.bgColor || "#8ACE00",
                text: state.style.textColor || "#000000"
            };
        }

        function countWords(text) {
            return BratTiming.tokenize(text).filter(token => !token.isSpace).length;
        }

        function countVisibleLetters(text) {
            return BratTiming.graphemes(text).filter(item => /\S/u.test(item.char)).length;
        }

        // Per-lyric prefix sums: switching palette by word/letter no longer
        // re-tokenizes all preceding lines on every playback frame.
        const palettePrefixCache = new WeakMap();
        function paletteOffset(timeline, unit, index) {
            let item = palettePrefixCache.get(timeline);
            const source = lyricsInput.value;
            if (!item || item.source !== source) {
                item = { source, word: null, letter: null };
                palettePrefixCache.set(timeline, item);
            }
            if (!item[unit]) {
                const offsets = [0];
                for (const line of timeline) {
                    const count = unit === "word" ? countWords(line?.text) : countVisibleLetters(line?.text);
                    offsets.push(offsets[offsets.length - 1] + Math.max(1, count));
                }
                item[unit] = offsets;
            }
            const last = item[unit].length - 1;
            return item[unit][Math.min(index, last)] + Math.max(0, index - last);
        }

        function getPaletteStepIndex(timeSec, visible = null) {
            const swap = state.style.colorSwap || {};
            let unit = swap.unit || "line";
            const isBratTypewriter = state.style.lyricsMode === "brat" && state.animationMode === "typewriter";
            if (unit === "letter" && !isBratTypewriter) unit = "line";

            let lineIndex = state.timeline.findLastIndex(line => timeSec >= line.displayStart);
            if (state.style.lyricsMode === "brat" && visible?.line) lineIndex = visible.line.lineIndex;
            lineIndex = Math.max(0, lineIndex);
            // Kinetic does not allow automatic full-screen palette flashes,
            // regardless of any legacy color-swap controls saved in the project.
            if (["kinetic", "poster", "scene3d"].includes(state.style.lyricsMode)) return 0;
            if (unit === "line") return lineIndex;

            const previousUnits = paletteOffset(state.timeline, unit, lineIndex);

            if (unit === "letter") {
                const line = state.timeline[lineIndex];
                let revealed = 0;
                for (const char of line?.chars || []) if (timeSec >= char.timestamp) revealed += 1;
                return previousUnits + Math.max(0, revealed - 1);
            }

            const line = state.timeline[lineIndex];
            const words = getTimedWordTokens(line, lineIndex, timeSec);
            let currentWordIndex = 0;
            for (const token of words) {
                if (token.isSpace) continue;
                if (timeSec >= token.start) currentWordIndex = token.wordIndex;
                else break;
            }
            return previousUnits + Math.max(0, currentWordIndex);
        }

        function getFrameTheme(timeSec, visible = null) {
            const base = getThemeColors();
            const swap = state.style.colorSwap || {};
            // The common case is a static palette. Avoid scanning the lyric
            // timeline and tokenizing previous lines when color swap is off.
            const canSwap = swap.enabled === true && !["kinetic", "poster", "scene3d"].includes(state.style.lyricsMode);
            const stepIndex = canSwap ? getPaletteStepIndex(timeSec, visible) : 0;
            const swapped = canSwap && (BratCore.shouldSwapPalette
                ? BratCore.shouldSwapPalette(swap, stepIndex)
                : Math.floor(stepIndex / Math.max(1, swap.interval || 1)) % 2 === 1);
            return {
                ...base,
                stage: swapped ? base.text : base.stage,
                text: swapped ? base.stage : base.text,
                swapped
            };
        }

        function drawConfiguredBackground(ctx, width, height, theme) {
            const fill = state.style.backgroundFill || { type: "solid", color2: "#315f4b", angle: 135 };
            const type = ["linear", "radial"].includes(fill.type) ? fill.type : "solid";
            if (type === "solid" || theme.swapped) {
                ctx.fillStyle = theme.stage;
                ctx.fillRect(0, 0, width, height);
                return;
            }

            const secondColor = fill.color2 || "#315f4b";
            let gradient;
            if (type === "radial") {
                gradient = ctx.createRadialGradient(
                    width * 0.5,
                    height * 0.45,
                    0,
                    width * 0.5,
                    height * 0.5,
                    Math.hypot(width, height) * 0.58
                );
            } else {
                const radians = ((Number(fill.angle) || 0) - 90) * Math.PI / 180;
                const span = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
                const dx = Math.cos(radians) * span * 0.5;
                const dy = Math.sin(radians) * span * 0.5;
                gradient = ctx.createLinearGradient(
                    width * 0.5 - dx,
                    height * 0.5 - dy,
                    width * 0.5 + dx,
                    height * 0.5 + dy
                );
            }
            gradient.addColorStop(0, theme.stage);
            gradient.addColorStop(1, secondColor);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        }

        function updateBackgroundStatus(message = "") {
            if (!backgroundStatus) return;
            if (message) {
                backgroundStatus.textContent = message;
                return;
            }
            const bg = state.background || {};
            if (!bg.kind || bg.kind === "none") {
                backgroundStatus.textContent = "no background image or video";
                return;
            }
            backgroundStatus.textContent = `${bg.kind} background ${bg.name || bg.url || bg.assetId ? "ready" : "selected"}`;
        }

        function inferBackgroundKind(source = "", fileType = "") {
            if (BratMedia.inferBackgroundKind) return BratMedia.inferBackgroundKind(source, fileType);
            const value = `${fileType} ${source}`.toLowerCase();
            return /video|\.mp4|\.webm|\.mov|\.m4v/.test(value) ? "video" : "image";
        }

        function inferAudioMediaKind(source = "", fileType = "") {
            if (BratMedia.inferAudioMediaKind) return BratMedia.inferAudioMediaKind(source, fileType);
            const value = `${fileType} ${source}`.toLowerCase();
            return /video|\.mp4|\.webm|\.mov|\.m4v/.test(value) ? "video" : "audio";
        }

        function mediaNameFromUrl(url) {
            if (BratMedia.mediaNameFromUrl) return BratMedia.mediaNameFromUrl(url, window.location.href);
            try {
                const parsed = new URL(url, window.location.href);
                const fileName = parsed.pathname.split("/").filter(Boolean).pop();
                return decodeURIComponent(fileName || parsed.hostname || "URL media");
            } catch (_) {
                return "URL media";
            }
        }

        function mediaDecodeFailureMessage(kind) {
            if (kind === "video") {
                return "could not extract audio from this video; use a browser-supported video with an audio track, or upload the audio file";
            }
            return "unsupported audio or decoding failed";
        }

        function mediaReadyLabel(kind) {
            return kind === "video" ? "audio extracted from video" : "timing analysis ready";
        }

        function extractYouTubeVideoId(value = "") {
            if (BratMedia.extractYouTubeVideoId) return BratMedia.extractYouTubeVideoId(value, window.location.href);
            const raw = String(value || "").trim();
            const match = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/i);
            return match?.[1] || "";
        }

        function releaseBackgroundObjectUrl() {
            state.backgroundElement?.pause?.();
            if (state.backgroundObjectUrl) {
                URL.revokeObjectURL(state.backgroundObjectUrl);
                state.backgroundObjectUrl = "";
            }
        }

        function makeBackgroundElement(kind, src, fromUrl = false) {
            return new Promise((resolve, reject) => {
                const element = kind === "video" ? document.createElement("video") : new Image();
                if (fromUrl) element.crossOrigin = "anonymous";

                if (kind === "video") {
                    element.muted = true;
                    element.loop = true;
                    element.playsInline = true;
                    element.preload = "auto";
                    element.addEventListener("loadeddata", () => resolve(element), { once: true });
                    element.addEventListener("error", reject, { once: true });
                    element.addEventListener("seeked", () => {
                        if (state.backgroundElement === element && !state.isPlaying && !state.exportInProgress && !state.backgroundFramePreparing) {
                            renderPreviewAt(state.pausedElapsedSec);
                        }
                    });
                    element.src = src;
                    return;
                }

                element.onload = () => resolve(element);
                element.onerror = reject;
                element.src = src;
            });
        }

        function canExportBackgroundElement(kind, element) {
            try {
                const canvas = document.createElement("canvas");
                canvas.width = 2;
                canvas.height = 2;
                const ctx = canvas.getContext("2d");
                if (!ctx) return false;
                ctx.drawImage(element, 0, 0, 2, 2);
                ctx.getImageData(0, 0, 1, 1);
                return true;
            } catch (_) {
                return false;
            }
        }

        async function setBackgroundMedia({ kind, src, name = "", assetId = "", fromUrl = false }) {
            updateBackgroundStatus(`loading ${kind} background...`);
            try {
                const element = await makeBackgroundElement(kind, src, fromUrl);
                const exportSafe = !fromUrl || canExportBackgroundElement(kind, element);
                state.backgroundElement?.pause?.();
                state.backgroundElement = element;
                state.backgroundExportSafe = exportSafe;
                state.background = { ...state.background, kind, url: fromUrl ? src : "", name, assetId };
                writeBackgroundControls(state.background);
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                updateBackgroundStatus(exportSafe ? `${kind} background ready` : `${kind} background is preview-only; upload it locally to export`);
                updateExportEstimate();
                saveProjectSettings();
            } catch (error) {
                state.backgroundElement = null;
                state.backgroundExportSafe = false;
                updateBackgroundStatus("background failed to load or is not CORS-enabled");
            }
        }

        async function loadBackgroundFile(file) {
            if (!file) return;
            const kind = inferBackgroundKind(file.name, file.type);
            const assetId = await storeMediaBlob(file, file.name, kind);
            releaseBackgroundObjectUrl();
            state.backgroundObjectUrl = URL.createObjectURL(file);
            await setBackgroundMedia({ kind, src: state.backgroundObjectUrl, name: file.name, assetId, fromUrl: false });
        }

        async function loadBackgroundUrl(urlValue) {
            const url = String(urlValue || "").trim();
            if (!url) return;

            const youtubeVideoId = extractYouTubeVideoId(url);
            if (youtubeVideoId) {
                updateBackgroundStatus("YouTube links are preview-only. Use search video for reference, or upload/paste a direct image/video URL for background.");
                loadInvidiousPlayer(youtubeVideoId);
                return;
            }

            let label = url;
            try {
                label = new URL(url, window.location.href).hostname;
            } catch (_) {}
            await setBackgroundMedia({ kind: inferBackgroundKind(url), src: url, name: label, fromUrl: true });
        }

        async function restoreBackgroundMedia(background) {
            writeBackgroundControls(background);
            if (!background || background.kind === "none") {
                releaseBackgroundObjectUrl();
                state.backgroundElement = null;
                state.backgroundExportSafe = true;
                return;
            }
            if (background.assetId) {
                const record = await loadMediaBlob(background.assetId);
                if (record?.blob) {
                    releaseBackgroundObjectUrl();
                    state.backgroundObjectUrl = URL.createObjectURL(record.blob);
                    await setBackgroundMedia({ kind: record.kind || background.kind, src: state.backgroundObjectUrl, name: record.name || background.name, assetId: background.assetId, fromUrl: false });
                    return;
                }
            }
            if (background.url) {
                await setBackgroundMedia({ kind: background.kind, src: background.url, name: background.name || background.url, fromUrl: true });
            }
        }

        function clearBackgroundMedia() {
            releaseBackgroundObjectUrl();
            state.backgroundElement = null;
            state.backgroundExportSafe = true;
            state.background = migrateProjectPayload({}).background;
            writeBackgroundControls(state.background);
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            updateExportEstimate();
            saveProjectSettings();
        }

        function useArtworkAsBackground() {
            const url = state.metadata?.artworkUrl || state.metadata?.thumbnailUrl || "";
            if (!url) {
                updateBackgroundStatus("no artwork or thumbnail available");
                return;
            }
            loadBackgroundUrl(url);
        }

        function drawBackgroundMedia(ctx, width, height, timeSec) {
            const element = state.backgroundElement;
            const bg = state.background || {};
            if (!element || !bg.kind || bg.kind === "none" || (bg.opacity ?? 1) <= 0) return false;

            const mediaWidth = bg.kind === "video" ? element.videoWidth : element.naturalWidth;
            const mediaHeight = bg.kind === "video" ? element.videoHeight : element.naturalHeight;
            if (!mediaWidth || !mediaHeight) return false;

            // The export engine has already sought and paused the source.
            // Restarting playback here races the deterministic frame capture.
            if (!state.exportInProgress && bg.kind === "video" && Number.isFinite(element.duration) && element.duration > 0 && !element.seeking) {
                const target = timeSec % element.duration;
                const moving = state.isPlaying;
                if (!moving) element.pause();
                if (Math.abs((element.currentTime || 0) - target) > (moving ? 0.15 : 0.02)) {
                    try { element.currentTime = target; } catch (_) {}
                }
                if (moving && element.paused) element.play().catch(() => {});
            }

            const coverScale = Math.max(width / mediaWidth, height / mediaHeight) * (bg.scale || 1);
            const drawWidth = mediaWidth * coverScale;
            const drawHeight = mediaHeight * coverScale;
            const x = (width - drawWidth) * (bg.positionX ?? 0.5);
            const y = (height - drawHeight) * (bg.positionY ?? 0.5);

            ctx.save();
            ctx.globalAlpha = clamp(bg.opacity ?? 1, 0, 1);
            ctx.filter = `blur(${bg.blur || 0}px) brightness(${bg.brightness || 1}) saturate(${bg.saturation || 1})`;
            ctx.drawImage(element, x, y, drawWidth, drawHeight);
            ctx.restore();
            return true;
        }

        async function prepareBackgroundFrame(timeSec) {
            const element = state.backgroundElement;
            if (state.background.kind !== "video" || !element) return;
            element.pause();
            if (!Number.isFinite(element.duration) || element.duration <= 0) return;
            const target = Math.max(0, timeSec) % element.duration;
            if (!element.seeking && Math.abs(element.currentTime - target) <= 0.02) return;
            state.backgroundFramePreparing = true;
            try {
                await new Promise((resolve, reject) => {
                    const cleanup = () => {
                        clearTimeout(timeout);
                        element.removeEventListener("seeked", ready);
                        element.removeEventListener("error", failed);
                    };
                    const ready = () => { cleanup(); resolve(); };
                    const failed = () => { cleanup(); reject(new Error("Video frame could not be decoded.")); };
                    const timeout = setTimeout(failed, 5000);
                    element.addEventListener("seeked", ready, { once: true });
                    element.addEventListener("error", failed, { once: true });
                    try { element.currentTime = target; } catch (_) { failed(); }
                });
            } finally {
                state.backgroundFramePreparing = false;
            }
        }

        function getActiveMusicLineIndex(timeSec) {
            if (!state.timeline.length) return -1;
            const index = state.timeline.findLastIndex(line => timeSec >= line.displayStart);
            return index >= 0 && timeSec < state.timeline[index].displayEnd ? index : -1;
        }

        function getMusicHighlightRatio(line, lineIndex, timeSec) {
            if (!line) return 0;
            const word = line.timedWords.find(item => timeSec >= item.start && timeSec < item.end);
            if (!word) {
                const completed = line.timedWords.filter(item => timeSec >= item.end).at(-1);
                return completed ? (completed.endChar + 1) / Math.max(1, Array.from(line.text).length) : 0;
            }
            const progress = clamp((timeSec - word.start) / Math.max(0.001, word.end - word.start), 0, 1);
            return (word.startChar + (word.endChar + 1 - word.startChar) * progress) / Math.max(1, Array.from(line.text).length);
        }

        function getTimedWordTokens(line) {
            return BratTiming.getTimedWordTokens(line);
        }

        function layoutTimedTokens(ctx, tokens, maxWidth) {
            const rows = [];
            let current = [];
            let width = 0;

            const pushRow = () => {
                while (current.length && current[0].isSpace) {
                    width -= current[0].width || 0;
                    current.shift();
                }
                while (current.length && current[current.length - 1].isSpace) {
                    width -= current[current.length - 1].width || 0;
                    current.pop();
                }
                if (!current.length) return;
                let x = 0;
                const rowTokens = current.map(token => {
                    const item = { ...token, x };
                    x += token.width || 0;
                    return item;
                });
                rows.push({ tokens: rowTokens, width: Math.max(1, x) });
                current = [];
                width = 0;
            };

            for (const token of tokens) {
                const tokenWidth = ctx.measureText(token.text).width;
                const tokenWithWidth = { ...token, width: tokenWidth };
                const hasWord = current.some(item => !item.isSpace);
                if (!token.isSpace && hasWord && width + tokenWidth > maxWidth) {
                    pushRow();
                }
                if (!current.length && token.isSpace) continue;
                current.push(tokenWithWidth);
                width += tokenWidth;
            }
            pushRow();
            return rows;
        }

        function wrapPlainMusicText(ctx, text, maxWidth) {
            const source = String(text || "").trim();
            if (!source) return [{ text: "", width: 0 }];
            const tokens = source.match(/\s+|\S+/g) || [source];
            const timed = tokens.map(token => ({ text: token, isSpace: !/\S/.test(token), start: 0, end: 1 }));
            return layoutTimedTokens(ctx, timed, maxWidth).map(row => ({
                text: row.tokens.map(token => token.text).join(""),
                width: row.width
            }));
        }

        function fitWrappedMusicLineFont(ctx, text, maxWidth, preferredSize, minSize, maxRows = 2) {
            let size = preferredSize;
            const family = state.style.fontFamily || APPLE_LIKE_FONT_STACK;
            while (size > minSize) {
                ctx.font = `800 ${size}px ${family}`;
                const rows = wrapPlainMusicText(ctx, text || "lyrics", maxWidth);
                const widest = Math.max(...rows.map(row => row.width), 0);
                if (widest <= maxWidth && rows.length <= maxRows) return size;
                size -= 1.5;
            }
            return minSize;
        }

        function drawWrappedPlainMusicLine(ctx, text, x, y, align, maxWidth, fontSize, lineHeight, color, opacity) {
            const rows = wrapPlainMusicText(ctx, text, maxWidth);
            const totalHeight = rows.length * lineHeight;
            const startY = y - totalHeight / 2 + lineHeight / 2;
            ctx.save();
            ctx.globalAlpha = opacity;
            ctx.fillStyle = color;
            ctx.textAlign = align;
            ctx.textBaseline = "middle";
            rows.forEach((row, rowIndex) => {
                ctx.fillText(row.text, x, startY + rowIndex * lineHeight);
            });
            ctx.restore();
        }

        function drawBeautifulActiveLine(ctx, line, lineIndex, timeSec, x, y, align, maxWidth, fontSize, theme, glow, depth, baseOpacity) {
            const tokens = getTimedWordTokens(line, lineIndex, timeSec);
            const rows = layoutTimedTokens(ctx, tokens, maxWidth);
            const lineHeight = fontSize * 1.08;
            const totalHeight = rows.length * lineHeight;
            const startY = y - totalHeight / 2 + lineHeight / 2;
            const textColor = theme.text || "#f5f5f7";
            const futureColor = rgbaFromHex(textColor, Math.max(0.22, baseOpacity * 0.92));
            const sungColor = rgbaFromHex(textColor, 0.78);
            const wordAnimation = state.style.wordAnimation || { mode: "progress", intensity: 0.7, color: "#ffffff" };
            const wordMode = wordAnimation.mode || "progress";
            const wordIntensity = clamp(wordAnimation.intensity ?? 0.7, 0, 1);
            const currentColor = wordMode === "color" ? (wordAnimation.color || textColor) : textColor;
            const haloColor = mixHex(textColor, "#ffffff", 0.52);

            ctx.save();
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.shadowOffsetY = 8 * depth;

            rows.forEach((row, rowIndex) => {
                const rowY = startY + rowIndex * lineHeight;
                const startX = align === "center" ? x - row.width / 2 : (align === "right" ? x - row.width : x);

                row.tokens.forEach(token => {
                    if (token.isSpace) return;
                    const tokenX = startX + token.x;
                    const isCurrent = timeSec >= token.start && timeSec < token.end;
                    const isSung = timeSec >= token.end;
                    const tokenDuration = Math.max(0.001, token.end - token.start);
                    const local = clamp((timeSec - token.start) / tokenDuration, 0, 1);

                    // Draw the whole active line first: already sung words are bright,
                    // future words stay visible but softer. This keeps the line stable
                    // instead of typewriter-cutting the text.
                    ctx.globalAlpha = isSung ? 0.86 : Math.max(0.28, baseOpacity * 1.02);
                    ctx.shadowColor = isSung ? `rgba(255,255,255,${0.10 * glow})` : "rgba(0,0,0,0)";
                    ctx.shadowBlur = isSung ? 10 * glow : 0;
                    ctx.fillStyle = isSung ? sungColor : futureColor;
                    ctx.fillText(token.text, tokenX, rowY);

                    if (isCurrent) {
                        const reveal = Math.max(2, token.width * local);
                        const padX = Math.max(18, fontSize * 0.30);
                        const centerX = tokenX + reveal;
                        const glowWidth = token.width + padX * 2;
                        const pulse = 0.78 + 0.22 * Math.sin(local * Math.PI);
                        const shakeX = wordMode === "shake" ? Math.sin(timeSec * 80) * fontSize * 0.025 * wordIntensity : 0;
                        const shakeY = wordMode === "shake" ? Math.cos(timeSec * 68) * fontSize * 0.018 * wordIntensity : 0;
                        const scale = wordMode === "scale"
                            ? 1 + Math.sin(local * Math.PI) * 0.10 * wordIntensity
                            : wordMode === "pop"
                                ? 1 + Math.max(0, 1 - local * 2.2) * 0.18 * wordIntensity
                                : 1;
                        const currentAlpha = wordMode === "fade" ? Math.max(0.2, local) : 1;
                        const effectiveGlow = glow * (wordMode === "glow" ? 1 + wordIntensity * 1.35 : 1);

                        // Soft luminous band centered on the currently sung word.
                        const glowGradient = ctx.createRadialGradient(
                            centerX,
                            rowY,
                            0,
                            centerX,
                            rowY,
                            glowWidth * 0.72
                        );
                        glowGradient.addColorStop(0, `rgba(255,255,255,${0.30 * effectiveGlow * pulse})`);
                        glowGradient.addColorStop(0.42, `rgba(255,255,255,${0.12 * effectiveGlow * pulse})`);
                        glowGradient.addColorStop(1, "rgba(255,255,255,0)");
                        ctx.save();
                        ctx.globalCompositeOperation = "screen";
                        ctx.fillStyle = glowGradient;
                        ctx.fillRect(tokenX - padX, rowY - lineHeight * 0.72, glowWidth, lineHeight * 1.44);
                        ctx.restore();

                        // Progressive fill inside the word: the current word lights up
                        // from left to right as it is sung.
                        ctx.save();
                        if (wordMode === "progress" || wordMode === "color") {
                            ctx.beginPath();
                            ctx.rect(tokenX - 2, rowY - lineHeight * 0.56, reveal + 4, lineHeight * 1.12);
                            ctx.clip();
                        }
                        ctx.translate(tokenX + token.width / 2 + shakeX, rowY + shakeY);
                        ctx.scale(scale, scale);
                        ctx.globalAlpha = currentAlpha;
                        ctx.shadowColor = `rgba(255,255,255,${0.62 * effectiveGlow})`;
                        ctx.shadowBlur = 38 * effectiveGlow;
                        ctx.fillStyle = currentColor;
                        ctx.fillText(token.text, -token.width / 2, 0);
                        ctx.restore();

                        // A small specular sparkle at the reveal edge, visible only on
                        // the active word. It replaces any hard rectangle highlight.
                        const sparkle = ctx.createRadialGradient(centerX, rowY, 0, centerX, rowY, fontSize * 0.42);
                        sparkle.addColorStop(0, `rgba(255,255,255,${0.22 * effectiveGlow * pulse})`);
                        sparkle.addColorStop(1, "rgba(255,255,255,0)");
                        ctx.save();
                        ctx.globalCompositeOperation = "screen";
                        ctx.fillStyle = sparkle;
                        ctx.fillRect(centerX - fontSize * 0.55, rowY - fontSize * 0.55, fontSize * 1.1, fontSize * 1.1);
                        ctx.restore();
                    }
                });
            });
            ctx.restore();
        }

        function fitMusicLineFont(ctx, text, maxWidth, preferredSize, minSize) {
            let size = preferredSize;
            const family = state.style.fontFamily || "Arial, Helvetica, sans-serif";
            while (size > minSize) {
                ctx.font = `800 ${size}px ${family}`;
                if (ctx.measureText(text || "brat").width <= maxWidth) return size;
                size -= 2;
            }
            return minSize;
        }

        function drawMusicBackground(ctx, width, height, theme, timeSec) {
            const beautiful = state.style.lyricsMode === "beautiful";
            const motion = beautiful ? clamp(state.style.beautifulMotion ?? 0.65, 0, 1) : 0.25;
            const depth = beautiful ? clamp(state.style.beautifulDepth ?? 0.72, 0, 1) : 0.38;
            const dynamic = beautiful ? state.style.beautifulDynamicBg !== false : true;
            const base = theme.stage || "#07090d";
            const text = theme.text || "#f5f5f7";

            if (!beautiful) {
                drawConfiguredBackground(ctx, width, height, theme);
                return;
            }

            // Dark moving background with soft center light, vignette and faint texture.
            const deepA = mixHex(base, "#000000", dynamic ? 0.70 : 0.40);
            const deepB = mixHex(base, "#12151c", dynamic ? 0.52 : 0.28);
            const soft = mixHex(base, "#ffffff", dynamic ? 0.18 + depth * 0.10 : 0.10);
            const accent = mixHex(text, base, 0.34);

            if (state.style.backgroundFill?.type && state.style.backgroundFill.type !== "solid") {
                drawConfiguredBackground(ctx, width, height, theme);
            } else {
                const bg = ctx.createLinearGradient(0, 0, width, height);
                bg.addColorStop(0, deepA);
                bg.addColorStop(0.46, mixHex(base, "#0b0d12", 0.58));
                bg.addColorStop(1, deepB);
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, width, height);
            }

            const t = timeSec * (0.16 + motion * 0.10);
            const blobs = [
                { x: 0.18 + 0.030 * Math.sin(t * 1.7), y: 0.12 + 0.025 * Math.cos(t * 1.1), r: 0.55, a: 0.18, color: soft },
                { x: 0.86 + 0.032 * Math.cos(t * 1.2), y: 0.25 + 0.036 * Math.sin(t * 1.5), r: 0.52, a: 0.20, color: accent },
                { x: 0.28 + 0.040 * Math.sin(t * 0.8), y: 0.80 + 0.026 * Math.cos(t * 1.3), r: 0.62, a: 0.13, color: text },
                { x: 0.62 + 0.018 * Math.cos(t * 1.9), y: 0.56 + 0.018 * Math.sin(t * 1.1), r: 0.48, a: 0.10, color: "#ffffff" }
            ];

            ctx.save();
            ctx.globalCompositeOperation = "screen";
            for (const blob of blobs) {
                const x = width * blob.x;
                const y = height * blob.y;
                const r = Math.max(width, height) * blob.r;
                const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
                glow.addColorStop(0, rgbaFromHex(blob.color, blob.a * (0.55 + depth * 0.55)));
                glow.addColorStop(0.38, rgbaFromHex(blob.color, blob.a * 0.35));
                glow.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, width, height);
            }
            ctx.restore();

            ctx.save();
            const centerLight = ctx.createRadialGradient(
                width * 0.52,
                height * 0.50,
                0,
                width * 0.52,
                height * 0.50,
                Math.max(width, height) * 0.54
            );
            centerLight.addColorStop(0, `rgba(255,255,255,${0.045 + 0.055 * depth})`);
            centerLight.addColorStop(0.55, "rgba(255,255,255,0.018)");
            centerLight.addColorStop(1, "rgba(255,255,255,0)");
            ctx.globalCompositeOperation = "screen";
            ctx.fillStyle = centerLight;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();

            ctx.save();
            const vignette = ctx.createRadialGradient(
                width / 2,
                height / 2,
                Math.min(width, height) * 0.24,
                width / 2,
                height / 2,
                Math.max(width, height) * 0.72
            );
            vignette.addColorStop(0, "rgba(0,0,0,0)");
            vignette.addColorStop(0.62, `rgba(0,0,0,${0.10 * depth})`);
            vignette.addColorStop(1, `rgba(0,0,0,${0.72 * depth})`);
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();

            // Deterministic micro-noise so the background feels less flat in exports.
            ctx.save();
            ctx.globalAlpha = 0.030 * depth;
            ctx.fillStyle = "#ffffff";
            const step = Math.max(16, Math.floor(Math.min(width, height) / 54));
            const phase = Math.floor(timeSec * 8) % 97;
            for (let yy = 0; yy < height; yy += step) {
                for (let xx = 0; xx < width; xx += step) {
                    const n = ((xx * 17 + yy * 31 + phase * 13) % 101) / 101;
                    if (n > 0.84) ctx.fillRect(xx + (n * step * 0.4), yy + ((1 - n) * step * 0.4), 1, 1);
                }
            }
            ctx.restore();
        }

        function applyEdgeFade(ctx, width, height) {
            const amount = clamp(state.style.beautifulEdgeFade ?? 0.70, 0, 1);
            if (amount <= 0) return;
            const fadeHeight = height * (0.13 + amount * 0.16);
            ctx.save();
            const top = ctx.createLinearGradient(0, 0, 0, fadeHeight);
            top.addColorStop(0, `rgba(0,0,0,${0.34 * amount})`);
            top.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = top;
            ctx.fillRect(0, 0, width, fadeHeight);
            const bottom = ctx.createLinearGradient(0, height - fadeHeight, 0, height);
            bottom.addColorStop(0, "rgba(0,0,0,0)");
            bottom.addColorStop(1, `rgba(0,0,0,${0.40 * amount})`);
            ctx.fillStyle = bottom;
            ctx.fillRect(0, height - fadeHeight, width, fadeHeight);
            ctx.restore();
        }

        function drawMusicSyncedScene(ctx, width, height, timeSec, options = {}) {
            const activeIndex = state.timeline.length ? getActiveMusicLineIndex(timeSec) : -1;
            const theme = getFrameTheme(timeSec);
            const beautiful = state.style.lyricsMode === "beautiful";
            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (!options.textOnly) {
                drawMusicBackground(ctx, width, height, theme, timeSec);
                if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
            }

            if (!state.timeline.length) {
                ctx.fillStyle = theme.text;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = `800 ${Math.max(42, width * 0.095)}px ${state.style.fontFamily || "Arial, Helvetica, sans-serif"}`;
                ctx.fillText("lyrics", width / 2, height / 2);
                ctx.restore();
                if (options.guides) drawSafeZones(ctx, width, height);
                return;
            }

            if (activeIndex < 0) {
                ctx.restore();
                if (options.guides) drawSafeZones(ctx, width, height);
                return;
            }

            const nextLine = state.timeline[activeIndex + 1];
            const previousLine = state.timeline[activeIndex - 1];
            const activeLine = state.timeline[activeIndex];
            const textTime = Math.min(timeSec, activeLine.vocalEnd ?? activeLine.displayEnd);
            const transitionWindow = beautiful ? 0.82 : 0.44;
            const rawTransition = nextLine ? clamp((textTime - (nextLine.displayStart - transitionWindow)) / transitionWindow, 0, 1) : 0;
            const transition = beautiful ? easeInOutCubic(rawTransition) : rawTransition;
            const settleWindow = previousLine ? clamp((textTime - activeLine.displayStart) / 0.58, 0, 1) : 1;
            const settle = beautiful ? easeOutCubic(settleWindow) : 1;

            const align = state.style.musicAlign || "left";
            const textX = align === "center" ? width / 2 : width * (beautiful ? 0.088 : 0.105);
            const maxWidth = width * (align === "center" ? (beautiful ? 0.86 : 0.84) : (beautiful ? 0.82 : 0.78));
            const anchorY = height * (state.style.musicScrollPosition || 0.50);
            const beautifulBase = Math.max(26, Math.min(width * 0.068, height * 0.076));
            const fontScale = state.style.fontScale || 1;
            const baseSize = Math.max(28, beautiful ? beautifulBase : Math.min(width * 0.074, height * 0.082)) * fontScale;
            const minFontSize = 18 * Math.min(1, fontScale);
            const lineGap = baseSize * (beautiful ? 1.62 : 1.58);
            const dimOpacity = clamp(state.style.musicDimOpacity ?? 0.34, 0.08, 0.80);
            const activeScale = clamp(state.style.musicActiveScale ?? 1.16, 1, 1.45);
            const depth = beautiful ? clamp(state.style.beautifulDepth ?? 0.72, 0, 1) : 0;
            const glow = beautiful ? clamp(state.style.beautifulGlow ?? 0.58, 0, 1) : 0;
            const first = Math.max(0, activeIndex - (beautiful ? 5 : 4));
            const last = Math.min(state.timeline.length - 1, activeIndex + (beautiful ? 6 : 5));

            ctx.textAlign = align;
            ctx.textBaseline = "middle";
            try { ctx.letterSpacing = `${Math.max(0, state.style.letterSpacing || 0)}px`; } catch (error) {}
            ctx.filter = `blur(${Math.max(0, (state.style.blur || 0) * (beautiful ? 0.08 : 0.42))}px)`;

            const editor = window.BratEditor;
            const beatSettings = state.beatEffects || {};
            const hasTextPulse = beatSettings.enabled && beatSettings.textPulse;
            const customGlobalFont = state.fonts?.some(font => font.family === state.style.fontFamily);
            const visibleRows = [];
            for (let index = first; index <= last; index += 1) {
                const line = state.timeline[index];
                const row = editor?.getRow(line);
                visibleRows.push({ line, row, index, style: editor?.getLineStyle(line) || state.style });
            }
            const enhancedRows = customGlobalFont || hasTextPulse || visibleRows.some(item => item.row?.translation || ["fontFamily", "fontScale", "textColor"].some(key => Object.hasOwn(item.row?.style || {}, key)));
            if (enhancedRows) {
                const envelope = editor?.getBeatEnvelope(timeSec) || 0;
                const pulseMaximum = hasTextPulse ? 1 + clamp(Number(beatSettings.pulse) || 0, 0, 0.1) : 1;
                const pulse = hasTextPulse ? 1 + envelope * clamp(Number(beatSettings.pulse) || 0, 0, 0.1) : 1;
                const availableWidth = maxWidth / pulseMaximum;
                const models = new Map();

                // Measure every complete bilingual group before positioning neighbors.
                // The same rows are retained throughout word highlighting and beat pulses.
                const fitRows = (text, family, weight, preferred, minimum, maxRows) => {
                    let size = Math.max(0.25, preferred);
                    let rows;
                    for (;;) {
                        ctx.font = `${weight} ${size}px ${family}`;
                        rows = wrapPlainMusicText(ctx, text, availableWidth);
                        if (rows.length <= maxRows || size <= minimum) break;
                        size = Math.max(minimum, size - 1.5);
                    }
                    const widest = Math.max(...rows.map(row => row.width), 0);
                    if (widest > availableWidth) {
                        size *= availableWidth / widest;
                        ctx.font = `${weight} ${size}px ${family}`;
                        rows = wrapPlainMusicText(ctx, text, availableWidth);
                    }
                    return { size, rows };
                };

                for (const item of visibleRows) {
                    const { line, row, index, style } = item;
                    const role = line.role || "lead";
                    if (beautiful && ["side", "background"].includes(role) && state.style.beautifulSideVocals === false) continue;
                    const distance = index - activeIndex;
                    const isActive = distance === 0;
                    const roleScale = role === "side" ? 0.72 : role === "background" ? 0.78 : role === "secondary" ? 0.66 : 1;
                    const distanceScale = Math.max(0.78, 1 - Math.abs(distance) * (beautiful ? 0.045 : 0.07));
                    const localScale = (isActive ? activeScale * (beautiful ? 0.96 + 0.04 * settle : 1) : distanceScale) * roleScale;
                    const rowScale = clamp(Number(style.fontScale) || 1, 0.1, 2);
                    const rowBaseSize = baseSize / fontScale * rowScale;
                    const weight = isActive && role !== "secondary" ? 760 : (role === "lead" ? 690 : 560);
                    const family = beautiful ? (row?.style?.fontFamily || (customGlobalFont ? style.fontFamily : APPLE_LIKE_FONT_STACK)) : (style.fontFamily || "Arial, Helvetica, sans-serif");
                    const primary = fitRows(line.text || "", family, weight, rowBaseSize * localScale, Math.max(18 * Math.min(1, rowScale), rowBaseSize * 0.45), isActive ? 2 : 1);
                    const primaryLineHeight = primary.size * (beautiful ? 1.08 : 1.25);
                    const primaryHeight = primary.rows.length * primaryLineHeight;
                    let color = Object.hasOwn(row?.style || {}, "textColor") ? style.textColor : theme.text;
                    if (Object.hasOwn(row?.style || {}, "textColor") && beatSettings.enabled && beatSettings.colorCycle) color = mixHex(color, state.style.wordAnimation?.color || "#ffffff", envelope * 0.55);
                    const translation = String(row?.translation || "");
                    const translationStyle = state.style.translation || {};
                    const translationFamily = translationStyle.fontFamily || family;
                    const translated = translation ? fitRows(translation, translationFamily, 500, primary.size * clamp(Number(translationStyle.fontScale) || 0.6, 0.1, 1), primary.size * 0.2, 3) : null;
                    const translationLineHeight = translated ? translated.size * 1.2 : 0;
                    const translationHeight = translated ? translated.rows.length * translationLineHeight : 0;
                    const translationGap = translated ? primary.size * 0.26 : 0;
                    const groupHeight = primaryHeight + translationGap + translationHeight;
                    models.set(index, { ...item, role, isActive, family, weight, primary, primaryLineHeight, primaryHeight, color, translated, translationFamily, translationLineHeight, translationHeight, translationGap, groupHeight, reservedHeight: groupHeight * pulseMaximum });
                }

                const modelGap = (left, right) => Math.max(lineGap, ((models.get(left)?.reservedHeight || lineGap) + (models.get(right)?.reservedHeight || lineGap)) / 2 + baseSize * 0.22);
                const offsets = new Map([[activeIndex, 0]]);
                for (let index = activeIndex + 1; index <= last; index += 1) offsets.set(index, offsets.get(index - 1) + modelGap(index - 1, index));
                for (let index = activeIndex - 1; index >= first; index -= 1) offsets.set(index, offsets.get(index + 1) - modelGap(index, index + 1));
                const scrollOffset = transition * modelGap(activeIndex, activeIndex + 1);

                for (const [index, model] of models) {
                    const { line, role, isActive, family, weight, primary, primaryLineHeight, primaryHeight, translated, groupHeight } = model;
                    const distance = index - activeIndex;
                    let groupY = anchorY + offsets.get(index) - scrollOffset;
                    if (beautiful) groupY += Math.sin(textTime * 0.32 + index * 0.72) * 0.8 * depth;
                    if (groupY + model.reservedHeight / 2 < -lineGap || groupY - model.reservedHeight / 2 > height + lineGap) continue;
                    const side = role === "side" || role === "background";
                    const secondary = role === "secondary";
                    const effectiveAlign = beautiful && role === "side" && align !== "center" ? "right" : align;
                    const lineX = effectiveAlign === "right" ? width * 0.92 : textX;
                    const primaryY = groupY - groupHeight / 2 + primaryHeight / 2;
                    const baseOpacity = side || secondary ? Math.max(0.32, dimOpacity) : Math.max(0.24, dimOpacity * 0.72);
                    let distanceOpacity = dimOpacity * Math.max(0.10, 1 - Math.abs(distance) * (beautiful ? 0.22 : 0.18));
                    if (side) distanceOpacity *= beautiful ? 0.70 : 0.82;
                    if (secondary) distanceOpacity *= 0.62;
                    ctx.save();
                    ctx.translate(lineX, groupY); ctx.scale(pulse, pulse); ctx.translate(-lineX, -groupY);
                    ctx.font = `${weight} ${primary.size}px ${family}`;
                    ctx.textAlign = effectiveAlign;
                    if (beautiful) {
                        ctx.shadowColor = rgbaFromHex(model.color, glow * (isActive ? 0.40 : 0.16));
                        ctx.shadowBlur = (isActive ? 28 : 10) * glow;
                        ctx.shadowOffsetY = 10 * depth;
                    }
                    if (isActive && beautiful && state.style.musicWordHighlight) {
                        ctx.filter = "none";
                        drawBeautifulActiveLine(ctx, line, index, timeSec, lineX, primaryY, effectiveAlign, availableWidth, primary.size, { ...theme, text: model.color }, glow, depth, baseOpacity);
                    } else {
                        ctx.globalAlpha = isActive ? 1 : distanceOpacity;
                        ctx.fillStyle = model.color;
                        if (beautiful && !isActive) ctx.filter = `blur(${Math.min(3.6, Math.max(0.18, Math.abs(distance) * 0.42 * depth))}px)`;
                        const ratio = isActive && state.style.musicWordHighlight ? getMusicHighlightRatio(line, index, timeSec) : 1;
                        let remaining = Math.max(0, Array.from(line.text || "").length * ratio);
                        let consumed = 0;
                        primary.rows.forEach((visual, rowIndex) => {
                            const y = primaryY - primaryHeight / 2 + (rowIndex + 0.5) * primaryLineHeight;
                            if (isActive && ratio < 1) {
                                ctx.save(); ctx.globalAlpha = baseOpacity; ctx.fillText(visual.text, lineX, y); ctx.restore();
                                const charCount = Array.from(visual.text).length;
                                const rowRatio = clamp((remaining - consumed) / Math.max(1, charCount), 0, 1);
                                const left = effectiveAlign === "center" ? lineX - visual.width / 2 : effectiveAlign === "right" ? lineX - visual.width : lineX;
                                ctx.save(); ctx.beginPath(); ctx.rect(left - 2, y - primaryLineHeight / 2, visual.width * rowRatio + (rowRatio > 0 ? 4 : 0), primaryLineHeight); ctx.clip();
                                ctx.fillText(visual.text, lineX, y); ctx.restore();
                                consumed += charCount + 1;
                            } else ctx.fillText(visual.text, lineX, y);
                        });
                    }
                    if (translated) {
                        ctx.filter = "none"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
                        ctx.globalAlpha = isActive ? 0.92 : Math.max(0.12, distanceOpacity);
                        ctx.fillStyle = state.style.translation?.color || model.color;
                        ctx.font = `500 ${translated.size}px ${model.translationFamily}`;
                        ctx.textAlign = effectiveAlign;
                        const top = groupY - groupHeight / 2 + primaryHeight + model.translationGap;
                        translated.rows.forEach((visual, rowIndex) => ctx.fillText(visual.text, lineX, top + (rowIndex + 0.5) * model.translationLineHeight));
                    }
                    ctx.restore();
                }
                ctx.restore();
                if (beautiful && !options.textOnly) applyEdgeFade(ctx, width, height);
                if (options.guides) drawSafeZones(ctx, width, height);
                return;
            }

            for (let i = first; i <= last; i += 1) {
                const line = state.timeline[i];
                const distance = i - activeIndex;
                const role = line.role || "lead";
                const isSide = role === "side";
                const isBackground = role === "background";
                const isSecondary = role === "secondary";
                if (beautiful && (isSide || isBackground) && state.style.beautifulSideVocals === false) continue;

                let y = anchorY + (distance - transition) * lineGap;
                if (beautiful) y += Math.sin((textTime * 0.32) + i * 0.72) * 0.8 * depth;
                if (y < -lineGap * 1.5 || y > height + lineGap * 1.5) continue;

                const isActive = i === activeIndex;
                const text = line.text || "";
                let roleScale = 1;
                if (isSide) roleScale = 0.72;
                if (isBackground) roleScale = 0.78;
                if (isSecondary) roleScale = 0.66;
                const distanceScale = Math.max(0.78, 1 - Math.abs(distance) * (beautiful ? 0.045 : 0.07));
                const localScale = (isActive ? activeScale * (beautiful ? (0.96 + 0.04 * settle) : 1) : distanceScale) * roleScale;
                const fontWeight = isActive && !isSecondary ? 760 : (isSide || isBackground || isSecondary ? 560 : 690);
                const preferredFontSize = baseSize * localScale;
                const fontSize = beautiful
                    ? fitWrappedMusicLineFont(ctx, text, maxWidth, preferredFontSize, Math.max(minFontSize, baseSize * 0.45), isActive ? 2 : 1)
                    : fitMusicLineFont(ctx, text, maxWidth / Math.max(0.1, localScale), preferredFontSize, Math.max(minFontSize, baseSize * 0.48));
                ctx.font = `${fontWeight} ${fontSize}px ${beautiful ? APPLE_LIKE_FONT_STACK : (state.style.fontFamily || "Arial, Helvetica, sans-serif")}`;
                const measured = ctx.measureText(text).width;

                let lineX = textX;
                let effectiveAlign = align;
                if (beautiful && isSide && align !== "center") {
                    lineX = width * 0.92;
                    effectiveAlign = "right";
                    ctx.textAlign = "right";
                } else {
                    ctx.textAlign = align;
                }
                const leftEdge = effectiveAlign === "center" ? lineX - measured / 2 : (effectiveAlign === "right" ? lineX - measured : lineX);
                const lineHeight = fontSize * 1.25;

                ctx.save();
                if (beautiful) {
                    ctx.shadowColor = rgbaFromHex(theme.text, glow * (isActive ? 0.40 : 0.16));
                    ctx.shadowBlur = (isActive ? 28 : 10) * glow;
                    ctx.shadowOffsetY = 10 * depth;
                }

                if (isActive) {
                    const baseOpacity = isBackground || isSide || isSecondary ? Math.max(0.32, dimOpacity) : Math.max(0.24, dimOpacity * 0.72);
                    if (beautiful && state.style.musicWordHighlight) {
                        ctx.filter = "none";
                        drawBeautifulActiveLine(ctx, line, i, timeSec, lineX, y, effectiveAlign, maxWidth, fontSize, theme, glow, depth, baseOpacity);
                    } else {
                        const highlightRatio = state.style.musicWordHighlight ? getMusicHighlightRatio(line, i, timeSec) : 1;
                        ctx.globalAlpha = baseOpacity;
                        ctx.fillStyle = beautiful ? rgbaFromHex(theme.text, 0.80) : theme.text;
                        ctx.fillText(text, lineX, y);

                        ctx.beginPath();
                        const reveal = Math.max(2, measured * highlightRatio + 16);
                        ctx.rect(leftEdge - 5, y - lineHeight / 2, reveal, lineHeight);
                        ctx.clip();
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = beautiful ? mixHex(theme.text, "#ffffff", 0.18) : theme.text;
                        ctx.fillText(text, lineX, y);
                    }
                } else {
                    let distanceOpacity = dimOpacity * Math.max(0.10, 1 - Math.abs(distance) * (beautiful ? 0.22 : 0.18));
                    if (isSide || isBackground) distanceOpacity *= beautiful ? 0.70 : 0.82;
                    if (isSecondary) distanceOpacity *= 0.62;
                    ctx.globalAlpha = distanceOpacity;
                    ctx.fillStyle = theme.text;
                    if (beautiful) {
                        ctx.filter = `blur(${Math.min(3.6, Math.max(0.18, Math.abs(distance) * 0.42 * depth))}px)`;
                        drawWrappedPlainMusicLine(ctx, text, lineX, y, effectiveAlign, maxWidth, fontSize, lineHeight, theme.text, distanceOpacity);
                        ctx.filter = `blur(${Math.max(0, (state.style.blur || 0) * 0.22)}px)`;
                    } else {
                        ctx.fillText(text, lineX, y);
                    }
                }
                ctx.restore();
                ctx.textAlign = align;
            }

            ctx.filter = "none";
            ctx.globalAlpha = 1;
            ctx.restore();
            if (beautiful && !options.textOnly) applyEdgeFade(ctx, width, height);
            if (options.guides) drawSafeZones(ctx, width, height);
        }

        // Kinetic collage is drawn through the same scene function as normal preview,
        // PNG captures and MP4/WebM exports. No CSS text overlays are involved.
        function drawKineticScene(ctx, width, height, timeSec, options = {}) {
            const placeholder = !state.timeline.length
                ? { text: "brat animator", displayStart: 0, vocalEnd: 2,
                    timedWords: [{ text: "brat", start: 0, end: 1 }, { text: "animator", start: 0, end: 2 }] }
                : null;
            const theme = getFrameTheme(timeSec);
            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (!options.textOnly) {
                drawConfiguredBackground(ctx, width, height, theme);
                if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
            }
            if (BratKinetic) {
                const frame = state.timeline.length
                    ? BratKinetic.buildTimelineFrameTrusted(ctx, state.timeline, timeSec, width, height, state.style, state.seed)
                    : BratKinetic.buildFrame(ctx, placeholder, timeSec, width, height, state.style, state.seed);
                ctx.textAlign = "center";
                ctx.textBaseline = "alphabetic";
                ctx.fillStyle = theme.text;
                // Kinetic collage intentionally renders sharp, opaque glyphs.\n                // Canvas blur + crossfades previously produced flashing/ghosting.\n                ctx.filter = "none";\n                ctx.shadowBlur = 0;
                for (const group of frame.groups) {
                    if (group.alpha <= 0) continue;
                    ctx.save();
                    ctx.globalAlpha = group.alpha;
                    ctx.translate(0, group.translateY);
                    for (const word of group.nodes) {
                        ctx.font = "400 " + word.size + "px " + (state.style.fontFamily || "Arial, Helvetica, sans-serif");
                        ctx.fillText(word.text, word.x, word.y);
                    }
                    ctx.restore();
                }
            }
            ctx.restore();
            if (options.guides) drawSafeZones(ctx, width, height);
        }

        // Poster mode: BratPoster returns a display list (backgrounds, star
        // wipe, text runs) shared by preview, PNG frames and video exports.
        const POSTER_PLACEHOLDER = Object.freeze([
            { sourceRowId: "poster-demo-0", lineIndex: 0, text: "brat animator", displayStart: 0, displayEnd: 3, vocalEnd: 2.6 },
            { sourceRowId: "poster-demo-1", lineIndex: 1, text: "poster mode", displayStart: 3, displayEnd: 6, vocalEnd: 5.6 }
        ]);
        function drawPosterScene(ctx, width, height, timeSec, options = {}) {
            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (BratPoster) {
                const timeline = state.timeline.length ? state.timeline : POSTER_PLACEHOLDER;
                const colors = getThemeColors();
                // Words style without colour flashes sits on the configured
                // background, including a background photo or video.
                const onMedia = state.style.posterStyle === "words" && state.style.posterFlash === false;
                if (onMedia && !options.textOnly) {
                    drawConfiguredBackground(ctx, width, height, getFrameTheme(timeSec));
                    if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
                }
                const frame = BratPoster.buildFrame(ctx, timeline, timeSec, width, height, state.style, state.seed,
                    { stage: colors.stage, text: colors.text });
                BratPoster.drawOps(ctx, frame.ops, width, height, { textOnly: options.textOnly, media: onMedia });
            }
            ctx.restore();
            if (options.guides) drawSafeZones(ctx, width, height);
        }

        // The bundled poster fonts are registered only when poster mode is
        // used. Exports await them so no frame is drawn with a fallback font.
        let posterFontsPromise = null;
        function ensurePosterFonts() {
            if (!BratPoster || typeof FontFace === "undefined" || !document.fonts) return Promise.resolve(false);
            if (!posterFontsPromise) {
                posterFontsPromise = Promise.all(BratPoster.FONT_FILES.map(file => {
                    const face = new FontFace(file.family, "url(" + new URL(file.url, document.baseURI).href + ")", file.descriptors);
                    document.fonts.add(face);
                    return face.load();
                })).then(() => {
                    BratPoster.clearCache();
                    if (!state.exportInProgress) renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                    return true;
                }).catch(error => {
                    console.warn("Poster fonts unavailable, using fallbacks", error);
                    posterFontsPromise = null;
                    return false;
                });
            }
            return posterFontsPromise;
        }

        // 3D scenes: BratSceneView renders with WebGL and copies the picture
        // here, so preview, PNG frames and video exports share one path.
        let sceneViewController = null;
        function getSceneView() {
            if (!sceneViewController && typeof BratSceneView !== "undefined") {
                sceneViewController = BratSceneView.createController({
                    document,
                    sources: () => [state.multitrack, state.audioBuffer, legacyAudioTracked(), getAudioTimelineOffset()],
                    loadClips: loadSceneAudio,
                    onReady: () => {
                        if (state.style.lyricsMode !== "scene3d" || state.exportInProgress || state.isPlaying) return;
                        renderPreviewAt(state.pausedElapsedSec);
                    }
                });
            }
            return sceneViewController;
        }
        async function loadSceneAudio() {
            const clips = [];
            if (state.audioBuffer && !legacyAudioTracked()) {
                clips.push({ buffer: state.audioBuffer, start: 0, offset: getAudioTimelineOffset(), duration: getAudioExportDuration(), volume: 1 });
            }
            const mix = await trackAudioMixer.prepare(state.multitrack).catch(error => {
                console.warn("Track audio is not available for the 3D scene", error);
                return { clips: [] };
            });
            return clips.concat(mix.clips);
        }
        function projectHasSound() {
            return Boolean(state.audioBuffer) || BratAudioMixer.audible(state.multitrack).length > 0;
        }
        // A 3D scene is a music visualiser too: it can play and be exported
        // with audio only.
        function canPlayWithoutLyrics() {
            return BratComposer.hasVisualClipsNormalized(state.multitrack) ||
                (state.style.lyricsMode === "scene3d" && projectHasSound());
        }
        function sceneShowsDemo() {
            return state.style.lyricsMode === "scene3d" && !state.timeline.length && !canPlayWithoutLyrics();
        }
        function drawReactiveScene(ctx, width, height, timeSec, options = {}) {
            const view = getSceneView();
            const demo = sceneShowsDemo();
            const media = Boolean(state.backgroundElement) && state.background.target !== "text";
            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (media && !options.textOnly) {
                drawConfiguredBackground(ctx, width, height, getFrameTheme(timeSec));
                drawBackgroundMedia(ctx, width, height, timeSec);
            }
            ctx.restore();
            const drawn = Boolean(view?.draw(ctx, width, height, demo ? timeSec % BratSceneView.DEMO_LENGTH : timeSec, {
                style: state.style, timeline: demo ? BratSceneView.DEMO_TIMELINE : state.timeline,
                transparent: Boolean(options.textOnly || media), preview: Boolean(options.preview), demo
            }));
            if (!drawn) {
                // Never let a dropped graphics context turn half a video into flat text.
                if (state.exportInProgress && view?.supported) throw new Error("3D graphics were interrupted. Close other heavy tabs and export again.");
                const style = state.style;
                state.style = { ...style, lyricsMode: "brat" };
                try { drawSceneContent(ctx, width, height, timeSec, { ...options, guides: false }); }
                finally { state.style = style; }
            }
            if (options.guides) drawSafeZones(ctx, width, height);
        }

        // Before there is anything to play, the preview loops a demo of the
        // chosen scene. It stops as soon as the canvas is hidden.
        let sceneIdleFrame = null;
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        function sceneShouldIdle() {
            return sceneShowsDemo() && !state.isPlaying && !state.exportInProgress && !document.hidden &&
                !reducedMotion?.matches && previewCanvas.getClientRects().length > 0 && getSceneView()?.supported;
        }
        function sceneIdleTick(stamp) {
            sceneIdleFrame = null;
            if (!sceneShouldIdle()) return;
            drawScene(previewCtx, previewCanvas.width, previewCanvas.height, stamp / 1000, { guides: true, preview: true });
            sceneIdleFrame = requestAnimationFrame(sceneIdleTick);
        }
        function wakeSceneIdle() {
            if (sceneIdleFrame == null && sceneShouldIdle()) sceneIdleFrame = requestAnimationFrame(sceneIdleTick);
        }
        document.addEventListener("visibilitychange", wakeSceneIdle);
        window.addEventListener("brat:studio-view", () => requestAnimationFrame(wakeSceneIdle));

        // Fonts and audio analysis must be in place before the first frame.
        async function prepareDisplayMode() {
            const mode = state.style.lyricsMode;
            if (mode === "poster") await ensurePosterFonts();
            if (mode === "scene3d") {
                exportStatus.textContent = translateUi("sceneListening", "listening to the music…");
                await getSceneView()?.ready();
            }
        }

        // One immutable typographic composition per full lyric and style.
        // Used for every preview/export frame; word visibility is time-dependent,
        // never the size or position of the canvas layout.
        const bratLayoutCache = new Map();
        function cachedBratLayout(ctx, text, width, height, line) {
            const style = state.style;
            const geometry = [style.fontFamily, style.fontScale, style.stretch, style.stretchY,
                style.letterSpacing, style.lineSpacing, style.positionX, style.verticalPosition];
            const key = JSON.stringify([text, width, height, geometry, state.seed, line?.sourceRowId]);
            if (bratLayoutCache.has(key)) return bratLayoutCache.get(key);
            const layout = BratMotion.createLayout(ctx, text, width, height, style, {
                seed: state.seed, lineId: line?.sourceRowId || "brat"
            });
            if (bratLayoutCache.size >= 64) bratLayoutCache.delete(bratLayoutCache.keys().next().value);
            bratLayoutCache.set(key, layout);
            return layout;
        }
        let exportFontRevision = 0;
        document.fonts?.addEventListener?.("loadingdone", () => {
            exportFontRevision++;
            bratLayoutCache.clear();
            BratKinetic?.clearGeometryCache();
            BratPoster?.clearCache();
            sceneViewController?.clearText();
        });

        function drawSceneContent(ctx, width, height, timeSec, options = {}) {
            if (state.style.lyricsMode === "music" || state.style.lyricsMode === "beautiful") {
                drawMusicSyncedScene(ctx, width, height, timeSec, options);
                return;
            }
            if (state.style.lyricsMode === "kinetic") {
                drawKineticScene(ctx, width, height, timeSec, options);
                return;
            }
            if (state.style.lyricsMode === "poster") {
                drawPosterScene(ctx, width, height, timeSec, options);
                return;
            }
            if (state.style.lyricsMode === "scene3d") {
                drawReactiveScene(ctx, width, height, timeSec, options);
                return;
            }
            const visible = getVisibleTextAt(timeSec);
            const theme = getFrameTheme(timeSec, visible);
            const displayText = visible.text;

            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (!options.textOnly) {
                drawConfiguredBackground(ctx, width, height, theme);
                if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
            }

            const fullText = visible.line?.text ?? displayText;
            const layout = cachedBratLayout(ctx, fullText, width, height, visible.line);

            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = theme.text;
            ctx.globalAlpha = visible.alpha ?? 1;
            ctx.filter = `blur(${state.style.blur || 0}px)`;
            ctx.font = `400 ${layout.fontSize}px ${layout.fontFamily}`;
            try { ctx.letterSpacing = `${layout.letterSpacing}px`; } catch (error) {}

            let jitterX = 0;
            let jitterY = 0;
            let pulseScale = 1;
            if (state.animationMode === "jitter" && visible.active) {
                jitterX = Math.sin(timeSec * 48) * width * 0.003;
                jitterY = Math.cos(timeSec * 39) * height * 0.002;
            }
            if (state.animationMode === "pulse" && visible.active) {
                pulseScale = 1 + Math.sin((visible.progress || 0) * Math.PI) * 0.035;
            }

            layout.rows.forEach(row => {
                ctx.save();
                ctx.translate(row.x + jitterX, row.y + jitterY);
                ctx.scale(layout.stretchX * pulseScale, layout.stretchY * pulseScale);
                BratMotion.drawVisibleWords(ctx, row, fullText, displayText);
                ctx.restore();
            });

            ctx.filter = "none";
            ctx.globalAlpha = 1;
            ctx.restore();

            if (options.guides) drawSafeZones(ctx, width, height);
        }

        const textMaskCanvas = document.createElement("canvas");
        const textMaskCtx = textMaskCanvas.getContext("2d");

        function drawLegacyScene(ctx, width, height, timeSec, options = {}) {
            const visible = state.style.lyricsMode === "brat" ? getVisibleTextAt(timeSec) : null;
            const theme = getFrameTheme(timeSec, visible);
            const mediaText = Boolean(state.backgroundElement && ["text", "both"].includes(state.background.target));
            const gradientText = theme.swapped && ["linear", "radial"].includes(state.style.backgroundFill?.type);
            if (!mediaText && !gradientText) {
                drawSceneContent(ctx, width, height, timeSec, options);
                return;
            }

            if (textMaskCanvas.width !== width || textMaskCanvas.height !== height) {
                textMaskCanvas.width = width;
                textMaskCanvas.height = height;
            }
            drawSceneContent(textMaskCtx, width, height, timeSec, { textOnly: true, guides: false, preview: options.preview });
            textMaskCtx.save();
            textMaskCtx.globalCompositeOperation = "source-in";
            if (mediaText) {
                drawBackgroundMedia(textMaskCtx, width, height, timeSec);
            } else {
                drawConfiguredBackground(textMaskCtx, width, height, { ...getThemeColors(), swapped: false });
            }
            textMaskCtx.restore();

            ctx.save();
            ctx.clearRect(0, 0, width, height);
            if (["music", "beautiful"].includes(state.style.lyricsMode)) {
                drawMusicBackground(ctx, width, height, theme, timeSec);
            } else {
                drawConfiguredBackground(ctx, width, height, theme);
            }
            if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
            ctx.drawImage(textMaskCanvas, 0, 0);
            ctx.restore();
            if (state.style.lyricsMode === "beautiful") applyEdgeFade(ctx, width, height);
            if (options.guides) drawSafeZones(ctx, width, height);
        }

        function updateTrackAudioStatus(message, error = false) {
            const note = document.getElementById("mtAudioStatus");
            if (!note) return;
            note.textContent = message;
            note.classList.toggle("is-error", error);
        }
        const trackAudioMixer = BratAudioMixer.createController({
            loadAsset: loadMediaBlob,
            onStatus: text => updateTrackAudioStatus(text, true)
        });
        const visualComposer = BratComposer.createController({
            loadAsset: loadMediaBlob,
            onReady: () => {
                if (!state.exportInProgress && !state.isPlaying) {
                    renderPreviewAt(state.pausedElapsedSec);
                }
            }
        });
        const lyricOverlayCanvas = document.createElement("canvas");
        const lyricOverlayCtx = lyricOverlayCanvas.getContext("2d");
        function drawScene(ctx, width, height, timeSec, options = {}) {
            if (!BratComposer.hasVisualClipsNormalized(state.multitrack)) {
                drawLegacyScene(ctx, width, height, timeSec, options);
                return;
            }
            const hasLyrics = Boolean(state.timeline.length) || state.style.lyricsMode === "scene3d";
            if (hasLyrics) {
                drawLegacyScene(ctx, width, height, timeSec, { ...options, guides: false });
            } else {
                ctx.save();
                ctx.clearRect(0, 0, width, height);
                drawConfiguredBackground(ctx, width, height, getFrameTheme(timeSec));
                if (state.background.target !== "text") drawBackgroundMedia(ctx, width, height, timeSec);
                ctx.restore();
            }
            const visualFrame = options.visualFrame || BratComposer.partitionVisualClipsNormalized(state.multitrack, timeSec);
            const underneath = visualFrame.below;
            visualComposer.draw(ctx, width, height, state.multitrack, timeSec, "below", visualFrame.below);
            if (underneath.length && hasLyrics) {
                if (lyricOverlayCanvas.width !== width || lyricOverlayCanvas.height !== height) {
                    lyricOverlayCanvas.width = width;
                    lyricOverlayCanvas.height = height;
                }
                drawSceneContent(lyricOverlayCtx, width, height, timeSec, { textOnly: true, guides: false, preview: options.preview });
                ctx.drawImage(lyricOverlayCanvas, 0, 0);
            }
            visualComposer.draw(ctx, width, height, state.multitrack, timeSec, "above", visualFrame.above);
            if (options.guides) drawSafeZones(ctx, width, height);
        }
        async function prepareComposerFrame(timeSec) {
            await prepareBackgroundFrame(timeSec);
            if (BratComposer.hasVisualClipsNormalized(state.multitrack)) {
                return visualComposer.prepareTrusted(state.multitrack, timeSec);
            }
            return null;
        }
        function renderPreviewAt(timeSec = 0) {
            const hasVisual = BratComposer.hasVisualClipsNormalized(state.multitrack);
            const visualFrame = hasVisual
                ? BratComposer.partitionVisualClipsNormalized(state.multitrack, timeSec) : null;
            if (!state.exportInProgress && hasVisual) {
                visualComposer.preview(state.multitrack, timeSec, state.isPlaying, visualFrame.all);
            }
            drawScene(previewCtx, previewCanvas.width, previewCanvas.height, timeSec,
                { guides: true, preview: true, visualFrame });
            wakeSceneIdle();
            drawWaveform();
            renderTimeline();
        }

        function syncPlaybackButtonLabel() {
            const key = state.isPlaying ? "pause" : "play";
            playPauseBtn.textContent = translateUi(key, key);
            playPauseBtn.setAttribute("aria-pressed", String(state.isPlaying));
        }

        function animationTick() {
            const now = getElapsedSeconds();
            renderPreviewAt(now);

            const audioEnd = Number.isFinite(syncAudio?.duration) ? Math.max(0, syncAudio.duration - getAudioTimelineOffset()) : 0;
            const endTime = Math.max(getTimelineDuration() + 0.08, audioEnd, BratTracks.endTimeNormalized(state.multitrack));

            if (now > endTime) {
                stopPlayback(false);
                renderPreviewAt(0);
                return;
            }

            state.animationFrame = requestAnimationFrame(animationTick);
        }

        function startFromBeginning() {
            if (!state.timeline.length && !canPlayWithoutLyrics()) return;

            cancelAnimation();
            state.pausedElapsedSec = 0;
            state.playStartMs = performance.now();
            state.isPlaying = true;
            startPreviewAudio();
            syncPlaybackButtonLabel();
            state.animationFrame = requestAnimationFrame(animationTick);
        }

        function updateAudioStatus(message, isError = false) {
            audioStatus.textContent = message;
            audioStatus.classList.toggle("muted", !isError);
        }

        function syncPanelState() {
            const isOpen = !panel.classList.contains("hidden");
            document.body.classList.toggle("panel-open", isOpen);
            document.body.classList.toggle("panel-closed", !isOpen);
            togglePanelBtn.setAttribute("aria-expanded", String(isOpen));
            togglePanelBtn.setAttribute("aria-checked", String(isOpen));
        }

        function syncThemeButtons() {
            bgBtn.classList.toggle("active", state.theme === "green");
            darkBtn.classList.toggle("active", state.theme === "dark");
            bgBtn.setAttribute("aria-checked", String(state.theme === "green"));
            darkBtn.setAttribute("aria-checked", String(state.theme === "dark"));
        }

        function rebuildTimelineFromCurrentInputs() {
            if (!lyricsInput.value.trim()) {
                state.timeline = [];
                renderPreviewAt(0);
                return;
            }

            const parsed = parseLRC(
                lyricsInput.value,
                startFromZeroCheckbox.checked,
                getActiveAudioAnalysis()
            );

            state.timeline = parsed;
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        }

        function updateMeta() {
            updateLyricsSourceCredit();
            const parsedPreview = parseLRC(
                lyricsInput.value,
                startFromZeroCheckbox.checked,
                getActiveAudioAnalysis()
            );

            const lineCount = parsedPreview.length;
            const blockCount = parsedPreview.reduce((sum, line) => sum + (line.blocks?.length || 0), 0);
            const totalTime = parsedPreview.reduce((end, line) => Math.max(end, line.displayEnd), 0);

            const audioLabel =
                state.audioAnalysis ?
                (useAudioTimingCheckbox.checked ? " • audio assist on" : " • audio assist off") :
                "";

            meta.textContent = `${lineCount} lines • ${blockCount} blocks • ${totalTime.toFixed(2)}s timeline${audioLabel}`;
            const analysis = document.getElementById("timingAnalysis");
            if (analysis) {
                const wordCount = parsedPreview.reduce((sum, line) => sum + line.analysis.wordCount, 0);
                const nativeWords = parsedPreview.reduce((sum, line) => sum + line.timedWords.filter(word => word.explicitEnd).length, 0);
                const enhanced = parsedPreview.filter(line => line.analysis.timingSource === "enhanced").length;
                const guided = parsedPreview.filter(line => line.analysis.timingSource === "audio").length;
                const vocalDuration = parsedPreview.reduce((sum, line) => sum + (line.analysis.vocalDuration || 0), 0);
                const pauseDuration = parsedPreview.reduce((sum, line) => sum + (line.analysis.pauseDuration || 0), 0);
                const warnings = parsedPreview.flatMap((line, index) => line.analysis.warnings.map(warning => `Line ${index + 1}: ${warning}`));
                analysis.hidden = !lineCount;
                document.getElementById("timingReport").hidden = !lineCount;
                analysis.textContent = `${wordCount} words · ${vocalDuration.toFixed(2)}s ${translateUi("timingSung", "sung")} · ${pauseDuration.toFixed(2)}s ${translateUi("timingPause", "estimated pause")}. ${nativeWords} ${translateUi("nativeWordTiming", "words with original start/end times")} · ${enhanced} lines with word timestamps · ${guided} audio-guided estimates.${warnings.length ? ` ${warnings.length} timing warnings — see details below.` : ""}`;
                analysis.title = warnings.join("\n");
                const details = document.getElementById("timingWarnings");
                details.hidden = !warnings.length;
                details.replaceChildren(...warnings.map(warning => {
                    const item = document.createElement("li");
                    item.textContent = warning;
                    return item;
                }));
            }
        }

        function stopPlayback(keepCurrentTime = true) {
            trackAudioMixer.stop();
            if (keepCurrentTime) {
                state.pausedElapsedSec = getElapsedSeconds();
            } else {
                state.pausedElapsedSec = 0;
            }
            state.playStartMs = null;
            state.isPlaying = false;
            if (!state.tapSync?.active) syncAudio?.pause();
            if (!keepCurrentTime && syncAudio && Number.isFinite(syncAudio.duration)) {
                syncAudio.currentTime = Math.min(getAudioTimelineOffset(), syncAudio.duration);
            }
            syncPlaybackButtonLabel();
            cancelAnimation();
        }

        function resetAll() {
            stopPlayback(false);
            state.timeline = [];
            state.selectedVideoId = null;
            state.selectedVideoBase = null;
            playerWrap.classList.add("hidden");
            setPlayerOpenState(false);
            playerBox.innerHTML = "";
            exportStatus.textContent = "no export yet";
            renderPreviewAt(0);
        }

        function clearSearchResults() {
            cancelLyricsRequest();
            lrclibResults.innerHTML = "";
            youtubeResults.innerHTML = "";
            searchStatus.textContent = "results cleared";
            youtubeStatus.textContent = "no video loaded";
            state.selectedSong = null;
            state.selectedVideoId = null;
            state.selectedVideoBase = null;
        }

        function formatDuration(seconds) {
            if (!seconds || Number.isNaN(Number(seconds))) return "duration n/a";
            const total = Math.round(Number(seconds));
            const mm = Math.floor(total / 60);
            const ss = String(total % 60).padStart(2, "0");
            return `${mm}:${ss}`;
        }

        function formatVideoSeconds(seconds) {
            const total = Number(seconds);
            if (!Number.isFinite(total)) return "duration n/a";

            const hh = Math.floor(total / 3600);
            const mm = Math.floor((total % 3600) / 60);
            const ss = Math.floor(total % 60);

            if (hh > 0) {
                return `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
            }

            return `${mm}:${String(ss).padStart(2, "0")}`;
        }

        function escapeHtml(text) {
            return BratVideoSecurity.escapeHtml(text);
        }

        function updateLyricsSourceCredit() {
            const provider = window.BratLyricsSources.providers[state.metadata?.source];
            for (const id of ["lyricsSourceCredit", "searchSourceCredit", "stageSourceCredit"]) {
                const node = document.getElementById(id);
                if (!node) continue;
                node.replaceChildren();
                node.hidden = !provider;
                if (provider) {
                    const link = document.createElement("a");
                    link.className = "text-link";
                    // Only trusted provider URLs are used for attribution.
                    link.href = state.metadata?.sourceUrl?.startsWith(provider.url + "/") ? state.metadata.sourceUrl : provider.url;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                    link.textContent = `${translateUi("lyricsFrom", "lyrics from")} ${provider.label}`;
                    node.appendChild(link);
                }
            }
        }

        function cancelLyricsRequest() {
            lyricsRequestVersion++;
            lyricsRequest?.abort();
        }

        function setMetadataFromLrclibItem(item = {}) {
            state.selectedSong = item;
            state.metadata = {
                trackName: item.trackName || state.metadata?.trackName || "",
                artistName: item.artistName || state.metadata?.artistName || "",
                albumName: item.albumName || state.metadata?.albumName || "",
                duration: Number(item.duration || state.metadata?.duration || 0) || 0,
                artworkUrl: item.artworkUrl || item.coverArt || item.albumArt || state.metadata?.artworkUrl || "",
                thumbnailUrl: state.metadata?.thumbnailUrl || "",
                source: item.source || "lrclib",
                sourceUrl: item.sourceUrl || ""
            };
        }

        function renderLRCLIBResults(items, provider) {
            const source = window.BratLyricsSources.providers[provider];
            if (!items.length) {
                lrclibResults.innerHTML = `
          <div class="result-card">
            <div class="result-sub">${escapeHtml(translateUi("noLyricsResults", "no lyrics results"))} · ${source.label}</div>
          </div>
        `;
                return;
            }

            lrclibResults.innerHTML = items.map((item, index) => {
                const synced = provider === "lrc.red" ? "TTML / YAML" : item.hasWordSync ? "word synced" : item.syncedLyrics ? "synced" : "plain text only";
                const artist = escapeHtml(item.artistName || "unknown artist");
                const track = escapeHtml(item.trackName || "unknown title");
                const album = escapeHtml(item.albumName || "album n/a");
                const duration = formatDuration(item.duration);

                return `
          <div class="result-card">
            <div class="result-title">${track}</div>
            <div class="result-sub">${artist}</div>
            <p class="mini-copy"><a class="text-link" href="${source.url}" target="_blank" rel="noopener noreferrer">${source.label}</a></p>
            <div class="badge-row">
              <span class="badge">${synced}</span>
              <span class="badge">${duration}</span>
              <span class="badge">${album}</span>
            </div>
            <div class="row">
              <button data-lrc-index="${index}" class="use-lrc-btn primary">use these lyrics</button>
              <button data-yt-index="${index}" class="find-yt-btn">search video</button>
            </div>
          </div>
        `;
            }).join("");

            document.querySelectorAll(".use-lrc-btn").forEach((btn) => {
                btn.addEventListener("click", async () => {
                    const index = Number(btn.dataset.lrcIndex);
                    const item = items[index];
                    cancelLyricsRequest();
                    const version = lyricsRequestVersion;
                    lyricsRequest = new AbortController();
                    btn.disabled = true;
                    searchStatus.textContent = `${translateUi("loadingLyrics", "loading lyrics")} · ${source.label}`;
                    try {
                        const result = await lyricsSources.load(item, { signal: lyricsRequest.signal });
                        if (version !== lyricsRequestVersion) return;
                        applyImportedLyrics(result, result.item);
                        searchStatus.textContent = `loaded: ${(result.item.artistName || "")} - ${(result.item.trackName || "")} · ${source.label}`.trim();
                    } catch (error) {
                        if (version === lyricsRequestVersion && error.name !== "AbortError") searchStatus.textContent = error.message;
                    } finally { btn.disabled = false; }
                });
            });

            document.querySelectorAll(".find-yt-btn").forEach((btn) => {
                btn.addEventListener("click", async () => {
                    const index = Number(btn.dataset.ytIndex);
                    const item = items[index];
                    await runYouTubeSearchForItem(item);
                });
            });
        }

        async function fetchFromInvidious(path) {
            return BratVideoSecurity.fetchJSONFromInstances(path, INVIDIOUS_BASES);
        }

        async function searchUnofficialYouTubeVideos(query) {
            const params = new URLSearchParams({
                q: query,
                type: "video",
                sort: "relevance",
                region: "IT"
            });

            const {
                base,
                data
            } = await fetchFromInvidious(`/api/v1/search?${params.toString()}`);
            const items = Array.isArray(data) ?
                data.filter(item => item && item.type === "video" && BratVideoSecurity.id(item.videoId)).slice(0, 8) : [];

            return {
                base,
                items
            };
        }

        function getBestThumb(video) {
            return BratVideoSecurity.thumbnail(video, INVIDIOUS_BASES);
        }

        function renderYouTubeResults(items, instanceBase) {
            if (!items.length) {
                youtubeResults.innerHTML = `
          <div class="result-card">
            <div class="result-sub">no video found via Invidious</div>
          </div>
        `;
                return;
            }

            youtubeResults.innerHTML = items.map((item) => {
                const videoId = BratVideoSecurity.id(item.videoId);
                if (!videoId) return "";
                const title = escapeHtml(item.title || "video");
                const channel = escapeHtml(item.author || "canale");
                const thumb = getBestThumb(item);
                const duration = formatVideoSeconds(item.lengthSeconds);

                return `
          <div class="yt-item" data-video-id="${videoId}">
            <img src="${escapeHtml(thumb)}" alt="" referrerpolicy="no-referrer">
            <div>
              <div class="yt-title">${title}</div>
              <div class="yt-channel">${channel}</div>
              <div class="badge-row" style="margin-top:8px;">
                <span class="badge">${duration}</span>
                <span class="badge">via ${escapeHtml(instanceBase)}</span>
              </div>
            </div>
          </div>
        `;
            }).join("");

            document.querySelectorAll(".yt-item").forEach((el) => {
                el.addEventListener("click", () => {
                    const videoId = el.dataset.videoId;
                    const item = items.find(video => video.videoId === videoId);
                    state.metadata = { ...state.metadata, thumbnailUrl: item ? getBestThumb(item) : state.metadata?.thumbnailUrl || "" };
                    saveProjectSettings();
                    loadInvidiousPlayer(videoId);
                });
            });
        }

        function buildYouTubeWatchUrl(videoId) {
            return `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
        }

        function buildYouTubeEmbedUrl(videoId) {
            const params = new URLSearchParams({
                rel: "0",
                modestbranding: "1",
                playsinline: "1"
            });
            if (/^https?:$/.test(window.location.protocol) && window.location.origin && window.location.origin !== "null") {
                params.set("origin", window.location.origin);
            }
            return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
        }

        function renderYouTubeFallbackCard(videoId, reason = "") {
            const watchUrl = buildYouTubeWatchUrl(videoId);
            const thumb = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
            playerBox.innerHTML = `
        <div class="yt-preview-card">
          <img src="${thumb}" alt="">
          <div class="yt-preview-card-body">
            <strong>YouTube preview</strong>
            <p>${reason || "This browser cannot open the embedded player here."}</p>
            <p class="mini-copy">To use audio, upload an audio/video file or paste a direct media URL you have permission to use.</p>
            <div class="yt-media-actions">
              <button class="yt-add-media-btn" type="button">add audio/video file</button>
              <a class="yt-open-link" href="${watchUrl}" target="_blank" rel="noopener noreferrer">watch on YouTube</a>
            </div>
          </div>
        </div>
      `;
        }

        function loadInvidiousPlayer(videoId) {
            videoId = BratVideoSecurity.id(videoId);
            if (!videoId) {
                youtubeStatus.textContent = "Invalid YouTube video ID.";
                return;
            }
            state.selectedVideoId = videoId;

            playerWrap.classList.remove("hidden");
            setPlayerOpenState(true);

            if (!/^https?:$/.test(window.location.protocol)) {
                renderYouTubeFallbackCard(videoId, "Embedded YouTube preview needs http/https. Open the project through a local server, or watch this reference on YouTube.");
                youtubeStatus.textContent = `selected video: ${videoId} - open through http/https for embedded preview`;
                return;
            }

            playerBox.innerHTML = `
        <iframe
          src="${buildYouTubeEmbedUrl(videoId)}"
          title="YouTube preview"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen>
        </iframe>
        <div class="yt-iframe-fallback">
          <span>if the embed is blocked</span>
          <button class="yt-add-media-btn" type="button">add audio/video</button>
          <a href="${buildYouTubeWatchUrl(videoId)}" target="_blank" rel="noopener noreferrer">watch on YouTube</a>
        </div>
      `;

            youtubeStatus.textContent = `selected video: ${videoId} - YouTube preview only; add matching audio by upload or direct permitted URL`;
        }

        function loadYouTubeLinkFromSearch(query) {
            const videoId = extractYouTubeVideoId(query);
            if (!videoId) return false;

            state.selectedSong = null;
            state.selectedVideoBase = "";
            state.metadata = {
                ...state.metadata,
                thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                source: state.metadata?.source || "youtube"
            };
            lrclibResults.innerHTML = `
          <div class="result-card">
            <div class="result-title">YouTube preview loaded</div>
            <div class="result-sub">${escapeHtml(videoId)}</div>
            <p class="mini-copy">This is preview/reference only. Add matching audio in Timing with an uploaded audio/video file or permitted direct media URL.</p>
          </div>
        `;
            youtubeResults.innerHTML = "";
            searchStatus.textContent = "YouTube link loaded as video preview";
            loadInvidiousPlayer(videoId);
            saveProjectSettings();
            return true;
        }

        async function runYouTubeSearchForItem(item) {
            const query = [item.artistName, item.trackName].filter(Boolean).join(" ").trim();

            if (!query) {
                youtubeStatus.textContent = "invalid video query";
                return;
            }

            youtubeStatus.textContent = `Invidious video search: ${query}`;
            youtubeResults.innerHTML = "";

            try {
                const {
                    base,
                    items
                } = await searchUnofficialYouTubeVideos(query);
                state.selectedVideoBase = base;
                youtubeStatus.textContent = `${items.length} videos found via ${base}`;
                renderYouTubeResults(items, base.replace(/^https?:\/\//, ""));
            } catch (error) {
                const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
                youtubeStatus.textContent = "video search unavailable; open YouTube search and paste a video URL if needed";
                youtubeResults.innerHTML = `
          <div class="result-card">
            <div class="result-sub">
              video search unavailable on all configured instances
            </div>
            <p class="mini-copy">Invidious instances can block automated API access. You can still use YouTube as preview/reference.</p>
            <p><a class="text-link" href="${youtubeSearchUrl}" target="_blank" rel="noopener noreferrer">open YouTube search</a></p>
          </div>
        `;
            }
        }

        async function runSongSearch() {
            const query = searchQueryInput.value.trim();

            if (!query) {
                alert("Write a search query first.");
                return;
            }

            cancelLyricsRequest();
            if (loadYouTubeLinkFromSearch(query)) return;
            const version = lyricsRequestVersion;
            lyricsRequest = new AbortController();
            const provider = window.BratLyricsSources.normalizeProvider(lyricsProviderSelect?.value);
            const source = window.BratLyricsSources.providers[provider];
            searchStatus.textContent = `${source.label} search: ${query}`;
            lrclibResults.innerHTML = "";
            youtubeResults.innerHTML = "";
            youtubeStatus.textContent = "no video loaded";

            try {
                const items = await lyricsSources.search(query, provider, { signal: lyricsRequest.signal });
                if (version !== lyricsRequestVersion) return;
                searchStatus.textContent = `${items.length} ${source.label} results`;
                renderLRCLIBResults(items, provider);
            } catch (error) {
                if (version === lyricsRequestVersion && error.name !== "AbortError") searchStatus.textContent = error.message || "Lyrics search error";
            }
        }

        function setTheme(theme) {
            state.theme = theme;
            if (theme === "green") {
                state.style.bgColor = "#8ACE00";
                state.style.textColor = "#000000";
                if (bgColorInput) bgColorInput.value = state.style.bgColor;
                if (textColorInput) textColorInput.value = state.style.textColor;
                if (themePresetSelect) themePresetSelect.value = "classic";
            } else if (theme === "dark") {
                state.style.bgColor = "#111111";
                state.style.textColor = "#8ACE00";
                if (bgColorInput) bgColorInput.value = state.style.bgColor;
                if (textColorInput) textColorInput.value = state.style.textColor;
                if (themePresetSelect) themePresetSelect.value = "dark-green";
            }
            const colors = getThemeColors();
            document.documentElement.style.setProperty("--bg-page", colors.page);
            document.documentElement.style.setProperty("--bg-stage", colors.stage);
            document.documentElement.style.setProperty("--text", colors.text);
            syncThemeButtons();
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        }

        function buildExportFileBase() {
            const source = state.selectedSong ? [state.selectedSong.artistName, state.selectedSong.trackName].filter(Boolean).join(" - ") :
                "brat-video-lyrics";

            return source
                .toLowerCase()
                .replace(/[^a-z0-9àèéìòóù _-]+/gi, "")
                .trim()
                .replace(/\s+/g, "-") || "brat-video-lyrics";
        }

        function downloadBlob(blob, filename) {
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = filename;
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        function pickVideoMimeType(includeAudio = false) {
            if (typeof MediaRecorder === "undefined") return null;

            const candidates = includeAudio ? [
                "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
                "video/mp4",
                "video/webm;codecs=vp9,opus",
                "video/webm;codecs=vp8,opus",
                "video/webm;codecs=vp9",
                "video/webm;codecs=vp8",
                "video/webm"
            ] : [
                "video/mp4;codecs=avc1.42E01E",
                "video/mp4",
                "video/webm;codecs=vp9",
                "video/webm;codecs=vp8",
                "video/webm"
            ];

            for (const type of candidates) {
                if (MediaRecorder.isTypeSupported(type)) {
                    return type;
                }
            }

            return "";
        }

        function hasLoadedExportAudio() {
            return Boolean(state.audioBuffer && Number.isFinite(state.audioBuffer.duration));
        }

        function shouldIncludeAudioInExport() {
            return Boolean(includeAudioInExportCheckbox?.checked && hasLoadedExportAudio());
        }

        function syncExportAudioOption() {
            const hasAudio = hasLoadedExportAudio();
            state.includeAudioInExport = includeAudioInExportCheckbox ? includeAudioInExportCheckbox.checked : true;

            if (includeAudioInExportCheckbox) {
                includeAudioInExportCheckbox.disabled = !hasAudio;
                includeAudioInExportCheckbox.closest(".export-audio-option")?.classList.toggle("is-disabled", !hasAudio);
            }

            if (!exportAudioNote) return;

            if (hasAudio) {
                const readyText = translateUi(
                    "exportAudioReady",
                    "will be merged into export. Extracted audio stays local; YouTube is preview only."
                );
                exportAudioNote.textContent = `${state.audioFileName || "loaded media"} ${readyText}`;
                return;
            }

            exportAudioNote.textContent = translateUi(
                "exportAudioNoFile",
                "Load one audio/video file in Timing; export can merge the extracted audio automatically."
            );
        }

        async function createAudioExportSource(exportWindow = null) {
            if (!shouldIncludeAudioInExport()) return null;

            const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextCtor) {
                throw new Error("audio export requires Web Audio support");
            }

            const audioContext = new AudioContextCtor();
            const destination = audioContext.createMediaStreamDestination();
            const source = audioContext.createBufferSource();
            const gain = audioContext.createGain();
            const audio = getAudioSettingsFromControls();
            const offset = getAudioTimelineOffset() + (exportWindow?.start || 0);
            const duration = Math.max(0.001, exportWindow?.duration ?? getAudioExportDuration());
            const volume = clamp(audio.volume ?? 1, 0, 2);
            const fadeIn = clamp(audio.fadeIn ?? 0, 0, duration);
            const fadeOut = clamp(audio.fadeOut ?? 0, 0, duration);
            source.buffer = state.audioBuffer;
            source.connect(gain);
            gain.connect(destination);

            let started = false;

            return {
                stream: destination.stream,
                async start() {
                    if (audioContext.state === "suspended") {
                        await audioContext.resume();
                    }
                    const now = audioContext.currentTime;
                    gain.gain.cancelScheduledValues(now);
                    gain.gain.setValueAtTime(fadeIn > 0 ? 0 : volume, now);
                    if (fadeIn > 0) {
                        gain.gain.linearRampToValueAtTime(volume, now + fadeIn);
                    }
                    if (fadeOut > 0) {
                        const fadeStart = now + Math.max(0, duration - fadeOut);
                        gain.gain.setValueAtTime(volume, fadeStart);
                        gain.gain.linearRampToValueAtTime(0, now + duration);
                    }
                    if (offset < source.buffer.duration) {
                        source.start(0, offset, Math.min(duration, source.buffer.duration - offset));
                        started = true;
                    }
                },
                stop() {
                    try {
                        if (started) source.stop();
                    } catch (_) {}

                    destination.stream.getTracks().forEach(track => track.stop());

                    try {
                        audioContext.close?.();
                    } catch (_) {}
                }
            };
        }

        function canAttemptFastExport() {
            if (BratExport.canAttemptFastExport) return BratExport.canAttemptFastExport(window);
            return typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";
        }

        async function loadMp4MuxerModule() {
            if (BratExport.loadMp4MuxerModule) return BratExport.loadMp4MuxerModule();
            return import("../../vendor/mp4-muxer.mjs");
        }

        async function hasMp4MuxerModule() {
            if (BratExport.hasMp4MuxerModule) return BratExport.hasMp4MuxerModule();
            try {
                await loadMp4MuxerModule();
                return true;
            } catch (error) {
                return false;
            }
        }

        async function canUseFastMp4Export(width, fps, height = width) {
            if (BratExport.canUseFastMp4Export) return BratExport.canUseFastMp4Export(width, fps, height, window);
            if (!canAttemptFastExport() || typeof VideoEncoder.isConfigSupported !== "function") {
                return false;
            }

            const safeWidth = Math.max(16, Math.round(width / 2) * 2);
            const safeHeight = Math.max(16, Math.round(height / 2) * 2);

            try {
                const support = await VideoEncoder.isConfigSupported({
                    codec: "avc1.42001f",
                    width: safeWidth,
                    height: safeHeight,
                    bitrate: Math.max(4_000_000, Math.round(safeWidth * safeHeight * Math.max(24, fps) * 0.09)),
                    bitrateMode: "variable",
                    framerate: fps,
                    avc: {
                        format: "annexb"
                    }
                });

                return Boolean(support && support.supported);
            } catch (error) {
                return false;
            }
        }

        function wait(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        function formatClock(totalSeconds) {
            const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
            const hours = Math.floor(safe / 3600);
            const minutes = Math.floor((safe % 3600) / 60);
            const seconds = safe % 60;

            if (hours > 0) {
                return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
            }

            return `${minutes}:${String(seconds).padStart(2, "0")}`;
        }

        function estimateExportSeconds(durationSec, size, fps, fastMode = false) {
            if (fastMode) {
                const sizeFactor = size >= 1440 ? 1.38 : size >= 1080 ? 1 : 0.78;
                const fpsFactor = fps >= 60 ? 1.65 : fps >= 30 ? 1 : 0.82;
                return Math.max(4, durationSec * 0.075 * sizeFactor * fpsFactor + 3.5);
            }

            const sizePenalty = size >= 1440 ? 0.16 : size >= 1080 ? 0.07 : 0.02;
            const fpsPenalty = fps >= 60 ? 0.16 : fps >= 30 ? 0.05 : 0.01;
            return Math.max(durationSec + 1, durationSec * (1 + sizePenalty + fpsPenalty) + 1.2);
        }

        
        function translateUi(key, fallback = key) {
            return window.BratI18n?.t(key) || fallback;
        }


        function secondsToTag(seconds) {
            const precision = Math.abs(seconds * 100 - Math.round(seconds * 100)) > 0.000001 ? 3 : 2;
            return BratCore.secondsToTag(seconds, precision);
        }

        function tagToSeconds(tag) {
            const match = String(tag || "").match(/^(?:\[)?(\d+):(\d{2}(?:[.,]\d{1,3})?)(?:\])?$/);
            if (!match) return 0;
            return parseTimeTag(match[1], match[2]) || 0;
        }

        function normalizeTimeInput(value) {
            return secondsToTag(tagToSeconds(value));
        }

        function getLrcLineObjects() {
            if (BratCore.lrcToRows) {
                const rows = BratCore.lrcToRows(lyricsInput.value);
                state.lyricRows = BratCore.reconcileLyricRows ? BratCore.reconcileLyricRows(rows, state.lyricRows) : rows;
                return state.lyricRows.map(row => ({ ...row, style: { ...row.style } }));
            }
            const lines = normalizeLRCText(lyricsInput.value).split("\n");
            const rows = [];
            for (const raw of lines) {
                const line = raw.trim();
                if (!line || META_TAG_RE.test(line)) continue;
                const timestamps = [...line.matchAll(LINE_TIMESTAMP_RE)];
                const extracted = extractEnhancedLrcLine(line.replace(LINE_TIMESTAMP_RE, "").trim());
                const text = extracted.cleanText;
                if (!timestamps.length && text) {
                    rows.push({ time: 0, text });
                    continue;
                }
                for (const match of timestamps) {
                    const time = parseTimeTag(match[1], match[2]);
                    if (time != null) rows.push({ time, text });
                }
            }
            return rows.sort((a, b) => a.time - b.time);
        }

        function renderLrcRows() {
            if (!lrcRows) return;
            const rows = getLrcLineObjects();
            lrcRows.innerHTML = "";
            rows.forEach((row, index) => {
                const wrapper = document.createElement("div");
                wrapper.className = "lrc-row" + (index === state.selectedLrcRowIndex ? " selected" : "");
                wrapper.dataset.index = String(index);
                wrapper.innerHTML = `
                    <input class="lrc-time" value="${secondsToTag(row.time).replace(/[\[\]]/g, "")}" aria-label="timestamp">
                    <input class="lrc-text" value="${escapeHtml(row.text).replaceAll('\"', '&quot;')}" aria-label="lyric text">
                    <button class="remove-row" type="button" title="remove">×</button>
                `;
                wrapper.addEventListener("click", () => {
                    state.selectedLrcRowIndex = index;
                    renderLrcRows();
                });
                wrapper.querySelector(".remove-row")?.addEventListener("click", (event) => {
                    event.stopPropagation();
                    const current = readRowsFromEditor();
                    current.splice(index, 1);
                    writeRowsToEditor(current);
                    state.selectedLrcRowIndex = clamp(index, 0, Math.max(0, current.length - 1));
                });
                lrcRows.appendChild(wrapper);
            });
            if (!rows.length) {
                const empty = document.createElement("div");
                empty.className = "meta muted";
                empty.textContent = "No editable LRC rows yet.";
                lrcRows.appendChild(empty);
            }
        }

        function readRowsFromEditor() {
            if (!lrcRows) return [];
            return [...lrcRows.querySelectorAll(".lrc-row")].map(row => ({
                time: tagToSeconds(row.querySelector(".lrc-time")?.value || "0:00.00"),
                text: row.querySelector(".lrc-text")?.value || ""
            })).filter(row => row.text.trim()).sort((a, b) => a.time - b.time);
        }

        function writeRowsToEditor(rows) {
            if (!lrcRows) return;
            lyricsInput.value = rows.map(row => `${secondsToTag(row.time)} ${row.text.trim()}`).join("\n");
            renderLrcRows();
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            renderTimeline();
            saveProjectSettings();
        }

        function applyEditorRowsToTextarea() {
            writeRowsToEditor(readRowsFromEditor());
        }

        function shiftLrc(secondsDelta) {
            const rows = getLrcLineObjects().map(row => ({
                time: Math.max(0, row.time + secondsDelta),
                text: row.text
            }));
            writeRowsToEditor(rows);
        }

        function cleanLrc() {
            const rows = getLrcLineObjects().filter(row => row.text.trim());
            writeRowsToEditor(rows);
        }

        function normalizeLrc() {
            const rows = getLrcLineObjects();
            writeRowsToEditor(rows);
        }

        function getSelectedRowIndexes() {
            const selected = [...(state.selectedLrcRowIndexes || new Set())]
                .map(index => Number(index))
                .filter(index => Number.isInteger(index) && index >= 0);
            if (selected.length) return [...new Set(selected)].sort((a, b) => a - b);
            if (Number.isInteger(state.selectedLrcRowIndex) && state.selectedLrcRowIndex >= 0) return [state.selectedLrcRowIndex];
            return [];
        }

        function setSelectedRowIndexes(indexes) {
            state.selectedLrcRowIndexes = new Set(indexes.filter(index => Number.isInteger(index) && index >= 0));
            state.selectedLrcRowIndex = getSelectedRowIndexes()[0] ?? 0;
        }

        function refreshFromRows(rows, { preserveSelection = true } = {}) {
            if (!lrcRows) return;
            lrcRows.__rows = rows.map(row => ({
                ...row,
                time: Number(row.time) || 0,
                text: String(row.text || "")
            }));

            if (!preserveSelection) setSelectedRowIndexes([]);
            const selected = new Set(getSelectedRowIndexes());
            const query = (lrcSearchInput?.value || "").trim().toLowerCase();
            lrcRows.innerHTML = "";

            rows.forEach((row, index) => {
                const searchable = `${secondsToTag(row.time)} ${row.text}`.toLowerCase();
                if (query && !searchable.includes(query)) return;

                const wrapper = document.createElement("div");
                const isSelected = selected.has(index);
                wrapper.className = "lrc-row" + (index === state.selectedLrcRowIndex ? " selected" : "") + (isSelected ? " multi-selected" : "");
                wrapper.dataset.index = String(index);
                wrapper.innerHTML = `
                    <span class="row-select-box"><input id="lrcRowSelect${index}" class="row-select" type="checkbox" ${isSelected ? "checked" : ""} aria-label="select lyric row"><label for="lrcRowSelect${index}"></label></span>
                    <input class="lrc-time" value="${secondsToTag(row.time).replace(/[\[\]]/g, "")}" aria-label="timestamp">
                    <input class="lrc-text" value="${escapeHtml(row.text).replaceAll('"', '&quot;')}" aria-label="lyric text">
                    <button class="seek-row" type="button" title="seek to row">play</button>
                    <button class="remove-row" type="button" title="remove">&times;</button>
                `;

                wrapper.addEventListener("click", (event) => {
                    if (event.target.closest("input, button, label")) return;
                    setSelectedRowIndexes([index]);
                    refreshFromRows(readRowsFromEditor());
                });

                wrapper.querySelector(".row-select")?.addEventListener("change", (event) => {
                    if (event.target.checked) state.selectedLrcRowIndexes.add(index);
                    else state.selectedLrcRowIndexes.delete(index);
                    state.selectedLrcRowIndex = getSelectedRowIndexes()[0] ?? index;
                    refreshFromRows(readRowsFromEditor());
                });

                wrapper.querySelector(".seek-row")?.addEventListener("click", (event) => {
                    event.stopPropagation();
                    setSelectedRowIndexes([index]);
                    seekTo(rawLrcTimeToTimeline(row.time));
                    refreshFromRows(readRowsFromEditor());
                });

                wrapper.querySelectorAll(".lrc-time, .lrc-text").forEach(input => {
                    input.addEventListener("change", () => {
                        const before = buildProjectPayload();
                        writeRowsToEditor(readRowsFromEditor(), { selection: getSelectedRowIndexes(), beforePayload: before, label: "edit lyric" });
                    });
                });

                wrapper.querySelector(".remove-row")?.addEventListener("click", (event) => {
                    event.stopPropagation();
                    const rowsNow = readRowsFromEditor();
                    commitRowsChange("delete lyric", rowsNow.filter((_, rowIndex) => rowIndex !== index), [clamp(index, 0, Math.max(0, rowsNow.length - 2))]);
                });

                lrcRows.appendChild(wrapper);
            });

            if (!rows.length || !lrcRows.children.length) {
                const empty = document.createElement("div");
                empty.className = "meta muted";
                empty.textContent = rows.length ? "No lyric rows match the filter." : "No editable LRC rows yet.";
                lrcRows.appendChild(empty);
            }
        }

        function renderLrcRows() {
            refreshFromRows(getLrcLineObjects());
        }

        function readRowsFromEditor() {
            if (!lrcRows) return [];
            const rows = (lrcRows.__rows || getLrcLineObjects()).map(row => ({ ...row }));
            lrcRows.querySelectorAll(".lrc-row").forEach(rowEl => {
                const index = Number(rowEl.dataset.index);
                if (!Number.isInteger(index) || !rows[index]) return;
                rows[index] = {
                    ...rows[index],
                    time: tagToSeconds(rowEl.querySelector(".lrc-time")?.value || "0:00.00"),
                    text: rowEl.querySelector(".lrc-text")?.value || ""
                };
            });
            return rows;
        }

        function writeRowsToEditor(rows, options = {}) {
            if (!lrcRows) return;
            const normalizedRows = rows
                .map(row => ({ ...row, time: Math.max(0, Number(row.time) || 0), text: String(row.text || "").trim() }));
            const metadata = normalizeLRCText(lyricsInput.value).split("\n").map(line => line.trim()).filter(line => META_TAG_RE.test(line));
            const body = BratCore.rowsToLrc(normalizedRows);
            state.lyricRows = BratCore.reconcileLyricRows ? BratCore.reconcileLyricRows(normalizedRows, state.lyricRows) : normalizedRows;
            lyricsInput.value = [...metadata, body].filter(Boolean).join("\n");
            if (Array.isArray(options.selection)) setSelectedRowIndexes(options.selection);
            renderLrcRows();
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            renderTimeline();
            drawWaveform();
            saveProjectSettings();

            if (options.beforePayload) {
                const after = buildProjectPayload();
                if (JSON.stringify(options.beforePayload) !== JSON.stringify(after)) {
                    state.undoStack.push({ label: options.label || "edit lyrics", payload: options.beforePayload });
                    if (state.undoStack.length > UNDO_LIMIT) state.undoStack.shift();
                    state.redoStack = [];
                    updateUndoRedoState();
                }
            }
        }

        function commitRowsChange(label, rows, selection = getSelectedRowIndexes()) {
            commitProjectChange(label, () => writeRowsToEditor(rows, { selection }));
        }

        function applyEditorRowsToTextarea() {
            commitRowsChange("apply lyric edits", readRowsFromEditor());
        }

        function shiftLrc(secondsDelta) {
            const shifter = BratCore.shiftRows || ((items, delta) => items.map(row => ({ ...row, time: Math.max(0, row.time + delta) })));
            commitRowsChange("shift all lyrics", shifter(getLrcLineObjects(), secondsDelta));
        }

        function shiftSelectedRows(secondsDelta) {
            const indexes = getSelectedRowIndexes();
            if (!indexes.length) return shiftLrc(secondsDelta);
            const shifter = BratCore.shiftRows || ((items, delta, selectedIndexes) => {
                const selected = new Set(selectedIndexes);
                return items.map((row, index) => selected.has(index) ? { ...row, time: Math.max(0, row.time + delta) } : { ...row });
            });
            commitRowsChange("shift selected lyrics", shifter(readRowsFromEditor(), secondsDelta, indexes), indexes);
        }

        function splitSelectedRow() {
            const [index] = getSelectedRowIndexes();
            const rows = readRowsFromEditor();
            if (!rows[index]) return;
            const activeText = document.activeElement?.classList?.contains("lrc-text") ? document.activeElement : lrcRows?.querySelector(`.lrc-row[data-index="${index}"] .lrc-text`);
            const caret = activeText && Number.isInteger(activeText.selectionStart) ? activeText.selectionStart : Math.ceil(rows[index].text.length / 2);
            const nextRows = BratCore.splitRow ? BratCore.splitRow(rows, index, caret) : rows;
            commitRowsChange("split lyric", nextRows, [index + 1]);
        }

        function mergeSelectedRow() {
            const [index] = getSelectedRowIndexes();
            const rows = readRowsFromEditor();
            if (!rows[index] || !rows[index + 1]) return;
            const nextRows = BratCore.mergeRows ? BratCore.mergeRows(rows, index) : rows;
            commitRowsChange("merge lyrics", nextRows, [index]);
        }

        function moveSelectedRow(direction) {
            const [index] = getSelectedRowIndexes();
            const rows = readRowsFromEditor();
            const target = index + direction;
            if (!rows[index] || !rows[target]) return;
            const nextRows = rows.map(row => ({ ...row }));
            const movingTime = nextRows[index].time;
            nextRows[index].time = nextRows[target].time;
            nextRows[target].time = movingTime;
            commitRowsChange(direction < 0 ? "move lyric up" : "move lyric down", nextRows, [target]);
        }

        function duplicateSelectedRow() {
            const indexes = getSelectedRowIndexes();
            const rows = readRowsFromEditor();
            if (!indexes.length || !rows[indexes[0]]) return;
            const nextRows = rows.map(row => ({ ...row }));
            indexes.slice().reverse().forEach(index => {
                if (!rows[index]) return;
                nextRows.splice(index + 1, 0, { ...rows[index], id: undefined, style: { ...rows[index].style }, time: rows[index].time + 0.25 });
            });
            commitRowsChange("duplicate lyrics", nextRows, indexes.map(index => index + 1));
        }

        function playSelectedRow() {
            const [index] = getSelectedRowIndexes();
            const rows = readRowsFromEditor();
            if (!rows[index]) return;
            seekTo(rawLrcTimeToTimeline(rows[index].time));
            if (!state.isPlaying) playPauseBtn?.click();
        }

        function cleanLrc() {
            commitRowsChange("clean lyrics", getLrcLineObjects().filter(row => row.text.trim()));
        }

        function normalizeLrc() {
            commitRowsChange("normalize lyrics", getLrcLineObjects());
        }

        function getExportDimensions() {
            const preset = formatPresetSelect?.value || state.formatPreset || "square";
            const base = Number(exportSizeSelect?.value) || 1080;
            if (preset === "vertical" || preset === "story") return { width: base, height: Math.round(base * 16 / 9), format: "vertical" };
            if (preset === "landscape") return { width: Math.round(base * 16 / 9), height: base, format: "landscape" };
            if (preset === "classic") return { width: Math.round(base * 4 / 3 / 2) * 2, height: base, format: "classic" };
            if (preset === "cover") return { width: 3000, height: 3000, format: "square" };
            return { width: base, height: base, format: "square" };
        }

        function applyFormatPreset() {
            const dims = getExportDimensions();
            state.formatPreset = formatPresetSelect?.value || "square";
            previewCanvas.width = dims.width;
            previewCanvas.height = dims.height;
            stageWrap?.setAttribute("data-format", dims.format);
            previewCanvas.setAttribute("aria-label", `${dims.width} by ${dims.height} lyric video preview`);
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            updateExportEstimate();
            updateCompatibilityPanel();
            saveProjectSettings();
        }

        function syncEffectControlState() {
            const fillType = backgroundFillTypeSelect?.value || "solid";
            if (gradientOptions) gradientOptions.hidden = fillType === "solid";
            if (gradientAngleInput) gradientAngleInput.disabled = fillType !== "linear";

            const swapEnabled = Boolean(colorSwapEnabledCheckbox?.checked);
            if (colorSwapUnitSelect) colorSwapUnitSelect.disabled = !swapEnabled;
            if (colorSwapIntervalInput) colorSwapIntervalInput.disabled = !swapEnabled;
            colorSwapOptions?.setAttribute("aria-disabled", String(!swapEnabled));
            colorSwapOptions?.closest(".effect-setting")?.classList.toggle("is-disabled", !swapEnabled);

            if (!colorSwapHint) return;
            if (!swapEnabled) {
                colorSwapHint.textContent = "Enable to alternate the text and background palette.";
                return;
            }

            const unit = colorSwapUnitSelect?.value || "line";
            const interval = clamp(Math.round(Number(colorSwapIntervalInput?.value) || 1), 1, 12);
            const unitLabel = interval === 1 ? unit : `${unit}s`;
            const letterNeedsTypewriter = unit === "letter" && (
                (animationModeSelect?.value || state.animationMode) !== "typewriter" ||
                (lyricsDisplayModeSelect?.value || state.style.lyricsMode) !== "brat"
            );
            colorSwapHint.textContent = letterNeedsTypewriter
                ? "Letter exchange applies to brat canvas with the typewriter animation; this mode falls back to each line."
                : `Swap every ${interval === 1 ? "" : `${interval} `}${unitLabel}.`;
        }

        function syncTextSettingsControls() {
            const percent = Number(fontScaleInput?.value) || 100;
            if (fontScaleValue) fontScaleValue.textContent = `${percent}%`;
            if (textSizeDecreaseBtn) textSizeDecreaseBtn.disabled = percent <= Number(fontScaleInput.min);
            if (textSizeIncreaseBtn) textSizeIncreaseBtn.disabled = percent >= Number(fontScaleInput.max);
            document.querySelectorAll("[data-text-size]").forEach((button) => {
                button.setAttribute("aria-pressed", String(Number(button.dataset.textSize) === percent));
            });
            [
                ["blurValue", blurInput, value => `${(value / 100).toFixed(2)}px`],
                ["verticalPositionValue", verticalPositionInput, value => `${value}%`],
                ["stretchValue", stretchInput, value => `${value}%`],
                ["letterSpacingValue", letterSpacingInput, value => `${value}px`],
                ["lineSpacingValue", lineSpacingInput, value => `${value}%`]
            ].forEach(([id, input, format]) => {
                const output = document.getElementById(id);
                if (output && input) output.textContent = format(Number(input.value));
            });
        }

        function setTextSize(percent) {
            if (!fontScaleInput) return;
            fontScaleInput.value = String(clamp(Number(percent) || 100, Number(fontScaleInput.min), Number(fontScaleInput.max)));
            fontScaleInput.dispatchEvent(new Event("input", { bubbles: true }));
        }

        function readStyleControls() {
            state.animationMode = animationModeSelect?.value || state.animationMode || "typewriter";
            state.style = {
                ...state.style,
                bgColor: bgColorInput?.value || state.style.bgColor,
                textColor: textColorInput?.value || state.style.textColor,
                backgroundFill: {
                    type: backgroundFillTypeSelect?.value || state.style.backgroundFill?.type || "solid",
                    color2: gradientColorInput?.value || state.style.backgroundFill?.color2 || "#315f4b",
                    angle: clamp(Number(gradientAngleInput?.value) || 0, 0, 360)
                },
                colorSwap: {
                    enabled: Boolean(colorSwapEnabledCheckbox?.checked),
                    unit: colorSwapUnitSelect?.value || state.style.colorSwap?.unit || "line",
                    interval: clamp(Math.round(Number(colorSwapIntervalInput?.value) || 1), 1, 12)
                },
                fontFamily: fontFamilySelect?.value || state.style.fontFamily,
                fontScale: (Number(fontScaleInput?.value) || 100) / 100,
                blur: (Number(blurInput?.value) || 0) / 100,
                verticalPosition: (Number(verticalPositionInput?.value) || 0) / 100,
                stretch: (Number(stretchInput?.value) || 100) / 100,
                letterSpacing: Number(letterSpacingInput?.value) || 0,
                letterChunkSize: clamp(Math.round(Number(letterChunkSizeInput?.value) || state.style.letterChunkSize || 2), 1, 12),
                lineSpacing: (Number(lineSpacingInput?.value) || 92) / 100,
                lyricsMode: lyricsDisplayModeSelect?.value || state.style.lyricsMode || "brat",
                kineticVariation: clamp(Number(document.getElementById("kineticVariationInput")?.value ?? state.style.kineticVariation ?? 72), 0, 100),
                posterLook: document.getElementById("posterLookSelect")?.value || state.style.posterLook || "auto",
                posterWipe: document.getElementById("posterWipeSelect")?.value || state.style.posterWipe || "first",
                posterStar: document.getElementById("posterStarCheckbox") ? document.getElementById("posterStarCheckbox").checked : state.style.posterStar !== false,
                posterStyle: document.getElementById("posterStyleSelect")?.value || state.style.posterStyle || "cards",
                posterFlash: document.getElementById("posterFlashCheckbox") ? document.getElementById("posterFlashCheckbox").checked : state.style.posterFlash !== false,
                posterNotes: document.getElementById("posterNotesCheckbox") ? document.getElementById("posterNotesCheckbox").checked : state.style.posterNotes !== false,
                posterMotion: clamp(Number(document.getElementById("posterMotionInput")?.value ?? Math.round((state.style.posterMotion ?? 1) * 100)) / 100, 0, 2),
                scene3dScene: document.getElementById("scene3dSceneSelect")?.value || state.style.scene3dScene || "chrome",
                scene3dWords: document.getElementById("scene3dWordsSelect")?.value || state.style.scene3dWords || "auto",
                scene3dFont: document.getElementById("scene3dFontSelect")?.value || state.style.scene3dFont || "scene",
                scene3dReact: clamp(Number(document.getElementById("scene3dReactInput")?.value ?? Math.round((state.style.scene3dReact ?? 1) * 100)) / 100, 0, 2),
                scene3dCamera: clamp(Number(document.getElementById("scene3dCameraInput")?.value ?? Math.round((state.style.scene3dCamera ?? 1) * 100)) / 100, 0, 2),
                scene3dGlow: clamp(Number(document.getElementById("scene3dGlowInput")?.value ?? Math.round((state.style.scene3dGlow ?? 1) * 100)) / 100, 0, 2),
                musicAlign: musicAlignSelect?.value || state.style.musicAlign || "left",
                musicWordHighlight: Boolean(wordHighlightCheckbox?.checked),
                musicActiveScale: (Number(musicActiveScaleInput?.value) || 116) / 100,
                musicDimOpacity: (Number(musicDimOpacityInput?.value) || 34) / 100,
                musicScrollPosition: (Number(musicScrollPositionInput?.value) || 50) / 100,
                wordAnimation: {
                    mode: wordAnimationModeSelect?.value || state.style.wordAnimation?.mode || "progress",
                    intensity: clamp((Number(wordAnimationIntensityInput?.value) || 70) / 100, 0, 1),
                    color: wordAnimationColorInput?.value || state.style.wordAnimation?.color || "#ffffff"
                },
                beautifulDynamicBg: Boolean(beautifulDynamicBgCheckbox?.checked),
                beautifulSideVocals: Boolean(beautifulSideVocalsCheckbox?.checked),
                beautifulMotion: (Number(beautifulMotionInput?.value) || 65) / 100,
                beautifulDepth: (Number(beautifulDepthInput?.value) || 72) / 100,
                beautifulGlow: (Number(beautifulGlowInput?.value) || 58) / 100,
                beautifulEdgeFade: (Number(beautifulEdgeFadeInput?.value) || 70) / 100,
                safeZones: Boolean(safeZonesCheckbox?.checked)
            };
            const kineticPanel = document.getElementById("kineticSettings");
            if (kineticPanel) kineticPanel.hidden = state.style.lyricsMode !== "kinetic";
            const posterPanel = document.getElementById("posterSettings");
            if (posterPanel) {
                posterPanel.hidden = state.style.lyricsMode !== "poster";
                // Card-only and words-only controls follow the poster style.
                const words = state.style.posterStyle === "words";
                posterPanel.querySelectorAll("[data-poster-style]").forEach(node => {
                    node.hidden = node.dataset.posterStyle !== (words ? "words" : "cards");
                });
            }
            if (state.style.lyricsMode === "poster") ensurePosterFonts();
            const scenePanel = document.getElementById("scene3dSettings");
            if (scenePanel) {
                scenePanel.hidden = state.style.lyricsMode !== "scene3d";
                document.getElementById("scene3dNotice").hidden = scenePanel.hidden || Boolean(getSceneView()?.supported);
                document.getElementById("scene3dAccentInput").value = state.style.backgroundFill.color2;
            }
            for (const [inputId, outputId, suffix] of [["kineticVariationInput", "kineticVariationValue", "%"], ["posterMotionInput", "posterMotionValue", "%"],
                ["scene3dReactInput", "scene3dReactValue", "%"], ["scene3dCameraInput", "scene3dCameraValue", "%"], ["scene3dGlowInput", "scene3dGlowValue", "%"]]) {
                const input = document.getElementById(inputId);
                const output = document.getElementById(outputId);
                if (input && output) output.textContent = input.value + suffix;
            }
            syncTextSettingsControls();
        }

        function writeStyleControls(style = state.style, mode = state.animationMode) {
            if (animationModeSelect) animationModeSelect.value = mode || "typewriter";
            const backgroundFill = BratCore.normalizeBackgroundFill
                ? BratCore.normalizeBackgroundFill(style.backgroundFill)
                : (style.backgroundFill || { type: "solid", color2: "#315f4b", angle: 135 });
            const colorSwap = BratCore.normalizeColorSwap
                ? BratCore.normalizeColorSwap(style.colorSwap)
                : (style.colorSwap || { enabled: false, unit: "line", interval: 1 });
            if (backgroundFillTypeSelect) backgroundFillTypeSelect.value = backgroundFill.type;
            if (gradientColorInput) gradientColorInput.value = backgroundFill.color2;
            if (gradientAngleInput) gradientAngleInput.value = Math.round(backgroundFill.angle);
            if (colorSwapEnabledCheckbox) colorSwapEnabledCheckbox.checked = colorSwap.enabled;
            if (colorSwapUnitSelect) colorSwapUnitSelect.value = colorSwap.unit;
            if (colorSwapIntervalInput) colorSwapIntervalInput.value = colorSwap.interval;
            if (lyricsDisplayModeSelect) lyricsDisplayModeSelect.value = style.lyricsMode || "brat";
            if (document.getElementById("kineticVariationInput")) document.getElementById("kineticVariationInput").value = style.kineticVariation ?? 72;
            if (document.getElementById("posterLookSelect")) document.getElementById("posterLookSelect").value = style.posterLook || "auto";
            if (document.getElementById("posterWipeSelect")) document.getElementById("posterWipeSelect").value = style.posterWipe || "first";
            if (document.getElementById("posterStarCheckbox")) document.getElementById("posterStarCheckbox").checked = style.posterStar !== false;
            if (document.getElementById("posterStyleSelect")) document.getElementById("posterStyleSelect").value = style.posterStyle || "cards";
            if (document.getElementById("posterFlashCheckbox")) document.getElementById("posterFlashCheckbox").checked = style.posterFlash !== false;
            if (document.getElementById("posterNotesCheckbox")) document.getElementById("posterNotesCheckbox").checked = style.posterNotes !== false;
            if (document.getElementById("posterMotionInput")) document.getElementById("posterMotionInput").value = Math.round((style.posterMotion ?? 1) * 100);
            for (const [id, value] of [["scene3dSceneSelect", style.scene3dScene || "chrome"], ["scene3dWordsSelect", style.scene3dWords || "auto"], ["scene3dFontSelect", style.scene3dFont || "scene"],
                ["scene3dReactInput", Math.round((style.scene3dReact ?? 1) * 100)], ["scene3dCameraInput", Math.round((style.scene3dCamera ?? 1) * 100)], ["scene3dGlowInput", Math.round((style.scene3dGlow ?? 1) * 100)]]) {
                const control = document.getElementById(id);
                if (control) control.value = value;
            }
            if (musicAlignSelect) musicAlignSelect.value = style.musicAlign || "left";
            if (wordHighlightCheckbox) wordHighlightCheckbox.checked = style.musicWordHighlight !== false;
            if (musicActiveScaleInput) musicActiveScaleInput.value = Math.round((style.musicActiveScale || 1.16) * 100);
            if (musicDimOpacityInput) musicDimOpacityInput.value = Math.round((style.musicDimOpacity ?? 0.34) * 100);
            if (musicScrollPositionInput) musicScrollPositionInput.value = Math.round((style.musicScrollPosition || 0.50) * 100);
            if (wordAnimationModeSelect) wordAnimationModeSelect.value = style.wordAnimation?.mode || "progress";
            if (wordAnimationIntensityInput) wordAnimationIntensityInput.value = Math.round((style.wordAnimation?.intensity ?? 0.7) * 100);
            if (wordAnimationColorInput) wordAnimationColorInput.value = style.wordAnimation?.color || "#ffffff";
            if (beautifulDynamicBgCheckbox) beautifulDynamicBgCheckbox.checked = style.beautifulDynamicBg !== false;
            if (beautifulSideVocalsCheckbox) beautifulSideVocalsCheckbox.checked = style.beautifulSideVocals !== false;
            if (beautifulMotionInput) beautifulMotionInput.value = Math.round((style.beautifulMotion ?? 0.65) * 100);
            if (beautifulDepthInput) beautifulDepthInput.value = Math.round((style.beautifulDepth ?? 0.72) * 100);
            if (beautifulGlowInput) beautifulGlowInput.value = Math.round((style.beautifulGlow ?? 0.58) * 100);
            if (beautifulEdgeFadeInput) beautifulEdgeFadeInput.value = Math.round((style.beautifulEdgeFade ?? 0.70) * 100);
            if (bgColorInput) bgColorInput.value = style.bgColor || "#8ACE00";
            if (textColorInput) textColorInput.value = style.textColor || "#000000";
            if (fontFamilySelect) fontFamilySelect.value = style.fontFamily || fontFamilySelect.value;
            if (fontScaleInput) fontScaleInput.value = Math.round((style.fontScale || 1) * 100);
            if (blurInput) blurInput.value = Math.round((style.blur ?? 1.05) * 100);
            if (verticalPositionInput) verticalPositionInput.value = Math.round((style.verticalPosition || 0) * 100);
            if (stretchInput) stretchInput.value = Math.round((style.stretch || 0.94) * 100);
            if (letterSpacingInput) letterSpacingInput.value = Math.round(style.letterSpacing || 0);
            if (letterChunkSizeInput) letterChunkSizeInput.value = clamp(Math.round(style.letterChunkSize || 2), 1, 12);
            if (lineSpacingInput) lineSpacingInput.value = Math.round((style.lineSpacing || 0.92) * 100);
            if (safeZonesCheckbox) safeZonesCheckbox.checked = Boolean(style.safeZones);
            syncEffectControlState();
            readStyleControls();
        }

        // Each 3D scene starts from colours that suit it; all can be changed.
        const scenePreset = (scene, bgColor, textColor, accent) => ({ lyricsMode: "scene3d", scene3dScene: scene, bgColor, textColor,
            backgroundFill: { type: "solid", color2: accent, angle: 135 }, colorSwap: { enabled: false, unit: "line", interval: 1 },
            fontScale: 1, verticalPosition: 0, scene3dReact: 1, scene3dCamera: 1, scene3dGlow: 1, scene3dWords: "auto", scene3dFont: "scene" });

        function applyStylePreset(preset) {
            const presets = {
                "scene-chrome": scenePreset("chrome", "#8ACE00", "#ffffff", "#151515"),
                "scene-tunnel": scenePreset("tunnel", "#050505", "#ffffff", "#8ACE00"),
                "scene-particles": scenePreset("particles", "#050604", "#8ACE00", "#ffffff"),
                "scene-ferro": scenePreset("ferro", "#8ACE00", "#ffffff", "#101010"),
                "scene-city": scenePreset("city", "#070a10", "#ffffff", "#8ACE00"),
                "scene-windows": scenePreset("windows", "#1b74c4", "#ffffff", "#8ACE00"),
                classic: { bgColor: "#8ACE00", textColor: "#000000", fontScale: 1, blur: 1.05, verticalPosition: 0, stretch: 0.94, letterSpacing: 0, lineSpacing: 0.92, wordAnimation: { mode: "progress", intensity: 0.7, color: "#ffffff" } },
                "dark-green": { bgColor: "#111111", textColor: "#8ACE00", fontScale: 1, blur: 0.6, verticalPosition: 0, stretch: 0.96, letterSpacing: 0, lineSpacing: 0.94, wordAnimation: { mode: "glow", intensity: 0.76, color: "#8ACE00" } },
                "white-label": { bgColor: "#f6f6f2", textColor: "#111111", fontScale: 0.96, blur: 0.15, verticalPosition: 0, stretch: 1, letterSpacing: 0, lineSpacing: 0.96, wordAnimation: { mode: "fade", intensity: 0.55, color: "#111111" } },
                pink: { bgColor: "#ff8fcb", textColor: "#111111", fontScale: 1.04, blur: 0.55, verticalPosition: 0, stretch: 0.96, letterSpacing: 0, lineSpacing: 0.92, wordAnimation: { mode: "pop", intensity: 0.68, color: "#ffffff" } },
                blue: { bgColor: "#6db7ff", textColor: "#06111f", fontScale: 1.02, blur: 0.45, verticalPosition: 0, stretch: 0.98, letterSpacing: 0, lineSpacing: 0.92, wordAnimation: { mode: "scale", intensity: 0.62, color: "#ffffff" } },
                "kinetic-blue": { lyricsMode: "kinetic", bgColor: "#205392", textColor: "#f8f5ed", backgroundFill: { type: "solid", color2: "#205392", angle: 135 }, colorSwap: { enabled: false, unit: "line", interval: 1 }, fontFamily: "Arial, Helvetica, sans-serif", fontScale: 1, blur: 0, stretch: 1, letterSpacing: 0, kineticWords: 6, kineticVariation: 72, kineticMotion: 0 },
                "poster-aqua": { lyricsMode: "poster", bgColor: "#fdfdfd", textColor: "#10cbd0", backgroundFill: { type: "solid", color2: "#fdfdfd", angle: 135 }, colorSwap: { enabled: false, unit: "line", interval: 1 }, fontScale: 1, blur: 0, verticalPosition: 0, stretch: 1, letterSpacing: 0, posterLook: "auto", posterWipe: "first", posterStar: true, posterStyle: "cards" },
                "poster-words": { lyricsMode: "poster", bgColor: "#ffffff", textColor: "#8a0091", backgroundFill: { type: "solid", color2: "#ffffff", angle: 135 }, colorSwap: { enabled: false, unit: "line", interval: 1 }, fontScale: 1, blur: 0, verticalPosition: 0, stretch: 1, letterSpacing: 0, posterStyle: "words", posterFlash: true, posterNotes: true, posterMotion: 1 },
                "beautiful-lyrics": { bgColor: "#07090d", textColor: "#f5f5f7", fontFamily: APPLE_LIKE_FONT_STACK, fontScale: 1.00, blur: 0.00, verticalPosition: 0, stretch: 1, letterSpacing: -2, lineSpacing: 1.00, lyricsMode: "beautiful", musicAlign: "center", musicActiveScale: 1.22, musicDimOpacity: 0.20, musicScrollPosition: 0.52, musicWordHighlight: true, wordAnimation: { mode: "progress", intensity: 0.86, color: "#ffffff" }, beautifulDynamicBg: true, beautifulSideVocals: true, beautifulMotion: 0.86, beautifulDepth: 0.96, beautifulGlow: 0.88, beautifulEdgeFade: 0.92 },
                "beautiful-live": { bgColor: "#07090d", textColor: "#f5f5f7", fontFamily: APPLE_LIKE_FONT_STACK, fontScale: 1.00, blur: 0.00, verticalPosition: 0, stretch: 1, letterSpacing: -2, lineSpacing: 1.00, lyricsMode: "beautiful", musicAlign: "center", musicActiveScale: 1.22, musicDimOpacity: 0.20, musicScrollPosition: 0.52, musicWordHighlight: true, wordAnimation: { mode: "glow", intensity: 0.90, color: "#ffffff" }, beautifulDynamicBg: true, beautifulSideVocals: true, beautifulMotion: 0.86, beautifulDepth: 0.96, beautifulGlow: 0.88, beautifulEdgeFade: 0.92 }
            };
            const next = presets[preset];
            if (!next) return;
            writeStyleControls({ ...state.style, ...next }, state.animationMode);
            setTheme("custom");
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            saveProjectSettings();
        }

        function randomizeStyle() {
            const colors = ["#8ACE00", "#ff8fcb", "#6db7ff", "#f3f3ed", "#111111", "#f4ff00"];
            const bg = colors[Math.floor(Math.random() * colors.length)];
            const darkBg = bg === "#111111";
            writeStyleControls({
                ...state.style,
                bgColor: bg,
                textColor: darkBg ? "#8ACE00" : "#111111",
                fontScale: 0.88 + Math.random() * 0.34,
                blur: Math.random() * 1.6,
                verticalPosition: -0.1 + Math.random() * 0.2,
                stretch: 0.86 + Math.random() * 0.22,
                letterSpacing: Math.round(-2 + Math.random() * 8),
                letterChunkSize: 1 + Math.floor(Math.random() * 5),
                lineSpacing: 0.84 + Math.random() * 0.24,
                wordAnimation: {
                    mode: ["progress", "fade", "scale", "pop", "glow", "shake", "color"][Math.floor(Math.random() * 7)],
                    intensity: 0.45 + Math.random() * 0.48,
                    color: darkBg ? "#ffffff" : "#111111"
                }
            }, ["typewriter", "word", "letter-chunks", "phrase", "fade", "jitter", "pulse"][Math.floor(Math.random()*7)]);
            if (themePresetSelect) themePresetSelect.value = "custom";
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            saveProjectSettings();
        }

        function drawSafeZones(ctx, width, height) {
            if (!state.style.safeZones) return;
            ctx.save();
            ctx.strokeStyle = "rgba(0,0,0,.36)";
            ctx.setLineDash([14, 10]);
            ctx.lineWidth = Math.max(2, width * 0.002);
            const marginX = width * 0.08;
            const marginY = height * 0.10;
            ctx.strokeRect(marginX, marginY, width - marginX * 2, height - marginY * 2);
            if (height > width * 1.2) {
                ctx.strokeStyle = "rgba(0,0,0,.24)";
                ctx.strokeRect(width * 0.08, height * 0.18, width * 0.62, height * 0.64);
            }
            ctx.restore();
        }


        function drawLyricMarkers(ctx, width, height, duration, targetCanvas = ctx.canvas) {
            const rows = getLrcLineObjects();
            const selected = new Set(getSelectedRowIndexes());
            rows.forEach((row, index) => {
                const x = clamp((row.time + getTimingCanvasShift(targetCanvas)) / duration, 0, 1) * width;
                ctx.save();
                ctx.strokeStyle = selected.has(index) ? "#8ACE00" : "rgba(18,19,15,.48)";
                ctx.lineWidth = selected.has(index) ? 3 : 1;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
                ctx.restore();
            });
        }

        // Cache only the static timing artwork. The playhead still moves on
        // every frame, while lyric parsing, RMS scanning and marker drawing
        // run only when the underlying data or canvas geometry changes.
        const timingBackdropCache = new WeakMap();
        function cachedTimingBackdrop(canvas, duration, paint) {
            const width = canvas.width, height = canvas.height;
            const lyrics = lyricsInput.value;
            const selection = getSelectedRowIndexes().join(",");
            const timeline = state.timeline;
            const frames = state.audioAnalysis?.frames;
            const audioOffset = getAudioTimelineOffset();
            const cached = timingBackdropCache.get(canvas);
            if (cached && cached.width === width && cached.height === height &&
                cached.lyrics === lyrics && cached.selection === selection &&
                cached.timeline === timeline && cached.frames === frames &&
                cached.duration === duration && cached.audioOffset === audioOffset) {
                return cached.layer;
            }
            const layer = cached?.layer || document.createElement("canvas");
            if (layer.width !== width || layer.height !== height) {
                layer.width = width;
                layer.height = height;
            }
            const ctx = layer.getContext("2d");
            ctx.clearRect(0, 0, width, height);
            paint(ctx, width, height);
            timingBackdropCache.set(canvas, { layer, width, height, lyrics, selection,
                timeline, frames, duration, audioOffset });
            return layer;
        }

        function drawWaveform() {
            if (!waveformCanvas) return;
            const ctx = waveformCanvas.getContext("2d");
            const width = waveformCanvas.width, height = waveformCanvas.height;
            const duration = state.audioAnalysis?.duration || getTimelineDuration() || 1;
            const backdrop = cachedTimingBackdrop(waveformCanvas, duration, (layerCtx) => {
                layerCtx.fillStyle = "rgba(255,255,255,.75)";
                layerCtx.fillRect(0, 0, width, height);
                layerCtx.fillStyle = "rgba(0,0,0,.12)";
                layerCtx.fillRect(0, height / 2 - 1, width, 2);
                if (state.audioAnalysis?.frames?.length) {
                    const frames = state.audioAnalysis.frames;
                    const max = frames.reduce((peak, frame) => Math.max(peak, frame.rms), 0.001);
                    layerCtx.fillStyle = "rgba(0,0,0,.68)";
                    for (let x = 0; x < width; x += 1) {
                        const index = Math.floor((x / width) * frames.length);
                        const rms = frames[index]?.rms || 0;
                        const amp = (rms / max) * (height * 0.46);
                        layerCtx.fillRect(x, height / 2 - amp, 1, Math.max(1, amp * 2));
                    }
                } else {
                    layerCtx.fillStyle = "rgba(0,0,0,.52)";
                    layerCtx.font = "13px Arial, sans-serif";
                    layerCtx.fillText("waveform appears after audio upload", 14, 25);
                }
                drawLyricMarkers(layerCtx, width, height, duration, waveformCanvas);
            });
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(backdrop, 0, 0);
            const sourceTime = (state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) + getAudioTimelineOffset();
            const playhead = clamp(sourceTime / duration, 0, 1) * width;
            ctx.fillStyle = "rgba(0,0,0,.95)";
            ctx.fillRect(playhead, 0, 2, height);
        }

        function renderTimeline() {
            if (!timelineCanvas) return;
            const ctx = timelineCanvas.getContext("2d");
            const width = timelineCanvas.width, height = timelineCanvas.height;
            const duration = Math.max(getTimelineDuration(), 1);
            const backdrop = cachedTimingBackdrop(timelineCanvas, duration, (layerCtx) => {
                layerCtx.fillStyle = "rgba(255,255,255,.75)";
                layerCtx.fillRect(0, 0, width, height);
                layerCtx.font = "11px Arial, sans-serif";
                state.timeline.forEach((line, i) => {
                    const x = (line.displayStart / duration) * width;
                    const w = Math.max(3, ((line.displayEnd - line.displayStart) / duration) * width);
                    layerCtx.fillStyle = "rgba(0,0,0,.10)";
                    layerCtx.fillRect(x, 18, w, 28);
                    const vocalWidth = Math.max(1, (((line.vocalEnd ?? line.displayEnd) - line.displayStart) / duration) * width);
                    layerCtx.fillStyle = i % 2 ? "rgba(0,0,0,.42)" : "rgba(0,0,0,.64)";
                    layerCtx.fillRect(x, 18, Math.min(w, vocalWidth), 28);
                });
                drawLyricMarkers(layerCtx, width, height, duration, timelineCanvas);
                layerCtx.fillStyle = "rgba(0,0,0,.62)";
                layerCtx.fillText(`${state.timeline.length} lines - ${formatClock(duration)}`, 10, 13);
            });
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(backdrop, 0, 0);
            const playhead = clamp((state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) / duration, 0, 1) * width;
            ctx.fillStyle = "rgba(0,0,0,.96)";
            ctx.fillRect(playhead, 0, 2, height);
        }

        function canvasTimeFromPointer(event, canvas, duration) {
            const rect = canvas.getBoundingClientRect();
            return clamp(((event.clientX - rect.left) / rect.width) * duration, 0, duration);
        }

        function getLrcMetadataOffset() {
            let offset = 0;
            for (const match of lyricsInput.value.matchAll(/^\s*\[offset:([^\]]*)\]\s*$/gim)) {
                if (Number.isFinite(Number(match[1]))) offset = Number(match[1]) / 1000;
            }
            return offset;
        }

        function rawLrcTimeToTimeline(time) {
            return Math.max(0, time + getLrcMetadataOffset() - getAudioTimelineOffset());
        }

        function getTimingCanvasShift(canvas) {
            return getLrcMetadataOffset() - (canvas === timelineCanvas ? getAudioTimelineOffset() : 0);
        }

        function findNearestTimingRow(event, canvas, duration) {
            const rows = getLrcLineObjects();
            if (!rows.length) return -1;
            const rect = canvas.getBoundingClientRect();
            const pointerX = event.clientX - rect.left;
            let nearest = -1;
            let nearestDistance = 14;
            rows.forEach((row, index) => {
                const x = clamp((row.time + getTimingCanvasShift(canvas)) / duration, 0, 1) * rect.width;
                const distance = Math.abs(pointerX - x);
                if (distance < nearestDistance) {
                    nearest = index;
                    nearestDistance = distance;
                }
            });
            return nearest;
        }

        function beginTimingPointer(event, canvas, duration) {
            const nearest = findNearestTimingRow(event, canvas, duration);
            if (nearest < 0) {
                const time = canvasTimeFromPointer(event, canvas, duration);
                seekTo(canvas === waveformCanvas ? time - getAudioTimelineOffset() : time);
                return;
            }
            event.preventDefault();
            canvas.setPointerCapture?.(event.pointerId);
            setSelectedRowIndexes([nearest]);
            state.dragEdit = {
                pointerId: event.pointerId,
                coordinateShift: getTimingCanvasShift(canvas),
                index: nearest,
                beforePayload: buildProjectPayload(),
                rows: readRowsFromEditor()
            };
            updateTimingPointer(event, canvas, duration);
        }

        function updateTimingPointer(event, canvas, duration) {
            if (!state.dragEdit || state.dragEdit.pointerId !== event.pointerId) return;
            const rows = state.dragEdit.rows.map(row => ({ ...row }));
            if (!rows[state.dragEdit.index]) return;
            rows[state.dragEdit.index].time = Math.max(0, canvasTimeFromPointer(event, canvas, duration) - state.dragEdit.coordinateShift);
            state.dragEdit.rows = rows;
            writeRowsToEditor(rows, { selection: [state.dragEdit.index] });
        }

        function finishTimingPointer(event, canvas) {
            if (!state.dragEdit || state.dragEdit.pointerId !== event.pointerId) return;
            canvas.releasePointerCapture?.(event.pointerId);
            const before = state.dragEdit.beforePayload;
            state.dragEdit = null;
            const after = buildProjectPayload();
            if (JSON.stringify(before) !== JSON.stringify(after)) {
                state.undoStack.push({ label: "drag lyric timing", payload: before });
                if (state.undoStack.length > UNDO_LIMIT) state.undoStack.shift();
                state.redoStack = [];
                updateUndoRedoState();
            }
        }

        function seekTo(seconds) {
            stopPlayback(true);
            state.pausedElapsedSec = clamp(seconds, 0, getPlaybackDuration());
            if (syncAudio && Number.isFinite(syncAudio.duration)) syncAudio.currentTime = clamp(state.pausedElapsedSec + getAudioTimelineOffset(), 0, syncAudio.duration);
            renderPreviewAt(state.pausedElapsedSec);
            drawWaveform();
            renderTimeline();
        }

        function startTapSync() {
            const lines = plainLyricsInput.value.split("\n").map(line => line.trim()).filter(Boolean);
            if (!lines.length) {
                alert("Paste plain lyrics first.");
                return;
            }
            state.tapSync = { active: true, startedAt: performance.now(), lines, stamps: [], index: 0 };
            if (syncAudio?.src) {
                syncAudio.currentTime = 0;
                syncAudio.play().catch(() => {});
            }
            tapSyncStatus.textContent = `tap sync started · line 1/${lines.length}`;
        }

        function tapNextLine() {
            if (!state.tapSync.active) startTapSync();
            if (!state.tapSync.active) return;
            const time = syncAudio?.src ? syncAudio.currentTime : (performance.now() - state.tapSync.startedAt) / 1000;
            if (state.tapSync.index >= state.tapSync.lines.length) return;
            state.tapSync.stamps.push(time);
            state.tapSync.index += 1;
            tapSyncStatus.textContent = state.tapSync.index >= state.tapSync.lines.length
                ? "all lines tapped · finish to LRC"
                : `next: line ${state.tapSync.index + 1}/${state.tapSync.lines.length}`;
        }

        function finishTapSync() {
            if (!state.tapSync.lines.length) return;
            while (state.tapSync.stamps.length < state.tapSync.lines.length) {
                const last = state.tapSync.stamps.at(-1) ?? 0;
                state.tapSync.stamps.push(last + 2);
            }
            lyricsInput.value = state.tapSync.lines.map((line, index) => `${secondsToTag(state.tapSync.stamps[index])} ${line}`).join("\n");
            state.tapSync.active = false;
            tapSyncStatus.textContent = "LRC generated from tap sync";
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            renderLrcRows();
            renderTimeline();
            saveProjectSettings();
        }

        function exportProjectJson() {
            const payload = buildProjectPayload();
            downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `${buildExportFileBase()}-project.json`);
        }

        async function importProjectJson(file) {
            if (!file) return;
            try {
                const payload = JSON.parse(await file.text());
                restoreProjectSettings(payload);
                renderLrcRows();
                applyFormatPreset();
                exportStatus.textContent = "project JSON imported";
                setProjectFeatureStatus("project JSON imported");
            } catch (error) {
                alert("Invalid project JSON.");
            }
        }

        async function copyText(text) {
            const value = String(text || "");
            if (!value) return false;

            if (navigator.clipboard?.writeText && window.isSecureContext) {
                await navigator.clipboard.writeText(value);
                return true;
            }

            const textarea = document.createElement("textarea");
            textarea.value = value;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            const copied = document.execCommand("copy");
            textarea.remove();
            return copied;
        }

        function setProjectFeatureStatus(message, isError = false) {
            if (!projectFeatureStatus) return;
            projectFeatureStatus.textContent = message;
            projectFeatureStatus.classList.toggle("muted", !isError);
        }

        function encodeProjectPayload(payload) {
            const json = JSON.stringify(payload);
            const bytes = new TextEncoder().encode(json);
            let binary = "";
            bytes.forEach((byte) => {
                binary += String.fromCharCode(byte);
            });
            return btoa(binary)
                .replace(/\+/g, "-")
                .replace(/\//g, "_")
                .replace(/=+$/g, "");
        }

        function decodeProjectPayload(encoded) {
            const padded = String(encoded || "").replace(/-/g, "+").replace(/_/g, "/");
            const base64 = padded + "=".repeat((4 - padded.length % 4) % 4);
            const binary = atob(base64);
            const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
            return JSON.parse(new TextDecoder().decode(bytes));
        }

        function getHashProjectPayload() {
            const match = window.location.hash.match(/^#project=([^&]+)/);
            if (!match) return null;
            try {
                return decodeProjectPayload(match[1]);
            } catch (error) {
                console.warn("shared project link could not be read", error);
                return null;
            }
        }

        function buildProjectLabel(payload = buildProjectPayload()) {
            const source = [
                state.selectedSong?.artistName,
                state.selectedSong?.trackName
            ].filter(Boolean).join(" - ");
            if (source) return source;

            const query = String(payload.query || "").trim();
            if (query) return query.slice(0, 52);

            const firstLyric = String(payload.lyrics || "")
                .split("\n")
                .map(line => line.replace(LINE_TIMESTAMP_RE, "").trim())
                .find(Boolean);

            return (firstLyric || "untitled lyric project").slice(0, 52);
        }

        function loadSnapshots() {
            try {
                const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (error) {
                console.warn("snapshots restore failed", error);
                return [];
            }
        }

        function writeSnapshots(items) {
            try {
                localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(items.slice(0, 8)));
            } catch (error) {
                console.warn("snapshots save failed", error);
                setProjectFeatureStatus("snapshot storage is full", true);
            }
        }

        function formatSnapshotTime(value) {
            const date = new Date(value);
            if (Number.isNaN(date.getTime())) return "saved";
            return date.toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        }

        function renderSnapshots() {
            if (!snapshotList) return;
            const snapshots = loadSnapshots();
            snapshotList.innerHTML = "";

            if (!snapshots.length) {
                const empty = document.createElement("div");
                empty.className = "snapshot-empty";
                empty.textContent = "No snapshots yet.";
                snapshotList.appendChild(empty);
                return;
            }

            snapshots.forEach((snapshot) => {
                const item = document.createElement("div");
                item.className = "snapshot-item";

                const details = document.createElement("div");
                details.className = "snapshot-details";

                const title = document.createElement("strong");
                title.textContent = snapshot.title || "untitled snapshot";

                const metaText = document.createElement("span");
                const payload = snapshot.payload || {};
                const lineCount = parseLRC(
                    payload.lyrics || "",
                    Boolean(payload.startFromZero),
                    null
                ).length;
                metaText.textContent = `${formatSnapshotTime(snapshot.savedAt)} · ${lineCount} lines`;

                details.append(title, metaText);

                const actions = document.createElement("div");
                actions.className = "snapshot-actions";

                const loadButton = document.createElement("button");
                loadButton.type = "button";
                loadButton.textContent = "load";
                loadButton.addEventListener("click", () => {
                    restoreProjectSettings(snapshot.payload);
                    saveProjectSettings();
                    renderSnapshots();
                    setProjectFeatureStatus(`loaded ${snapshot.title || "snapshot"}`);
                });

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.textContent = "delete";
                deleteButton.addEventListener("click", () => {
                    writeSnapshots(loadSnapshots().filter(item => item.id !== snapshot.id));
                    renderSnapshots();
                    setProjectFeatureStatus("snapshot deleted");
                });

                actions.append(loadButton, deleteButton);
                item.append(details, actions);
                snapshotList.appendChild(item);
            });
        }

        function saveSnapshot() {
            const payload = buildProjectPayload();
            const title = (snapshotNameInput?.value || buildProjectLabel(payload)).trim() || "untitled lyric project";
            const snapshots = loadSnapshots();
            snapshots.unshift({
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                title,
                savedAt: new Date().toISOString(),
                payload
            });
            writeSnapshots(snapshots);
            if (snapshotNameInput) snapshotNameInput.value = "";
            renderSnapshots();
            setProjectFeatureStatus(`saved snapshot: ${title}`);
        }

        async function copyProjectJson() {
            const payload = buildProjectPayload();
            const copied = await copyText(JSON.stringify(payload, null, 2));
            setProjectFeatureStatus(copied ? "project JSON copied" : "copy failed", !copied);
        }

        async function copyProjectLink() {
            const payload = buildProjectPayload();
            const encoded = encodeProjectPayload(payload);
            const url = new URL(window.location.href);
            url.hash = `project=${encoded}`;
            const shareUrl = url.toString();

            if (shareUrl.length > 7800) {
                await copyProjectJson();
                setProjectFeatureStatus("project is too large for a tidy link; JSON copied instead", true);
                return;
            }

            const copied = await copyText(shareUrl);
            setProjectFeatureStatus(copied ? "share link copied" : "copy failed", !copied);
        }

        function loadUserPresets() {
            try {
                const parsed = JSON.parse(localStorage.getItem(USER_PRESET_STORAGE_KEY) || "[]");
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) {
                return [];
            }
        }

        function writeUserPresets(presets) {
            localStorage.setItem(USER_PRESET_STORAGE_KEY, JSON.stringify(presets));
            renderUserPresets();
        }

        function renderUserPresets() {
            if (!userPresetSelect) return;
            const presets = loadUserPresets();
            userPresetSelect.innerHTML = presets.length
                ? presets.map((preset, index) => `<option value="${index}">${escapeHtml(preset.name || `preset ${index + 1}`)}</option>`).join("")
                : `<option value="">no user presets</option>`;
            if (presetStatus) presetStatus.textContent = presets.length ? `${presets.length} saved presets` : "no saved presets yet";
        }

        function saveUserPreset() {
            const name = (presetNameInput?.value || "").trim() || `preset ${new Date().toLocaleDateString()}`;
            const payload = BratCore.buildPresetPayload
                ? BratCore.buildPresetPayload(buildProjectPayload(), name)
                : { type: "bratAnimatorPreset", version: PROJECT_VERSION, name, style: state.style, background: state.background };
            const presets = loadUserPresets().filter(preset => preset.name !== name);
            presets.unshift({ ...payload, savedAt: new Date().toISOString() });
            writeUserPresets(presets);
            if (presetNameInput) presetNameInput.value = name;
            if (presetStatus) presetStatus.textContent = `saved preset: ${name}`;
        }

        function applyUserPreset() {
            const presets = loadUserPresets();
            const index = Number(userPresetSelect?.value);
            const preset = presets[index];
            if (!preset) return;
            commitProjectChange("apply preset", () => {
                if (preset.exportSize && exportSizeSelect) exportSizeSelect.value = preset.exportSize;
                if (preset.exportFps && exportFpsSelect) exportFpsSelect.value = preset.exportFps;
                if (preset.formatPreset && formatPresetSelect) formatPresetSelect.value = preset.formatPreset;
                if (preset.animationMode) state.animationMode = preset.animationMode;
                if (preset.style) writeStyleControls({ ...state.style, ...preset.style }, state.animationMode);
                if (preset.background) {
                    state.background = { ...state.background, ...migrateProjectPayload({ background: preset.background }).background };
                    writeBackgroundControls(state.background);
                    restoreBackgroundMedia(state.background);
                }
                applyFormatPreset();
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                saveProjectSettings();
            });
            if (presetStatus) presetStatus.textContent = `loaded preset: ${preset.name || "preset"}`;
        }

        function deleteUserPreset() {
            const index = Number(userPresetSelect?.value);
            const presets = loadUserPresets();
            if (!presets[index]) return;
            const [removed] = presets.splice(index, 1);
            writeUserPresets(presets);
            if (presetStatus) presetStatus.textContent = `deleted preset: ${removed.name || "preset"}`;
        }

        function exportUserPresets() {
            const presets = loadUserPresets();
            downloadBlob(new Blob([JSON.stringify({ type: "bratAnimatorPresetLibrary", version: PROJECT_VERSION, presets }, null, 2)], { type: "application/json" }), "brat-animator-presets.json");
            if (presetStatus) presetStatus.textContent = "preset library exported";
        }

        async function importUserPresetFile(file) {
            if (!file) return;
            try {
                const payload = JSON.parse(await file.text());
                const incoming = Array.isArray(payload) ? payload : Array.isArray(payload.presets) ? payload.presets : [payload];
                const valid = incoming.filter(preset => preset && typeof preset === "object");
                if (!valid.length) throw new Error("no presets");
                const existing = loadUserPresets();
                const merged = [...valid, ...existing].slice(0, 80);
                writeUserPresets(merged);
                if (presetStatus) presetStatus.textContent = `imported ${valid.length} preset${valid.length === 1 ? "" : "s"}`;
            } catch (error) {
                if (presetStatus) presetStatus.textContent = "preset import failed";
            } finally {
                if (importPresetInput) importPresetInput.value = "";
            }
        }

        function duplicateProjectSnapshot() {
            const base = (snapshotNameInput?.value || buildExportFileBase()).trim() || "brat-animator";
            if (snapshotNameInput) snapshotNameInput.value = `${base} copy`;
            saveSnapshot();
            setProjectFeatureStatus("duplicated current project as a snapshot");
        }

        function applyPreviewZoom() {
            state.previewZoom = clamp((Number(previewZoomInput?.value) || 100) / 100, 0.5, 1.4);
            if (stageWrap) stageWrap.style.setProperty("--preview-zoom", String(state.previewZoom));
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        }

        function showTab(tabName) {
            window.BratEditorNav?.openTab(tabName);
        }

        const commandDefinitions = [
            { name: "preview from start", run: () => startBtn?.click() },
            { name: "export video", run: () => { showTab("export"); exportVideoBtn?.click(); } },
            { name: "save snapshot", run: () => saveSnapshotBtn?.click() },
            { name: "undo", run: undoProjectChange },
            { name: "redo", run: redoProjectChange },
            { name: "fullscreen preview", run: () => fullscreenBtn?.click() },
            { name: "play selected lyric", run: playSelectedRow },
            { name: "split selected lyric", run: splitSelectedRow },
            { name: "duplicate selected lyric", run: duplicateSelectedRow },
            { name: "clear background", run: () => commitProjectChange("clear background", clearBackgroundMedia) },
            { name: "open lyrics", run: () => showTab("lyrics") },
            { name: "open timing", run: () => showTab("timing") },
            { name: "open design", run: () => showTab("design") },
            { name: "open canvas", run: () => showTab("canvas") },
            { name: "open project", run: () => showTab("project") }
        ];

        function renderCommandPalette() {
            if (!commandPaletteList) return;
            const query = (commandPaletteInput?.value || "").trim().toLowerCase();
            const commands = commandDefinitions.filter(command => command.name.includes(query) || (window.BratItalianUI?.localize(command.name) || "").toLowerCase().includes(query)).slice(0, 8);
            commandPaletteList.innerHTML = commands.map((command, index) => `
                <button type="button" data-command-index="${index}" ${index === 0 ? 'class="active"' : ""}>${escapeHtml(window.BratItalianUI?.localize(command.name) || command.name)}</button>
            `).join("");
            commandPaletteList.querySelectorAll("button").forEach((button, localIndex) => {
                button.addEventListener("click", () => {
                    commands[localIndex]?.run();
                    closeCommandPalette();
                });
            });
        }

        function openCommandPalette() {
            if (!commandPalette) return;
            window.BratEditorWindow?.menu?.close();
            commandPalette.classList.remove("hidden");
            if (commandPaletteInput) commandPaletteInput.value = "";
            renderCommandPalette();
            window.setTimeout(() => commandPaletteInput?.focus({ preventScroll: true }), 20);
        }

        function closeCommandPalette() {
            commandPalette?.classList.add("hidden");
        }

        function copySelectedRowsToClipboard() {
            const rows = readRowsFromEditor();
            const selected = getSelectedRowIndexes();
            state.lrcClipboardRows = selected.map(index => rows[index]).filter(Boolean).map(row => ({ ...row }));
            if (state.lrcClipboardRows.length) copyText(state.lrcClipboardRows.map(row => `${secondsToTag(row.time)} ${row.text}`).join("\n"));
        }

        async function pasteRowsFromClipboard() {
            const rows = readRowsFromEditor();
            let incoming = state.lrcClipboardRows.map(row => ({ ...row }));
            try {
                const text = await navigator.clipboard?.readText?.();
                const parsed = text ? getLrcLineObjectsFromText(text) : [];
                if (parsed.length) incoming = parsed;
            } catch (_) {}
            if (!incoming.length) return;
            const insertAfter = Math.max(...getSelectedRowIndexes(), state.selectedLrcRowIndex, -1);
            const nextRows = rows.map(row => ({ ...row }));
            incoming.forEach((row, offset) => nextRows.splice(insertAfter + 1 + offset, 0, { ...row, time: row.time + 0.25 * (offset + 1) }));
            commitRowsChange("paste lyrics", nextRows, incoming.map((_, offset) => insertAfter + 1 + offset));
        }

        function getLrcLineObjectsFromText(text) {
            if (BratCore.lrcToRows) return BratCore.lrcToRows(text);
            const previous = lyricsInput.value;
            lyricsInput.value = text;
            const rows = getLrcLineObjects();
            lyricsInput.value = previous;
            return rows;
        }

        async function copyLrcText() {
            if (!lyricsInput.value.trim()) {
                meta.textContent = "nothing to copy yet";
                lyricsInput.focus();
                return;
            }
            const copied = await copyText(lyricsInput.value);
            meta.textContent = copied ? "LRC copied" : "copy failed";
        }

        function generateStarterLrc() {
            const starters = [
                ["late light on the kitchen tile", "you said the quiet part twice", "i kept the echo in my pocket", "now every room knows your name"],
                ["green screen glow on my face", "timer running out of frame", "words arrive a little crooked", "but the feeling lands the same"],
                ["train glass shaking in the rain", "your message sitting unread", "i count the seconds between stations", "and make a chorus in my head"],
                ["soft static under the door", "bass line taped to the wall", "i let the first line breathe longer", "then let the whole thing fall"]
            ];
            const picked = starters[Math.floor(Math.random() * starters.length)];
            const start = 1.2 + Math.random() * 1.4;
            lyricsInput.value = picked
                .map((line, index) => `${secondsToTag(start + index * (2.15 + index * 0.18))} ${line}`)
                .join("\n");
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            renderLrcRows();
            renderTimeline();
            updateExportEstimate();
            saveProjectSettings();
            meta.textContent = "starter LRC generated";
        }

        function buildProjectPayload() {
            readStyleControls();
            getAudioSettingsFromControls();
            getBackgroundSettingsFromControls();
            return {
                version: PROJECT_VERSION,
                multitrack: BratTracks.normalize(state.multitrack),
                lyricRows: getLrcLineObjects(),
                seed: state.seed,
                fonts: state.fonts,
                beatEffects: state.beatEffects,
                exportRange: state.exportRange,
                lyrics: lyricsInput.value,
                plainLyrics: plainLyricsInput?.value || "",
                query: searchQueryInput.value,
                lyricsProvider: lyricsProviderSelect?.value || "lrclib",
                useAudioTiming: useAudioTimingCheckbox.checked,
                timing: state.timing,
                startFromZero: startFromZeroCheckbox.checked,
                exportSize: exportSizeSelect.value,
                exportFps: exportFpsSelect.value,
                includeAudioInExport: includeAudioInExportCheckbox?.checked !== false,
                audio: state.audio,
                metadata: state.metadata,
                background: state.background,
                formatPreset: formatPresetSelect?.value || state.formatPreset,
                theme: state.theme,
                animationMode: state.animationMode,
                style: state.style,
                language: state.language || window.BratI18n?.getSavedLanguage?.() || "en"
            };
        }

        async function exportPreviewFrames() {
            await prepareDisplayMode();
            const dims = getExportDimensions();
            const duration = Math.max(getPlaybackDuration(), 1);
            for (const [index, ratio] of [0.15, 0.5, 0.85].entries()) {
                const frameCanvas = document.createElement("canvas");
                frameCanvas.width = dims.width;
                frameCanvas.height = dims.height;
                const frameCtx = frameCanvas.getContext("2d", { alpha: false });
                await prepareComposerFrame(duration * ratio);
                drawScene(frameCtx, dims.width, dims.height, duration * ratio, { guides: false });
                frameCanvas.toBlob((blob) => {
                    if (blob) downloadBlob(blob, `${buildExportFileBase()}-frame-${index + 1}.png`);
                }, "image/png");
            }
            exportStatus.textContent = "3 preview frames exported";
        }

        async function exportPreviewClip() {
            await prepareDisplayMode();
            if (typeof MediaRecorder === "undefined") {
                alert("WebM preview export requires MediaRecorder support.");
                return;
            }
            const dims = getExportDimensions();
            const fps = Math.min(Number(exportFpsSelect.value) || 30, 30);
            const duration = Math.min(5, Math.max(getPlaybackDuration(), 1));
            const clipCanvas = document.createElement("canvas");
            clipCanvas.width = dims.width;
            clipCanvas.height = dims.height;
            const clipCtx = clipCanvas.getContext("2d", { alpha: false });
            const stream = clipCanvas.captureStream(fps);
            const chunks = [];
            const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
            recorder.ondataavailable = event => event.data?.size && chunks.push(event.data);
            const done = new Promise(resolve => recorder.onstop = resolve);
            recorder.start();
            for (let frame = 0; frame <= duration * fps; frame += 1) {
                await prepareComposerFrame(frame / fps);
                drawScene(clipCtx, dims.width, dims.height, frame / fps, { guides: false });
                await wait(1000 / fps);
            }
            recorder.stop();
            await done;
            stream.getTracks().forEach(track => track.stop());
            downloadBlob(new Blob(chunks, { type: "video/webm" }), `${buildExportFileBase()}-preview.webm`);
            exportStatus.textContent = "5s WebM preview exported";
        }

        function setExportProgress(percent, visible = true) {
            if (!exportProgress) return;
            exportProgress.hidden = !visible;
            exportProgress.value = clamp(Number(percent) || 0, 0, 100);
        }

        function usesVideoBackground() {
            return state.background?.kind === "video" && Boolean(state.backgroundElement);
        }

        async function updateCompatibilityPanel() {
            if (!compatFastMp4 || !compatMediaRecorder || !compatRecommendation) return;
            const dims = getExportDimensions();
            const fps = Number(exportFpsSelect.value) || 30;
            const includeAudio = shouldIncludeAudioInExport();
            let status;
            try {
                const plan = BratExportPlan.create({
                    width: dims.width, height: dims.height, fps, start: 0, end: 1
                });
                status = await BratExportEngine.probe({
                    plan, audioClips: includeAudio ? [{ buffer: state.audioBuffer }] : [],
                    loadMuxer: loadMp4MuxerModule
                });
            } catch (error) {
                status = { fast: false, fallback: typeof MediaRecorder !== "undefined", reason: error.message };
            }
            compatFastMp4.textContent = status.fast ? "supported" : (status.reason || "not supported");
            compatMediaRecorder.textContent = status.fallback ? "supported" : "not supported";
            compatRecommendation.textContent = status.fast
                ? dims.width + "×" + dims.height + " · " + fps + " fps · accelerated MP4" + (includeAudio ? " + AAC" : "")
                : dims.width + "×" + dims.height + " · " + fps + " fps · real-time fallback" + (includeAudio ? " with audio" : "");
        }

        function saveProjectSettings() {
            if (workspaceResetting) return;
            try {
                const payload = buildProjectPayload();
                if (!workspaceStore) {
                    writeLegacyFallback(payload);
                } else if (!workspaceReady) {
                    if (workspaceTouchedDuringBoot) workspaceEarlyDirty = payload;
                } else {
                    workspaceAutosave?.schedule(payload);
                }
            } catch (error) {
                console.warn("autosave could not be scheduled", error);
                announceWorkspaceStatus("error", error);
            }
        }

        function loadProjectSettings() {
            try {
                const raw = localStorage.getItem("bratAnimator.project.v5") || localStorage.getItem("bratAnimator.project.v4") || localStorage.getItem("bratAnimator.project.v3") || localStorage.getItem("bratAnimator.project.v2");
                return raw ? JSON.parse(raw) : null;
            } catch (error) {
                console.warn("restore failed", error);
                return null;
            }
        }

        function showRecoveryBanner() {
            recoveryBanner?.classList.remove("hidden");
        }

        function hideRecoveryBanner() {
            recoveryBanner?.classList.add("hidden");
        }

        function restoreProjectSettings(payload, options = {}) {
            if (!payload || typeof payload !== "object") return false;
            cancelLyricsRequest();
            payload = migrateProjectPayload(payload);
            state.multitrack = BratTracks.normalize(payload.multitrack);
            trackAudioMixer.resetSources();
            visualComposer.sync(state.multitrack).catch(console.warn);
            window.dispatchEvent(new CustomEvent('brat:multitrack-changed', { detail: { source: 'restore' } }));

            state.lyricRows = payload.lyricRows || [];
            state.seed = payload.seed ?? 1337;
            state.fonts = payload.fonts || [];
            state.beatEffects = payload.beatEffects || { enabled: false };
            state.exportRange = payload.exportRange || { enabled: false, start: 0, end: null };

            if (typeof payload.lyrics === "string") lyricsInput.value = payload.lyrics;
            if (plainLyricsInput && typeof payload.plainLyrics === "string") plainLyricsInput.value = payload.plainLyrics;
            if (typeof payload.query === "string") searchQueryInput.value = payload.query;
            if (lyricsProviderSelect) lyricsProviderSelect.value = window.BratLyricsSources.normalizeProvider(payload.lyricsProvider);
            if (typeof payload.useAudioTiming === "boolean") useAudioTimingCheckbox.checked = payload.useAudioTiming;
            if (typeof payload.startFromZero === "boolean") startFromZeroCheckbox.checked = payload.startFromZero;
            writeTimingControls(payload.timing);
            if (payload.exportSize) exportSizeSelect.value = payload.exportSize;
            if (payload.exportFps) exportFpsSelect.value = payload.exportFps;
            state.audio = payload.audio;
            writeAudioControls(payload.audio);
            if (audioUrlInput) audioUrlInput.value = payload.audio?.url || "";
            if (payload.audio?.source === "local" && payload.audio.assetId) {
                restoreAudioMedia(payload.audio).catch(() => updateAudioStatus("saved media reference could not be restored", true));
            }
            state.metadata = payload.metadata || state.metadata;
            state.background = payload.background || state.background;
            restoreBackgroundMedia(state.background);
            if (formatPresetSelect && payload.formatPreset) formatPresetSelect.value = payload.formatPreset;
            if (payload.animationMode) state.animationMode = payload.animationMode;
            if (payload.style && typeof payload.style === "object") state.style = { ...state.style, ...payload.style };
            writeStyleControls(state.style, state.animationMode);
            setTheme(payload.theme || "green");
            // The interface language is a browser preference. A saved/imported
            // project must not silently reset a user's explicit selection.
            state.language = window.BratI18n?.applyLanguage?.(window.BratI18n?.getSavedLanguage?.() || payload.language || "en") || "en";
            rebuildTimelineFromCurrentInputs();
            renderLrcRows();
            applyFormatPreset();
            updateMeta();
            if (payload.audio?.source === "url" && payload.audio.url) {
                updateAudioStatus("URL media reference restored; click load media URL to decode it again.");
            }
            if (!options.skipHistory) updateUndoRedoState();
            return true;
        }

        function clearSavedProject() {
            workspaceDiscardGeneration += 1;
            workspaceEarlyDirty = null;
            workspaceResetting = true;
            const discard = workspaceAutosave
                ? workspaceAutosave.discard()
                : workspaceStore?.clearActive(workspaceOwner);
            Promise.resolve(discard).catch(error => {
                console.warn("could not clear IndexedDB autosave", error);
                announceWorkspaceStatus("error", error);
            });
            localStorage.removeItem(WORKSPACE_HAS_SAVED_KEY);
            localStorage.removeItem(getFallbackTimeKey());
            localStorage.removeItem(getFallbackKey());
            if (isGuestOwner() && workspaceProjectId === "current") for (const key of WORKSPACE_LEGACY_KEYS) localStorage.removeItem(key);
            resetProjectView();
        }

        function resetProjectView() {
            state.multitrack = BratTracks.empty();
            trackAudioMixer.resetSources();
            visualComposer.sync(state.multitrack).catch(console.warn);
            window.dispatchEvent(new CustomEvent('brat:multitrack-changed', { detail: { source: 'reset' } }));
            state.lyricRows = [];
            state.fonts = [];
            state.seed = 1337;
            state.beatEffects = BratCore.normalizeBeatEffects?.() || { enabled: false };
            state.exportRange = { enabled: false, start: 0, end: null };
            lyricsInput.value = "";
            searchQueryInput.value = "";
            startFromZeroCheckbox.checked = false;
            useAudioTimingCheckbox.checked = true;
            writeTimingControls();
            exportSizeSelect.value = "1080";
            exportFpsSelect.value = "30";
            if (includeAudioInExportCheckbox) includeAudioInExportCheckbox.checked = true;
            if (formatPresetSelect) formatPresetSelect.value = "square";
            if (plainLyricsInput) plainLyricsInput.value = "";
            writeAudioControls({ includeInExport: true, volume: 1, fadeIn: 0, fadeOut: 0, source: "local", url: "", assetId: "", name: "", mediaKind: "audio" });
            if (audioUrlInput) audioUrlInput.value = "";
            writeStyleControls({
                bgColor: "#8ACE00",
                textColor: "#000000",
                fontFamily: "Arial Narrow, Arial, Helvetica Neue Condensed, sans-serif",
                fontScale: 1,
                blur: 1.05,
                verticalPosition: 0,
                stretch: 0.94,
                letterSpacing: 0,
                letterChunkSize: 2,
                lineSpacing: 0.92,
                wordAnimation: { mode: "progress", intensity: 0.7, color: "#ffffff" },
                safeZones: false
            }, "typewriter");
            state.audioBuffer = null;
            state.audioAnalysis = null;
            state.audioFileName = "";
            state.audioRemoteUrl = "";
            if (state.audioObjectUrl) URL.revokeObjectURL(state.audioObjectUrl);
            state.audioObjectUrl = "";
            clearSyncMediaSource();
            clearBackgroundMedia();
            syncExportAudioOption();
            setTheme("green");
            resetAll();
            updateAudioStatus(translateUi("noAudio", "no audio loaded"));
            updateMeta();
            updateExportEstimate();
            updateCompatibilityPanel();
            renderLrcRows();
            renderTimeline();
            workspaceResetting = false;
        }

        function applyImportedLyrics(result, item = null) {
            stopPlayback(false);
            lyricsInput.value = result.lyrics;
            state.lyricRows = result.rows ? BratCore.reconcileLyricRows(result.rows) : [];
            state.selectedSong = null;
            state.metadata = { trackName: "", artistName: "", albumName: "", duration: 0, source: "", sourceUrl: "", ...result.metadata };
            if (item) setMetadataFromLrclibItem(item);
            if (lyricsImportStatus) lyricsImportStatus.textContent = `${result.format.toUpperCase()} · ${result.nativeWordCount} ${translateUi("nativeWordTiming", "words with original start/end times")}`;
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            renderLrcRows();
            renderTimeline();
            updateBackgroundStatus();
            saveProjectSettings();
        }

        async function loadLrcFile(file) {
            if (!file) return;
            cancelLyricsRequest();
            const version = lyricsRequestVersion;
            try {
                if (file.size > window.BratLyrics.MAX_SIZE) throw new Error("Lyrics file is too large (maximum 2 MB).");
                const text = await file.text();
                if (version !== lyricsRequestVersion) return;
                const result = window.BratLyrics.parse(text, file.name);
                applyImportedLyrics(result);
            } catch (error) {
                if (version === lyricsRequestVersion && lyricsImportStatus) lyricsImportStatus.textContent = `${translateUi("lyricsImportError", "Lyrics import failed")}: ${error.message}`;
            }
        }

        async function processAudioFile(file, options = {}) {
            if (!file) {
                state.audioBuffer = null;
                state.audioAnalysis = null;
                state.audioFileName = "";
                if (state.audioObjectUrl) URL.revokeObjectURL(state.audioObjectUrl);
                state.audioObjectUrl = "";
                state.audioRemoteUrl = "";
                state.audio = { ...state.audio, source: "local", url: "", assetId: "", name: "", mediaKind: "audio" };
                clearSyncMediaSource();
                updateAudioStatus(translateUi("noAudio", "no audio loaded"));
                syncExportAudioOption();
                rebuildTimelineFromCurrentInputs();
                updateMeta();
                updateExportEstimate();
                drawWaveform();
                renderTimeline();
                saveProjectSettings();
                return;
            }

            const mediaKind = inferAudioMediaKind(file.name, file.type);
            updateAudioStatus(mediaKind === "video" ? `extracting audio from ${file.name}...` : `decoding ${file.name}...`);

            try {
                const audioBuffer = await decodeUploadedAudio(file);
                const audioAnalysis = analyzeAudioEnergy(audioBuffer);
                // Sound Hub and recovery reuse the already persisted media ID:
                // do not create a duplicate blob each time a project reopens.
                const assetId = options.assetId || await storeMediaBlob(file, file.name, mediaKind);

                state.audioBuffer = audioBuffer;
                state.audioAnalysis = audioAnalysis;
                state.audioFileName = file.name;
                state.audioRemoteUrl = "";
                state.audio = { ...state.audio, source: "local", url: "", assetId, name: file.name, mediaKind };
                if (state.audioObjectUrl) URL.revokeObjectURL(state.audioObjectUrl);
                state.audioObjectUrl = URL.createObjectURL(file);
                setSyncMediaSource(state.audioObjectUrl, mediaKind);
                drawWaveform();

                updateAudioStatus(
                    `${file.name} - ${audioBuffer.duration.toFixed(2)}s - ${mediaReadyLabel(mediaKind)}`
                );

                syncExportAudioOption();
                rebuildTimelineFromCurrentInputs();
                updateMeta();
                updateExportEstimate();
                saveProjectSettings();
            } catch (error) {
                if (options.preserveOnError) {
                    // Failure to decode a Sound Hub candidate must not erase
                    // the previously loaded audio or change the lyric timing.
                    updateAudioStatus(mediaDecodeFailureMessage(mediaKind), true);
                } else {
                    state.audioBuffer = null;
                    state.audioAnalysis = null;
                    state.audioFileName = "";
                    updateAudioStatus(mediaDecodeFailureMessage(mediaKind), true);
                    syncExportAudioOption();
                    rebuildTimelineFromCurrentInputs();
                    updateMeta();
                    updateExportEstimate();
                    drawWaveform();
                }
                if (options.raiseOnError) throw error;
                return false;
            }
            return true;
        }

        async function processAudioUrl(urlValue) {
            const url = String(urlValue || "").trim();
            if (!url) return;

            const youtubeVideoId = extractYouTubeVideoId(url);
            if (youtubeVideoId) {
                loadInvidiousPlayer(youtubeVideoId);
                updateAudioStatus("YouTube cannot be downloaded here. Use it as preview, then upload an audio/video file or paste a direct CORS-enabled media URL you can use.", true);
                window.BratEditorNav?.openTab("timing");
                return;
            }

            const guessedKind = inferAudioMediaKind(url);
            updateAudioStatus(`loading URL ${guessedKind}...`);

            try {
                const response = await fetch(url, { mode: "cors" });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const blob = await response.blob();
                const mediaKind = inferAudioMediaKind(url, blob.type || response.headers.get("content-type") || "");
                updateAudioStatus(mediaKind === "video" ? "extracting audio from URL media..." : "decoding URL audio...");

                const audioBuffer = await decodeUploadedAudio(blob);
                const audioAnalysis = analyzeAudioEnergy(audioBuffer);
                const name = mediaNameFromUrl(url);

                state.audioBuffer = audioBuffer;
                state.audioAnalysis = audioAnalysis;
                state.audioFileName = name;
                state.audioRemoteUrl = url;
                state.audio = { ...state.audio, source: "url", url, assetId: "", name, mediaKind };
                if (state.audioObjectUrl) URL.revokeObjectURL(state.audioObjectUrl);
                state.audioObjectUrl = URL.createObjectURL(blob);
                setSyncMediaSource(state.audioObjectUrl, mediaKind);
                drawWaveform();

                updateAudioStatus(
                    `${name} - ${audioBuffer.duration.toFixed(2)}s - ${mediaReadyLabel(mediaKind)}`
                );

                syncExportAudioOption();
                rebuildTimelineFromCurrentInputs();
                updateMeta();
                updateExportEstimate();
                saveProjectSettings();
            } catch (error) {
                console.warn("media URL failed", error);
                updateAudioStatus("media URL could not be loaded or decoded; check CORS, permissions, and browser support", true);
            }
        }

        async function restoreAudioMedia(audio = state.audio) {
            if (!audio || audio.source !== "local" || !audio.assetId) return false;
            const record = await loadMediaBlob(audio.assetId);
            if (!record?.blob) return false;
            const file = new File([record.blob], record.name || audio.name || "restored media", { type: record.blob.type || (record.kind === "video" ? "video/mp4" : "audio/mpeg") });
            await processAudioFile(file, { assetId: audio.assetId, preserveOnError: true, raiseOnError: true });
            updateAudioStatus(`${file.name} restored from this browser`);
            return true;
        }

        function setupDropZone(dropZone, acceptFn) {
            if (!dropZone) return;

            dropZone.addEventListener("click", () => acceptFn(null, true));

            dropZone.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    acceptFn(null, true);
                }
            });

            ["dragenter", "dragover"].forEach((eventName) => {
                dropZone.addEventListener(eventName, (event) => {
                    event.preventDefault();
                    dropZone.classList.add("drag-over");
                });
            });

            ["dragleave", "drop"].forEach((eventName) => {
                dropZone.addEventListener(eventName, () => {
                    dropZone.classList.remove("drag-over");
                });
            });

            dropZone.addEventListener("drop", (event) => {
                event.preventDefault();
                const file = event.dataTransfer?.files?.[0];
                acceptFn(file, false);
            });
        }

        function setupLanguageControls() {
            state.language = window.BratI18n?.applyLanguage?.(window.BratI18n?.getSavedLanguage?.() || "en") || "en";
            syncExportAudioOption();
            syncPlaybackButtonLabel();

            langButtons.forEach((button) => {
                button.addEventListener("click", () => {
                    state.language = window.BratI18n?.applyLanguage?.(button.dataset.lang) || button.dataset.lang || "en";
                    syncExportAudioOption();
                    syncPlaybackButtonLabel();
                    updateMeta();
                    saveProjectSettings();
                });
            });
        }

        function registerServiceWorker() {
            if (!/^https?:$/.test(window.location.protocol)) return;
            if (!("serviceWorker" in navigator)) return;
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("./sw.js").catch((error) => {
                    console.warn("service worker registration failed", error);
                });
            });
        }

async function updateExportEstimate() {
            updateCompatibilityPanel();
            const parsed = parseLRC(
                lyricsInput.value,
                startFromZeroCheckbox.checked,
                getActiveAudioAnalysis()
            );

            if (!parsed.length && !BratComposer.hasVisualClipsNormalized(state.multitrack)) {
                exportEstimate.textContent = "estimated export time: n/a";
                return;
            }

            const dims = getExportDimensions();
            const size = Math.max(dims.width, dims.height);
            const fps = Number(exportFpsSelect.value) || 30;
            const includeAudio = shouldIncludeAudioInExport();
            const baseDuration = Math.max(1, parsed.reduce((end, line) => Math.max(end, line.displayEnd), 0) + 0.6);
            const duration = Math.max(baseDuration, BratTracks.endTimeNormalized(state.multitrack), includeAudio ? getAudioExportDuration(parsed) : 0);

            let fast = false;
            try {
                const plan = BratExportPlan.create({ width: dims.width, height: dims.height, fps, start: 0, end: duration });
                const capability = await BratExportEngine.probe({
                    plan, audioClips: includeAudio ? [{ buffer: state.audioBuffer }] : [],
                    loadMuxer: loadMp4MuxerModule
                });
                fast = capability.fast;
            } catch (_) {}
            const estimated = estimateExportSeconds(duration, size, fps, fast);
            exportEstimate.textContent = fast
                ? "estimated time: about " + formatClock(estimated) + " • accelerated MP4" + (includeAudio ? " with AAC" : "") + " (depends on decoding workload)"
                : "estimated time: about " + formatClock(Math.max(estimated, duration)) + " • real-time compatibility recording";

        }

        function setPlayerOpenState(isOpen) {
            document.body.classList.toggle("player-open", Boolean(isOpen));
        }

        async function exportVideo() {
            if (state.exportInProgress) return;
            await prepareDisplayMode();
            if (state.exportInProgress) return;
            if (window.BratEditor && (lyricsInput.value.trim() || !BratComposer.hasVisualClipsNormalized(state.multitrack)) && !await window.BratEditor.prepareExport()) return;

            const parsed = parseLRC(
                lyricsInput.value,
                startFromZeroCheckbox.checked,
                getActiveAudioAnalysis()
            );

            if (!lyricsInput.value.trim() && !canPlayWithoutLyrics()) {
                alert("Paste LRC lyrics or add a visual clip first.");
                return;
            }

            if (lyricsInput.value.trim() && !parsed.length) {
                alert("Invalid format. Use [MM:SS.xx] text.");
                return;
            }

            const includeAudio = shouldIncludeAudioInExport();

            if (state.background?.kind !== "none" && state.backgroundExportSafe === false) {
                alert("The selected remote background is not CORS-enabled, so the browser cannot export it. Use a local upload or another permitted URL.");
                return;
            }

            if (typeof MediaRecorder === "undefined" && !canAttemptFastExport()) {
                alert("This browser does not support video export.");
                return;
            }

            state.timeline = parsed;
            const dims = getExportDimensions();
            const size = Math.max(dims.width, dims.height);
            const fps = Number(exportFpsSelect.value) || 30;
            const baseDuration = Math.max(1, getTimelineDuration() + 0.6, BratTracks.endTimeNormalized(state.multitrack));
            const fullDuration = includeAudio || !parsed.length ? Math.max(baseDuration, getAudioExportDuration(parsed)) : baseDuration;
            let exportWindow;
            try {
                exportWindow = window.BratMotion ? BratMotion.resolveExportRange(state.exportRange, fullDuration) : { start: 0, end: fullDuration, duration: fullDuration };
            } catch (error) {
                exportStatus.textContent = error.message;
                return;
            }
            state.exportInProgress = true;
            setExportProgress(0, true);
            exportVideoBtn.disabled = true;
            exportPngBtn.disabled = true;

            const wasPlaying = state.isPlaying;
            const previousElapsed = getElapsedSeconds();
            stopPlayback(true);

            const duration = exportWindow.duration;
            const totalFrames = Math.ceil(duration * fps);
            const exportCanvas = document.createElement("canvas");
            exportCanvas.width = dims.width;
            exportCanvas.height = dims.height;
            const exportCtx = exportCanvas.getContext("2d", {
                alpha: false
            });

            const restoreUIState = () => {
                state.exportInProgress = false;
                exportVideoBtn.disabled = false;
                exportPngBtn.disabled = false;
                state.pausedElapsedSec = previousElapsed;
                renderPreviewAt(previousElapsed);
                window.setTimeout(() => setExportProgress(0, false), 800);

                if (wasPlaying) {
                    state.playStartMs = performance.now();
                    state.isPlaying = true;
                    startPreviewAudio();
                    syncPlaybackButtonLabel();
                    cancelAnimation();
                    state.animationFrame = requestAnimationFrame(animationTick);
                } else {
                    state.playStartMs = null;
                    state.isPlaying = false;
                    syncPlaybackButtonLabel();
                }
            };

            try {
                const plan = BratExportPlan.create({
                    width: dims.width, height: dims.height, fps, start: exportWindow.start, end: exportWindow.end
                });
                const audio = includeAudio ? getAudioSettingsFromControls() : null;
                exportStatus.textContent = "preparing multitrack audio…";
                const mix = await trackAudioMixer.prepare(state.multitrack, exportWindow);
                const audioClips = [...mix.clips];
                // A file added through the legacy Timing panel must be merged only
                // once when it also appears on an explicit audio/video track.
                if (includeAudio && !legacyAudioTracked()) {
                    audioClips.push({
                        buffer: state.audioBuffer,
                        start: 0,
                        offset: getAudioTimelineOffset(),
                        duration: getAudioExportDuration(),
                        volume: audio.volume,
                        fadeIn: audio.fadeIn,
                        fadeOut: audio.fadeOut
                    });
                }
                if (mix.warnings.length) updateTrackAudioStatus(mix.warnings.join(" "), true);
                let warning = "";
                let preparedVisual = null;
                let keyTimeline = null;
                let timelineRevision = 0;
                const output = await BratExportEngine.exportTimeline({
                    plan, canvas: exportCanvas, context: exportCtx, audioClips,
                    loadMuxer: loadMp4MuxerModule,
                    prepareFrame: async time => {
                        const graph = state.multitrack;
                        const frame = await prepareComposerFrame(time);
                        preparedVisual = { graph, time, frame };
                    },
                    getFrameKey: time => {
                        // Conservative opt-in: no media, overlays, moving styles
                        // or unresolved fonts. Never reuse pixels for other modes.
                        if (state.style.lyricsMode !== "kinetic" || !state.timeline.length ||
                            !BratKinetic?.timelineFrameKeyTrusted ||
                            state.backgroundElement || (state.background.kind && state.background.kind !== "none") ||
                            BratComposer.hasVisualClipsNormalized(state.multitrack) ||
                            (document.fonts && document.fonts.status !== "loaded")) return null;
                        if (keyTimeline !== state.timeline) {
                            keyTimeline = state.timeline;
                            timelineRevision++;
                        }
                        return JSON.stringify([timelineRevision, exportFontRevision, state.seed,
                            BratKinetic.normalize(state.style), state.style.fontFamily,
                            getThemeColors(), state.style.backgroundFill,
                            BratKinetic.timelineFrameKeyTrusted(state.timeline, time)]);
                    },
                    renderFrame: (ctx, width, height, time) => {
                        const visualFrame = preparedVisual?.graph === state.multitrack && preparedVisual.time === time
                            ? preparedVisual.frame : null;
                        drawScene(ctx, width, height, time, { guides: false, visualFrame });
                    },
                    onWarning: message => {
                        warning = String(message || "");
                        if (warning) exportStatus.textContent = warning;
                    },
                    onProgress: ({ mode, stage, percent }) => {
                        exportStatus.textContent = (mode === "fast" ? "fast MP4" : "real-time") + " export • " + stage + " • " + Math.round(percent) + "%";
                        setExportProgress(percent, true);
                    }
                });
                downloadBlob(output.blob, buildExportFileBase() + "." + output.extension);
                exportStatus.textContent = "export complete: " + output.extension.toUpperCase() + " (" + output.mode + ")" + (warning && output.mode === "realtime" ? " • compatibility fallback" : "") + (mix.warnings.length ? " • " + mix.warnings.length + " audio warning(s) in Tracks" : "");
            } catch (error) {
                console.error(error);
                exportStatus.textContent = error?.message || "export failed";
            } finally {
                restoreUIState();
            }
        }

        async function exportCurrentFramePng() {
            await prepareDisplayMode();
            if (window.BratEditor && (lyricsInput.value.trim() || !BratComposer.hasVisualClipsNormalized(state.multitrack)) && !await window.BratEditor.prepareExport(false)) return;
            const dims = getExportDimensions();
            const frameCanvas = document.createElement("canvas");
            frameCanvas.width = dims.width;
            frameCanvas.height = dims.height;
            const frameCtx = frameCanvas.getContext("2d", {
                alpha: false
            });
            const timeSec = state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec;

            await prepareComposerFrame(timeSec);
            drawScene(frameCtx, frameCanvas.width, frameCanvas.height, timeSec, { guides: false });

            frameCanvas.toBlob((blob) => {
                if (!blob) return;
                downloadBlob(blob, `${buildExportFileBase()}.png`);
                exportStatus.textContent = "PNG frame exported";
            }, "image/png");
        }

        togglePanelBtn.addEventListener("click", () => {
            panel.classList.toggle("hidden");
            syncPanelState();
        });

        loadDemoBtn.addEventListener("click", () => {
            lyricsInput.value = demoLyrics;
            updateMeta();
            rebuildTimelineFromCurrentInputs();
            renderLrcRows();
            renderTimeline();
            updateExportEstimate();
            searchQueryInput.value = "charli xcx guess";
            searchStatus.textContent = "demo loaded";
            saveProjectSettings();
            renderPreviewAt(0);
        });

        clearResultsBtn.addEventListener("click", clearSearchResults);
        searchSongBtn.addEventListener("click", runSongSearch);
        lyricsProviderSelect?.addEventListener("change", () => {
            clearSearchResults();
            searchStatus.textContent = translateUi("noSearch", "no search yet");
            saveProjectSettings();
        });

        searchQueryInput.addEventListener("input", saveProjectSettings);
        searchQueryInput.addEventListener("paste", () => {
            window.setTimeout(() => {
                const pastedValue = searchQueryInput.value.trim();
                if (extractYouTubeVideoId(pastedValue)) runSongSearch();
            }, 0);
        });

        searchQueryInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                runSongSearch();
            }
        });

        audioFileInput.addEventListener("change", async () => {
            await processAudioFile(audioFileInput.files?.[0] || null);
        });
        loadAudioUrlBtn?.addEventListener("click", () => processAudioUrl(audioUrlInput?.value || ""));
        audioUrlInput?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                processAudioUrl(audioUrlInput.value);
            }
        });
        audioUrlInput?.addEventListener("input", () => {
            const nextUrl = audioUrlInput.value.trim();
            state.audio = { ...state.audio, source: "url", url: nextUrl, mediaKind: inferAudioMediaKind(nextUrl, state.audio?.name || "") };
            saveProjectSettings();
        });

        lowercaseLyricsBtn?.addEventListener("click", () => {
            const helper = window.BratLyricsCase;
            if (!helper || !lyricsInput.value) return;
            const converted = helper.lowercaseLyrics(lyricsInput.value);
            if (converted === lyricsInput.value) return;
            commitProjectChange("lowercase lyrics", () => {
                lyricsInput.value = converted;
                // Imported native word timing must remain valid after editing case.
                state.lyricRows = helper.lowercaseLyricRows(state.lyricRows);
            });
            lyricsInput.dispatchEvent(new Event("input", { bubbles: true }));
            if (lyricsImportStatus) lyricsImportStatus.textContent = "lyrics converted to lowercase";
        });

        lyricsInput.addEventListener("input", () => {
            cancelLyricsRequest();
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            renderLrcRows();
            renderTimeline();
            saveProjectSettings();
        });
        lyricsInput.addEventListener("paste", event => {
            const text = event.clipboardData?.getData("text/plain") || "";
            if (["lrc", "plain"].includes(window.BratLyrics.detectFormat(text))) return;
            event.preventDefault();
            cancelLyricsRequest();
            try { applyImportedLyrics(window.BratLyrics.parse(text)); }
            catch (error) { lyricsImportStatus.textContent = `${translateUi("lyricsImportError", "Lyrics import failed")}: ${error.message}`; }
        });

        useAudioTimingCheckbox.addEventListener("change", () => {
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            saveProjectSettings();
        });

        timingSpeedInput?.addEventListener("input", () => {
            writeTimingControls({ speed: Number(timingSpeedInput.value) });
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            saveProjectSettings();
        });

        startFromZeroCheckbox.addEventListener("change", () => {
            rebuildTimelineFromCurrentInputs();
            updateMeta();
            updateExportEstimate();
            saveProjectSettings();
        });

        startBtn.addEventListener("click", () => {
            const parsed = parseLRC(
                lyricsInput.value,
                startFromZeroCheckbox.checked,
                getActiveAudioAnalysis()
            );

            if (!lyricsInput.value.trim()) {
                alert("Paste LRC lyrics first.");
                return;
            }

            if (!parsed.length) {
                alert("Invalid format. Use [MM:SS.xx] text.");
                return;
            }

            state.timeline = parsed;
            startFromBeginning();
        });

        playPauseBtn.addEventListener("click", () => {
            if (!state.timeline.length && !canPlayWithoutLyrics()) return;

            if (state.isPlaying) {
                stopPlayback(true);
                return;
            }

            state.playStartMs = performance.now();
            state.isPlaying = true;
            startPreviewAudio();
            syncPlaybackButtonLabel();
            cancelAnimation();
            state.animationFrame = requestAnimationFrame(animationTick);
        });

        restartBtn.addEventListener("click", () => {
            rebuildTimelineFromCurrentInputs();
            startFromBeginning();
        });

        resetBtn.addEventListener("click", resetAll);

        closePlayerBtn.addEventListener("click", () => {
            playerWrap.classList.add("hidden");
            setPlayerOpenState(false);
            playerBox.innerHTML = "";
        });

        playerBox?.addEventListener("click", (event) => {
            const addMediaButton = event.target.closest?.(".yt-add-media-btn");
            if (!addMediaButton) return;
            window.BratEditorNav?.openTab("timing");
            audioFileInput?.click();
        });

        bgBtn.addEventListener("click", () => setTheme("green"));
        darkBtn.addEventListener("click", () => setTheme("dark"));

        exportVideoBtn.addEventListener("click", exportVideo);
        exportPngBtn.addEventListener("click", exportCurrentFramePng);
        exportSizeSelect.addEventListener("change", () => {
            updateExportEstimate();
            updateCompatibilityPanel();
            saveProjectSettings();
        });
        exportFpsSelect.addEventListener("change", () => {
            updateExportEstimate();
            updateCompatibilityPanel();
            saveProjectSettings();
        });
        includeAudioInExportCheckbox?.addEventListener("change", () => {
            syncExportAudioOption();
            updateExportEstimate();
            updateCompatibilityPanel();
            saveProjectSettings();
        });
        [exportAudioVolumeInput, exportAudioFadeInInput, exportAudioFadeOutInput].forEach((control) => {
            control?.addEventListener("input", () => {
                getAudioSettingsFromControls();
                updateExportEstimate();
                saveProjectSettings();
            });
        });

        formatPresetSelect?.addEventListener("change", applyFormatPreset);
        exportSizeSelect?.addEventListener("change", applyFormatPreset);
        themePresetSelect?.addEventListener("change", () => applyStylePreset(themePresetSelect.value));
        [animationModeSelect, lyricsDisplayModeSelect, musicAlignSelect, wordHighlightCheckbox, musicActiveScaleInput, musicDimOpacityInput, musicScrollPositionInput, wordAnimationModeSelect, wordAnimationIntensityInput, wordAnimationColorInput, document.getElementById("kineticVariationInput"), document.getElementById("posterLookSelect"), document.getElementById("posterWipeSelect"), document.getElementById("posterStarCheckbox"), document.getElementById("posterStyleSelect"), document.getElementById("posterFlashCheckbox"), document.getElementById("posterNotesCheckbox"), document.getElementById("posterMotionInput"), ...["scene3dSceneSelect", "scene3dWordsSelect", "scene3dFontSelect", "scene3dReactInput", "scene3dCameraInput", "scene3dGlowInput"].map(id => document.getElementById(id)), beautifulDynamicBgCheckbox, beautifulSideVocalsCheckbox, beautifulMotionInput, beautifulDepthInput, beautifulGlowInput, beautifulEdgeFadeInput, bgColorInput, textColorInput, backgroundFillTypeSelect, gradientColorInput, gradientAngleInput, colorSwapEnabledCheckbox, colorSwapUnitSelect, colorSwapIntervalInput, fontFamilySelect, fontScaleInput, blurInput, verticalPositionInput, stretchInput, letterSpacingInput, letterChunkSizeInput, lineSpacingInput, safeZonesCheckbox].forEach((control) => {
            control?.addEventListener("input", () => {
                if (themePresetSelect && [bgColorInput, textColorInput, backgroundFillTypeSelect, gradientColorInput, gradientAngleInput, colorSwapEnabledCheckbox, colorSwapUnitSelect, colorSwapIntervalInput, fontFamilySelect, fontScaleInput, blurInput, verticalPositionInput, stretchInput, letterSpacingInput, letterChunkSizeInput, lineSpacingInput].includes(control)) {
                    themePresetSelect.value = "custom";
                }
                syncEffectControlState();
                readStyleControls();
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                saveProjectSettings();
            });
            control?.addEventListener("change", () => {
                syncEffectControlState();
                readStyleControls();
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                saveProjectSettings();
            });
        });
        // The scenes use the project's second colour as their accent.
        document.getElementById("scene3dAccentInput")?.addEventListener("input", event => {
            gradientColorInput.value = event.target.value;
            gradientColorInput.dispatchEvent(new Event("input", { bubbles: true }));
        });
        randomStyleBtn?.addEventListener("click", randomizeStyle);
        textSizeDecreaseBtn?.addEventListener("click", () => setTextSize(Number(fontScaleInput.value) - 5));
        textSizeIncreaseBtn?.addEventListener("click", () => setTextSize(Number(fontScaleInput.value) + 5));
        document.querySelectorAll("[data-text-size]").forEach((button) => {
            button.addEventListener("click", () => setTextSize(button.dataset.textSize));
        });
        resetTextSettingsBtn?.addEventListener("click", () => {
            commitProjectChange("reset text settings", () => {
                writeStyleControls({
                    ...state.style,
                    fontFamily: fontFamilySelect.options[0].value,
                    fontScale: 1,
                    blur: 1.05,
                    verticalPosition: 0,
                    stretch: 0.94,
                    letterSpacing: 0,
                    lineSpacing: 0.92
                });
                if (themePresetSelect) themePresetSelect.value = "custom";
            });
            renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
            saveProjectSettings();
        });
        backgroundFileInput?.addEventListener("change", () => loadBackgroundFile(backgroundFileInput.files?.[0]));
        loadBackgroundUrlBtn?.addEventListener("click", () => loadBackgroundUrl(backgroundUrlInput?.value || ""));
        backgroundUrlInput?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                loadBackgroundUrl(backgroundUrlInput.value);
            }
        });
        clearBackgroundBtn?.addEventListener("click", () => commitProjectChange("clear background", clearBackgroundMedia));
        useArtworkBgBtn?.addEventListener("click", useArtworkAsBackground);
        [backgroundTargetSelect, bgMediaOpacityInput, bgMediaBlurInput, bgMediaBrightnessInput, bgMediaSaturationInput, bgMediaScaleInput, bgMediaPositionXInput, bgMediaPositionYInput].forEach((control) => {
            control?.addEventListener("input", () => {
                getBackgroundSettingsFromControls();
                updateBackgroundStatus();
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                saveProjectSettings();
            });
        });
        savePresetBtn?.addEventListener("click", saveUserPreset);
        loadPresetBtn?.addEventListener("click", applyUserPreset);
        deletePresetBtn?.addEventListener("click", deleteUserPreset);
        exportPresetBtn?.addEventListener("click", exportUserPresets);
        importPresetInput?.addEventListener("change", () => importUserPresetFile(importPresetInput.files?.[0]));
        previewZoomInput?.addEventListener("input", applyPreviewZoom);
        fullscreenBtn?.addEventListener("click", () => {
            document.getElementById("stage")?.requestFullscreen?.().catch(() => {});
        });

        undoBtn?.addEventListener("click", undoProjectChange);
        redoBtn?.addEventListener("click", redoProjectChange);
        lrcSearchInput?.addEventListener("input", renderLrcRows);
        refreshEditorBtn?.addEventListener("click", renderLrcRows);
        applyEditorBtn?.addEventListener("click", applyEditorRowsToTextarea);
        addLrcRowBtn?.addEventListener("click", () => {
            const rows = getLrcLineObjects();
            rows.push({ time: rows.at(-1)?.time != null ? rows.at(-1).time + 2 : 0, text: "new lyric line" });
            state.selectedLrcRowIndex = rows.length - 1;
            commitRowsChange("add lyric", rows, [rows.length - 1]);
        });
        syncCurrentRowBtn?.addEventListener("click", () => {
            const rows = readRowsFromEditor();
            const idx = clamp(state.selectedLrcRowIndex, 0, Math.max(0, rows.length - 1));
            if (!rows[idx]) return;
            rows[idx].time = Math.max(0, (state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) + getAudioTimelineOffset() - getLrcMetadataOffset());
            commitRowsChange("sync lyric", rows, [idx]);
        });
        splitLrcRowBtn?.addEventListener("click", splitSelectedRow);
        mergeLrcRowBtn?.addEventListener("click", mergeSelectedRow);
        moveLrcUpBtn?.addEventListener("click", () => moveSelectedRow(-1));
        moveLrcDownBtn?.addEventListener("click", () => moveSelectedRow(1));
        duplicateLrcRowBtn?.addEventListener("click", duplicateSelectedRow);
        playSelectedRowBtn?.addEventListener("click", playSelectedRow);
        cleanLrcBtn?.addEventListener("click", cleanLrc);
        normalizeLrcBtn?.addEventListener("click", normalizeLrc);
        shiftBackBtn?.addEventListener("click", () => shiftLrc(-0.5));
        shiftForwardBtn?.addEventListener("click", () => shiftLrc(0.5));
        shiftSelectedBackBtn?.addEventListener("click", () => shiftSelectedRows(-0.25));
        shiftSelectedForwardBtn?.addEventListener("click", () => shiftSelectedRows(0.25));
        shiftAllByInputBtn?.addEventListener("click", () => shiftLrc(Number(timingOffsetInput?.value) || 0));
        copyLrcBtn?.addEventListener("click", copyLrcText);
        starterLrcBtn?.addEventListener("click", generateStarterLrc);

        startTapSyncBtn?.addEventListener("click", startTapSync);
        tapNextLineBtn?.addEventListener("click", tapNextLine);
        finishTapSyncBtn?.addEventListener("click", finishTapSync);
        waveformCanvas?.addEventListener("click", (event) => {
            const rect = waveformCanvas.getBoundingClientRect();
            const duration = state.audioAnalysis?.duration || getTimelineDuration() || 1;
            seekTo(((event.clientX - rect.left) / rect.width) * duration - getAudioTimelineOffset());
        });
        waveformCanvas?.addEventListener("pointerdown", (event) => {
            const duration = state.audioAnalysis?.duration || getTimelineDuration() || 1;
            beginTimingPointer(event, waveformCanvas, duration);
        });
        waveformCanvas?.addEventListener("pointermove", (event) => {
            const duration = state.audioAnalysis?.duration || getTimelineDuration() || 1;
            updateTimingPointer(event, waveformCanvas, duration);
        });
        waveformCanvas?.addEventListener("pointerup", (event) => finishTimingPointer(event, waveformCanvas));
        waveformCanvas?.addEventListener("pointercancel", (event) => finishTimingPointer(event, waveformCanvas));
        timelineCanvas?.addEventListener("click", (event) => {
            const rect = timelineCanvas.getBoundingClientRect();
            const duration = getTimelineDuration() || 1;
            seekTo(((event.clientX - rect.left) / rect.width) * duration);
        });
        timelineCanvas?.addEventListener("pointerdown", (event) => {
            const duration = getTimelineDuration() || 1;
            beginTimingPointer(event, timelineCanvas, duration);
        });
        timelineCanvas?.addEventListener("pointermove", (event) => {
            const duration = getTimelineDuration() || 1;
            updateTimingPointer(event, timelineCanvas, duration);
        });
        timelineCanvas?.addEventListener("pointerup", (event) => finishTimingPointer(event, timelineCanvas));
        timelineCanvas?.addEventListener("pointercancel", (event) => finishTimingPointer(event, timelineCanvas));

        exportFramesBtn?.addEventListener("click", exportPreviewFrames);
        exportPreviewClipBtn?.addEventListener("click", exportPreviewClip);
        exportProjectBtn?.addEventListener("click", exportProjectJson);
        importProjectInput?.addEventListener("change", () => importProjectJson(importProjectInput.files?.[0]));
        saveSnapshotBtn?.addEventListener("click", saveSnapshot);
        duplicateProjectBtn?.addEventListener("click", duplicateProjectSnapshot);
        shareProjectLinkBtn?.addEventListener("click", copyProjectLink);
        copyProjectJsonBtn?.addEventListener("click", copyProjectJson);
        commandPaletteInput?.addEventListener("input", renderCommandPalette);
        commandPaletteInput?.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                // esc chiude solo la palette, non la guida o i menu sotto
                event.preventDefault();
                event.stopPropagation();
                closeCommandPalette();
                return;
            }
            if (event.key === "Enter") {
                event.preventDefault();
                const first = commandPaletteList?.querySelector("button");
                first?.click();
            }
        });
        commandPalette?.addEventListener("click", (event) => {
            if (event.target === commandPalette) closeCommandPalette();
        });
        document.getElementById("commandPaletteClose")?.addEventListener("click", closeCommandPalette);

        document.addEventListener("keydown", (event) => {
            // Editor shortcuts must not fire behind the Windows 7 dashboard,
            // auth dialogs, or the editor command palette.
            if (document.body.classList.contains("permission-notice-open")) return;
            if (document.body.classList.contains("studio-active") &&
                !document.body.classList.contains("studio-editor-open")) return;
            if (document.querySelector('.studio-modal-backdrop:not([hidden])')) return;
            const paletteOpen = Boolean(commandPalette && !commandPalette.classList.contains("hidden"));
            if (paletteOpen && event.key === "Escape") {
                event.preventDefault();
                event.stopImmediatePropagation();
                closeCommandPalette();
                return;
            }
            if (paletteOpen || event.isComposing) return;
            const target = event.target;
            const isTyping = target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);
            // Command palette is available even while a lyrics input is focused.
            if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key?.toLowerCase() === "k") {
                event.preventDefault();
                openCommandPalette();
                return;
            }
            if (isTyping && event.code !== "Space") return;
            if (event.code === "Space" && state.tapSync.active) {
                event.preventDefault();
                tapNextLine();
                return;
            }
            if (isTyping) return;
            const shortcutKey = event.key?.toLowerCase();
            if (event.ctrlKey || event.metaKey) {
                if (shortcutKey === "s") {
                    event.preventDefault();
                    saveSnapshotBtn?.click();
                    return;
                }
                if (shortcutKey === "z") {
                    event.preventDefault();
                    undoProjectChange();
                    return;
                }
                if (shortcutKey === "y") {
                    event.preventDefault();
                    redoProjectChange();
                    return;
                }
                if (shortcutKey === "d") {
                    event.preventDefault();
                    duplicateSelectedRow();
                    return;
                }
                if (shortcutKey === "c") {
                    event.preventDefault();
                    copySelectedRowsToClipboard();
                    return;
                }
                if (shortcutKey === "v") {
                    event.preventDefault();
                    pasteRowsFromClipboard();
                    return;
                }
            }
            if (event.code === "Space") { event.preventDefault(); playPauseBtn.click(); }
            if (event.key?.toLowerCase() === "r") restartBtn.click();
            if (event.key?.toLowerCase() === "e") exportVideoBtn.click();
            if (event.key?.toLowerCase() === "f") fullscreenBtn?.click();
            if (event.key === "ArrowLeft") seekTo((state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) - 1);
            if (event.key === "ArrowRight") seekTo((state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) + 1);
        });

        setupLanguageControls();
        setupDropZone(lrcDropZone, (file, openPicker) => {
            if (openPicker) {
                const picker = document.createElement("input");
                picker.type = "file";
                picker.accept = window.BratLyrics.ACCEPT;
                picker.addEventListener("change", () => loadLrcFile(picker.files?.[0]));
                picker.click();
                return;
            }
            loadLrcFile(file);
        });
        setupDropZone(audioDropZone, (file, openPicker) => {
            if (openPicker) {
                audioFileInput.click();
                return;
            }
            processAudioFile(file);
        });

        clearSavedBtn?.addEventListener("click", clearSavedProject);
        recoveryKeepBtn?.addEventListener("click", hideRecoveryBanner);
        recoveryDiscardBtn?.addEventListener("click", () => {
            clearSavedProject();
            hideRecoveryBanner();
        });
        bgBtn.addEventListener("click", saveProjectSettings);
        darkBtn.addEventListener("click", saveProjectSettings);

        syncPanelState();
        syncPlaybackButtonLabel();
        const sharedProject = getHashProjectPayload();
        const autosavedProject = sharedProject ? null : loadProjectSettings();
        const restored = restoreProjectSettings(sharedProject || autosavedProject);
        if (sharedProject) setProjectFeatureStatus("shared project loaded");
        if (autosavedProject && restored) showRecoveryBanner();
        updateAudioStatus(translateUi("noAudio", "no audio loaded"));
        if (!restored) {
            setTheme("green");
        }
        syncEffectControlState();
        renderLrcRows();
        renderUserPresets();
        renderSnapshots();
        applyFormatPreset();
        applyPreviewZoom();
        syncExportAudioOption();
        updateUndoRedoState();
        updateBackgroundStatus();
        updateMeta();
        updateExportEstimate();
        updateCompatibilityPanel();
        window.addEventListener("beforeunload", () => {
            visualComposer.dispose();
            trackAudioMixer.dispose();
            if (state.audioObjectUrl) URL.revokeObjectURL(state.audioObjectUrl);
            releaseBackgroundObjectUrl();
        });
        registerServiceWorker();
        renderPreviewAt(0);
        window.BratMultitrackHost = {
            snapshot: () => BratTracks.normalize(state.multitrack),
            composer: () => visualComposer,
            mixer: () => trackAudioMixer,
            currentTime: () => state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec,
            duration: () => getPlaybackDuration(),
            seek: seconds => seekTo(seconds),
            undo: () => undoProjectChange(),
            redo: () => redoProjectChange(),
            history: () => ({ undo: state.undoStack.length, redo: state.redoStack.length }),
            apply(operation, args) {
                if (state.exportInProgress) throw new Error("Wait for the current export to finish.");
                if (operation === "select-track" || operation === "select-clip") {
                    state.multitrack = BratTracks.apply(state.multitrack, operation, args);
                } else {
                    // Use the same bounded project history as lyric editing.
                    // A complete drag is committed once, on pointerup.
                    commitProjectChange("multitrack " + operation, () => {
                        state.multitrack = BratTracks.apply(state.multitrack, operation, args);
                    });
                }
                trackAudioMixer.stop();
                trackAudioMixer.prune(state.multitrack);
                if (state.isPlaying) startPreviewAudio();
                visualComposer.sync(state.multitrack).catch(console.warn);
                renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
                updateExportEstimate();
                saveProjectSettings();
                window.dispatchEvent(new CustomEvent("brat:multitrack-changed", { detail: { source: "edit" } }));
                return BratTracks.normalize(state.multitrack);
            },
            replace(graph) {
                if (state.exportInProgress) throw new Error("Wait for the current export to finish.");
                state.multitrack = BratTracks.normalize(graph);
                trackAudioMixer.resetSources();
                if (state.isPlaying) startPreviewAudio();
                visualComposer.sync(state.multitrack).catch(console.warn);
                renderPreviewAt(state.pausedElapsedSec);
                updateExportEstimate();
                saveProjectSettings();
                window.dispatchEvent(new CustomEvent("brat:multitrack-changed", { detail: { source: "replace" } }));
                return BratTracks.normalize(state.multitrack);
            },
            // Phase 14 offers references to assets already imported by the original editor;
            // actual per-clip decoding/rendering will land in phase 15.
            sources() {
                const result = [];
                if (state.audio?.assetId) {
                    result.push({ kind: "audio", assetId: state.audio.assetId, name: state.audio.name || "Audio imported",
                        duration: Number(state.audioBuffer?.duration || state.metadata?.duration || 0) });
                }
                if (state.background?.assetId && ["image", "video"].includes(state.background.kind)) {
                    result.push({ kind: state.background.kind, assetId: state.background.assetId,
                        name: state.background.name || "Background imported",
                        duration: Number(state.backgroundElement?.duration || 0) });
                }
                const ids = new Set(result.map(item => item.assetId));
                for (const track of state.multitrack.tracks) {
                    for (const clip of track.clips) {
                        if (!clip.source?.assetId || ids.has(clip.source.assetId)) continue;
                        ids.add(clip.source.assetId);
                        result.push({ kind: clip.kind, assetId: clip.source.assetId,
                            name: clip.source.name || clip.name, duration: clip.duration });
                    }
                }
                return result;
            },
            async importMedia(file, trackId) {
                if (!file || state.exportInProgress) throw new Error("Cannot import media while exporting.");
                const isAudio = file.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus)$/i.test(file.name);
                const isVideo = !isAudio && (file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name));
                const isImage = file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(file.name);
                if (!isVideo && !isImage && !isAudio) throw new Error("Choose a supported local video, image or audio file.");
                if (!file.size || file.size > 512 * 1024 * 1024) throw new Error("Media file must be smaller than 512 MiB.");
                const kind = isAudio ? "audio" : isVideo ? "video" : "image";
                const track = state.multitrack.tracks.find(item => item.id === trackId);
                if (!track || !BratTracks.accepts(track.kind, kind)) throw new Error("Select a compatible video or overlay track.");
                let duration = 5;
                let durationKnown = !isVideo;
                if (isVideo) {
                    const url = URL.createObjectURL(file);
                    const video = document.createElement("video");
                    try {
                        duration = await new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => reject(new Error("Video metadata loading timed out.")), 12000);
                            const finish = (value, error) => {
                                clearTimeout(timeout);
                                video.onloadedmetadata = null;
                                video.onerror = null;
                                error ? reject(error) : resolve(value);
                            };
                            video.onloadedmetadata = () => finish(video.duration);
                            video.onerror = () => finish(null, new Error("Unsupported video file."));
                            video.preload = "metadata";
                            video.muted = true;
                            video.src = url;
                        });
                        durationKnown = Number.isFinite(duration) && duration > 0;
                        if (!durationKnown) {
                            // Browser-recorded WebM often reports Infinity despite
                            // containing valid timed frames. Seeking near EOF can
                            // recover the real duration on Chromium.
                            try {
                                const recovered = await new Promise(resolve => {
                                    const timer = setTimeout(() => finish(null), 1800);
                                    function finish(value) {
                                        clearTimeout(timer);
                                        video.removeEventListener("seeked", onSeek);
                                        video.removeEventListener("timeupdate", onSeek);
                                        resolve(value);
                                    }
                                    function onSeek() {
                                        const value = video.currentTime;
                                        if (Number.isFinite(value) && value > 0 && value < 86400) finish(value);
                                    }
                                    video.addEventListener("seeked", onSeek);
                                    video.addEventListener("timeupdate", onSeek);
                                    try { video.currentTime = 10000000; } catch (_) { finish(null); }
                                });
                                if (Number.isFinite(recovered) && recovered > 0) {
                                    duration = recovered;
                                    durationKnown = true;
                                }
                            } catch (_) {}
                        }
                    } finally {
                        video.pause();
                        video.removeAttribute("src");
                        video.load();
                        URL.revokeObjectURL(url);
                    }
                }
                const assetId = await storeMediaBlob(file, file.name, kind);
                if (isAudio) {
                    const decoded = await trackAudioMixer.getBuffer(assetId, "audio");
                    duration = decoded.buffer.duration;
                } else if (isVideo && !durationKnown) {
                    const decoded = await trackAudioMixer.getBuffer(assetId, "video");
                    if (decoded.buffer?.duration > 0) {
                        duration = decoded.buffer.duration;
                        durationKnown = true;
                    }
                    if (!durationKnown) updateTrackAudioStatus("Video duration not detectable; set the clip length manually (default 5 s).", true);
                }
                const stored = await loadMediaBlob(assetId);
                if (!stored?.blob) throw new Error("IndexedDB did not persist the selected media.");
                const start = Math.max(0, Math.min(state.pausedElapsedSec, 86399));
                commitProjectChange("import multitrack media", () => {
                    state.multitrack = BratTracks.apply(state.multitrack, "add-clip", {
                    trackId, clip: {
                        kind, name: file.name, start,
                        duration: Math.max(0.01, Math.min(duration, 86400 - start)),
                        source: { kind, assetId, name: file.name }
                    }
                });
                });
                await visualComposer.sync(state.multitrack);
                if (state.isPlaying) startPreviewAudio();
                renderPreviewAt(state.pausedElapsedSec);
                updateExportEstimate();
                saveProjectSettings();
                window.dispatchEvent(new CustomEvent("brat:multitrack-changed", { detail: { source: "import" } }));
                return { assetId, kind, duration };
            }
        };
        window.BratEditorWorkspace = {
            whenReady: () => workspaceBootPromise || Promise.resolve(),
            owner: () => workspaceOwner,
            store: workspaceStore,
            async flush() {
                await (workspaceBootPromise || Promise.resolve());
                if (workspaceAutosave) await workspaceAutosave.flush();
            },
            async switchOwner(nextOwner) {
                await (workspaceBootPromise || Promise.resolve());
                const owner = String(nextOwner || "guest");
                if (owner === workspaceOwner) return;
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                await this.flush();
                // Fetch before switching to avoid hiding the current workspace if a read fails.
                const record = await workspaceStore.getProject(owner, lastProjectId(owner));
                let fallback = null;
                try {
                    const raw = localStorage.getItem(lastProjectId(owner) === "temporary" ? "bratAnimator.workspace.tempFallback." + owner : owner === "guest" ? WORKSPACE_LEGACY_KEYS[0] : "bratAnimator.workspace.fallback." + owner);
                    if (raw) fallback = JSON.parse(raw);
                } catch (_) {}
                workspaceDiscardGeneration += 1;
                workspaceOwner = owner;
                setWorkspaceProjectId(lastProjectId(owner));
                workspaceAutosave = makeWorkspaceAutosave();
                workspaceResetting = true;
                resetProjectView();
                workspaceResetting = true;
                const payload = record?.payload || fallback;
                if (payload) restoreProjectSettings(payload);
                workspaceResetting = false;
                if (fallback && !record) workspaceAutosave.schedule(fallback);
                else announceWorkspaceStatus("ready");
                renderPreviewAt(0);
            },
            async reloadActive() {
                await (workspaceBootPromise || Promise.resolve());
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                await this.flush();
                const record = await workspaceStore.getProject(workspaceOwner, workspaceProjectId);
                workspaceResetting = true;
                resetProjectView();
                workspaceResetting = true;
                if (record?.payload) restoreProjectSettings(record.payload);
                workspaceResetting = false;
                renderPreviewAt(0);
                announceWorkspaceStatus("ready");
            },
            async clearCurrent() {
                await (workspaceBootPromise || Promise.resolve());
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                await workspaceAutosave.discard();
                try {
                    localStorage.removeItem(getFallbackKey());
                    localStorage.removeItem(getFallbackTimeKey());
                } catch (_) {}
                workspaceResetting = true;
                resetProjectView();
                announceWorkspaceStatus("cleared");
            },
            projectId: () => workspaceProjectId,
            snapshot: () => buildProjectPayload(),
            async prepareReplace() {
                await this.flush();
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                if (workspaceProjectId === "temporary") {
                    const existingTmp = await workspaceStore.getProject(workspaceOwner, "temporary");
                    if (existingTmp && (existingTmp.payload?.lyrics?.trim() || existingTmp.payload?.audio?.assetId)) {
                        throw new Error("Esporta il progetto temporaneo o libera uno slot prima di sostituirlo.");
                    }
                    return { temporary: true };
                }
                const previous = await workspaceStore.getActive(workspaceOwner);
                if (!previous || !(previous.payload?.lyrics?.trim() || previous.payload?.audio?.assetId || previous.payload?.background?.assetId)) {
                    return { temporary: false };
                }
                try {
                    const id = "archive-" + (window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2));
                    await workspaceStore.saveProject(previous.payload, {
                        ownerId: workspaceOwner, projectId: id, title: buildProjectLabel(previous.payload)
                    });
                    return { temporary: false };
                } catch (error) {
                    if (error.code !== "LIBRARY_FULL") throw error;
                    const temp = await workspaceStore.getProject(workspaceOwner, "temporary");
                    if (temp) throw new Error("La libreria è piena e hai già un progetto temporaneo. Esporta un backup e libera uno slot.");
                    setWorkspaceProjectId("temporary");
                    workspaceAutosave = makeWorkspaceAutosave();
                    return { temporary: true };
                }
            },
            async createNew() {
                const mode = await this.prepareReplace();
                if (mode.temporary) {
                    workspaceResetting = true;
                    resetProjectView();
                    workspaceResetting = false;
                    workspaceAutosave.schedule(buildProjectPayload());
                    return { temporary: true };
                }
                await this.clearCurrent();
                return { temporary: false };
            },
            async restoreImportedPayload(payload) {
                if (!payload || typeof payload !== "object") throw new Error("Progetto importato non valido.");
                const mode = await this.prepareReplace();
                if (!mode.temporary) {
                    await this.clearCurrent();
                } else {
                    workspaceResetting = true;
                    resetProjectView();
                }
                workspaceResetting = true;
                restoreProjectSettings(payload);
                workspaceResetting = false;
                saveProjectSettings();
                await workspaceAutosave.flush();
                return mode;
            },
            async promoteTemporary() {
                await this.flush();
                if (workspaceProjectId !== "temporary") throw new Error("Non stai modificando un progetto temporaneo.");
                const tmp = await workspaceStore.getProject(workspaceOwner, "temporary");
                if (!tmp) throw new Error("Nessun progetto temporaneo da salvare.");
                const id = await workspaceStore.promoteTemporary(workspaceOwner, buildProjectLabel(tmp.payload));
                await workspaceStore.activateProject(workspaceOwner, id);
                setWorkspaceProjectId("current");
                workspaceAutosave = makeWorkspaceAutosave();
                await this.reloadActive();
                return true;
            },
            async deleteOwnerProjects() {
                await this.flush();
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                const removed = await workspaceStore.deleteOwner(workspaceOwner);
                try {
                    localStorage.removeItem("bratAnimator.workspace.tempFallback." + workspaceOwner);
                    localStorage.removeItem("bratAnimator.workspace.tempFallbackAt." + workspaceOwner);
                    localStorage.removeItem(ACTIVE_PREFIX + workspaceOwner);
                } catch (_) {}
                try {
                    localStorage.removeItem(getFallbackKey());
                    localStorage.removeItem(getFallbackTimeKey());
                    if (isGuestOwner() && workspaceProjectId === "current") for (const key of WORKSPACE_LEGACY_KEYS) localStorage.removeItem(key);
                } catch (_) {}
                return removed;
            },
            async renameProject(projectId, title) {
                await this.flush();
                return workspaceStore.renameProject(workspaceOwner, projectId, title);
            },
            async deleteProject(projectId) {
                await this.flush();
                if (projectId === workspaceProjectId) {
                    const wasTemporary = workspaceProjectId === "temporary";
                    await this.clearCurrent();
                    if (wasTemporary) {
                        setWorkspaceProjectId("current");
                        workspaceAutosave = makeWorkspaceAutosave();
                        await this.reloadActive();
                    }
                    return;
                }
                await workspaceStore.deleteProject(workspaceOwner, projectId);
            },
            async openProject(projectId) {
                await this.flush();
                if (projectId === workspaceProjectId) return true;
                if (!workspaceStore) throw new Error("Archiviazione locale non disponibile.");
                if (projectId === "temporary") {
                    const temp = await workspaceStore.getProject(workspaceOwner, "temporary");
                    if (!temp) throw new Error("Non c'è un progetto temporaneo.");
                    setWorkspaceProjectId("temporary");
                    workspaceAutosave = makeWorkspaceAutosave();
                    workspaceResetting = true;
                    resetProjectView();
                    workspaceResetting = true;
                    restoreProjectSettings(temp.payload);
                    workspaceResetting = false;
                    renderPreviewAt(0);
                    announceWorkspaceStatus("ready");
                    return true;
                }
                if (workspaceProjectId === "temporary") {
                    setWorkspaceProjectId("current");
                    workspaceAutosave = makeWorkspaceAutosave();
                }
                if (projectId !== "current") await workspaceStore.activateProject(workspaceOwner, projectId);
                const current = await workspaceStore.getActive(workspaceOwner);
                if (!current) throw new Error("Il progetto non è stato recuperato.");
                workspaceResetting = true;
                resetProjectView();
                workspaceResetting = true;
                restoreProjectSettings(current.payload);
                workspaceResetting = false;
                announceWorkspaceStatus("ready");
                renderPreviewAt(0);
                return true;
            },
            async useSoundHubAudio(assetId) {
                await this.whenReady();
                if (!assetId || !String(assetId).startsWith("sound-")) {
                    throw new Error("Riferimento audio Sound Hub non valido.");
                }
                await this.flush();
                const saved = await loadMediaBlob(assetId);
                if (!saved?.blob) throw new Error("Il file audio locale non è disponibile. Importalo di nuovo.");
                const file = new File(
                    [saved.blob], saved.name || "Sound Hub audio",
                    { type: saved.blob.type || "audio/mpeg" }
                );
                this.pause();
                await processAudioFile(file, {
                    assetId, preserveOnError: true, raiseOnError: true
                });
                await this.flush();
                return { assetId, name: file.name };
            },
            pause() {
                if (state.isPlaying) stopPlayback(false);
            }
        };
        // Async hydration runs after the existing editor has initialized. The
        // synchronous legacy restore above remains the safety net while migrating.
        workspaceBootPromise = initializeLocalWorkspace(sharedProject, autosavedProject).catch(error => {
            console.warn("workspace initialization failed", error);
            workspaceReady = true;
            announceWorkspaceStatus("error", error);
        });
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "hidden") workspaceAutosave?.flush().catch(() => {});
        });
        window.addEventListener("pagehide", () => workspaceAutosave?.flush().catch(() => {}));
/* --- Sidebar editor navigation upgrade --- */
(function setupEditorSidebarUpgrade() {
    const tabs = Array.from(document.querySelectorAll('.editor-tab'));
    const sections = Array.from(document.querySelectorAll('.editor-section'));
    const sidebarExportProjectBtn = document.getElementById('sidebarExportProjectBtn');
    const sidebarClearSavedBtn = document.getElementById('sidebarClearSavedBtn');
    const autosaveBadge = document.getElementById('autosaveBadge');
    const statusDuration = document.getElementById('statusDuration');
    const statusFormat = document.getElementById('statusFormat');
    const statusFps = document.getElementById('statusFps');
    const statusLines = document.getElementById('statusLines');
    const canvasFormatSummary = document.getElementById('canvasFormatSummary');
    const canvasSafeSummary = document.getElementById('canvasSafeSummary');
    const canvasFullscreenBtn = document.getElementById('canvasFullscreenBtn');
    const canvasSafeToggleBtn = document.getElementById('canvasSafeToggleBtn');
    const quickPresetButtons = Array.from(document.querySelectorAll('[data-preset-quick]'));
    const tutorialBtn = document.getElementById('tutorialBtn');
    const tutorialOverlay = document.getElementById('tutorialOverlay');
    const tutorialProgress = document.getElementById('tutorialProgress');
    const tutorialTitle = document.getElementById('tutorialTitle');
    const tutorialBody = document.getElementById('tutorialBody');
    const tutorialTip = document.getElementById('tutorialTip');
    const tutorialSkipBtn = document.getElementById('tutorialSkipBtn');
    const tutorialBackBtn = document.getElementById('tutorialBackBtn');
    const tutorialNextBtn = document.getElementById('tutorialNextBtn');
    const tutorialActionBtn = document.getElementById('tutorialActionBtn');
    const tutorialBar = document.getElementById('tutorialBar');
    const tutorialStepNav = document.getElementById('tutorialStepNav');
    const tutorialWindowClose = document.getElementById('tutorialWindowClose');
    const TUTORIAL_STORAGE_KEY = 'bratAnimator.tutorial.seen.v1';
    const permissionNotice = document.getElementById('permissionNotice');
    const permissionNoticeAckBtn = document.getElementById('permissionNoticeAckBtn');
    const permissionNoticeRequestLink = document.getElementById('permissionNoticeRequestLink');
    const PERMISSION_NOTICE_SESSION_KEY = 'bratAnimator.permissionNotice.dismissed.v1';

    const tutorialSteps = [
        {
            title: 'The video preview',
            body: 'This is what your audience will see. Editing text, clips or effects updates the preview without uploading your media.',
            target: '.stage-wrap',
            tip: 'The timeline sits directly below the preview. Your media files remain local.'
        },
        {
            title: 'Find or write lyrics',
            body: 'Search for synchronized lyrics, or write your own. You do not need LRC lyrics to create a regular video edit.',
            tab: 'lyrics',
            target: '#searchQueryInput',
            tip: 'Select a lyrics provider, enter a title and review the result before importing.'
        },
        {
            title: 'Try the timing editor',
            body: 'Create an LRC example with timestamps, then edit the text and individual timings in this panel.',
            tab: 'timing',
            target: '#starterLrcBtn',
            actionLabel: 'Insert example lyrics',
            action() { starterLrcBtn?.click(); },
            tip: 'This changes the current project. You can undo it or skip the example.'
        },
        {
            title: 'Arrange clips on the timeline',
            body: 'Move clips, trim them by their handles, zoom in and out, and snap clip boundaries together. Try creating a short title clip.',
            tab: 'tracks',
            target: '#studioTimelineDock',
            actionLabel: 'Add a demo title',
            action() {
                const host = window.BratMultitrackHost;
                if (!host) return;
                host.apply('add-clip', { trackId: 'main-overlay', clip: {
                    kind: 'text', name: 'Brat demo title', start: Math.min(host.currentTime(), 86400 - 3),
                    duration: 3, source: { kind: 'text', text: 'BRAT DEMO' }
                } });
                window.BratTimelineUI?.render();
            },
            tip: 'Drag the sample on the timeline. Ctrl+Z reverses the change.'
        },
        {
            title: 'Design your Brat look',
            body: 'Choose typography, colors and animation. The controls have been grouped so the common settings are visible first.',
            tab: 'design',
            target: '#themePresetSelect',
            tip: 'The advanced sections can be expanded only when you need them.'
        },
        {
            title: 'Choose your format',
            body: 'Switch between square, vertical and landscape output. Safe zones show where social-platform interfaces may cover text.',
            tab: 'canvas',
            target: '[data-preset-quick="vertical"]',
            actionLabel: 'Try vertical video',
            action() { document.querySelector('[data-preset-quick="vertical"]')?.click(); },
            tip: 'Use the same Canvas tab to return to square format.'
        },
        {
            title: 'Explore Sound Hub',
            body: 'Organize audio into collections, preview tracks and add local files to your project. There is no need to upload audio to an external service.',
            studioView: 'sounds',
            target: '#studioSoundImport',
            actionLabel: 'Select a local audio file',
            action() { document.getElementById('studioSoundImport')?.click(); },
            tip: 'The compact preview player appears only after selecting a track.'
        },
        {
            title: 'Export your edit',
            body: 'Choose MP4, WebM or a still image. Use the readiness checks to confirm your browser supports the selected codecs.',
            tab: 'export',
            target: '#exportVideoBtn',
            tip: 'Export runs on your device. Avoid very long projects when device memory is limited.'
        },
        {
            title: 'Save and return',
            body: 'Keep named project snapshots in your browser and export a portable backup to preserve the media files.',
            studioView: 'projects',
            target: '#studioBackupActive',
            tip: 'JSON only includes settings; the complete .brat.zip backup includes locally available media.'
        }
    ];

    let tutorialIndex = 0;
    let tutorialActive = false;

    function openEditorTab(tabName, { reveal = true } = {}) {
        // accetta sia i 4 tab nuovi sia i nomi storici delle sezioni
        const EditorTabs = window.BratEditorTabs;
        const group = EditorTabs.groupOf(tabName);
        const visible = EditorTabs.sectionsOf(group);
        let activeTab = null;
        let target = null;

        if (reveal && panel?.classList.contains('hidden')) {
            panel.classList.remove('hidden');
            syncPanelState();
        }

        tabs.forEach((tab) => {
            const isActive = tab.dataset.openTab === group;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
            tab.setAttribute('tabindex', isActive ? '0' : '-1');
            if (isActive) activeTab = tab;
        });

        sections.forEach((section) => {
            const isActive = visible.includes(section.dataset.editorTab);
            section.classList.toggle('active', isActive);
            section.toggleAttribute('hidden', !isActive);
            section.setAttribute('aria-hidden', String(!isActive));
            if (isActive && section.dataset.editorTab === tabName) target = section;
        });

        if (activeTab?.id) {
            sections.forEach((section) => {
                if (visible.includes(section.dataset.editorTab)) section.setAttribute('aria-labelledby', activeTab.id);
            });
        }
        // nome storico non primo del gruppo: porta in vista la sua sezione
        if (target && target.dataset.editorTab !== visible[0]) {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
        } else if (reveal) {
            const scroller = document.getElementById('panel');
            if (scroller) scroller.scrollTop = 0;
        }

        try {
            localStorage.setItem('bratAnimator.activeSidebarTab', group);
        } catch (_) {}
        window.dispatchEvent(new CustomEvent('brat:editor-tab', { detail: { group, section: tabName, reveal } }));
    }
    window.BratEditorNav = Object.freeze({ openTab: openEditorTab });

    function clearTutorialFocus() {
        document.querySelectorAll('.tutorial-focus').forEach((node) => {
            node.classList.remove('tutorial-focus');
            node.removeAttribute('data-tutorial-active');
        });
    }

    function getTutorialTarget(selector) {
        if (!selector) return null;
        return document.querySelector(selector);
    }

    function setTutorialSeen() {
        try {
            localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
        } catch (_) {}
    }

    function hasSeenTutorial() {
        try {
            return localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';
        } catch (_) {
            return true;
        }
    }

    function setPermissionNoticeDismissed() {
        try {
            sessionStorage.setItem(PERMISSION_NOTICE_SESSION_KEY, 'true');
        } catch (_) {}
    }

    function hasDismissedPermissionNotice() {
        try {
            return sessionStorage.getItem(PERMISSION_NOTICE_SESSION_KEY) === 'true';
        } catch (_) {
            return false;
        }
    }

    function shouldAutoStartTutorial() {
        return !hasSeenTutorial() && !window.location.hash.startsWith('#project=');
    }

    function scheduleTutorial(delay = 900) {
        if (shouldAutoStartTutorial()) {
            window.setTimeout(() => startTutorial(0), delay);
        }
    }

    function closePermissionNotice() {
        permissionNotice?.classList.add('hidden');
        document.body.classList.remove('permission-notice-open');
        setPermissionNoticeDismissed();
        scheduleTutorial(420);
    }

    function showPermissionNotice() {
        if (!permissionNotice || hasDismissedPermissionNotice()) return false;

        permissionNotice.classList.remove('hidden');
        document.body.classList.add('permission-notice-open');
        window.setTimeout(() => permissionNoticeAckBtn?.focus({ preventScroll: true }), 40);
        return true;
    }

    function trapPermissionNoticeFocus(event) {
        if (!permissionNotice || permissionNotice.classList.contains('hidden') || event.key !== 'Tab') return;

        const focusable = Array.from(permissionNotice.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'));
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function closeTutorial(markSeen = true) {
        tutorialActive = false;
        tutorialOverlay?.classList.add('hidden');
        document.body.classList.remove('tutorial-open');
        clearTutorialFocus();
        if (markSeen) setTutorialSeen();
        tutorialBtn?.focus();
    }

    function renderTutorialStep() {
        if (!tutorialOverlay || !tutorialTitle || !tutorialBody) return;

        const step = tutorialSteps[tutorialIndex];
        if (!step) return;

        if (step.studioView) {
            if (window.BratStudio?.getView() !== step.studioView) window.BratStudio?.show(step.studioView);
        } else {
            if (window.BratStudio?.getView() !== 'editor') window.BratStudio?.show('editor');
            if (panel.classList.contains('hidden')) {
                panel.classList.remove('hidden');
                syncPanelState();
            }
            if (step.tab) openEditorTab(step.tab);
        }

        tutorialProgress.textContent = `${tutorialIndex + 1} / ${tutorialSteps.length}`;
        if (tutorialBar) {
            tutorialBar.max = tutorialSteps.length;
            tutorialBar.value = tutorialIndex + 1;
        }
        if (tutorialStepNav) {
            tutorialStepNav.replaceChildren();
            tutorialSteps.forEach((item, index) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'tutorial-step-dot';
                button.textContent = String(index + 1);
                button.title = item.title;
                button.setAttribute('aria-label', `Go to step ${index + 1}: ${item.title}`);
                button.setAttribute('aria-current', String(index === tutorialIndex));
                button.onclick = () => {
                    tutorialIndex = index;
                    renderTutorialStep();
                };
                tutorialStepNav.append(button);
            });
        }
        tutorialOverlay.dataset.placement = step.placement || 'top';
        tutorialTitle.textContent = step.title;
        tutorialBody.textContent = step.body;

        if (step.tip) {
            tutorialTip.hidden = false;
            tutorialTip.textContent = step.tip;
        } else {
            tutorialTip.hidden = true;
            tutorialTip.textContent = '';
        }

        tutorialBackBtn.disabled = tutorialIndex === 0;
        tutorialNextBtn.textContent = tutorialIndex === tutorialSteps.length - 1 ? 'Finish tour' : 'Next step';

        if (step.actionLabel && typeof step.action === 'function') {
            tutorialActionBtn.classList.remove('hidden');
            tutorialActionBtn.textContent = step.actionLabel;
            tutorialActionBtn.onclick = () => {
                step.action();
                renderTutorialStep();
            };
        } else {
            tutorialActionBtn.classList.add('hidden');
            tutorialActionBtn.onclick = null;
        }

        clearTutorialFocus();

        window.setTimeout(() => {
            if (!tutorialActive || tutorialSteps[tutorialIndex] !== step) return;
            const target = getTutorialTarget(step.target);
            if (!target) return;
            const bounds = target.getBoundingClientRect();
            tutorialOverlay.dataset.side = bounds.left + bounds.width / 2 > window.innerWidth * 0.56 ? 'left' : 'right';
            target.classList.add('tutorial-focus');
            target.setAttribute('data-tutorial-active', 'true');
            target.scrollIntoView({
                block: 'nearest',
                inline: 'center',
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
            });
        }, 80);
    }

    function startTutorial(startIndex = 0) {
        if (window.BratStudio?.getView() !== 'editor') window.BratStudio?.show('editor');
        tutorialActive = true;
        tutorialIndex = clamp(startIndex, 0, tutorialSteps.length - 1);
        tutorialOverlay?.classList.remove('hidden');
        document.body.classList.add('tutorial-open');
        renderTutorialStep();
        tutorialNextBtn?.focus();
    }

    function goToNextTutorialStep() {
        if (tutorialIndex >= tutorialSteps.length - 1) {
            closeTutorial(true);
            return;
        }

        tutorialIndex += 1;
        renderTutorialStep();
    }

    function goToPreviousTutorialStep() {
        if (tutorialIndex <= 0) return;
        tutorialIndex -= 1;
        renderTutorialStep();
    }

    function getSidebarDimensionsLabel() {
        const dims = getExportDimensions();
        return `${dims.width}×${dims.height}`;
    }

    function updateSidebarStatus() {
        const duration = getTimelineDuration();
        const lineCount = state.timeline.length || parseLRC(
            lyricsInput.value,
            startFromZeroCheckbox.checked,
            getActiveAudioAnalysis()
        ).length;
        const dimsLabel = getSidebarDimensionsLabel();

        if (statusDuration) statusDuration.textContent = `${duration.toFixed(2)}s`;
        if (statusFormat) statusFormat.textContent = dimsLabel;
        if (statusFps) statusFps.textContent = `${exportFpsSelect?.value || 30}`;
        if (statusLines) statusLines.textContent = String(lineCount);
        if (canvasFormatSummary) canvasFormatSummary.textContent = dimsLabel;
        if (canvasSafeSummary) canvasSafeSummary.textContent = safeZonesCheckbox?.checked ? 'on' : 'off';
    }

    function flashAutosaveBadge(label = 'autosaved') {
        if (!autosaveBadge) return;
        autosaveBadge.textContent = label;
        autosaveBadge.classList.add('flash');
        window.setTimeout(() => autosaveBadge.classList.remove('flash'), 420);
    }

    const originalUpdateMeta = updateMeta;
    updateMeta = function patchedUpdateMeta() {
        originalUpdateMeta();
        updateSidebarStatus();
    };

    const originalApplyFormatPreset = applyFormatPreset;
    applyFormatPreset = function patchedApplyFormatPreset() {
        originalApplyFormatPreset();
        updateSidebarStatus();
    };

    const originalReadStyleControls = readStyleControls;
    readStyleControls = function patchedReadStyleControls() {
        originalReadStyleControls();
        updateSidebarStatus();
    };

    const originalSaveProjectSettings = saveProjectSettings;
    saveProjectSettings = function patchedSaveProjectSettings() {
        originalSaveProjectSettings();
        updateSidebarStatus();
        // A queued write is not yet persisted. Success is reported by IndexedDB.
        flashAutosaveBadge(workspaceStore ? 'unsaved changes' : 'saved in browser fallback');
    };

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => openEditorTab(tab.dataset.openTab));
    });

    function openTextSettings() {
        panel.classList.remove('hidden');
        syncPanelState();
        openEditorTab('design');
        document.getElementById('textSettings')?.scrollIntoView({ block: 'start', behavior: 'instant' });
        fontScaleInput?.focus({ preventScroll: true });
    }

    document.querySelectorAll('[data-open-text-settings]').forEach((button) => {
        button.addEventListener('click', openTextSettings);
    });
    commandDefinitions.push({ name: 'text settings', run: openTextSettings });

    tutorialBtn?.addEventListener('click', () => startTutorial(0));
    tutorialWindowClose?.addEventListener('click', () => closeTutorial(true));
    window.BratGuidedTour = Object.freeze({
        start: (index = 0) => startTutorial(index),
        close: () => closeTutorial(true),
        get state() { return { active: tutorialActive, step: tutorialIndex, total: tutorialSteps.length }; }
    });
    tutorialSkipBtn?.addEventListener('click', () => closeTutorial(true));
    tutorialBackBtn?.addEventListener('click', goToPreviousTutorialStep);
    tutorialNextBtn?.addEventListener('click', goToNextTutorialStep);
    permissionNoticeAckBtn?.addEventListener('click', closePermissionNotice);
    document.getElementById('permissionNoticeClose')?.addEventListener('click', closePermissionNotice);
    permissionNoticeRequestLink?.addEventListener('click', closePermissionNotice);

    document.addEventListener('keydown', (event) => {
        if (permissionNotice && !permissionNotice.classList.contains('hidden')) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closePermissionNotice();
                return;
            }

            trapPermissionNoticeFocus(event);
            return;
        }

        if (!tutorialActive) return;
        if (event.key === 'Escape') closeTutorial(true);
        if (event.key === 'ArrowRight' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) {
            goToNextTutorialStep();
        }
        if (event.key === 'ArrowLeft' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) {
            goToPreviousTutorialStep();
        }
    });

    sidebarExportProjectBtn?.addEventListener('click', () => exportProjectBtn?.click());
    sidebarClearSavedBtn?.addEventListener('click', () => clearSavedBtn?.click());

    quickPresetButtons.forEach((button) => {
        button.addEventListener('click', () => {
            if (!formatPresetSelect) return;
            formatPresetSelect.value = button.dataset.presetQuick || 'square';
            // Dispatch the same public control event used by the format menu.
            // This refreshes preview dimensions, stage label, export estimate
            // and autosave together without maintaining a second UI path.
            formatPresetSelect.dispatchEvent(new Event('change', { bubbles: true }));
            updateSidebarStatus();
        });
    });

    canvasFullscreenBtn?.addEventListener('click', () => fullscreenBtn?.click());
    canvasSafeToggleBtn?.addEventListener('click', () => {
        if (!safeZonesCheckbox) return;
        safeZonesCheckbox.checked = !safeZonesCheckbox.checked;
        readStyleControls();
        renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        saveProjectSettings();
        updateSidebarStatus();
    });

    [exportSizeSelect, exportFpsSelect, formatPresetSelect, lyricsInput, safeZonesCheckbox].forEach((control) => {
        control?.addEventListener('change', updateSidebarStatus);
        control?.addEventListener('input', updateSidebarStatus);
    });

    let restoredTab = 'lyrics';
    try {
        restoredTab = localStorage.getItem('bratAnimator.activeSidebarTab') || restoredTab;
    } catch (_) {}

    openEditorTab(restoredTab, { reveal: false });
    updateSidebarStatus();

    if (window.BratStudioShellEnabled) {
        // Keep the first dashboard visit unobstructed. Show the existing usage
        // notice when the user enters the editor, never silently dismiss it.
        let editorEntered = false;
        window.BratEnterEditor = () => {
            if (editorEntered) return;
            editorEntered = true;
            if (!showPermissionNotice()) scheduleTutorial();
        };
    } else if (!showPermissionNotice()) {
        scheduleTutorial();
    }
})();

/* --- Version 4 editor controls --- */
(function setupV4Studio() {
    const commandPaletteBtn = document.getElementById('commandPaletteBtn');
    const autoContrastBtn = document.getElementById('autoContrastBtn');
    const contrastRatio = document.getElementById('contrastRatio');
    const contrastStatus = document.getElementById('contrastStatus');
    const stageFormatLabel = document.getElementById('stageFormatLabel');
    const stageZoomOutBtn = document.getElementById('stageZoomOutBtn');
    const stageZoomInBtn = document.getElementById('stageZoomInBtn');
    const stageZoomValue = document.getElementById('stageZoomValue');
    const stageFitBtn = document.getElementById('stageFitBtn');
    const stageFullscreenBtn = document.getElementById('stageFullscreenBtn');
    const stageRestartBtn = document.getElementById('stageRestartBtn');
    const stagePlayBtn = document.getElementById('stagePlayBtn');
    const stageCurrentTime = document.getElementById('stageCurrentTime');
    const stageDuration = document.getElementById('stageDuration');
    const stageSeekInput = document.getElementById('stageSeekInput');

    function formatStudioClock(seconds) {
        const total = Math.max(0, Number(seconds) || 0);
        const minutes = Math.floor(total / 60);
        const secs = Math.floor(total % 60);
        return `${minutes}:${String(secs).padStart(2, '0')}`;
    }

    function hexToRgb(hex) {
        const normalized = String(hex || '').replace('#', '').trim();
        if (!/^[0-9a-f]{6}$/i.test(normalized)) return { r: 0, g: 0, b: 0 };
        return {
            r: parseInt(normalized.slice(0, 2), 16),
            g: parseInt(normalized.slice(2, 4), 16),
            b: parseInt(normalized.slice(4, 6), 16)
        };
    }

    function relativeLuminance(hex) {
        const { r, g, b } = hexToRgb(hex);
        const channels = [r, g, b].map((value) => {
            const channel = value / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    }

    function getContrastRatio(foreground, background) {
        const first = relativeLuminance(foreground);
        const second = relativeLuminance(background);
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    }

    function getConfiguredBackgroundColors() {
        const colors = [bgColorInput?.value || '#8ACE00'];
        if ((backgroundFillTypeSelect?.value || 'solid') !== 'solid' && gradientColorInput?.value) {
            colors.push(gradientColorInput.value);
        }
        return colors;
    }

    function getMinimumContrast(foreground) {
        return Math.min(...getConfiguredBackgroundColors().map(background => getContrastRatio(foreground, background)));
    }

    function updateContrastBadge() {
        if (!contrastRatio || !contrastStatus) return;
        const ratio = getMinimumContrast(textColorInput?.value || '#000000');
        const passesAA = ratio >= 4.5;
        contrastRatio.textContent = `${getConfiguredBackgroundColors().length > 1 ? 'minimum ' : ''}contrast ${ratio.toFixed(2)}:1`;
        contrastStatus.textContent = passesAA
            ? 'AA ready for standard text.'
            : 'Low contrast: use auto contrast before export.';
        contrastRatio.classList.toggle('is-pass', passesAA);
        contrastRatio.classList.toggle('is-fail', !passesAA);
    }

    function applyAutomaticContrast() {
        if (!bgColorInput || !textColorInput) return;
        const darkText = '#171915';
        const lightText = '#f7f7f2';
        textColorInput.value = getMinimumContrast(darkText) >= getMinimumContrast(lightText)
            ? darkText
            : lightText;
        if (themePresetSelect) themePresetSelect.value = 'custom';
        state.theme = 'custom';
        syncThemeButtons();
        readStyleControls();
        renderPreviewAt(state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec);
        saveProjectSettings();
        updateContrastBadge();
    }

    function updateStageFormatLabel() {
        const dims = getExportDimensions();
        if (stageFormatLabel) stageFormatLabel.textContent = `${dims.width} × ${dims.height}`;
    }

    function updateZoomLabel() {
        if (!previewZoomInput || !stageZoomValue) return;
        stageZoomValue.textContent = `${previewZoomInput.value}%`;
    }

    function setPreviewZoom(nextValue) {
        if (!previewZoomInput) return;
        previewZoomInput.value = String(clamp(Number(nextValue) || 100, 50, 140));
        applyPreviewZoom();
        updateZoomLabel();
    }

    function ensureTimeline() {
        if (state.timeline.length || BratComposer.hasVisualClipsNormalized(state.multitrack)) return true;
        if (!lyricsInput?.value.trim()) return false;
        rebuildTimelineFromCurrentInputs();
        return state.timeline.length > 0;
    }

    function updateStageTransport(timeSec = state.isPlaying ? getElapsedSeconds() : state.pausedElapsedSec) {
        if (!stageSeekInput) return;
        const duration = getPlaybackDuration();
        const safeTime = clamp(Number(timeSec) || 0, 0, duration || 0);
        const progress = duration > 0 ? safeTime / duration : 0;
        stageSeekInput.value = String(Math.round(progress * 1000));
        stageSeekInput.style.setProperty('--range-progress', `${progress * 100}%`);
        if (stageCurrentTime) stageCurrentTime.textContent = formatStudioClock(safeTime);
        if (stageDuration) stageDuration.textContent = formatStudioClock(duration);
        if (stagePlayBtn) {
            stagePlayBtn.textContent = state.isPlaying ? 'pause' : 'play';
            stagePlayBtn.setAttribute('aria-pressed', String(state.isPlaying));
            stagePlayBtn.setAttribute('aria-label', `${state.isPlaying ? 'pause' : 'play'} preview`);
        }
    }

    const renderPreviewBeforeStudio = renderPreviewAt;
    renderPreviewAt = function renderPreviewWithStudio(timeSec = 0) {
        renderPreviewBeforeStudio(timeSec);
        updateStageTransport(timeSec);
    };

    const syncPlaybackBeforeStudio = syncPlaybackButtonLabel;
    syncPlaybackButtonLabel = function syncPlaybackWithStudio() {
        syncPlaybackBeforeStudio();
        updateStageTransport();
    };

    const updateMetaBeforeStudio = updateMeta;
    updateMeta = function updateMetaWithStudio() {
        updateMetaBeforeStudio();
        updateStageFormatLabel();
        updateStageTransport();
    };

    commandPaletteBtn?.addEventListener('click', openCommandPalette);
    autoContrastBtn?.addEventListener('click', applyAutomaticContrast);
    const markPaletteCustom = () => {
        state.theme = 'custom';
        syncThemeButtons();
    };
    bgColorInput?.addEventListener('input', markPaletteCustom, { capture: true });
    textColorInput?.addEventListener('input', markPaletteCustom, { capture: true });
    bgColorInput?.addEventListener('input', updateContrastBadge);
    textColorInput?.addEventListener('input', updateContrastBadge);
    backgroundFillTypeSelect?.addEventListener('change', updateContrastBadge);
    gradientColorInput?.addEventListener('input', updateContrastBadge);
    stageZoomOutBtn?.addEventListener('click', () => setPreviewZoom(Number(previewZoomInput?.value) - 10));
    stageZoomInBtn?.addEventListener('click', () => setPreviewZoom(Number(previewZoomInput?.value) + 10));
    stageFitBtn?.addEventListener('click', () => setPreviewZoom(100));
    stageFullscreenBtn?.addEventListener('click', () => fullscreenBtn?.click());
    stageRestartBtn?.addEventListener('click', () => restartBtn?.click());
    stagePlayBtn?.addEventListener('click', () => {
        if (!ensureTimeline()) {
            window.BratEditorNav?.openTab("timing");
            lyricsInput?.focus();
            return;
        }
        playPauseBtn?.click();
    });
    stageSeekInput?.addEventListener('input', () => {
        if (!ensureTimeline()) return;
        const duration = getPlaybackDuration();
        seekTo((Number(stageSeekInput.value) / 1000) * duration);
    });
    previewZoomInput?.addEventListener('input', updateZoomLabel);

    [lyricsInput, startFromZeroCheckbox, useAudioTimingCheckbox, formatPresetSelect, exportSizeSelect, exportFpsSelect].forEach((control) => {
        control?.addEventListener('input', updateStageFormatLabel);
        control?.addEventListener('change', updateStageFormatLabel);
    });

    document.querySelectorAll('.editor-tab').forEach((tab, tabIndex, tabs) => {
        tab.addEventListener('keydown', (event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            let nextIndex = tabIndex;
            if (event.key === 'ArrowLeft') nextIndex = (tabIndex - 1 + tabs.length) % tabs.length;
            if (event.key === 'ArrowRight') nextIndex = (tabIndex + 1) % tabs.length;
            if (event.key === 'Home') nextIndex = 0;
            if (event.key === 'End') nextIndex = tabs.length - 1;
            tabs[nextIndex]?.focus();
            tabs[nextIndex]?.click();
        });
    });

    commandDefinitions.push(
        { name: 'auto contrast', run: applyAutomaticContrast },
        { name: 'fit preview', run: () => setPreviewZoom(100) }
    );

    updateContrastBadge();
    updateZoomLabel();
    updateStageFormatLabel();
    updateStageTransport();
})();
