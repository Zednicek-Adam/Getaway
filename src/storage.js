// Versioned persistent save — personal bests, the top runs and how many
// runs have been played, plus the rail licence.
// Pure and Phaser-free; storage is injected so this is unit-testable.
//
// Money and garage upgrades used to live here too. Every run now starts at
// $0 with a stock car (see newWallet in garage.js), so a v1 save's `banked`
// and `upgrades` are simply dropped on load.
import { readDaily } from './daily';
import { readProgress } from './campaign';
import { defaultBests, sanitizeBests, sanitizeTopRuns } from './bests';

export const SAVE_KEY = 'getaway-save';
export const SAVE_VERSION = 1;

export function defaultSave() {
    return {
        version: SAVE_VERSION,
        bests: defaultBests(),
        topRuns: [],
        runsPlayed: 0, // every run ever ended; numbers the default run names
        unlocks: { railPass: false },
        progress: readProgress(),
        daily: readDaily(),
    };
}

// Coerce a raw (possibly untrusted / older) value into a clean save.
export function sanitizeSave(raw) {
    // v1 policy: discard on any version mismatch or malformed root.
    // A future v2 adds a `raw.version === 1` migration branch here instead of discarding.
    if (!raw || typeof raw !== 'object' || raw.version !== SAVE_VERSION) {
        return defaultSave();
    }

    // Bests, top runs and the run count came after v1 shipped: a save
    // without them reads as zeroes and an empty list, with no version bump
    const runsPlayed = Math.floor(Number(raw.runsPlayed));
    return {
        version: SAVE_VERSION,
        unlocks: { railPass: raw.unlocks?.railPass === true },
        progress: readProgress(raw.progress),
        daily: readDaily(raw.daily),
        bests: sanitizeBests(raw.bests),
        topRuns: sanitizeTopRuns(raw.topRuns),
        runsPlayed: Number.isFinite(runsPlayed) && runsPlayed > 0 ? runsPlayed : 0,
    };
}

export function loadSave(storage) {
    let rawStr;
    try {
        rawStr = storage.getItem(SAVE_KEY);
    } catch {
        return defaultSave();
    }
    if (rawStr == null) return defaultSave();
    try {
        return sanitizeSave(JSON.parse(rawStr));
    } catch {
        return defaultSave();
    }
}

export function writeSave(storage, save) {
    try {
        storage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
        // quota exceeded / private mode — persistence best-effort, swallow
    }
}

// Production wiring only — tests never call this.
let fallback;
export function getBrowserStorage() {
    try {
        if (typeof localStorage !== 'undefined') {
            const probe = '__getaway_probe__';
            localStorage.setItem(probe, '1');
            localStorage.removeItem(probe);
            return localStorage;
        }
    } catch {
        // Even accessing the localStorage property can throw in a sandboxed browser.
    }
    // Keep progress across scenes when storage is disabled.
    if (fallback) return fallback;
    const mem = new Map();
    return fallback = {
        getItem: (k) => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => { mem.set(k, String(v)); },
        removeItem: (k) => { mem.delete(k); },
    };
}
