// The current-language switch and lookup. The words are in strings/*.js.
// Storage is injected (same shape as storage.js) so this is unit-testable.
//
// Every string must stay inside Latin-1 (U+0020..U+00FF): Press Start 2P has
// no em dashes, curly quotes or arrows, which would render as blank boxes. Its
// accented capitals are squashed into the 8px cell and read as lower case, so
// Spanish drops the acute accent on capitals, as arcade-era Spanish text did.
// test/i18n.test.js enforces both rules.
import en from './strings/en';
import es from './strings/es';

export const LANG_KEY = 'getaway-lang';
export const LANGUAGES = ['en', 'es'];
const DEFAULT_LANGUAGE = 'en';

export const STRINGS = { en, es };

let current = DEFAULT_LANGUAGE;

export function getLanguage() {
    return current;
}

// Look up `key` in the current language, falling back to English, then to the
// key itself so a missing string shows up on screen instead of crashing.
// `{name}` placeholders are filled from `params`.
export function t(key, params) {
    const text = STRINGS[current][key] ?? STRINGS[DEFAULT_LANGUAGE][key] ?? key;
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

// Pick the starting language: a saved choice wins, then the browser's own
// language ("es-MX" -> "es"), then English.
export function initLanguage(storage, browserLanguage) {
    let saved = null;
    try {
        saved = storage.getItem(LANG_KEY);
    } catch {
        // unreadable storage — fall through to the browser language
    }
    const browser = String(browserLanguage || '').toLowerCase().split('-')[0];
    current = [saved, browser].find((lang) => LANGUAGES.includes(lang)) || DEFAULT_LANGUAGE;
    return current;
}

// Switch language and remember the choice. Unknown codes are ignored.
export function setLanguage(storage, lang) {
    if (!LANGUAGES.includes(lang)) return current;
    current = lang;
    try {
        storage.setItem(LANG_KEY, lang);
    } catch {
        // quota exceeded / private mode — persistence best-effort, swallow
    }
    return current;
}

// The language after the current one, wrapping round (drives the menu toggle)
export function nextLanguage() {
    return LANGUAGES[(LANGUAGES.indexOf(current) + 1) % LANGUAGES.length];
}
