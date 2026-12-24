// Stonegate. The days all go the same way: roll call, work, yard, dinner, lights out. There are three ways out of it,
// and none of them fits in one day.
//
//   the wall     a spoon from the canteen, the poster in your cell, and some patience at night
//   the gate     a guard's uniform from the laundry and a keycard from a guard's pocket
//   the yard     two sheets and a hook make a rope; over the wall at night, between the searchlights
//
// What you have done stays done in `sim.memory`, also when you leave the game. Who gets caught loses what is in their pockets.
const W = 46, H = 29, POCKETS = 3;
const row = (n, ch) => ch.repeat(n);
const cells = `#${row(6, '::::#')}${row(14, ',')}#`;
const hall = `#${row(29, '.')}#${row(14, ',')}#`;
const rooms = `#${row(11, ';')}#${row(10, ';')}#${row(6, '.')}#${row(14, ':')}#`;
const plan = [
    row(W, '#'),
    cells, cells, cells, cells,
    `##&####&####&####&####&####&###${row(14, ',')}#`,
    hall, `#${row(29, '.')}+${row(14, ',')}#`, hall,
    `#${row(29, '.')}${row(16, '#')}`,
    `######+##########+########+####${row(14, ':')}#`,
    rooms, rooms, rooms.replace(/#(:{14})#$/, '*$1#'), rooms, rooms,
    `${row(26, '#')}+####${row(14, ':')}#`,
    `#${row(29, '~')}#######+########`,
    ...Array.from({ length: 7 }, () => `#${row(29, '~')}#${row(14, '.')}#`),
    `${row(37, '#')}&${row(8, '#')}`,
    ...Array.from({ length: 3 }, () => row(W, '~')),
];
// Things by place, so that a table can be moved without counting letters
const put = [
    ['@', 3, 3],
    ...[0, 1, 2, 3, 4, 5].flatMap((k) => [['1', 1 + k * 5, 1], ['2', 4 + k * 5, 1], ['3', 4 + k * 5, 4]]),
    ['5', 2, 1], ['y', 2, 3], ['o', 8, 3], ['q', 13, 3], ['s', 18, 3],
    // the hall
    ['r', 6, 7], ['t', 12, 7], ['u', 18, 7], ['v', 24, 7], ['a', 2, 8], ['b', 28, 8], ['c', 15, 6], ['H', 29, 6], ['P', 1, 9],
    // canteen
    ...[33, 37, 41].flatMap((x) => [['4', x, 3], ['4', x + 1, 3], ['4', x, 6], ['4', x + 1, 6]]),
    ['6', 42, 1], ['6', 43, 1], ['3', 44, 1], ['7', 39, 4], ['7', 35, 7], ['d', 32, 8], ['e', 43, 8], ['f', 35, 4], ['g', 39, 7], ['h', 43, 4], ['V', 31, 1], ['H', 44, 8],
    // laundry
    ['8', 2, 11], ['8', 3, 11], ['8', 4, 11], ['8', 8, 11], ['8', 9, 11], ['9', 1, 13], ['9', 1, 15], ['9', 10, 15], ['A', 11, 13], ['0', 11, 11], ['i', 6, 14], ['j', 4, 13], ['k', 9, 13], ['H', 11, 15],
    // workshop
    ['T', 15, 13], ['T', 16, 13], ['T', 19, 13], ['B', 22, 12], ['R', 13, 11], ['R', 14, 11], ['N', 21, 15], ['N', 22, 15], ['C', 13, 15], ['l', 17, 15], ['m', 20, 14], ['H', 22, 11],
    // the way to the yard
    ['n', 27, 14], ['W', 24, 11],
    // yard
    ['D', 4, 18], ['D', 7, 18], ['E', 15, 17], ['p', 5, 20], ['w', 15, 19], ['x', 24, 20], ['z', 10, 23], ['F', 3, 24], ['J', 28, 18], ['J', 28, 19],
    // guards' room and gate house
    ['T', 34, 12], ['O', 34, 13], ['T', 40, 12], ['O', 40, 13], ['M', 44, 10], ['H', 31, 10], ['H', 32, 10], ['I', 36, 15], ['I', 40, 15], ['G', 33, 19], ['G', 34, 19], ['P', 31, 24], ['P', 44, 24], ['L', 44, 18], ['S', 37, 22],
    // outside
    ['X', 39, 27], ['X', 38, 27], ['X', 40, 27], ['Q', 39, 28], ['U', 5, 27], ['Y', 3, 27],
];
const things = Array.from({ length: H }, () => Array(W).fill(' '));
for (const [ch, x, y] of put) things[y][x] = ch;

const NIGHT = 'night';
export const DAY = [
    { id: 'roll', name: 'ROLL CALL', text: 'Roll call: stand in the hall', zone: 'hall', at: 'r', time: 20 },
    { id: 'work', name: 'WORK', text: 'Work: laundry or workshop', zone: 'work', at: 'i', time: 40 },
    { id: 'yard', name: 'YARD', text: 'Yard: an hour of sky', zone: 'yard', at: 'p', time: 38 },
    { id: 'dinner', name: 'DINNER', text: 'Dinner: go to the canteen', zone: 'canteen', at: 'f', time: 36 },
    { id: NIGHT, name: 'LIGHTS OUT', text: 'Lights out: be in your cell', zone: 'mine', at: 'y', time: 62 },
];
const SPOTS = { roll: 'rtuvc', work: 'ijklm', yard: 'pwzxz', dinner: 'fghed', night: 'oqsoq' };
const SHIFTS = {
    day: ['a:3 b:3', 'd:4 b:2 a:2', 'j:4 n:2 c:2', 'l:4 n:3 u:2', 'x:4 z:4'],
    night: ['a:2 c:2 b:2', 'n:3 u:2', 'I:3 S:3', 'O:9', 'O2:9'],
};
const ITEMS = { spoon: 'SPOON', sheet: 'SHEET', hook: 'HOOK', rope: 'ROPE', file: 'FILE', duck: 'RUBBER DUCK' };
const GRACE = 13;           // seconds to get from one place to the next
const DIG = 26;             // seconds with a spoon
export const PLANS = [
    { id: 'wall', name: 'Through the wall', text: 'A spoon from the canteen. The poster in your cell. Dig at night, when nobody walks past.' },
    { id: 'gate', name: 'Through the gate', text: "A guard's uniform from the laundry. A keycard from a guard's pocket. Then walk out like you work here." },
    { id: 'yard', name: 'Over the yard', text: 'Two sheets and a hook make a rope at the workbench. Over the wall at night, between the lights.' },
];
const TALK = [
    [['otto', 'First day? I am Otto. Safes, mostly.'], ['otto', 'There are three ways out of here. I have tried four.', 'happy'], ['otto', 'Behind your poster the wall is sand. All it takes is a spoon and no sleep.']],
    [['otto', 'The laundry washes their uniforms too. Nobody counts them.'], ['otto', 'You would need a keycard. They keep those in their pockets, and they nap standing up.']],
    [['otto', 'Two sheets and a hook. The bench in the workshop does the rest.'], ['otto', 'The yard wall is lowest at the far left. Mind the lights.']],
    [['otto', 'When you go, I go. I will hear it. I hear everything in here.', 'happy']],
];
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const inmate = (n) => `inmate_${n % 4}`;

export const prison = {
    id: 'prison', name: 'Stonegate Prison', region: 'desert', walls: 'prison', floors: ['concrete', 'lino', 'concrete', 'tile', 'dirt'], look: 'ray_prison', face: Math.PI / 2, height: 320, music: 'prison',
    police: Infinity, noPolice: true, noPick: true, drill: false, innocent: true, remembers: true, noTally: true, noLeave: true, vehicle: 'bus', leave: 'Take the bus', plans: true,
    lamp: { color: [0.85, 0.92, 1], intensity: 0.42, gap: 8 }, lampOn: { dirt: null }, doorLook: { locked: 'gate' },
    plan, things: things.map((r) => r.join('').trimEnd()),
    zones: {
        mine: [[1, 1, 4, 5]], hall: [[1, 6, 29, 4]], work: [[1, 11, 11, 5], [13, 11, 10, 5]], yard: [[1, 17, 29, 8], [24, 10, 6, 7]], canteen: [[31, 1, 14, 8]], staff: [[31, 10, 14, 15]], others: [[6, 1, 24, 5]], out: [[0, 26, W, 3]],
    },
    key: {
        1: { kind: 'bed', solid: true, use: 'bed' }, 2: { kind: 'toilet', solid: true }, 3: { kind: 'sink', solid: true }, 4: { kind: 'table', solid: true },
        5: { kind: 'poster', use: 'dig', r: 26, frame: (s, t) => (s.memory.dug >= 1 || s.use?.what === 'dig' ? 'hole' : t.kind && 'poster_wall') },
        6: { kind: 'stove', solid: true }, 7: { kind: 'spoon', use: 'pocket', item: 'spoon', text: 'Take the spoon' },
        8: { kind: 'washer', solid: true, frame: (s) => (s.lights && s.phase?.id === 'work' ? 'washer_on' : 'washer') }, 9: { kind: 'sheet', frame: 'laundry_pile', use: 'pocket', item: 'sheet', text: 'Take a sheet', solid: true },
        A: { kind: 'uniform', use: 'wear', look: 'ray_guard', text: "Put on a guard's uniform" }, 0: { kind: 'duck', use: 'pocket', item: 'duck', text: 'Take the rubber duck' },
        B: { kind: 'hook', use: 'pocket', item: 'hook', text: 'Take the hook' }, C: { kind: 'bench', frame: 'table_v1', solid: true, use: 'tie', hold: 1.6, text: 'Tie a rope' },
        D: { kind: 'weights', solid: true, use: 'lift', hold: 2.2, text: 'Lift' }, E: { kind: 'hoop', solid: true }, F: { kind: 'wallspot', frame: 'mat', use: 'climb', hold: 1.8, text: 'Throw the rope', r: 30 },
        G: { kind: 'crate', solid: true }, Q: { kind: 'car', solid: true, wide: 2 },
        I: { mark: 'I' }, S: { mark: 'S' }, O: { kind: 'chair', mark: 'O' }, U: { mark: 'U' }, Y: { mark: 'Y' },
    },
    doors: { '30,13': { key: 'red' }, '37,25': { key: 'red' } },
    civs: [
        { at: 'q', who: 'otto', otto: true, pace: 46 }, { at: 's', who: inmate(0), pace: 44 }, { at: 'o', who: inmate(1), pace: 48 }, { at: 'q', who: inmate(2), pace: 42 }, { at: 's', who: inmate(3), pace: 45 },
    ],
    caught: 'They got you.',

    setup(sim, emit) {
        const m = sim.memory;
        m.day ??= 1; m.dug ??= 0; m.stash ??= []; m.talk ??= 0; m.legs ??= 0; m.taken ??= [];
        sim.pack = []; sim.pockets = POCKETS; sim.quietCivs = true;
        sim.perks = { ...sim.perks, legs: 1 + m.legs * 0.05 };
        sim.mark2 = sim.mark('O');
        for (let i = 0; i < 5; i++) sim.crew.add({ kind: 'warden', ...sim.mark(SHIFTS.day[i].split(':')[0]), ...(i === 2 ? { drops: 'keycard' } : {}) });
        prison.start(sim, emit, 0);
    },
    start(sim, emit, n) {
        sim.phase = DAY[n]; sim.phaseN = n; sim.clock = 0; sim.warned = false;
        const night = sim.phase.id === NIGHT, m = sim.memory;
        sim.ambient = night ? [0.1, 0.11, 0.2] : sim.phase.id === 'dinner' ? [0.36, 0.28, 0.3] : [0.4, 0.4, 0.44];
        sim.glow = night ? 0.22 : 1;
        const shift = night ? SHIFTS.night : SHIFTS.day;
        sim.guards.forEach((g, i) => { if (g.state === 'round' && shift[i]) sim.crew.path(g, shift[i].replace('O2', 'O')); });
        const spots = SPOTS[sim.phase.id];
        sim.civs.forEach((c, i) => { const at = sim.mark(spots[i]); c.stops = [{ x: at.x + (i % 2) * 14, y: at.y + (i > 2 ? 14 : 0) }]; c.stop = 0; c.wait = 0.5 + i * 0.7; });
        for (const d of sim.doors) if (d.kind === 'gate' && d.ty === 5) {
            d.cell = true;
            const open = !night || d.tx === 2 && m.sawn;
            // Never shut one on the person in it
            if (open || !near(d, sim.player, 20)) d.unlocked = open; else d.shut = true;
        }
        if (n === 0) {
            sim.things = sim.things.filter((t) => t.kind !== 'cake');
            if (m.day >= 2 && !m.cake) sim.things.push({ kind: 'cake', id: 'cake', use: 'cake', text: "June's cake", x: 3.5 * 16, y: 4 * 16, tx: 3, ty: 3, need: () => true });
        }
        if (sim.time > 0.1) { emit('sfx', { name: 'bell' }); emit('toast', { text: sim.phase.name }); }
    },
    // A new morning. After a night in the box your pockets are empty
    morning(sim, emit, box) {
        const p = sim.player, m = sim.memory, y = sim.mark('y');
        m.day++;
        if (box) { sim.pack = []; sim.keys.clear(); if (sim.disguise) { sim.disguise = false; p.look = 'ray_prison'; } prison.again(sim); }
        p.x = y.x; p.y = y.y; p.hidden = null; sim.carry = []; sim.use = null; sim.alarm = null; sim.lights = true;
        for (const g of sim.guards) { g.state = 'round'; g.sus = 0; g.route = null; g.radio = 0; g.carried = false; g.hp = 1; }
        prison.start(sim, emit, 0);
    },
    // What you took grows back: there is always another spoon
    again(sim) {
        for (const t of sim.map.things) if ((t.use === 'pocket' || t.use === 'wear') && !sim.things.some((q) => q.id === t.id)) sim.things.push({ ...t });
        const g = sim.guards[2];
        if (!sim.guards.some((q) => q.drops === 'keycard')) g.drops = 'keycard';
        sim.things = sim.things.filter((t) => t.kind !== 'keycard');
    },
    grabbed(sim, emit) {
        if (sim.boxed) return;
        sim.boxed = true;
        emit('cut', { then: () => { sim.boxed = false; prison.morning(sim, emit, true); }, lines: [['rook', sim.memory.day > 2 ? 'You again. The box is still warm.' : 'Back in the box, Doyle. Empty your pockets.']] });
    },
    // Are you doing something they would run for?
    wrong(sim) {
        const p = sim.player, busy = sim.use && ['dig', 'climb', 'tie'].includes(sim.use.what);
        if (busy || sim.carry.length || sim.alarm) return true;
        if (sim.disguise) return false;
        if (sim.inZone('staff') || sim.inZone('out')) return true;
        if (sim.clock < GRACE) return false;
        if (sim.phase.id === NIGHT) return !sim.inZone('mine');
        return !sim.inZone('hall') && !sim.inZone('mine') && !sim.inZone(sim.phase.zone, p);
    },
    offers(sim, offer) {
        const p = sim.player, m = sim.memory, otto = sim.civs.find((c) => c.otto), night = sim.phase.id === NIGHT;
        if (otto && sim.phase.id !== NIGHT) offer(otto, 22, { what: 'talk', text: 'Talk to Otto', x: otto.x, y: otto.y }, sim.memory.talk ? 4 : -12);
        const gate = sim.doors.find((d) => d.cell && d.tx === 2);
        if (night && !gate.unlocked && sim.pack.includes('file') && sim.inZone('mine')) offer(gate, 30, { what: 'saw', text: 'File through the lock', hold: 3, x: gate.x, y: gate.y }, -10);
        void p; void m;
    },
    // Which of the things on offer make sense right now
    allow(sim, t) {
        const m = sim.memory, own = near(t, sim.mark('y'), 60);
        if (t.kind === 'bed') { if (!own) return null; t.text = sim.phase.id === NIGHT ? 'Sleep until morning' : sim.pack.length ? 'Hide it in the mattress' : m.stash.length ? 'Take it out of the mattress' : null; return t.text; }
        if (t.kind === 'poster') { t.text = m.dug >= 1 ? 'Crawl out' : sim.pack.includes('spoon') ? 'Dig' : 'A loose poster'; t.hold = m.dug >= 1 ? 0.8 : sim.pack.includes('spoon') ? DIG : 0; t.from = m.dug < 1 ? m.dug : 0; return true; }
        if (t.kind === 'bench') return sim.pack.includes('hook') && sim.pack.filter((i) => i === 'sheet').length >= 2;
        if (t.kind === 'wallspot') return sim.pack.includes('rope');
        if (t.kind === 'weights') return m.legs < 4 && !t.tired;
        return true;
    },
    perform(sim, u, emit) {
        const m = sim.memory, p = sim.player, t = u.thing;
        const seen = () => sim.guards.find((g) => g.state !== 'down' && !sim.disguise && sim.crew.sees(g) && Math.hypot(g.x - p.x, g.y - p.y) < 100);
        const pocket = (id) => { sim.pack.push(id); emit('got', { item: id, name: ITEMS[id], x: p.x, y: p.y }); };
        if (u.what === 'talk') {
            const lines = TALK[Math.min(m.talk, TALK.length - 1)];
            m.talk++;
            emit('say', { lines, then: () => { if (m.talk === 1) emit('toast', { text: 'Three ways out. Press M to read them.' }); } });
        } else if (u.what === 'pocket') {
            if (sim.pack.length >= POCKETS) { emit('no', {}); emit('toast', { text: 'Your pockets are full' }); return; }
            const g = seen();
            if (g) { sim.crew.alert(g); emit('bark', { who: 'dispatch', text: 'Hey! Put that back!', mood: 'angry' }); return; }
            pocket(t.item);
            if (t.item !== 'sheet') sim.things.splice(sim.things.indexOf(t), 1); else { t.done = true; t.frame = 'mat'; }
        } else if (u.what === 'bed') {
            if (sim.phase.id === NIGHT) emit('cut', { then: () => prison.morning(sim, emit, false) });
            else if (sim.pack.length) { m.stash.push(...sim.pack); sim.pack = []; emit('toast', { text: 'Safe in the mattress' }); emit('sfx', { name: 'rustle' }); } else { sim.pack = m.stash.splice(0, POCKETS); emit('sfx', { name: 'rustle' }); }
        } else if (u.what === 'dig') {
            if (m.dug >= 1) { const o = sim.mark('U'); emit('cut', { then: () => { p.x = o.x; p.y = o.y; prison.free(sim, emit, 'wall'); } }); return; }
            if (!sim.pack.includes('spoon')) { emit('toast', { text: 'Sand. You could dig here, with something small.' }); return; }
            m.dug = 1;
            emit('dig', { x: t.x, y: t.y });
            emit('bark', { who: 'ray', text: 'That is air. That is actual air.', mood: 'happy' });
        } else if (u.what === 'cake') {
            m.cake = true;
            sim.things.splice(sim.things.indexOf(t), 1);
            emit('say', { lines: [['june', '"Dear Ray. Nino baked it. Chew carefully. June"']], then: () => { if (sim.pack.length < POCKETS) pocket('file'); else m.stash.push('file'); emit('toast', { text: 'A file. It opens your cell at night.' }); } });
        } else if (u.what === 'saw') {
            m.sawn = true;
            sim.doors.find((d) => d.cell && d.tx === 2).unlocked = true;
            emit('unlock', { x: u.x, y: u.y });
        } else if (u.what === 'tie') {
            sim.pack = sim.pack.filter((i) => i !== 'sheet' && i !== 'hook');
            pocket('rope');
        } else if (u.what === 'climb') {
            const o = sim.mark('Y');
            emit('cut', { then: () => { p.x = o.x; p.y = o.y; prison.free(sim, emit, 'yard'); } });
        } else if (u.what === 'lift') {
            t.tired = true; m.legs++;
            sim.perks.legs = 1 + m.legs * 0.05;
            emit('toast', { text: 'You run a little faster' }); emit('sfx', { name: 'reward' });
        }
    },
    free(sim, emit, how) {
        if (sim.free) return;
        sim.free = how; sim.memory.way = how;
        if (sim.pack.includes('duck')) sim.has.add('duck');
        emit('bark', { who: 'otto', text: 'I told you I would hear it. Is that a bus?', mood: 'happy' });
    },
    step(sim, dt, emit) {
        const p = sim.player, m = sim.memory;
        if (sim.boxed) return;
        sim.clock += dt;
        const ph = sim.phase, left = ph.time - sim.clock;
        if (left <= 0 && !sim.free) { if (ph.id === NIGHT) { if (sim.inZone('mine') || !sim.use) prison.morning2(sim, emit); } else prison.start(sim, emit, sim.phaseN + 1); return; }
        if (sim.use?.what === 'dig' && m.dug < 1) {
            m.dug = Math.min(0.999, sim.use.t / DIG);
            sim.scrape = (sim.scrape ?? 0) - dt;
            if (sim.scrape <= 0) { sim.scrape = 0.7; emit('dig', { x: sim.use.x, y: sim.use.y + 6 }); sim.noise(p.x, p.y, 40, 'step'); }
        }
        for (const d of sim.doors) if (d.shut && !near(d, p, 20)) { d.shut = false; d.unlocked = ph.id !== NIGHT || m.sawn && d.tx === 2; }
        // In somebody else's clothes, and out of the gate
        if (!sim.free && sim.inZone('out')) prison.free(sim, emit, 'gate');
        // They give up after a while
        if (sim.alarm && sim.guards.every((g) => g.state !== 'alert' || g.lost > 4.5)) { sim.alarm = null; for (const g of sim.guards) if (g.state === 'alert') { g.state = 'round'; g.sus = 0.2; g.route = null; } emit('toast', { text: 'They lost you' }); }
        // Two lights go over the yard at night, never quite the same way
        sim.beacons = ph.id === NIGHT ? [0, 1].map((k) => ({ x: (15 + Math.sin(sim.time * (0.42 + k * 0.13) + k * 2.4) * 12.5) * 16, y: (21 + Math.sin(sim.time * (0.31 + k * 0.17) + k) * 3.2) * 16, r: 38 })) : [];
        const lit = sim.inZone('yard') && p.y > 17 * 16 && sim.beacons.some((b) => near(b, p, b.r)) && !sim.disguise;
        sim.inLight = Math.max(0, Math.min(1, (sim.inLight ?? 0) + (lit ? dt / 0.55 : -dt)));
        if (sim.inLight >= 1 && !sim.alarm) sim.raise('light', p);
        // What the top of the screen says
        const wait = GRACE - sim.clock, home = sim.inZone(ph.zone);
        sim.objective = sim.free ? 'Take the bus' : sim.alarm ? 'Get out of their sight' : ph.id === NIGHT && sim.clock >= GRACE ? 'Night. Nobody should see you' : ph.text;
        sim.sub = sim.free ? '' : { day: m.day };
        sim.meter = sim.free ? null : { value: left / ph.time, label: ph.name };
        if (!sim.free && !home && wait < 5 && wait > 0 && !sim.warned) { sim.warned = true; emit('bark', { who: 'dispatch', text: 'Doyle! You are not where you should be!', mood: 'angry' }); }
    },
    morning2(sim, emit) { emit('cut', { then: () => prison.morning(sim, emit, !sim.inZone('mine')) }); sim.boxed = true; sim.events.at(-1).then = ((f) => () => { sim.boxed = false; f(); })(sim.events.at(-1).then); },
    goals: [
        { text: 'Do as you are told, and look round', until: (s) => !!s.free, go: (s) => (s.phase.id === NIGHT && s.clock > GRACE || s.inZone(s.phase.zone) ? s.memory.talk || s.phase.id === NIGHT ? null : s.civs.find((c) => c.otto) : s.mark(s.phase.at)) },
        { text: 'Take the bus', leave: true, until: () => false, exit: true },
    ],
    tip: 'Hide what you find in your mattress. They never look there.',
};
