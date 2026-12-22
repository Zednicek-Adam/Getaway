// What the player has opened up. Unlock keys: null is open from the start, a
// region id means that stop was finished, 'secret:x' means x was found.
import { REGIONS } from './core/regions';

export function isUnlocked(save, key) {
    if (!key) return true;
    if (key.startsWith('secret:')) return save.secrets.includes(key.slice(7));
    return save.done.includes(key);
}

// A stop is open once the one before it has been left by train
export function regionOpen(save, id) {
    const i = REGIONS.findIndex((r) => r.id === id);
    return i === 0 || save.done.includes(REGIONS[i - 1].id) || save.done.includes(id);
}

export function unlockHint(key) {
    if (key === 'secret:konami') return 'unlock.konami';
    return key.startsWith('secret:') ? 'unlock.secret' : `unlock.${key}`;
}
