// The night mail. Six carriages, one way: forward. Every tunnel puts the lights out for a few seconds.
const seat = { kind: 'seat', solid: true };
// What stands in each carriage: second class, second class, the dining car, mail, mail, and the strongroom behind the engine
const CARS = [
    [' l l  l l  H', '', '@  a      b', '', ' r r  r r  M'],
    ['r r r r r  P', '', 'c     d    e', '     K', 'l l l l l   '],
    ['PT  T  T   H', ' O  O  O', '    f     g', '   O  O  O', 'PJJ  T  T  P'],
    ['NN   YY   N ', '      N    N', '   h     i', ' N  N    N', 'YY   NN   H '],
    ['YY   H  NN F', '   N    N', '  j        ', '  N    N', 'YY    NN  H '],
    [' S  GG  S  B M ', '         B   O', ' z    T   k   X', '         B', ' $ R  RR  $ YY '],
];
export const train = {
    id: 'train', name: 'The Night Mail', region: 'downtown', walls: 'wagon', floors: ['train', 'carpet2', 'wood', 'steel', 'dirt'], police: null, noPolice: true, earshot: 230, height: 250, music: 'heist',
    lamp: { gap: 7, intensity: 0.62 }, leave: 'Jump off',
    plan: [
        '######################################################################################',
        '#............##............##,,,,,,,,,,,,##::::::::::::##;;;;;;;;;;;;##;;;;;;;;;;;;;;#',
        '#............##............##,,,,,,,,,,,,##::::::::::::##;;;;;;;;;;;;##;;;;;;;;;;;;;;#',
        '#............++............++,,,,,,,,,,,,*+::::::::::::++;;;;;;;;;;;;%+;;;;;;;;;;;;;;+',
        '#............##............##,,,,,,,,,,,,##::::::::::::##;;;;;;;;;;;;##;;;;;;;;;;;;;;#',
        '#............##............##,,,,,,,,,,,,##::::::::::::##;;;;;;;;;;;;##;;;;;;;;;;;;;;#',
        '######################################################################################',
    ],
    things: ['', ...[0, 1, 2, 3, 4].map((y) => ` ${CARS.map((c, i) => c[y].padEnd(i < 5 ? 12 : 15)).join('  ')}`), ''],
    key: { l: { ...seat, frame: 'seat_l' }, r: { ...seat, frame: 'seat_r' }, S: { kind: 'safe', solid: true, use: 'safe', hold: 2.6, cash: 700 }, O: { kind: 'chair' }, z: { kind: 'ledger', use: 'take', item: 'ledger', name: 'THE LEDGER', text: "Take Voss's ledger" } },
    doors: {},
    guards: [{ path: 'c:1.5 a b:1' }, { path: 'd:1 b c' }, { path: 'e:2 f:2' }, { path: 'g:1.5 h:1.5', kind: 'heavy' }, { path: 'i:1 j:2' }, { at: 'k', face: Math.PI, sweep: 0.4, kind: 'heavy' }],
    drillTime: 15,
    setup(sim) { sim.tunnel = 6; },
    step(sim, dt, emit) {
        sim.tunnel -= dt;
        if (sim.tunnel > 0) return;
        if (sim.lights) { sim.lights = false; sim.lightsAt = sim.time + 7; sim.tunnel = 19; emit('sfx', { name: 'train' }); if (!sim.toldDark) { sim.toldDark = true; emit('bark', { who: 'otto', text: 'Tunnel! They are blind until we are through.', mood: 'happy' }); } } else sim.tunnel = 1;
    },
    goals: [
        { text: 'Move up through the train', until: (s) => s.player.x > 29 * 16, at: 'f' },
        { text: 'Get into the mail wagon', until: (s) => s.player.x > 58 * 16 || s.doors.some((d) => d.kind === 'vault' && d.drill), at: 'j' },
        { text: 'Drill the strongroom', until: (s) => s.doors.some((d) => d.kind === 'vault' && d.open > 0.5), door: 'vault' },
        { text: "Find Voss's ledger", until: (s) => s.has.has('ledger'), thing: 'ledger' },
        { text: 'Jump off at the front', leave: true, until: () => false, exit: true },
    ],
    tip: 'Wait for the tunnel. In the dark they see half as far.',
};
