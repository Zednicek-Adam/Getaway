// The story, chapter by chapter. The words live in i18n.js; this is who is
// speaking, what has to be done and what it earns.
//
// Premise: Commissioner Augustus Vane runs the police and owns the only
// railway out of the city. Five years ago your crew robbed his bullion train
// and somebody sold you out. One line, five stops, one crew to put back
// together, and his train at the end of it.

export const CHAPTERS = [
    {
        id: 'city', region: 'city', crew: 'mags',
        maxStars: 3, // Vane hasn't noticed you yet
        steps: [{ type: 'bank', amount: 1500 }, { type: 'van' }, { type: 'deliver' }, { type: 'board' }],
        intro: ['dutch', 'dutch', 'you', 'dutch'],
        outro: ['mags', 'mags', 'dutch'],
    },
    {
        id: 'docks', region: 'docks', crew: 'fuse',
        maxStars: 4,
        steps: [{ type: 'crates', n: 5 }, { type: 'bank', amount: 3000 }, { type: 'board' }],
        intro: ['mags', 'fuse', 'fuse', 'mags'],
        outro: ['fuse', 'vane', 'mags'],
    },
    {
        id: 'desert', region: 'desert', crew: 'dutch',
        steps: [{ type: 'gold', n: 5 }, { type: 'bank', amount: 3500 }, { type: 'board' }],
        intro: ['fuse', 'dutch', 'dutch', 'mags'],
        outro: ['dutch', 'mags', 'dutch'],
    },
    {
        id: 'snow', region: 'snow', crew: 'echo',
        steps: [{ type: 'masts', n: 4 }, { type: 'van' }, { type: 'deliver' }, { type: 'board' }],
        intro: ['dutch', 'mags', 'echo', 'fuse'],
        outro: ['echo', 'echo', 'dutch', 'mags'],
    },
    {
        id: 'terminus', region: 'terminus', crew: null,
        steps: [{ type: 'bank', amount: 6000 }, { type: 'boss' }, { type: 'board' }],
        intro: ['vane', 'echo', 'mags', 'dutch', 'you'],
        outro: ['vane', 'mags', 'fuse', 'echo', 'dutch'],
    },
];

export const CREW = ['mags', 'fuse', 'dutch', 'echo'];

export const chapterAt = (i) => CHAPTERS[i] ?? null;

// Who's aboard by the start of chapter i, and so which perks are live
export function crewBefore(i) {
    return CHAPTERS.slice(0, i).map((c) => c.crew).filter(Boolean);
}
