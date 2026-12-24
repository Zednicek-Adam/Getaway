// Voss Tower, bottom to top. No power in the city, so it runs on its own.
const cold = { color: [0.7, 0.85, 1] };
export const tower_1 = {
    id: 'tower_1', name: 'Voss Tower', sub: 'Ground floor', region: 'downtown', walls: 'voss', floors: ['marble2', 'carpet', 'steel', 'lino', 'pave'], police: 60, noPolice: true, music: 'downtown', lamp: { ...cold, intensity: 0.4 }, leave: 'Take the lift', noTally: true,
    plan: [
        '##############################',
        '#,,,,,,,,#;;;;;;;;;;#,,,,,,,,#',
        '#,,,,,,,,#;;;;;;;;;;#,,,,,,,,#',
        '#,,,,,,,,+;;;;;;;;;;+,,,,,,,,#',
        '#,,,,,,,,#;;;;;;;;;;#,,,,,,,,#',
        '#####+########**########+#####',
        '#............................#',
        '#............................#',
        '#............................#',
        '#............................#',
        '#............................#',
        '#............................#',
        '#............................#',
        '#######"""""##++##"""""#######',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    things: [
        '',
        ' C  DD H  P   XX   P  RR  DD  ',
        '                            K ',
        '   T  a                 T g   ',
        ' P O   M  P        P  H O   A ',
        '                              ',
        ' P    _    I      I    _    P ',
        '                              ',
        '   b         TTTT        c    ',
        '          e  O  O             ',
        ' JJ   P     I    I     P   JJ ',
        '                              ',
        ' P    d                f    P ',
        '                              ',
        '              @               ',
        '                              ',
    ],
    guards: [{ path: 'b:1.5 c:1.5' }, { path: 'd:2 f:2' }, { at: 'e', face: Math.PI / 2, sweep: 0.9, kind: 'heavy' }, { path: 'g:2 a:2' }],
    goals: [
        { text: 'Find a card for the lift', until: (s) => s.keys.has('red') || s.doors.some((d) => d.kind === 'locked' && d.unlocked), thing: 'keycard' },
        { text: 'Get to the lift', leave: true, until: () => false, exit: true },
    ],
    tip: 'Round the outside, behind the columns.',
};
export const tower_2 = {
    id: 'tower_2', name: 'Voss Tower', sub: '31st floor', region: 'downtown', walls: 'office', floors: ['carpet', 'lino', 'steel', 'tile', 'pave'], police: 60, noPolice: true, music: 'downtown', lamp: { ...cold, intensity: 0.36 }, lasers: { on: 1.5, off: 1.5, shift: 0.75 }, leave: 'Up the stairs', noTally: true,
    plan: [
        '################################',
        '#;;;;;;;#..............#,,,,,,,#',
        '#;;;;;;;#..............#,,,,,,,#',
        '#;;;;;;;*..............#,,,,,,,#',
        '#;;;;;;;#..............+,,,,,,,#',
        '#########..............#,,,,,,,#',
        '#,,,,,,,#..............####+####',
        '#,,,,,,,#..............#.......#',
        '#,,,,,,,+..............+.......#',
        '#,,,,,,,#..............#.......#',
        '#,,,,,,,#..............#.......#',
        '####+######+#######+######+#####',
        '#..............................#',
        '#..............................#',
        '#..............................#',
        '################################',
    ],
    things: [
        '',
        ' P    P  T T  _   T T C    DD H',
        '         O O     O  O         K',
        ' X       !!!!!!!!!!!!!!  T  g',
        ' P    P  T T  c   T T    O    P',
        '         O O     O  O R R   M',
        '         !!!!!!!!!!!!!!',
        ' V W  A  T T      T T   N  Y  N',
        '         O O  d  O  O      h',
        '   e     !!!!!!!!!!!!!!',
        ' T O  H  T T      T T   YY   N',
        '',
        ' P  a                      b  P',
        '',
        ' JJ     P    P  @  P    P    JJ',
        '',
    ],
    guards: [{ path: 'a:2 b:2' }, { path: 'c:2 d:2', kind: 'heavy' }, { path: 'g:2 h:2' }, { at: 'e', face: Math.PI / 2, sweep: 0.8 }],
    goals: [
        { text: 'Find a card for the stairs', until: (s) => s.keys.has('red') || s.doors.some((d) => d.kind === 'locked' && d.unlocked), thing: 'keycard' },
        { text: 'Get to the stairs', leave: true, until: () => false, exit: true },
    ],
    tip: 'Go round through the archive on the right. The beams are only in the big office.',
};
export const tower_3 = {
    id: 'tower_3', name: 'Voss Tower', sub: 'The top', region: 'downtown', walls: 'mansion', floors: ['parquet', 'carpet', 'marble', 'steel', 'pave'], noPolice: true, police: 90, music: 'downtown', lamp: { color: [1, 0.76, 0.5], intensity: 0.5 }, leave: 'Down, fast', noTally: true, drillTime: 22,
    plan: [
        '##############################',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '#######...............########',
        '#:::::#...............#,,,,,,#',
        '#:::::#...............#,,,,,,#',
        '#:::::%...............+,,,,,,#',
        '#:::::#...............#,,,,,,#',
        '#######...............########',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '##############++##############',
        '#............................#',
        '#............................#',
        '##############################',
    ],
    things: [
        '',
        ' P 5     6     v      6    5P',
        '              TTT',
        ' JJ                        JJ',
        ' P    I     a    b     I    P',
        '',
        ' GG  B  I           I  1   D',
        '  z                         M',
        ' G                         A',
        ' B  G   I           I  P  H',
        '',
        ' P     4     c   d      7   P',
        '',
        ' JJ  P                  P  JJ',
        '',
        ' P     e     @X       f     P',
        '',
        '',
    ],
    key: { 1: { kind: 'bed', solid: true }, 4: { kind: 'piano', solid: true }, 5: { kind: 'statue', frame: 'statue_in', solid: true, tall: true }, 6: { kind: 'fire', frame: 'fire_in', solid: true, light: { color: [1, 0.55, 0.2], radius: 110, k: 0.9, own: true } }, 7: { kind: 'tv', solid: true, light: { color: [0.5, 0.8, 1], radius: 90, k: 0.8 } }, z: { kind: 'deeds', use: 'take', item: 'deeds', name: 'THE DEEDS', text: 'Take every deed in the city' } },
    guards: [{ path: 'c:1.5 a:1.5', kind: 'heavy' }, { path: 'd:1.5 b:1.5' }, { path: 'e:2 f:2' }],
    civs: [{ at: 'v', who: 'voss', face: Math.PI / 2, boss: true }],
    offers(sim, offer) {
        const v = sim.civs.find((c) => c.boss);
        if (!sim.met) offer({ x: v.x, y: v.y + 20 }, 34, { what: 'voss', text: 'Good evening', x: v.x, y: v.y, goal: true }, -40);
    },
    perform(sim, u, emit) {
        if (u.what !== 'voss') return;
        sim.met = true;
        emit('say', {
            lines: [['voss', 'The bus driver.'], ['ray', 'Number nine.'], ['voss', 'You cannot rob me. I own the police, the power and the street you parked in.', 'angry'], ['ray', 'It says so on paper. Where is the paper?'], ['voss', 'Behind forty centimetres of steel.', 'happy'], ['ray', 'I brought a drill.', 'happy']],
            then: () => { sim.raise('voss'); emit('bark', { who: 'voss', text: 'Shoot him! Mind the piano!', mood: 'angry' }); },
        });
    },
    step(sim) {
        // Two more every so often, for as long as the drill runs
        const v = sim.doors.find((d) => d.kind === 'vault');
        if (!sim.alarm || !v.drill || v.open > 0) return;
        sim.wave = (sim.wave ?? 6) - 1 / 60;
        if (sim.wave > 0 || sim.guards.filter((g) => g.state !== 'dead' && g.state !== 'down').length >= 4) return;
        sim.wave = 11;
        for (const k of ['e', 'f']) { const m = sim.mark(k), g = sim.crew.add({ kind: 'guard', x: m.x, y: m.y }); sim.crew.alert(g, true); }
    },
    goals: [
        { text: 'Meet Mr Voss', until: (s) => s.met, go: (s) => { const v = s.civs.find((c) => c.boss); return { on: 'spot', o: v, x: v.x, y: v.y + 34 }; } },
        { text: 'Set the drill on the vault', until: (s) => s.doors.some((d) => d.kind === 'vault' && (d.drill || d.open > 0)), door: 'vault' },
        { text: 'Hold out until it is through', until: (s) => s.doors.some((d) => d.kind === 'vault' && d.open > 0.5), door: 'vault' },
        { text: 'Take the deeds', until: (s) => s.has.has('deeds'), thing: 'deeds' },
        { text: 'Get out of there', leave: true, until: () => false, exit: true },
    ],
    tip: 'The bedroom has a medkit and bullets. Stay near the drill, it jams.',
};
