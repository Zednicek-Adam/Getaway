// One line about each car, and where the story cars come from.
export const CAR_LINES = {
    wren: 'You only get one first car.',
    barge: 'Slow to anger. Slow in general.',
    husky: 'Happiest sideways, in bad weather.',
    anvil: 'Goes through things.',
    flamingo: 'Loud, pink, gone.',
    sundae: 'Never in a hurry. Always on time.',
    coyote: 'Roads are a suggestion.',
    orchid: 'You will not hear it leave.',
    blackout: 'The dark is on your side now.',
    hotrod: 'All engine. Some brakes.',
    kei: 'Small. Do not tell it.',
    scoops: 'One scoop of speed, two of panic.',
    limo: 'Takes a while to finish a corner.',
    hearse: 'Everybody lets you through.',
    monster: 'Parks where it wants.',
    racer: 'Nine laps ahead since 1967.',
    delta: 'Arrives before it leaves.',
    bathtub: 'Clean getaway.',
    tuktuk: 'Three wheels, no fear.',
    interceptor: 'It knows all their tricks.',
};
export const CAR_FROM = {
    barge: 'THE DOCKS', husky: 'FROSTHILL', anvil: 'THE FOUNDRY', flamingo: 'NEON STRIP', sundae: 'SUNSET BEACH',
    coyote: 'DUSTBOWL', orchid: 'THE GARDENS', blackout: 'DOWNTOWN',
};

// Three bars, 1..10, measured against the best and worst car you can own
export function bars(spec, all) {
    const of = (k, lo = 1, hi = 10) => {
        const vs = all.map((s) => s[k]);
        const a = Math.min(...vs);
        const b = Math.max(...vs);
        return Math.round(lo + ((spec[k] - a) / (b - a || 1)) * (hi - lo));
    };
    return { speed: of('speed', 3), grip: of('grip', 3), strength: of('health', 2) };
}

// Paint keys to paint. Pure magenta takes the first colour, pure cyan the
// second; the channel's value is the shade (170 is the plain colour).
export function repaint(px, one, two) {
    for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const c = r === b && g === 0 && r > 0 ? one : g === b && r === 0 && g > 0 ? two : null;
        if (!c || !px[i + 3]) continue;
        const v = (r || g) / 170;
        for (let k = 0; k < 3; k++) px[i + k] = v <= 1 ? c[k] * v : c[k] + (255 - c[k]) * Math.min(1, (v - 1) * 0.9);
    }
    return px;
}
export const hex = (s) => (Array.isArray(s) ? s : [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)));
