/* Audio signal for the reactive 3D scenes.
 * The project's audio is analysed once, on the project timeline, and then
 * looked up by time. Nothing accumulates while drawing, so seeking, preview
 * and export read exactly the same values for the same frame.
 */
(function (root, factory) {
    "use strict";
    const api = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    root.BratReactive = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
    "use strict";
    const FPS = 60;
    const BANDS = 24;
    const RATE = 22050;
    const SIZE = 1024;
    const HIT_DECAY = 7;        // hit falls to about 12 % in 0.3 s
    const WORD_DECAY = 6;
    const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
    const finite = (n, fallback) => Number.isFinite(Number(n)) ? Number(n) : fallback;

    // ---- mixing: every audible clip, mono, at one sample rate ------------
    function mixDown(clips) {
        const usable = (clips || []).filter(clip => clip?.buffer?.length && finite(clip.volume, 1) > 0 && finite(clip.duration, clip.buffer.duration) > 0);
        if (!usable.length) return null;
        const end = Math.max(...usable.map(clip => finite(clip.start, 0) + finite(clip.duration, clip.buffer.duration)));
        const mono = new Float32Array(Math.max(1, Math.ceil(end * RATE)));
        for (const clip of usable) {
            const source = clip.buffer;
            const channels = Array.from({ length: source.numberOfChannels }, (_, index) => source.getChannelData(index));
            const step = source.sampleRate / RATE * finite(clip.playbackRate, 1);
            const gain = finite(clip.volume, 1) / channels.length;
            const first = Math.max(0, Math.round(finite(clip.start, 0) * RATE));
            const count = Math.min(mono.length - first, Math.floor(finite(clip.duration, source.duration) * RATE));
            const begin = finite(clip.offset, 0) * source.sampleRate;
            // Averaging the skipped samples is enough of a low-pass here: the
            // result only drives motion, it is never heard.
            const width = Math.max(1, Math.floor(step));
            for (let i = 0; i < count; i++) {
                const at = Math.floor(begin + i * step);
                if (at >= source.length) break;
                let sum = 0;
                for (const channel of channels) {
                    for (let k = 0; k < width; k++) sum += channel[at + k] || 0;
                }
                const value = sum * gain / width;
                if (value === value) mono[first + i] += value;
            }
        }
        return mono;
    }

    // ---- radix-2 FFT, tables built once ----------------------------------
    const WINDOW = new Float32Array(SIZE);
    const COS = new Float32Array(SIZE / 2);
    const SIN = new Float32Array(SIZE / 2);
    const REVERSE = new Uint16Array(SIZE);
    for (let i = 0; i < SIZE; i++) WINDOW[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (SIZE - 1));
    for (let i = 0; i < SIZE / 2; i++) {
        COS[i] = Math.cos(2 * Math.PI * i / SIZE);
        SIN[i] = -Math.sin(2 * Math.PI * i / SIZE);
    }
    for (let i = 0, bits = Math.log2(SIZE); i < SIZE; i++) {
        let r = 0;
        for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
        REVERSE[i] = r;
    }
    function transform(re, im) {
        for (let size = 2; size <= SIZE; size <<= 1) {
            const half = size >> 1;
            const stride = SIZE / size;
            for (let start = 0; start < SIZE; start += size) {
                for (let k = 0; k < half; k++) {
                    const c = COS[k * stride], s = SIN[k * stride];
                    const a = start + k, b = a + half;
                    const tr = re[b] * c - im[b] * s;
                    const ti = re[b] * s + im[b] * c;
                    re[b] = re[a] - tr; im[b] = im[a] - ti;
                    re[a] += tr; im[a] += ti;
                }
            }
        }
    }

    // Logarithmic band edges between 40 Hz and 10 kHz.
    const EDGES = Array.from({ length: BANDS + 1 }, (_, i) =>
        Math.max(1, Math.round(40 * Math.pow(250, i / BANDS) * SIZE / RATE)));
    for (let i = 1; i <= BANDS; i++) EDGES[i] = Math.max(EDGES[i], EDGES[i - 1] + 1);
    const bandHz = index => EDGES[index] * RATE / SIZE;

    function percentile(values, ratio) {
        const sorted = Float32Array.from(values).sort();
        return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] || 0;
    }

    // Written as a generator so the same code runs in one go (tests, export)
    // or in short slices that leave the interface responsive.
    function* analysis(clips) {
        const mono = mixDown(clips);
        if (!mono) return null;
        yield;
        const frames = Math.ceil(mono.length / RATE * FPS) + 1;
        const raw = new Float32Array(frames * BANDS);
        const re = new Float32Array(SIZE);
        const im = new Float32Array(SIZE);
        for (let frame = 0; frame < frames; frame++) {
            // The window leads the frame slightly so a kick is seen on time.
            const start = Math.round(frame / FPS * RATE) - SIZE / 4;
            for (let i = 0; i < SIZE; i++) {
                const j = REVERSE[i];
                re[j] = (mono[start + i] || 0) * WINDOW[i];
                im[j] = 0;
            }
            transform(re, im);
            for (let band = 0; band < BANDS; band++) {
                let power = 0;
                for (let bin = EDGES[band]; bin < EDGES[band + 1]; bin++) power += re[bin] * re[bin] + im[bin] * im[bin];
                raw[frame * BANDS + band] = Math.sqrt(power / (EDGES[band + 1] - EDGES[band])) / (SIZE / 4);
            }
            if (frame % 120 === 119) yield;
        }

        // Loudness is judged against the loud parts of this very song: a quiet
        // master and a crushed one move the scene by the same amount.
        const total = new Float32Array(frames);
        for (let frame = 0; frame < frames; frame++) {
            let sum = 0;
            for (let band = 0; band < BANDS; band++) sum += raw[frame * BANDS + band];
            total[frame] = sum / BANDS;
        }
        const loud = Math.max(1e-6, percentile(total, 0.95));
        const audible = loud > 2e-5;
        const reference = new Float32Array(BANDS);
        for (let band = 0; band < BANDS; band++) {
            const column = new Float32Array(frames);
            for (let frame = 0; frame < frames; frame++) column[frame] = raw[frame * BANDS + band];
            // Bands that are almost silent stay low instead of being blown up.
            reference[band] = Math.max(percentile(column, 0.95), loud * 0.6, 1e-6);
        }
        yield;

        const bands = new Float32Array(frames * BANDS);
        const bass = new Float32Array(frames);
        const mid = new Float32Array(frames);
        const high = new Float32Array(frames);
        const level = new Float32Array(frames);
        const onset = new Float32Array(frames);
        const groups = [
            { out: bass, test: hz => hz < 180 },
            { out: mid, test: hz => hz >= 180 && hz < 2200 },
            { out: high, test: hz => hz >= 2200 }
        ].map(group => ({ out: group.out, list: Array.from({ length: BANDS }, (_, i) => i).filter(i => group.test(bandHz(i))) }));
        const fall = Math.exp(-9 / FPS);
        for (let frame = 0; frame < frames; frame++) {
            let flux = 0;
            for (let band = 0; band < BANDS; band++) {
                const at = frame * BANDS + band;
                const now = audible ? clamp(Math.pow(raw[at] / reference[band], 0.8)) : 0;
                const before = frame ? raw[at - BANDS] / reference[band] : 0;
                // Low bands count more: kicks and bass notes drive the hits.
                flux += Math.max(0, raw[at] / reference[band] - before) * (bandHz(band) < 180 ? 3 : bandHz(band) < 2200 ? 1 : 0.6);
                bands[at] = Math.max(now, frame ? bands[at - BANDS] * fall : 0);
            }
            onset[frame] = audible ? flux : 0;
            for (const group of groups) {
                let peak = 0, sum = 0;
                for (const band of group.list) {
                    const value = bands[frame * BANDS + band];
                    peak = Math.max(peak, value);
                    sum += value;
                }
                group.out[frame] = 0.6 * peak + 0.4 * sum / group.list.length;
            }
            const loudness = audible ? clamp(total[frame] / loud) : 0;
            level[frame] = frame ? Math.max(loudness, level[frame - 1] * Math.exp(-4 / FPS)) : loudness;
        }
        yield;

        const beats = findBeats(onset);
        const hit = new Float32Array(frames);
        for (const beat of beats) {
            for (let frame = beat.frame; frame < Math.min(frames, beat.frame + FPS); frame++) {
                hit[frame] = Math.max(hit[frame], beat.strength * Math.exp(-HIT_DECAY * (frame - beat.frame) / FPS));
            }
        }
        const flow = new Float32Array(frames);
        for (let frame = 1; frame < frames; frame++) {
            flow[frame] = flow[frame - 1] + (0.45 + 0.75 * level[frame] + 0.9 * hit[frame]) / FPS;
        }
        return Object.freeze({ fps: FPS, frames, duration: mono.length / RATE, bass, mid, high, level, hit, flow, bands,
            beats: beats.map(beat => beat.frame / FPS) });
    }

    // A beat is a local peak that stands out from the seconds around it.
    function findBeats(onset) {
        const span = Math.round(FPS * 0.75);
        const maximum = onset.reduce((max, value) => Math.max(max, value), 0);
        if (maximum <= 1e-6) return [];
        const strong = Math.max(1e-6, percentile(onset.filter(value => value > maximum * 0.05), 0.9));
        const beats = [];
        let sum = 0;
        for (let i = 0; i < Math.min(span, onset.length); i++) sum += onset[i];
        for (let i = 0; i < onset.length; i++) {
            if (i + span < onset.length) sum += onset[i + span];
            if (i - span - 1 >= 0) sum -= onset[i - span - 1];
            const count = Math.min(onset.length, i + span + 1) - Math.max(0, i - span);
            const value = onset[i];
            if (value < sum / count * 1.6 || value < maximum * 0.12) continue;
            if (value < (onset[i - 1] || 0) || value < (onset[i + 1] || 0)) continue;
            const strength = clamp(0.35 + 0.65 * value / strong);
            const last = beats[beats.length - 1];
            if (last && i - last.frame < FPS * 0.16) {
                if (strength > last.strength) beats[beats.length - 1] = { frame: i, strength };
            } else beats.push({ frame: i, strength });
        }
        return beats;
    }

    function analyzeClips(clips) {
        const work = analysis(clips);
        for (;;) {
            const step = work.next();
            if (step.done) return step.value;
        }
    }

    async function analyzeClipsAsync(clips, { signal } = {}) {
        const work = analysis(clips);
        let until = Date.now() + 10;
        for (;;) {
            if (signal?.aborted) return null;
            const step = work.next();
            if (step.done) return step.value;
            if (Date.now() < until) continue;
            await new Promise(resolve => setTimeout(resolve, 0));
            until = Date.now() + 10;
        }
    }

    function read(values, position, stride = 1, offset = 0) {
        const last = values.length / stride - 1;
        const at = clamp(position, 0, last);
        const low = Math.floor(at);
        const high = Math.min(last, low + 1);
        const a = values[low * stride + offset];
        return a + (values[high * stride + offset] - a) * (at - low);
    }

    function silence() {
        return { bass: 0, mid: 0, high: 0, level: 0, hit: 0, word: 0, flow: 0, bands: new Float32Array(BANDS) };
    }

    function sample(track, time) {
        const result = silence();
        if (!track) return result;
        const position = finite(time, 0) * track.fps;
        const last = track.frames - 1;
        result.flow = position < 0 ? 0 : read(track.flow, position);
        if (position < 0 || position > last) {
            // Beyond the audio the scene keeps drifting at resting speed.
            if (position > last) result.flow += (position - last) / track.fps * 0.45;
            return result;
        }
        for (const key of ["bass", "mid", "high", "level", "hit"]) result[key] = read(track[key], position);
        for (let band = 0; band < BANDS; band++) result.bands[band] = read(track.bands, position, BANDS, band);
        return result;
    }

    // ---- words ------------------------------------------------------------
    const startsCache = new WeakMap();
    function wordStarts(cues) {
        if (!Array.isArray(cues)) return [];
        if (!startsCache.has(cues)) {
            startsCache.set(cues, cues.flatMap(cue => (cue.words || [cue]).map(word => word.start))
                .filter(Number.isFinite).sort((a, b) => a - b));
        }
        return startsCache.get(cues);
    }
    function countUntil(list, time) {
        let low = 0, high = list.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (list[middle] <= time) low = middle + 1; else high = middle;
        }
        return low;
    }

    // Movement for projects without audio, or for the instrumental parts
    // before the analysis is ready: a slow breath plus a kick on each word.
    function wordSignal(cues, time) {
        const now = finite(time, 0);
        const starts = wordStarts(cues);
        const index = countUntil(starts, now);
        const since = index ? now - starts[index - 1] : Infinity;
        const word = index ? Math.exp(-WORD_DECAY * since) : 0;
        const breath = 0.5 + 0.5 * Math.sin(now * 2.1);
        const result = silence();
        result.word = word;
        result.hit = word * (index % 2 ? 1 : 0.7);
        result.bass = clamp(0.18 + 0.14 * breath + 0.6 * word);
        result.mid = clamp(0.2 + 0.15 * Math.sin(now * 1.3 + 1) + 0.35 * word);
        result.high = clamp(0.14 + 0.1 * Math.sin(now * 3.7 + 2) + 0.4 * word);
        result.level = clamp(0.3 + 0.12 * breath + 0.35 * word);
        // Each word pushes the scene forward a little; the sum is closed-form.
        let push = 0;
        for (let i = index - 1; i >= 0; i--) {
            const gone = Math.exp(-WORD_DECAY * (now - starts[i]));
            if (gone < 1e-4) { push += i + 1; break; }
            push += 1 - gone;
        }
        result.flow = Math.max(0, now) * 0.6 + push * 0.12;
        for (let band = 0; band < BANDS; band++) {
            const wave = 0.5 + 0.5 * Math.sin(now * (1.1 + band * 0.17) + band * 1.9);
            result.bands[band] = clamp(0.12 + 0.3 * wave + 0.55 * word * (1 - band / BANDS * 0.6));
        }
        return result;
    }

    function combine(track, cues, time, amount = 1) {
        const words = wordSignal(cues, time);
        const result = track ? sample(track, time) : words;
        if (track) result.word = words.word;
        const scale = clamp(finite(amount, 1), 0, 2);
        for (const key of ["bass", "mid", "high", "level", "hit", "word"]) result[key] = clamp(result[key] * scale);
        for (let band = 0; band < BANDS; band++) result.bands[band] = clamp(result.bands[band] * scale);
        return result;
    }

    return Object.freeze({ FPS, BANDS, analyzeClips, analyzeClipsAsync, sample, wordSignal, combine });
});
