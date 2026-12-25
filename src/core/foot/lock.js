// A lock and the pick in it. A row of pins, each cut in two at its own height: push the pick up until the cut
// stands on the line, then press. A pin that is set stays set, even if you have to run and come back.
import { STEP } from '../constants.js';

export const LOCK = {
    door: 3, safe: 4,           // pins
    size: { door: 0.25, safe: 0.21 },   // how far off the line you may be, both ways together
    lift: 0.72, fall: 1.05,     // of a pin's whole travel, a second
    slip: 0.32,                 // seconds the pick needs to find its place again
};

export function createLock(rng, kind, { pins = LOCK[kind], ease = 0 } = {}) {
    const list = [];
    for (let i = 0; i < pins; i++) {
        // Never two in a row at the same height, or it is only a rhythm
        let at;
        do at = rng.range(0.4, 0.88); while (i && Math.abs(at - list[i - 1].at) < 0.13);
        list.push({ at, lift: 0, set: false });
    }
    return { kind, pins: list, k: 0, size: LOCK.size[kind] * (1 + ease), slip: 0, felt: false, open: false };
}

export const onLine = (l, pin = l.pins[l.k]) => !!pin && Math.abs(pin.lift - pin.at) <= l.size / 2;

// up: 0..1, how hard you push. Returns what happened: 'feel' | 'set' | 'slip' | 'open' | null
export function stepLock(l, up, press) {
    if (l.open) return null;
    const pin = l.pins[l.k];
    if (l.slip > 0) { l.slip -= STEP; pin.lift = Math.max(0, pin.lift - 5 * STEP); return null; }
    pin.lift = up > 0.15 ? Math.min(1, pin.lift + up * LOCK.lift * STEP) : Math.max(0, pin.lift - LOCK.fall * STEP);
    const on = onLine(l);
    if (press) {
        if (!on) { if (pin.lift < 0.06) return null; l.slip = LOCK.slip; l.felt = false; return 'slip'; }
        pin.set = true; pin.lift = pin.at; l.felt = false;
        l.k++;
        if (l.k === l.pins.length) { l.open = true; return 'open'; }
        return 'set';
    }
    const was = l.felt;
    l.felt = on;
    return on && !was ? 'feel' : null;
}
