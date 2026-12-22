// The save: personal bests, the top runs, how far down the line the player has
// been, which car they drive, and the story's checkpoint. Storage is injected
// so this is unit-testable.
//
// Free runs keep nothing: each starts at $0 with a stock car. Only the story
// carries money and upgrades, from one stop to the next.
import { defaultBests, sanitizeBests, sanitizeTopRuns } from './bests';
import { sanitizeUpgrades } from './garage';
import { REGIONS } from './core/regions';
import { CARS, PAINTS } from './core/cars';
import { CHAPTERS } from './core/story';
import { STAMPS } from './stamps';

export const SAVE_KEY = 'getaway-save';
export const SAVE_VERSION = 1;

export function defaultSave() {
    return {
        version: SAVE_VERSION,
        bests: defaultBests(),
        topRuns: [],
        runsPlayed: 0, // every run ever ended; numbers the default run names
        done: [],      // stops left behind by train: opens the next one
        secrets: [],   // Easter eggs found
        stamps: [],    // see stamps.js
        tips: [],      // rules already explained, see app/coach.js
        daily: null,   // { day, banked }: the best run on today's train
        story: null,   // { chapter, bank, upgrades } at the last stop reached
        car: 'brick',
        paint: 'red',
        car2: 'cabbie', // the second player's
        paint2: 'yellow',
        settings: { pixels: 'normal', shake: true, flash: true },
    };
}

const oneOf = (value, list, fallback) => (list.includes(value) ? value : fallback);
const only = (raw, test) => (Array.isArray(raw) ? [...new Set(raw.filter(test))] : []);

function sanitizeStory(raw) {
    const chapter = Math.floor(Number(raw?.chapter));
    if (!(chapter >= 0 && chapter <= CHAPTERS.length)) return null;
    const bank = Math.floor(Number(raw.bank));
    return { chapter, bank: bank > 0 ? bank : 0, upgrades: sanitizeUpgrades(raw.upgrades) };
}

// Coerce a raw (possibly untrusted / older) value into a clean save.
export function sanitizeSave(raw) {
    // v1 policy: discard on any version mismatch or malformed root.
    // A future v2 adds a `raw.version === 1` migration branch here instead of discarding.
    if (!raw || typeof raw !== 'object' || raw.version !== SAVE_VERSION) {
        return defaultSave();
    }

    // Everything here came after v1 shipped: a save without a field reads as
    // that field's default, with no version bump
    const runsPlayed = Math.floor(Number(raw.runsPlayed));
    return {
        version: SAVE_VERSION,
        bests: sanitizeBests(raw.bests),
        topRuns: sanitizeTopRuns(raw.topRuns),
        runsPlayed: Number.isFinite(runsPlayed) && runsPlayed > 0 ? runsPlayed : 0,
        done: only(raw.done, (id) => REGIONS.some((r) => r.id === id)),
        secrets: only(raw.secrets, (id) => typeof id === 'string' && id.length < 20),
        stamps: only(raw.stamps, (id) => STAMPS.some((s) => s.id === id)),
        tips: only(raw.tips, (id) => typeof id === 'string' && id.length < 20),
        daily: /^\d{4}-\d\d-\d\d$/.test(raw.daily?.day) && raw.daily.banked > 0 ? { day: raw.daily.day, banked: Math.floor(Number(raw.daily.banked)) || 0 } : null,
        story: raw.story ? sanitizeStory(raw.story) : null,
        car: oneOf(raw.car, CARS.map((c) => c.id), 'brick'),
        paint: oneOf(raw.paint, PAINTS.map((c) => c.id), 'red'),
        car2: oneOf(raw.car2, CARS.map((c) => c.id), 'cabbie'),
        paint2: oneOf(raw.paint2, PAINTS.map((c) => c.id), 'yellow'),
        settings: {
            pixels: oneOf(raw.settings?.pixels, ['fine', 'normal', 'chunky'], 'normal'),
            shake: raw.settings?.shake !== false,
            flash: raw.settings?.flash !== false,
        },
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
export function getBrowserStorage() {
    if (typeof localStorage !== 'undefined') {
        try {
            const probe = '__getaway_probe__';
            localStorage.setItem(probe, '1');
            localStorage.removeItem(probe);
            return localStorage;
        } catch {
            // localStorage present but unusable (e.g. Safari private mode)
        }
    }
    // In-memory fallback so the game runs without persistence
    const mem = new Map();
    return {
        getItem: (k) => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => { mem.set(k, String(v)); },
        removeItem: (k) => { mem.delete(k); },
    };
}
