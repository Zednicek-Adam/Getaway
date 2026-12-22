// Today's train: one run a day that's the same for everyone. The date decides
// where it starts and what every stop on it looks like, and everybody drives
// the same car, so two people can compare what they banked.
import { REGIONS } from './core/regions';

export function dayKey(date = new Date()) {
    const two = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// FNV-1a: any string to a 32-bit seed
export function seedFrom(text) {
    let h = 0x811c9dc5;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    return h >>> 0;
}

export const dailySeed = (day, leg) => seedFrom(`${day}/${leg}`);
export const dailyRegion = (day) => REGIONS[seedFrom(day) % REGIONS.length].id;

// What a finished run looks like pasted to a friend
export function shareText({ name, day, banked, stops, time, url, words }) {
    return [name, day ? `${words.daily} ${day}` : words.line, `${banked}. ${words.stops}: ${stops}. ${time}`, url].filter(Boolean).join('\n');
}
