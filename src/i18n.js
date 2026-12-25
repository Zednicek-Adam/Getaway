// Text in other languages. The English line itself is the key, so code reads
// like the game and a missing translation shows English instead of a code name.
import { es as pages } from './i18n/es.js';
import { es as story } from './i18n/es_story.js';

const BOOKS = { en: null, es: { ...story, ...pages } };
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

// Lines with numbers in them ('Lap 1 of 2') are listed once, with # for each number ('Lap # of #')
function counted(book, str) {
    const line = /\d/.test(str) && book[str.replace(/\d+/g, '#')];
    if (!line) return null;
    const numbers = str.match(/\d+/g);
    return line.replace(/#/g, () => numbers.shift() ?? '');
}

// Lines somebody asked for that have no translation: tests and dev tools read this
export const missed = new Set();

// t('{n} at home', {n: '$300'})
export function t(str, vars) {
    if (str === null || str === undefined) return '';
    const book = BOOKS[language];
    const found = book && (book[str] ?? counted(book, String(str)));
    if (book && !found) missed.add(String(str));
    const line = found || String(str);
    return vars ? line.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? vars[k] : all)) : line;
}
