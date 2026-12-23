// Text in other languages. The English line itself is the key, so code reads
// like the game and a missing translation shows English instead of a code name.
import { es } from './i18n/es.js';

const BOOKS = { en: null, es };
let language = 'en';

export const LANGUAGES = [['en', 'English'], ['es', 'Español']];

export function setLanguage(id) {
    language = id in BOOKS ? id : 'en';
    if (typeof document !== 'undefined') document.documentElement.lang = language;
    return language;
}

export const getLanguage = () => language;

// What the browser asks for, if we have it
export function guessLanguage() {
    const wanted = (typeof navigator !== 'undefined' && navigator.languages) || [];
    for (const tag of wanted) {
        const id = String(tag).slice(0, 2).toLowerCase();
        if (id in BOOKS) return id;
    }
    return 'en';
}

// t('{n} of {of} lit', {n: 3, of: 81})
export function t(str, vars) {
    if (str === null || str === undefined) return '';
    const line = BOOKS[language]?.[str] ?? String(str);
    return vars ? line.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? vars[k] : all)) : line;
}
