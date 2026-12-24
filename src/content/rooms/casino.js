// The Golden Voss. Nobody looks at a man in a waiter's jacket. The vault is real, what is in it is not.
export const casino = {
    id: 'casino', name: 'The Golden Voss', region: 'neon', walls: 'velvet', floors: ['casino', 'carpet', 'steel', 'tile', 'pave'], police: 30, noPick: true, drill: false, noTally: true, casing: true, look: 'ray', music: 'neon',
    lamp: { color: [1, 0.72, 0.5], intensity: 0.62 }, noLeave: false,
    zones: { staff: [[1, 1, 34, 11]] },
    plan: [
        '####################################',
        '#::::::::::#,,,,,,,,,,,#;;;;;;;;;;;#',
        '#::::::::::#,,,,,,,,,,,#;;;;;;;;;;;#',
        '#::::::::::%,,,,,,,,,,,#;;;;;;;;;;;#',
        '#::::::::::#,,,,,,,,,,,#;;;;;;;;;;;#',
        '#::::::::::#,,,,,,,,,,,#;;;;;;;;;;;#',
        '###############*###########+########',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '#######+####################*#######',
        '#;;;;;;;;;;#...............#;;;;;;;#',
        '#;;;;;;;;;;#...............#;;;;;;;#',
        '#;;;;;;;;;;+...............#;;;;;;;#',
        '########+###...............####+####',
        '#..................................#',
        '#..................................#',
        '#..................................#',
        '#..................................#',
        '#..................................#',
        '#..................................#',
        '#..................................#',
        '####""""""#######+########""""""####',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    things: [
        '',
        ' ZZZZZZZZ   RRR D  D PP  CC  RR  HH ',
        '              !        !            ',
        '     v        !  u     !  T      T  ',
        '              !        !    c       ',
        ' ZZZZZZZZ     !   P    !  W   F   M ',
        '                                    ',
        ' P                                P ',
        '   g      _        h          _  i  ',
        '                                    ',
        ' 8  9    H  5     5    5     HH  VV ',
        '      T     5     5    5            ',
        '  J  o      5     5    5     T   e  ',
        '                                    ',
        ' 5  5  5                      5  5  ',
        ' 5  5  5     6      7      6  5  5  ',
        '                                    ',
        '   a      1     2      3       b    ',
        '      7      6      7      6        ',
        '                                    ',
        ' P  P    I          4      I   P  P ',
        '                                    ',
        '                @X                  ',
        '                                    ',
        '                  0                 ',
    ],
    key: {
        1: { mark: '1' }, 2: { mark: '2' }, 3: { mark: '3' }, 4: { mark: '4' },
        5: { kind: 'slots', solid: true, tall: true, frame: (s, t) => `slots_${Math.floor(s.time * 3 + t.tx) % 2}`, light: { color: [1, 0.4, 0.8], radius: 46, k: 0.6 } },
        6: { kind: 'roulette', solid: true, light: { color: [1, 0.8, 0.45], radius: 70, k: 0.5 } }, 7: { kind: 'cards', solid: true, light: { color: [0.6, 1, 0.6], radius: 60, k: 0.4 } },
        8: { kind: 'uniform', use: 'wear', look: 'casino_0', text: "Put on a waiter's jacket" }, 9: { kind: 'cabinet', solid: true },
    },
    doors: { '15,6': { key: 'blue' }, '28,9': { key: 'red' } },
    guards: [
        { path: 'a:2 1 2:1 1' }, { path: 'b:2 3 4:1 3' },
        { path: 'g:2 h i:2 h', kind: 'heavy', drops: 'bluecard' },
        { at: 'e', face: Math.PI, sweep: 0.8, drops: 'keycard' },
    ],
    civs: [{ at: '2', who: 'neon_0', path: '2 1 4' }, { at: '3', who: 'neon_1', path: '3 4 2' }, { at: '4', who: 'neon_2', path: '4 3 1' }, { at: '1', who: 'neon_0', face: -Math.PI / 2 }],
    lasers: { on: 1.9, off: 1.7, shift: 0.9 },
    offers(sim, offer) {
        const v = sim.doors.find((d) => d.kind === 'vault');
        if (v.open === 0 && !v.opening) offer(v, 28, { what: 'crack', text: 'Crack the vault', hold: 3, door: v, goal: true }, -30);
    },
    perform(sim, u, emit) {
        if (u.what !== 'crack') return;
        u.door.opening = true;
        emit('vault', { x: u.door.x, y: u.door.y });
    },
    step(sim, dt, emit) {
        // In the vault: nothing but a note, and a door that closes
        if (sim.sprung || sim.player.x > 10.6 * 16 || sim.player.y > 6 * 16) return;
        sim.sprung = true;
        emit('alarm', { x: sim.player.x, y: sim.player.y });
        emit('say', {
            lines: [['ray', 'It is empty.', 'worried'], ['rook', 'Ray Doyle. Hands where I can see them.'], ['ray', 'Vince?', 'worried'], ['sol', 'Nothing personal, Ray. He pays better.', 'happy']],
            then: () => { sim.done = { clean: false, cash: 0, loot: 0, bags: 0, kills: 0 }; },
        });
    },
    goals: [
        { text: 'Find a waiter\'s jacket behind the bar', until: (s) => s.disguise || s.keys.has('blue') || !!s.alarm, thing: 'uniform' },
        { text: 'Take the blue card from the big man upstairs', until: (s) => s.keys.has('blue') || s.doors.some((d) => d.key === 'blue' && d.unlocked), thing: 'bluecard', drops: 'bluecard' },
        { text: 'Past the lasers to the vault', until: (s) => s.doors.some((d) => d.kind === 'vault' && d.open > 0.5), door: 'vault' },
        { text: 'Take the money', until: () => false, at: 'v' },
    ],
    tip: 'In the jacket they need longer to see through you. Hit the big man three times before he turns round.',
};
