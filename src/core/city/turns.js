// The classic steering: the car drives itself along the middle of the street, you call the turns.
// A press waits in a short queue until the first junction that allows it. Directions are 0..3, clockwise from north.
import { opposite } from '../constants.js';

export const QUEUE_MAX = 2;
const DOUBLE_TAP = 0.4;

export function createSteering() {
    const queue = [];
    let tap = { d: -1, at: -9 };
    return {
        queue,
        clear() { queue.length = 0; tap = { d: -1, at: -9 }; },
        // What a press does: 'uturn' (turn round now), 'queued', 'cancelled', 'full' or 'ignored'.
        // Back turns you round at once when nothing is waiting. With turns waiting, one press edits the
        // queue and a quick second one drops it and spins the car.
        press(d, dir, now) {
            const twice = d === tap.d && now - tap.at <= DOUBLE_TAP;
            tap = twice ? { d: -1, at: -9 } : { d, at: now };
            if (d === opposite(dir) && (!queue.length || twice)) { queue.length = 0; return 'uturn'; }
            const last = queue.at(-1);
            if (last === d) return 'ignored';
            if (last === undefined && d === dir) return 'ignored';
            if (last !== undefined && d === opposite(last)) { queue.pop(); return 'cancelled'; }
            if (queue.length >= QUEUE_MAX) return 'full';
            queue.push(d);
            return 'queued';
        },
    };
}

// Which way to leave a junction. open(d) says whether that way is clear.
//   1. the first waiting turn, if this junction has it
//   2. straight on, and the turn keeps waiting
//   3. a key that is still held down
//   4. a bend: only one way to go, so nobody has to press anything
//   5. at a dead stop the way the gold line goes, or null: stand and wait
// Turns that can no longer happen are dropped on the way.
export function pickTurn(queue, dir, open, { held = -1, hint = -1 } = {}) {
    while (queue.length) {
        const d = queue[0];
        if (d === opposite(dir)) { queue.shift(); continue; }
        if (open(d)) { queue.shift(); return d; }
        if (open(dir)) return dir;
        queue.shift();
    }
    if (held >= 0 && held !== dir && held !== opposite(dir) && open(held)) return held;
    if (open(dir)) return dir;
    const ways = [0, 1, 2, 3].filter((d) => d !== opposite(dir) && open(d));
    if (ways.length === 1) return ways[0];
    if (hint >= 0 && ways.includes(hint)) return hint;
    return null;
}
