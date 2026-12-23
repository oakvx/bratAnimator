/* A camera that leans towards the word being sung, as if led by a spring.
 * stops: [{ at, to: [numbers] }] in order of time. The answer depends only on
 * the time asked for, so preview and export always agree. */
export function follow(stops, time, soft = 0.22) {
    if (!stops.length) return null;
    const reach = s => s <= 0 ? 0 : 1 - (1 + s / soft) * Math.exp(-s / soft);
    let first = 0;
    while (first + 1 < stops.length && time - stops[first + 1].at > soft * 14) first++;
    const found = [...stops[first].to];
    for (let i = first + 1; i < stops.length && stops[i].at < time; i++) {
        const pull = reach(time - stops[i].at);
        for (let k = 0; k < found.length; k++) found[k] += (stops[i].to[k] - stops[i - 1].to[k]) * pull;
    }
    return found;
}

/* Stops for the cues around a moment. place(word, cue, index) gives the spot
 * of a word; between one phrase and the next the camera comes back to rest. */
export function stopsOf(cues, current, place, rest, { lead = 0.12, back = 0.9, stay = 0.25 } = {}) {
    const stops = [{ at: -1e9, to: rest }];
    for (let i = Math.max(0, current - 2); i <= Math.min(cues.length - 1, current + 1); i++) {
        const cue = cues[i], next = cues[i + 1];
        cue.words.forEach((word, k) => {
            const at = Math.max(word.start - lead, stops[stops.length - 1].at), to = place(word, cue, k);
            if (to) stops.push({ at, to });
        });
        const last = cue.words[cue.words.length - 1];
        if (!next || next.start - last.end > back) stops.push({ at: Math.max(last.end + stay, stops[stops.length - 1].at), to: rest });
    }
    return stops;
}
