/* What a type of video shows, and plays, before there is a song: a short verse
 * and four original tunes (slow, pop, rap, rock) made here with arithmetic, so
 * there is nothing to download and nobody's rights to clear.
 *
 * demo(type, language, ownText) -> { tune, timeline, length, still }
 * render(tune) -> Promise of { rate, left, right }, a perfect loop
 * createPlayer({ environment }) plays it, with a clock the picture follows.
 */
(function (root, factory) {
    "use strict";
    const load = (name, file) => root[name] || (typeof require === "function" ? require(file) : null);
    const api = factory(root, load("BratCore", "./core.js"), load("BratTiming", "./timing.js"));
    if (typeof module === "object" && module.exports) module.exports = api;
    root.BratDemoSong = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root, Core, Timing) {
    "use strict";
    const RATE = 44100, BEATS = 32, LINE = 8;           // eight bars: four lines of two bars each

    // ---- which tune goes with which type ----------------------------------
    const BY_TYPE = Object.freeze({
        cinematic: "slow", campfire: "slow", beach: "slow", pond: "slow", pen: "slow", glass: "slow", vinyl: "slow", gulf: "slow", editorial: "slow", silk: "slow", jazz: "slow",
        brat: "pop", drive: "pop", poster: "pop", gravity: "pop", chrome: "pop", karaoke: "pop", groovy: "pop", words: "pop", dots: "pop", tunnel: "pop", windows: "pop", particles: "pop",
        stretch: "rap", collage: "rap", echo: "rap", city: "rap", ferro: "rap", cutout: "rock", cellar: "rock", elastic: "rock"
    });
    const tuneOf = type => BY_TYPE[type] || "pop";

    // ---- the words ---------------------------------------------------------
    const VERSES = Object.freeze({
        en: ["tonight I'm staying here with you", "the lights are coming on so slow", "we keep on dancing till the morning", "the city watches from afar"],
        it: ["stanotte resto qui con te", "le luci si accendono piano", "balliamo ancora fino a domani", "la città ci guarda da lontano"],
        ru: ["сегодня я останусь здесь", "огни зажгутся не спеша", "танцуем снова до утра", "и город смотрит свысока"],
        zh: ["今晚 我 留在 这里 陪你", "灯光 慢慢 亮起", "我们 跳舞 直到 天亮", "城市 在 远处 望着 我们"]
    });
    const tongue = language => { const code = String(language || "en").slice(0, 2).toLowerCase(); return VERSES[code] ? code : "en"; };
    // Lines written by the user but not timed yet: the preview tries them on at once.
    function ownLines(text) {
        return String(text || "").split("\n").map(line => line.trim()).filter(line => line && !/^\[[a-z]+:[^\]]*\]$/i.test(line)).slice(0, 8);
    }
    const stamp = seconds => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${(seconds % 60).toFixed(3).padStart(6, "0")}`;
    /* Words sit on the eighth notes of their two bars; more than twelve share them out evenly. */
    function placeWords(count) {
        const step = 6 / Math.max(1, count);
        return Array.from({ length: count }, (_, index) => step < 0.5 ? index * step : Math.round(index * step * 2) / 2);
    }
    function verse(lines, beat) {
        const text = lines.map((line, index) => {
            const words = line.split(/\s+/), places = placeWords(words.length), at = place => stamp((index * LINE + place) * beat);
            return `[${at(0)}] ` + words.map((word, i) => `<${at(places[i])}> ${word}`).join(" ") + ` <${at(Math.min(LINE - 0.5, places[words.length - 1] + 1.5))}>`;
        }).join("\n");
        const total = Math.ceil(lines.length / 4) * BEATS * beat;
        // Each line stays until the next one: no empty frames between two lines.
        return Timing.buildTimeline(Core.parseLRC(text, false, []), null, { speed: 1 }).map((line, index, all) => {
            const end = all[index + 1]?.displayStart ?? total, blocks = line.blocks || [];
            return Object.freeze({ ...line, displayEnd: end, blocks: blocks.map((block, i) => i === blocks.length - 1 ? { ...block, displayEnd: end } : block) });
        });
    }
    const demos = new Map();
    function demo(type, language, ownText = "") {
        const tune = tuneOf(type), own = ownLines(ownText), code = tongue(language), key = `${tune}|${own.length ? own.join("\n") : code}`;
        if (!demos.has(key)) {
            if (demos.size > 40) demos.clear();          // one entry for every change while writing
            const beat = 60 / TUNES[tune].bpm, lines = own.length ? own : VERSES[code];
            if (demos.size > 24) demos.clear();
            demos.set(key, Object.freeze({ tune, own: own.length > 0, timeline: Object.freeze(verse(lines, beat)), length: Math.ceil(lines.length / 4) * BEATS * beat, still: (LINE - 1) * beat }));
        }
        return demos.get(key);
    }

    // ---- instruments: each returns the sample at step i of a note ---------
    const TAU = Math.PI * 2, hz = midi => 440 * 2 ** ((midi - 69) / 12);
    function dice(seed) { let value = seed % 2147483647 || 1; return () => (value = value * 16807 % 2147483647) / 2147483647; }
    function lowpass(cut) { const a = 1 - Math.exp(-TAU * cut / RATE); let y = 0, z = 0; return x => { y += a * (x - y); z += a * (y - z); return z; }; }
    function highpass(cut) { const low = lowpass(cut); return x => x - low(x); }
    const fadeOut = (i, count, over = 900) => i > count - over ? (count - i) / over : 1;
    const saw = phase => 2 * (phase - Math.floor(phase)) - 1;

    const PLAY = {
        // A plucked string (Karplus-Strong), tuned between samples.
        guitar(note, count, random) {
            const period = RATE / hz(note.midi) - 0.5, size = Math.floor(period), slip = period - size, all = (1 - slip) / (1 + slip);
            const line = new Float32Array(size), soften = lowpass(1400 + 3600 * note.vel), raw = Float32Array.from(line, () => soften(random() * 2 - 1));
            for (let i = 0; i < size; i++) line[i] = raw[i] - 0.8 * raw[(i + Math.round(size * 0.82)) % size];
            const keep = 0.5 ** (1 / (hz(note.midi) * (note.midi > 60 ? 0.55 : 0.9)));
            let at = 0, before = 0, inA = 0, outA = 0;
            return i => {
                const value = line[at], mean = keep * 0.5 * (value + before);
                before = value; outA = all * (mean - outA) + inA; inA = mean; line[at] = outA; at = (at + 1) % size;
                return 2.6 * value * fadeOut(i, count);
            };
        },
        // Electric piano: one sine bending another, plus the little bell of the tine.
        piano(note, count) {
            const w = TAU * hz(note.midi) / RATE, tine = hz(note.midi) * 14 < 9000 ? 14 : 7;
            return i => { const t = i / RATE; return (Math.sin(w * i + (0.25 + 1.5 * note.vel * Math.exp(-4 * t)) * Math.sin(w * i)) * Math.exp(-0.9 * t) + 0.07 * Math.sin(w * tine * i) * Math.exp(-14 * t)) * Math.min(1, i / 160) * fadeOut(i, count, 4000); };
        },
        flute(note, count, random) {
            const w = TAU * hz(note.midi) / RATE, air = lowpass(3200); let phase = 0;
            return i => {
                const t = i / RATE, shape = Math.min(1, t / 0.07) * fadeOut(i, count, 3500), sway = 0.006 * Math.sin(TAU * 5.1 * t) * Math.min(1, Math.max(0, t - 0.18) * 5);
                phase += w * (1 + sway);
                return shape * (Math.sin(phase) + 0.22 * Math.sin(2 * phase) + 0.07 * Math.sin(3 * phase) + 0.16 * air(random() * 2 - 1));
            };
        },
        pad(note, count) {
            const f = hz(note.midi) / RATE, soft = lowpass(note.cut || 1100), rise = RATE * 0.25;
            return i => soft((saw(f * 0.9965 * i) + saw(f * 1.0035 * i + 0.3) + saw(f * i + 0.6)) / 3) * Math.min(1, i / rise) * fadeOut(i, count, RATE * 0.25);
        },
        stab(note, count) {
            const f = hz(note.midi) / RATE; let y = 0, z = 0;
            return i => { const t = i / RATE, a = 1 - Math.exp(-TAU * (500 + 5200 * note.vel * Math.exp(-14 * t)) / RATE), x = (saw(f * 0.996 * i) + saw(f * 1.004 * i + 0.4)) / 2; y += a * (x - y); z += a * (y - z); return z * Math.exp(-5.5 * t) * Math.min(1, i / 60) * fadeOut(i, count); };
        },
        bell(note, count) {
            const w = TAU * hz(note.midi) / RATE, ratio = note.ratio || 2;
            return i => { const t = i / RATE; return (Math.sin(w * i + 1.6 * Math.exp(-7 * t) * Math.sin(w * ratio * i)) + 0.3 * Math.sin(2 * w * i) * Math.exp(-6 * t)) * Math.exp(-3.1 * t) * Math.min(1, i / 70) * fadeOut(i, count, 2500); };
        },
        bass(note, count) {
            const w = TAU * hz(note.midi) / RATE, round = lowpass(note.cut || 700);
            return i => { const t = i / RATE; return (0.75 * Math.sin(w * i) + 0.5 * round(saw(w * i / TAU))) * Math.exp(-(note.fall || 1.6) * t) * Math.min(1, i / 120) * fadeOut(i, count, 1200); };
        },
        sub(note, count) {
            const w = TAU * hz(note.midi) / RATE; let phase = 0;
            return i => { const t = i / RATE; phase += w * (1 + 1.6 * Math.exp(-42 * t)); return Math.tanh(2.1 * Math.sin(phase)) * Math.exp(-1.5 * t) * Math.min(1, i / 40) * fadeOut(i, count, 2500); };
        },
        // Two takes of the same riff, one in each ear, through an overdriven amp.
        power(note, count) {
            const w = [0, 7, 12].map(step => hz(note.midi + step) * (note.tune || 1) / RATE), cabinet = lowpass(3600), low = highpass(95), fall = note.mute ? 13 : 1.1;
            return i => { const t = i / RATE; return cabinet(low(Math.tanh(5.5 * (saw(w[0] * i) + saw(w[1] * i + 0.21) + 0.7 * saw(w[2] * i + 0.47)) / 2.7))) * Math.exp(-fall * t) * Math.min(1, i / 50) * fadeOut(i, count, 500); };
        },
        solo(note, count) {
            const f = hz(note.midi) / RATE, cabinet = lowpass(3000); let phase = 0;
            return i => { const t = i / RATE; phase += f * (1 + 0.008 * Math.sin(TAU * 5.8 * t) * Math.min(1, Math.max(0, t - 0.15) * 6)); return cabinet(Math.tanh(3.2 * (saw(phase) + 0.5 * saw(phase * 1.003 + 0.2)))) * Math.min(1, i / 150) * fadeOut(i, count, 1800); };
        },
        kick(note, count, random) {
            const deep = note.deep || 47; let phase = 0;
            return i => { const t = i / RATE; phase += TAU * (deep + 125 * Math.exp(-34 * t)) / RATE; return (Math.sin(phase) * Math.exp(-(note.fall || 7) * t) + 0.25 * (random() * 2 - 1) * Math.exp(-420 * t)) * fadeOut(i, count); };
        },
        snare(note, count, random) {
            const cut = highpass(1300);
            return i => { const t = i / RATE; return (0.5 * Math.sin(TAU * 188 * t) * Math.exp(-24 * t) + 0.75 * cut(random() * 2 - 1) * Math.exp(-(note.fall || 15) * t)) * fadeOut(i, count); };
        },
        clap(note, count, random) {
            const cut = highpass(1000), soft = lowpass(7000);
            return i => { const t = i / RATE, hands = t < 0.03 ? Math.exp(-170 * (t % 0.0105)) : Math.exp(-17 * (t - 0.03)); return 1.1 * soft(cut(random() * 2 - 1)) * hands * fadeOut(i, count); };
        },
        hat(note, count, random) { const cut = highpass(6800); return i => cut(random() * 2 - 1) * Math.exp(-(note.fall || 60) * i / RATE) * fadeOut(i, count, 200); },
        shaker(note, count, random) { const cut = highpass(5200); return i => { const t = i / RATE; return cut(random() * 2 - 1) * Math.min(1, t / 0.022) * Math.exp(-34 * t) * fadeOut(i, count, 200); }; },
        rim(note, count) { return i => { const t = i / RATE; return (Math.sin(TAU * 1720 * t) + 0.6 * Math.sin(TAU * 820 * t)) * Math.exp(-75 * t) * fadeOut(i, count, 200); }; },
        crash(note, count, random) { const cut = highpass(3800); return i => cut(random() * 2 - 1) * Math.exp(-2.6 * i / RATE) * fadeOut(i, count, 4000); }
    };

    // ---- the four tunes ----------------------------------------------------
    const sing = (lines, instrument, gain, send, more) => add => lines.forEach((line, index) => line.forEach(([at, midi, length]) => add(instrument, index * LINE + at, length, { midi, gain, send, ...more })));
    const everyBar = play => add => { for (let bar = 0; bar < BEATS / 4; bar++) play(add, bar, bar * 4); };
    const TUNES = Object.freeze({
        // Fingerpicked guitar, a soft piano and a whistle: late evening, no hurry.
        slow: { bpm: 88, wet: 0.5, parts: [everyBar((add, bar, at) => {
            const chord = [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [50, 57, 60, 65, 69], [43, 50, 53, 59, 62], [40, 52, 55, 59, 62], [45, 52, 55, 60, 64], [41, 53, 57, 60, 64], [43, 53, 57, 60, 62]][bar];
            [0, 2, 3, 4, 1, 3, 4, 2].forEach((string, step) => add("guitar", at + step / 2, string < 2 ? 2.6 : 1.9, { midi: chord[string], gain: string < 2 ? 0.26 : 0.24, vel: step % 4 ? 0.5 : 0.85, pan: -0.28 + string * 0.07, send: 0.3, loose: 0.007 }));
            chord.slice(1).forEach((midi, index) => add("piano", at, 3.9, { midi: midi + (midi < 55 ? 12 : 0), gain: 0.085, vel: 0.35, pan: 0.45 - index * 0.12, send: 0.5 }));
            add("bass", at, 2.3, { midi: chord[0] - (chord[0] > 45 ? 12 : 0), gain: 0.3, cut: 380, fall: 0.8 }); add("bass", at + 2.5, 1.4, { midi: chord[0] - (chord[0] > 45 ? 12 : 0), gain: 0.22, cut: 380, fall: 1 });
            add("kick", at, 0.6, { gain: 0.3, fall: 11 }); add("kick", at + 2.5, 0.6, { gain: 0.22, fall: 11 });
            add("rim", at + 1, 0.3, { gain: 0.07, pan: 0.2, send: 0.5 }); add("rim", at + 3, 0.3, { gain: 0.09, pan: 0.2, send: 0.5 });
            for (let step = 0; step < 8; step++) add("shaker", at + step / 2, 0.4, { gain: step % 2 ? 0.075 : 0.045, pan: -0.4, loose: 0.006 });
        }), sing([[[0, 76, 1], [1, 79, 1.4], [2.5, 77, 0.95], [3.5, 76, 1.4], [5, 72, 1.4], [6.5, 74, 1.2]], [[0, 74, 1], [1, 77, 1.4], [2.5, 76, 0.95], [3.5, 74, 1.4], [5, 71, 1.4], [6.5, 67, 1.2]],
            [[0, 79, 1], [1, 83, 1.4], [2.5, 81, 0.95], [3.5, 79, 1.4], [5, 76, 2.6]], [[0, 81, 1], [1, 79, 1.4], [2.5, 77, 0.95], [3.5, 76, 1.4], [5, 74, 2.6]]], "flute", 0.115, 0.75, { pan: 0.12 })] },
        // Four on the floor, bright chords, a chorus in eight bars.
        pop: { bpm: 120, wet: 0.34, duck: true, parts: [everyBar((add, bar, at) => {
            const step = bar % 4, chord = [[57, 60, 64, 69], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67]][step], low = [33, 29, 36, 31][step];
            for (const hit of [0, 0.75, 1.5, 2, 2.75, 3.5]) chord.forEach((midi, index) => add("stab", at + hit, 0.7, { midi, gain: 0.2, vel: hit ? 0.6 : 0.9, pan: -0.45 + index * 0.3, send: 0.35, duck: true }));
            chord.forEach((midi, index) => add("pad", at, 4.1, { midi: midi + 12, gain: 0.07, cut: 1700, pan: index % 2 ? 0.6 : -0.6, send: 0.5, duck: true }));
            for (let beat = 0; beat < 4; beat++) {
                add("kick", at + beat, 0.8, { gain: 0.62, fall: 8 }); add("bass", at + beat + 0.5, 0.45, { midi: low + (beat === 3 ? 12 : 0), gain: 0.42, cut: 900, fall: 3 });
                add("hat", at + beat + 0.5, 0.4, { gain: 0.15, fall: 20, pan: 0.15 }); add("hat", at + beat + 0.25, 0.1, { gain: 0.06, pan: -0.25 }); add("hat", at + beat + 0.75, 0.1, { gain: 0.07, pan: 0.25 });
            }
            add("clap", at + 1, 0.6, { gain: 0.46, send: 0.35 }); add("clap", at + 3, 0.6, { gain: 0.46, send: 0.35 });
            if (bar === 0) add("crash", at, 3.5, { gain: 0.1, send: 0.3 });
        }), sing([[[0, 76, 0.9], [1, 76, 0.5], [1.5, 74, 0.9], [2.5, 72, 1.4], [4, 72, 0.9], [5, 74, 0.5], [5.5, 76, 0.9], [6.5, 72, 1.4]], [[0, 79, 0.9], [1, 79, 0.5], [1.5, 76, 0.9], [2.5, 76, 1.4], [4, 74, 0.9], [5, 74, 0.5], [5.5, 71, 0.9], [6.5, 67, 1.4]],
            [[0, 81, 0.9], [1, 79, 0.5], [1.5, 76, 0.9], [2.5, 76, 1.4], [4, 77, 0.9], [5, 76, 0.5], [5.5, 74, 0.9], [6.5, 72, 1.4]], [[0, 76, 0.9], [1, 79, 0.5], [1.5, 79, 0.9], [2.5, 84, 1.4], [4, 83, 0.9], [5, 79, 0.5], [5.5, 74, 0.9], [6.5, 74, 1.4]]], "bell", 0.2, 0.6, { ratio: 2 })] },
        // Half-time drums, a long low 808 and a music box in a minor key.
        rap: { bpm: 142, wet: 0.36, parts: [everyBar((add, bar, at) => {
            const step = bar % 4, low = [36, 32, 29, 31][step], chord = [[48, 55, 63], [44, 51, 60], [41, 53, 60], [43, 50, 59]][step];
            add("sub", at, 2.6, { midi: low, gain: 0.42 }); add("sub", at + 2.5, step === 3 ? 0.9 : 1.4, { midi: low, gain: 0.36 }); if (step === 3) add("sub", at + 3.5, 0.5, { midi: low + 7, gain: 0.33 });
            add("kick", at, 0.8, { gain: 0.46, fall: 12 }); add("kick", at + (step % 2 ? 1.5 : 2.5), 0.8, { gain: 0.36, fall: 12 });
            add("snare", at + 2, 0.9, { gain: 0.42, send: 0.25 }); add("clap", at + 2, 0.7, { gain: 0.2, send: 0.4 });
            for (let half = 0; half < 8; half++) add("hat", at + half / 2, 0.3, { gain: half % 2 ? 0.13 : 0.2, pan: 0.2 });
            const roll = [[1.25, 1.75], [3.25, 3.5, 3.625, 3.75, 3.875], [0.25, 0.75], [3, 3.1667, 3.3333, 3.5, 3.6667, 3.8333]][step];
            roll.forEach((place, index) => add("hat", at + place, 0.12, { gain: 0.07 + index * 0.012, pan: 0.2 - index * 0.08 }));
            chord.forEach((midi, index) => add("pad", at, 4.2, { midi, gain: 0.075, cut: 620, pan: (index - 1) * 0.6, send: 0.4 }));
        }), sing([[[0, 79, 1.5], [1, 75, 1], [1.5, 72, 1.6], [3, 74, 0.8], [3.5, 75, 0.8], [4, 75, 1.5], [5, 72, 1], [5.5, 68, 2]], [[0, 77, 1.5], [1, 75, 1], [1.5, 72, 1.6], [3, 72, 0.8], [3.5, 74, 0.8], [4, 74, 1.5], [5, 71, 1], [5.5, 67, 2]],
            [[0, 79, 1.5], [1, 75, 1], [1.5, 84, 1.6], [3, 82, 0.8], [3.5, 79, 0.8], [4, 80, 1.5], [5, 75, 1], [5.5, 72, 2]], [[0, 80, 1.5], [1, 79, 1], [1.5, 77, 1.6], [3, 75, 0.8], [3.5, 74, 0.8], [4, 71, 1.5], [5, 74, 1], [5.5, 67, 2]]], "bell", 0.19, 0.7, { ratio: 3.5, pan: -0.1 })] },
        // Four chords, fast, loud, a garage.
        rock: { bpm: 164, wet: 0.2, parts: [everyBar((add, bar, at) => {
            const step = bar % 4, low = [38, 33, 35, 31][step];
            for (let half = 0; half < 8; half++) {
                const open = half === 0 || half === 3 || half === 6, length = open ? 1.05 : 0.48;
                add("power", at + half / 2, length, { midi: low, gain: open ? 0.2 : 0.23, mute: !open, pan: -0.8, tune: 0.998, send: 0.1, loose: 0.004 });
                add("power", at + half / 2, length, { midi: low, gain: open ? 0.2 : 0.23, mute: !open, pan: 0.8, tune: 1.003, send: 0.1, loose: 0.006 });
                add("bass", at + half / 2, 0.48, { midi: low, gain: 0.3, cut: 1300, fall: 2 }); add("hat", at + half / 2, 0.4, { gain: half % 2 ? 0.1 : 0.16, fall: 26, pan: 0.3 });
            }
            for (const place of step % 2 ? [0, 0.5, 2, 2.5] : [0, 1.5, 2]) add("kick", at + place, 0.6, { gain: 0.6, fall: 13, deep: 54 });
            add("snare", at + 1, 0.8, { gain: 0.55, send: 0.3 }); add("snare", at + 3, 0.8, { gain: 0.55, send: 0.3 });
            if (bar === 7) for (const place of [2.5, 3.25, 3.5, 3.75]) add("snare", at + place, 0.4, { gain: 0.4, fall: 22, send: 0.2 });
            if (bar % 4 === 0) add("crash", at, 5, { gain: 0.2, pan: -0.35, send: 0.2 });
        }), sing([[[0, 78, 1], [1, 78, 0.5], [1.5, 76, 0.5], [2, 74, 1.9], [4, 73, 1], [5, 74, 0.5], [5.5, 76, 2.2]], [[0, 78, 1], [1, 78, 0.5], [1.5, 76, 0.5], [2, 74, 1.9], [4, 71, 1], [5, 74, 0.5], [5.5, 74, 2.2]],
            [[0, 78, 1], [1, 78, 0.5], [1.5, 76, 0.5], [2, 74, 1.9], [4, 73, 1], [5, 74, 0.5], [5.5, 76, 2.2]], [[0, 81, 1], [1, 78, 0.5], [1.5, 76, 0.5], [2, 78, 1.9], [4, 79, 1], [5, 78, 0.5], [5.5, 76, 2.2]]], "solo", 0.12, 0.45, {})] }
    });

    // ---- mixing ------------------------------------------------------------
    /* A small room: damped combs into all-passes, run twice so the loop starts
     * with the tail of its own end. */
    function* reverb(send, out, shift, wet) {
        const combs = [1557, 1617, 1491, 1422, 1277, 1356].map(size => ({ line: new Float32Array(size + shift), at: 0, low: 0 })), passes = [225, 556].map(size => ({ line: new Float32Array(size + shift), at: 0 }));
        for (let round = 0; round < 2; round++) {
            for (let i = 0; i < send.length; i++) {
                let sum = 0;
                for (const comb of combs) { const value = comb.line[comb.at]; comb.low = value * 0.72 + comb.low * 0.28; comb.line[comb.at] = send[i] + comb.low * 0.83; comb.at = (comb.at + 1) % comb.line.length; sum += value; }
                for (const pass of passes) { const value = pass.line[pass.at]; pass.line[pass.at] = sum + value * 0.5; sum = value - sum * 0.5; pass.at = (pass.at + 1) % pass.line.length; }
                if (round) out[i] += sum * wet * 0.2;
                if (i % 65536 === 65535) yield;
            }
        }
    }
    function* compose(name) {
        const tune = TUNES[name], beat = 60 / tune.bpm, frames = Math.round(BEATS * beat * RATE), left = new Float32Array(frames), right = new Float32Array(frames), send = new Float32Array(frames);
        const random = dice(name.length * 7919 + 11), notes = [];
        const add = (instrument, at, length, note) => notes.push({ instrument, at, length, vel: 0.7, pan: 0, send: 0, loose: 0, ...note });
        tune.parts.forEach(part => part(add));
        for (const note of notes) {
            const start = Math.max(0, Math.round((note.at * beat + (random() - 0.4) * note.loose) * RATE)), count = Math.min(frames, Math.round(note.length * beat * RATE)), voice = PLAY[note.instrument](note, count, random);
            const angle = (note.pan + 1) * Math.PI / 4, a = Math.cos(angle) * Math.SQRT2 * note.gain, b = Math.sin(angle) * Math.SQRT2 * note.gain, ducked = tune.duck && note.duck;
            for (let i = 0; i < count; i++) {
                const at = (start + i) % frames;            // tails wrap round: the loop has no seam
                let value = voice(i);
                if (ducked) value *= 1 - 0.62 * Math.exp(-7 * ((at / RATE) % beat));
                left[at] += value * a; right[at] += value * b; send[at] += value * note.gain * note.send;
            }
            yield;
        }
        yield* reverb(send, left, 0, tune.wet); yield* reverb(send, right, 23, tune.wet);
        let peak = 0, power = 0;
        for (let i = 0; i < frames; i++) power += left[i] * left[i] + right[i] * right[i];
        const drive = 0.19 / Math.max(1e-6, Math.sqrt(power / (2 * frames)));     // the four are equally loud
        for (const side of [left, right]) for (let i = 0; i < frames; i++) { side[i] = Math.tanh(side[i] * drive); peak = Math.max(peak, Math.abs(side[i])); }
        const scale = 0.89 / Math.max(0.89, peak);
        for (const side of [left, right]) for (let i = 0; i < frames; i++) side[i] *= scale;
        return Object.freeze({ rate: RATE, bpm: tune.bpm, duration: frames / RATE, left, right });
    }
    // In short slices, so that the preview keeps moving meanwhile.
    async function render(name) {
        const work = compose(TUNES[name] ? name : "pop");
        for (let until = Date.now() + 12; ;) {
            const step = work.next();
            if (step.done) return step.value;
            if (Date.now() < until) continue;
            await new Promise(resolve => setTimeout(resolve, 0));
            until = Date.now() + 12;
        }
    }

    // Composing takes about a second of pure arithmetic: a worker does it where
    // there is one (not on file://), so nothing on screen slows down.
    const address = root.document?.currentScript?.src;
    let helper;
    function renderAway(name) {
        if (helper === undefined) {
            helper = null;
            if (address && typeof root.Worker === "function") try {
                const worker = new root.Worker(address), waiting = new Map();
                const fail = () => { helper = null; worker.terminate(); waiting.forEach((done, tune) => done(render(tune))); waiting.clear(); };
                worker.onmessage = ({ data }) => { waiting.get(data.name)?.(Object.freeze(data.song)); waiting.delete(data.name); };
                worker.onerror = event => { event.preventDefault?.(); fail(); };
                helper = tune => new Promise(done => { waiting.set(tune, done); worker.postMessage(tune); });
            } catch { helper = null; }
        }
        return helper ? helper(name) : render(name);
    }
    if (typeof root.WorkerGlobalScope === "function" && root instanceof root.WorkerGlobalScope) {
        root.onmessage = async ({ data }) => { const song = await render(data); root.postMessage({ name: data, song: { ...song } }, [song.left.buffer, song.right.buffer]); };
    }

    // ---- playing -----------------------------------------------------------
    const composed = new Map();                        // one copy for the home page and the editor
    /* onChange(): it starts, plays or stops. onSong(tune, song): a tune is composed. */
    function createPlayer({ environment = root, make = renderAway, onChange = () => {}, onSong = () => {} } = {}) {
        const songs = make === renderAway ? composed : new Map(), told = new Set(), buffers = new Map();
        let context = null, volume = null, source = null, begun = 0, tune = null, turn = 0;
        function prepare(name) {
            if (!songs.has(name)) {
                const song = Promise.resolve(make(name));
                songs.set(name, song);
                song.catch(() => songs.delete(name));
            }
            if (!told.has(name)) {
                told.add(name);
                songs.get(name).then(value => onSong(name, value), () => told.delete(name));
            }
            return songs.get(name);
        }
        async function bufferOf(name) {
            const song = await prepare(name);
            if (!buffers.has(name)) {
                const buffer = context.createBuffer(2, song.left.length, song.rate);
                buffer.getChannelData(0).set(song.left); buffer.getChannelData(1).set(song.right);
                buffers.set(name, buffer);
            }
            return buffers.get(name);
        }
        function silence() {
            if (!source) return;
            try { source.stop(); } catch { /* It had not started yet. */ }
            source.disconnect(); source = null;
        }
        /* Call it inside the click: browsers let sound start only from there. */
        async function play(name, from = 0) {
            const Constructor = environment.AudioContext || environment.webkitAudioContext;
            if (!Constructor) return false;
            const mine = ++turn;
            silence(); tune = name; onChange();
            try {
                context ??= new Constructor();
                const [buffer] = await Promise.all([bufferOf(name), context.resume?.()]);
                if (mine !== turn) return false;
                source = context.createBufferSource(); source.buffer = buffer; source.loop = true;
                if (!volume) { volume = context.createGain(); volume.gain.value = 0.6; volume.connect(context.destination); }
                source.connect(volume);
                const when = context.currentTime + 0.03;
                source.start(when, from % buffer.duration); begun = when - from;
                onChange();
                return true;
            } catch (error) {
                if (mine === turn) stop();
                console.warn("The sample tune cannot be played", error);
                return false;
            }
        }
        function stop() { if (!tune) return; turn++; silence(); tune = null; onChange(); }
        return Object.freeze({
            play, stop, prepare,
            get tune() { return tune; },
            get sounding() { return Boolean(source); },
            // What is being heard now, allowing for the delay of the speakers.
            time: () => source ? Math.max(0, context.currentTime - begun - (context.outputLatency || context.baseLatency || 0)) : null
        });
    }
    return Object.freeze({ TUNES: Object.freeze(Object.keys(TUNES)), VERSES, BY_TYPE, tuneOf, ownLines, placeWords, demo, render, createPlayer });
});
