import { CARS, REGIONS } from './campaign';

const DAY_MS = 86400000;
export const DAILY_MS = 90000;
export const DAILY_TARGET = 4000;

// All players get the same roads and loadout, independent of story unlocks.
// A day is the UTC date when the engine starts, including across midnight.
export function dailyDispatch(now = Date.now()) {
    const day = Math.floor(now / DAY_MS);
    const region = day % REGIONS.length;
    const car = (day * 5 + Math.floor(day / REGIONS.length)) % CARS.length;
    return {
        day, region, cars: [car], mode: 'daily',
        date: new Date(day * DAY_MS).toISOString().slice(0, 10),
        seed: (Math.imul(day + 1, 0x9e3779b1) ^ 0x466d) >>> 0,
    };
}

// A generator per drive. Never replace Math.random globally. Particles,
// animated pickup phases and audio variation must not advance the map seed.
export function radioRandom(seed) {
    let n = seed >>> 0 || 1;
    return () => {
        n ^= n << 13;
        n ^= n >>> 17;
        n ^= n << 5;
        return (n >>> 0) / 4294967296;
    };
}

function count(x) {
    return Number.isSafeInteger(x) && x > 0 ? x : 0;
}

export function readDaily(raw) {
    const day = count(raw?.day);
    const best = day ? count(raw.best) : 0;
    const lastWin = Math.min(day, count(raw?.lastWin));
    const streak = Math.min(lastWin, count(raw?.streak));
    return { day, best, lastWin, streak };
}

export function dailyStandings(record, day) {
    return {
        best: record.day === day ? record.best : 0,
        streak: record.lastWin >= day - 1 && record.lastWin <= day ? record.streak : 0,
    };
}

export function recordDaily(record, day, score) {
    const current = dailyStandings(record, day);
    const high = score > current.best;
    // A replay can raise today's score but cannot extend a streak twice.
    if (day >= record.day) {
        record.day = day;
        record.best = Math.max(score, current.best);
        if (score >= DAILY_TARGET && record.lastWin !== day) {
            record.lastWin = day;
            record.streak = current.streak + 1;
        }
    }
    return { ...dailyStandings(record, day), score, high };
}
