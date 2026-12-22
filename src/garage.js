// The garage's upgrade tracks. Pure: a wallet is { bank, upgrades }.
// Upgrades belong to a run (or a story save), never to the player: every free
// run starts at $0 with a stock car, so runs stay comparable.
import { CONFIG } from './core/config';

export const TRACKS = Object.keys(CONFIG.GARAGE.TRACKS);

export function stockUpgrades() {
    return Object.fromEntries(TRACKS.map((track) => [track, 0]));
}

// A clean level map from anything (a save file, say)
export function sanitizeUpgrades(raw) {
    const clean = stockUpgrades();
    const max = CONFIG.GARAGE.PRICES.length;
    for (const track of TRACKS) {
        const level = Math.floor(Number(raw?.[track]));
        if (level > 0) clean[track] = Math.min(max, level);
    }
    return clean;
}

export function upgradeValue(track, upgrades) {
    return CONFIG.GARAGE.TRACKS[track][upgrades?.[track] ?? 0];
}

// Price to go from `level` to the next; null when maxed
export function priceForNextLevel(level) {
    return CONFIG.GARAGE.PRICES[level] ?? null;
}

// { ok, reason, price }: reason is 'maxed' | 'funds' | null
export function canPurchase(wallet, track) {
    const price = priceForNextLevel(wallet.upgrades[track] ?? 0);
    if (price === null) return { ok: false, reason: 'maxed', price: null };
    if (wallet.bank < price) return { ok: false, reason: 'funds', price };
    return { ok: true, reason: null, price };
}

export function purchase(wallet, track) {
    const check = canPurchase(wallet, track);
    if (!check.ok) return false;
    wallet.upgrades[track] = (wallet.upgrades[track] ?? 0) + 1;
    wallet.bank -= check.price;
    return true;
}
