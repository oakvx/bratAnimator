/* Water on a pane of glass. Drops settle, grow, touch and join; the heavy ones
 * let go, slide in fits and starts, drink what they meet and leave a wet track
 * with small beads. Everything is worked out once, in order and always with the
 * same dice, and written down with its time: any moment can be looked up again,
 * so preview and export show the same rain. Lengths: the frame is 1 high. */
const CELL = 0.04, STEP = 1 / 30, START = -26, FULL = 0.0165;
const cube = r => r * r * r;

/* One drop sliding down from a point. meet(run) may feed it, spill() may leave beads behind. */
function slide(run, next, meet, spill) {
    const now = run.born + run.path.length * STEP;
    // Water sticks to glass until it is heavy enough, then goes all at once.
    run.phase += STEP * run.pace;
    if (run.phase >= 1) { run.phase -= 1; run.from = run.to; run.to = next() < 0.34 ? 0.04 : next(0.35, 1.5); run.pace = next(1.6, 4.2); }
    const ease = run.phase * run.phase * (3 - 2 * run.phase), will = run.from + (run.to - run.from) * ease;
    const speed = Math.max(0, 0.09 + 34 * (run.r - 0.0075)) * will;
    run.lean += (next(-1, 1) * 2.6 - run.lean * 1.4) * STEP * (1 + speed * 6);
    const step = speed * STEP;
    run.y -= step; run.x += step * Math.max(-0.7, Math.min(0.7, run.lean));
    run.r = Math.max(0.0008, run.r - step * run.loss);
    meet?.(run, now);
    run.since -= step;
    if (run.since < 0) { run.since = next(0.010, 0.042); spill?.(run, now); }
    run.path.push(run.x, run.y, run.r, speed);
    return now;
}
const begin = (x, y, r, born, next, loss = 0.0035) => ({ x, y, r, born, loss, dead: Infinity, lean: next(-0.3, 0.3), phase: 0, from: 0, to: next(0.5, 1.2), pace: next(1.4, 3), since: 0.02, seed: next(0, 6.28), path: [] });

/* Where a slide is at a time: [x, y, radius, speed]; past its end it stays there. */
export function along(run, time) {
    const at = (time - run.born) / STEP, last = run.path.length / 4 - 1, i = Math.max(0, Math.min(last, Math.floor(at))), k = Math.min(last, i + 1), t = Math.max(0, Math.min(1, at - i));
    return [0, 1, 2, 3].map(n => run.path[i * 4 + n] * (1 - t) + run.path[k * 4 + n] * t);
}
/* The wet track behind it, as pieces { ax, ay, bx, by, wide, age }. */
export function track(run, time, longest, add) {
    const end = Math.min(run.path.length / 4 - 1, Math.floor((time - run.born) / STEP)), first = Math.max(0, Math.floor((time - longest - run.born) / STEP));
    let a = first;
    for (let i = first + 1; i <= end; i++) {
        const far = Math.hypot(run.path[i * 4] - run.path[a * 4], run.path[i * 4 + 1] - run.path[a * 4 + 1]);
        if (far < 0.010 && i < end) continue;
        if (far > 0.0005) add(run.path[a * 4], run.path[a * 4 + 1], run.path[i * 4], run.path[i * 4 + 1], run.path[i * 4 + 2], time - run.born - i * STEP);
        a = i;
    }
}

export function createRain(X, Y, dice) {
    let alive = 0;
    const next = dice(41), grid = new Map(), still = [], runs = [];
    const cell = (x, y) => Math.floor((x + 9) / CELL) * 4096 + Math.floor((y + 9) / CELL);
    const around = (x, y, reach, visit) => { for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const drop of grid.get(cell(x + i * CELL, y + j * CELL)) || []) visit(drop); };
    const size = (drop, now) => drop.r * (1 - Math.exp(-(now - drop.born) / drop.slow)) * (drop.dry === undefined || now < drop.dry ? 1 : Math.max(0, 1 - (now - drop.dry) / 3));
    const settle = (x, y, r, born, slow) => {
        let room = r * 1.32;
        around(x, y, 1, other => { room = Math.min(room, Math.hypot(other.x - x, other.y - y) - other.r * 1.32); });
        room /= 1.32; if (room < 0.0011) return null; room = Math.min(r, room);
        const drop = { x, y, r: room, born, slow, dead: Infinity, seed: next(0, 6.28) }, key = cell(x, y);
        still.push(drop); alive++; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(drop);
        return drop;
    };
    const lift = (drop, now, stay = 0) => { drop.dead = now + stay; if (stay) drop.dry = now; alive--; const list = grid.get(cell(drop.x, drop.y)); list.splice(list.indexOf(drop), 1); };
    // Many small ones, few large ones.
    const pick = () => Math.min(0.0112, 0.0017 * Math.pow(next(0.0005, 1), -0.50));
    const area = 4 * X * Y;
    for (let i = 0; i < area * 620; i++) settle(next(-X, X), next(-Y, Y), pick(), START - next(4, 30), next(1.5, 6));
    const plenty = alive;

    let done = START, live = [], wait = 0, fresh = 0;
    const meet = (run, now) => {
        around(run.x, run.y, 1, drop => {
            const r = size(drop, now), dx = drop.x - run.x, dy = drop.y - run.y, far = Math.hypot(dx, dy);
            if (far < run.r * 1.02 + r * 0.7) { run.r = Math.min(FULL, Math.cbrt(cube(run.r) + cube(r) * 0.9)); run.x += dx * 0.22 * Math.min(1, r / run.r); lift(drop, now); }
            else if (dy < 0 && far < run.r + r + 0.016) run.lean += Math.sign(dx) * r * 9 * STEP * 30;     // water calls water
        });
    };
    const spill = (run, now) => {
        const r = next(0.0011, 0.0034) * run.r / 0.012;
        if (settle(run.x + next(-0.35, 0.35) * run.r, run.y + run.r * 1.5, r, now, 0.05)) run.r = Math.cbrt(Math.max(1e-9, cube(run.r) - cube(r)));
    };
    function step() {
        const now = done;
        fresh += area * 5 * STEP; while (fresh > 1) { fresh--; settle(next(-X, X), next(-Y, Y), pick(), now, next(1.5, 6)); }
        // Small ones dry up, so the pane never fills.
        for (let i = 0; i < 12 && alive > plenty; i++) { const drop = still[Math.floor(next(0, still.length))]; if (drop.dead === Infinity && drop.r < 0.0045) lift(drop, now, 3); }
        wait -= STEP;
        if (wait < 0) {
            wait = next(0.4, 1.6) / (0.75 * 2 * X);
            let best = null;
            for (let i = 0; i < 26; i++) { const drop = still[Math.floor(next(0, still.length))]; if (drop.dead === Infinity && drop.y > -Y * 0.35 && size(drop, now) > (best ? size(best, now) : 0.004)) best = drop; }
            if (best) { const r = Math.max(0.0095, size(best, now) * 1.15) * next(1, 1.22); lift(best, now); const run = begin(best.x, best.y, r, now, next); runs.push(run); live.push(run); }
        }
        live = live.filter(run => {
            slide(run, next, meet, spill);
            if (run.y < -Y - 0.05) { run.dead = now; return false; }
            if (run.r < 0.0070) { run.dead = now; settle(run.x, run.y, run.r, now - 60, 1); return false; }
            return true;
        });
        done += STEP;
    }
    return {
        still, runs,
        until(time) { while (done <= time + STEP) step(); },
        size
    };
}

/* A trickle that leaves the foot of a letter: it goes as far as its water lasts. */
export function trickle(x, y, r, born, dice, seed) {
    const next = dice(seed), run = begin(x, y, r, born, next, 0.016);
    for (let i = 0; i < 260 && run.r > 0.0046; i++) slide(run, next);
    return run;
}
