// Noon in Frosthill. Doors open, people in the queue, and you walk in like one of them. Then the masks go on.
export const bank_frost = {
    id: 'bank_frost', name: 'Voss Bank, Frosthill', region: 'frost', walls: 'log', floors: ['marble2', 'wood', 'steel', 'carpet', 'pave'],
    casing: true, silent: 75, drill: false, look: 'ray', cops: 3, day: true,
    ambient: [0.42, 0.42, 0.46], lamp: { intensity: 0.35 },
    zones: { staff: [[1, 1, 32, 7]] },
    plan: [
        '##################################',
        '#,,,,,,,,,#::::::::::::#;;;;;;;;;#',
        '#,,,,,,,,,#::::::::::::#;;;;;;;;;#',
        '#,,,,,,,,,#::::::::::::#;;;;;;;;;#',
        '#,,,,,,,,,#::::::::::::#;;;;;;;;;#',
        '####+##########%############+#####',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#',
        '##+#=======================###+###',
        '#................................#',
        '#................................#',
        '#................................#',
        '#................................#',
        '#................................#',
        '#................................#',
        '#................................#',
        '###""""""#######+#######""""""####',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    things: [
        '',
        ' RRR  D D  ZZZZ   ZZZZ  RR  DD  F ',
        '            B   B   B         M   ',
        '   T    P    B     B     T      H ',
        '  O  m             $      O   W  ',
        '                                  ',
        ' P                        q     P ',
        '     s     t     u     v          ',
        '       E     E     E     E        ',
        '                                  ',
        '   w      1     2     3           ',
        '      ----- ----- -----     x     ',
        ' JJ      4     5         JJJ      ',
        '                                  ',
        ' P           L       L        6 P ',
        ' JJ  7                       JJJ  ',
        '                                  ',
        '               @X                 ',
        '                                  ',
        '                 0                ',
    ],
    key: { 1: { mark: '1' }, 2: { mark: '2' }, 3: { mark: '3' }, 4: { mark: '4' }, 5: { mark: '5' }, 6: { mark: '6' }, 7: { mark: '7' } },
    guards: [{ path: 'w:3 x:3', at: 'w' }, { at: 'q', face: Math.PI, sweep: 0.9 }],
    civs: [
        { at: 's', who: 'teller_0', face: Math.PI / 2 }, { at: 't', who: 'teller_1', face: Math.PI / 2 }, { at: 'u', who: 'teller_2', face: Math.PI / 2 },
        { at: 'm', who: 'teller_1', face: Math.PI / 2, boss: true },
        { at: '1', who: 'frost_0', face: -Math.PI / 2 }, { at: '2', who: 'frost_1', face: -Math.PI / 2 }, { at: '4', who: 'frost_2', face: 0 }, { at: '6', who: 'frost_0', path: '6 5 7' },
    ],
    phone: 's',
    setup(sim) { sim.seenRoom = false; },
    offers(sim, offer) {
        const boss = sim.civs.find((c) => c.boss);
        if (boss && sim.masked && !sim.keys.has('vaultkey')) offer(boss, 24, { what: 'boss', text: 'The vault key, please', hold: 0.6, x: boss.x, y: boss.y, goal: true }, -30);
        const v = sim.doors.find((d) => d.kind === 'vault');
        if (sim.keys.has('vaultkey') && v.open === 0 && !v.opening) offer(v, 28, { what: 'turnkey', text: 'Open the vault', hold: 1, door: v }, -30);
    },
    perform(sim, u, emit) {
        if (u.what === 'boss') { sim.keys.add('vaultkey'); emit('got', { item: 'key', name: 'VAULT KEY', x: u.x, y: u.y }); emit('bark', { who: 'sol', text: 'Lovely manners, Ray. Now fill the bags!', mood: 'happy' }); }
        if (u.what === 'turnkey') { u.door.opening = true; emit('vault', { x: u.door.x, y: u.door.y }); }
    },
    step(sim, dt, emit) {
        if (sim.masked && !sim.toldMask) { sim.toldMask = true; emit('bark', { who: 'sol', text: 'Everybody down! One minute until somebody drives past.', mood: 'angry' }); }
    },
    goals: [
        { text: 'Look round, then put the mask on', sub: 'Q', until: (s) => s.masked, at: '5' },
        { text: 'Get the vault key from the manager', until: (s) => s.keys.has('vaultkey'), go: (s) => s.civs.find((c) => c.boss) },
        { text: 'Open the vault', until: (s) => s.doors.some((d) => d.kind === 'vault' && d.open > 0.5), door: 'vault' },
        { text: 'Carry the bags to the car', until: (s) => s.bags >= 2, thing: 'bag' },
        { text: 'Take the rest, or drive off', leave: true, until: () => false, exit: true },
    ],
    tip: 'Shout at people before they get up: stand near them and press E. Nobody phones the police from the floor.',
};
