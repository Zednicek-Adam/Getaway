// The Golden Mile on a Sunday. Nobody looks at a man in a waiter's jacket. The vault is real. What is in it is not.
export const casino = {
    id: 'casino', name: 'The Golden Mile', region: 'neon', walls: 'velvet', floors: ['casino', 'carpet', 'steel', 'tile', 'pave'], police: 30, noPick: true, drill: false, noTally: true, casing: true, look: 'dan', music: 'neon',
    tone: [1, 0.72, 0.5], noLeave: false,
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
        8: { kind: 'uniform', use: 'wear', look: 'dan_waiter', text: "Put on a waiter's jacket" }, 9: { kind: 'cabinet', solid: true },
    },
    doors: { '15,6': { key: 'blue' }, '28,9': { key: 'red' } },
    guards: [
        { path: 'a:2 1 2:1 1' }, { path: 'b:2 3 4:1 3' },
        { path: 'g:2 h i:2 h', kind: 'heavy', drops: 'bluecard' },
        { at: 'e', face: Math.PI, sweep: 0.8, drops: 'keycard' },
    ],
    civs: [{ at: '2', who: 'folk_4', path: '2 1 4' }, { at: '3', who: 'folk_2', path: '3 4 2' }, { at: '4', who: 'folk_5', path: '4 3 1' }, { at: '1', who: 'folk_0', face: -Math.PI / 2 }],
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
        // In the vault: empty shelves, and a voice that knows his name
        if (sim.sprung || sim.player.x > 10.6 * 16 || sim.player.y > 6 * 16) return;
        sim.sprung = true;
        for (const t of sim.things) if (t.tx < 11 && t.ty < 6 && ['bag', 'gold', 'cash'].includes(t.kind)) t.done = true;
        emit('say', {
            lines: [['dan', 'It is empty.'], ['dan', 'Frank?'], ['hale', 'Mr Marsh. This is Detective Hale, on the loudspeaker. Your friend in the good coat told us everything.'], ['hale', 'I have read your file. It is a short one. Please don\'t make it longer.'], ['dan', 'Not in here. Not tonight.']],
            then: () => { sim.raise('trap'); },
        });
    },
    goals: [
        { text: 'Find a waiter\'s jacket behind the bar', until: (s) => s.disguise || s.keys.has('blue') || !!s.alarm, thing: 'uniform' },
        { text: 'Take the blue card from the big man upstairs', until: (s) => s.keys.has('blue') || s.doors.some((d) => d.key === 'blue' && d.unlocked), thing: 'bluecard', drops: 'bluecard' },
        { text: 'Past the lasers to the vault', until: (s) => s.doors.some((d) => d.kind === 'vault' && d.open > 0.5), door: 'vault' },
        { text: 'Take the money', until: (s) => s.sprung, at: 'v' },
        { text: 'Get out of there', leave: true, until: () => false, exit: true },
    ],
    tip: 'In the jacket they need longer to see through you. Hit the big man three times before he turns round.',
};
