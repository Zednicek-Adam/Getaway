// One line about each car, and how the big picture of it is painted.
export const CAR_LINES = {
    wren: 'You only get one first car.',
    barge: 'Slow to anger. Slow in general.',
    husky: 'Happiest sideways, in bad weather.',
    anvil: 'Goes through things.',
    flamingo: 'Loud, pink, gone.',
    sundae: 'Never in a hurry. Always on time.',
    coyote: 'Roads are a suggestion.',
    orchid: 'You will not hear it leave.',
    blackout: 'Nobody sees it twice.',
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
    bus: 'Number 9. All stops.',
    interceptor: 'It knows all their tricks.',
};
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
