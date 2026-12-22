// Pure upgrade math for the garage economy — imports CONFIG only, no Phaser.
import { CONFIG } from './config';

// Resolve the five derived stats from a per-track upgrade-level map.
// `upgrades` may be undefined or missing keys — treat those as level 0.
export function statsForUpgrades(upgrades, car = {}) {
    const u = upgrades || {};
    const tracks = CONFIG.GARAGE.TRACKS;
    const at = (track) => tracks[track].values[u[track] || 0];
    return {
        moveDuration: Math.round(at('engine') * (car.speed ?? 1)),
        maxFuel: at('fuelTank') + (car.tank ?? CONFIG.FUEL.MAX) - CONFIG.FUEL.MAX,
        maxArmor: at('armor') + (car.plates ?? CONFIG.DAMAGE.MAX_ARMOR) - CONFIG.DAMAGE.MAX_ARMOR,
        maxBombs: at('bombBay') + (car.bombs ?? 0),
        maxRockets: at('rocketRack'),
    };
}

// A run's money and upgrade levels: $0 and a stock car. Every run starts
// with a fresh one, and nothing in it outlives the run. canPurchase and
// purchase take it as their `save` argument.
export function newWallet() {
    const upgrades = Object.fromEntries(Object.keys(CONFIG.GARAGE.TRACKS).map((track) => [track, 0]));
    return { banked: 0, upgrades };
}

// Price to go from `level` to `level + 1`; null when already maxed.
export function priceForNextLevel(level) {
    return CONFIG.GARAGE.PRICES[level] ?? null;
}

// { ok, reason, price } — reason is 'maxed' | 'funds' | null
export function canPurchase(save, track) {
    const level = save.upgrades[track] || 0;
    const price = priceForNextLevel(level);
    if (price === null) return { ok: false, reason: 'maxed', price: null };
    if (save.banked < price) return { ok: false, reason: 'funds', price };
    return { ok: true, reason: null, price };
}

// Mutates `save` on success (upgrades[track]++, banked -= price); returns bool.
export function purchase(save, track) {
    const check = canPurchase(save, track);
    if (!check.ok) return false;
    save.upgrades[track] = (save.upgrades[track] || 0) + 1;
    save.banked -= check.price;
    return true;
}

// --- One-time unlocks (CONFIG.GARAGE.UNLOCKS) ---------------------------------

export function hasUnlock(save, key) {
    return !!(save.unlocks && save.unlocks[key]);
}

// { ok, reason, price } — reason is 'owned' | 'funds' | null
export function canUnlock(save, key) {
    const price = CONFIG.GARAGE.UNLOCKS[key].price;
    if (hasUnlock(save, key)) return { ok: false, reason: 'owned', price };
    if (save.banked < price) return { ok: false, reason: 'funds', price };
    return { ok: true, reason: null, price };
}

// Mutates `save` on success (unlocks[key] = true, banked -= price); returns bool.
export function unlock(save, key) {
    const check = canUnlock(save, key);
    if (!check.ok) return false;
    save.unlocks = { ...save.unlocks, [key]: true };
    save.banked -= check.price;
    return true;
}

// The pickup spawn table: rail passes only start appearing once bought
export function collectibleWeights(save) {
    const weights = CONFIG.COLLECTIBLES.WEIGHTS;
    if (!hasUnlock(save, 'railPass')) return weights;
    return { ...weights, railPass: CONFIG.RAIL_PASS.SPAWN_WEIGHT };
}
