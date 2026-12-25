// The first one: a small branch at night. One man on his round, one man at the screens, one camera, one lock, one safe.
// Everything the banks are about, one thing at a time.
export const bank_old = {
    id: 'bank_old', name: 'Savings Bank, Mill Street', region: 'old', walls: 'plaster', floors: ['marble', 'carpet', 'steel', 'lino', 'pave'], police: 34,
    plan: [
        '############################',
        '#,,,,,,,,#;;;;;;;;;;#::::::#',
        '#,,,,,,,,#;;;;;;;;;;#::::::#',
        '#,,,,,,,,#;;;;;;;;;;#::::::#',
        '#,,,,,,,,#;;;;;;;;;;*::::::#',
        '#,,,,,,,,#;;;;;;;;;;#::::::#',
        '####+#####;;;;;;;;;;########',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '#;;;;;;;;;;;;;;;;;;;;;;;;;;#',
        '###+#==================##+##',
        '#..........................#',
        '#..........................#',
        '#..........................#',
        '#..........................#',
        '#..........................#',
        '#..........................#',
        '##""""####+######""""#######',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
        '~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    ],
    things: [
        '                            ',
        ' RR CCC D YY   _  F   S S   ',
        '     o                  $   ',
        '       P  Y       T    $ $  ',
        ' T                O     $   ',
        ' O    L   N            Z Z  ',
        '            N               ',
        ' D      e  $     $       DD ',
        '     D O  O  O  O  O    c   ',
        '       E   E   E   E        ',
        '                            ',
        '   a                     b  ',
        '      -----    -----        ',
        ' P                        P ',
        '      -----    -----        ',
        ' JJ  P              P   JJ ',
        '                            ',
        '         @X                 ',
        '                            ',
        '            0               ',
    ],
    guards: [{ path: 'a:2 b:1 c:1.5 e:1' }, { at: 'o', face: -Math.PI / 2, sweep: 0.12 }],
    goals: [
        { text: 'Slip past the guard', until: (s) => s.player.y < 9 * 16 || s.camerasOff, at: 'e' },
        { text: 'Switch off the cameras', until: (s) => s.camerasOff || !s.lights || !!s.alarm || picked(s), thing: 'console' },
        { text: 'Pick the lock', until: picked, door: 'locked' },
        { text: 'Crack a safe', until: (s) => s.things.some((t) => t.kind === 'safe' && t.done), thing: 'safe' },
        { text: 'Get back to the car', leave: true, until: () => false, exit: true },
    ],
    // He talks to himself. There is nobody else
    step(sim, dt, emit) {
        const once = (id, test, text) => { if (!sim[id] && test) { sim[id] = true; if (!sim.alarm) emit('bark', { who: 'dan', text }); } };
        once('toldScreens', sim.player.y < 9 * 16 && !sim.camerasOff, 'A man at the screens. He has not seen me. Get behind him.');
        once('toldLock', sim.pick, 'Push the pin up until it gives. Then set it. Same as any lock.');
    },
};
function picked(s) { return s.doors.some((d) => d.kind === 'locked' && d.unlocked); }
