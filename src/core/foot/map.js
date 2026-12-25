// Reads a room. A room is drawn as two pictures of letters, the same size: `plan` for the walls and floors,
// `things` for what stands on them. One letter is one tile of 16 px.
//
// plan      space nothing     # wall     " wall of glass (you can see through)     = counter (you can see over)
//           . , : ; ~ floors, named by the room's `floors`
//           + door    * locked door (key or lock picks)     % vault door     & gate of bars (key)
// things    @ you     X where the loot goes, and the way out     a-z points for guards to walk between
//           everything else is in THINGS below, or in the room's own `key`
// doors     {'x,y': {key: 'blue', noPick: true, ...}} what is special about one of them
import { TILE } from '../constants.js';

export const T = { VOID: 0, WALL: 1, GLASS: 2, COUNTER: 3, FLOOR: 4, DOOR: 5, LOCKED: 6, VAULT: 7, GATE: 8 };
const PLAN = { ' ': T.VOID, '#': T.WALL, '"': T.GLASS, '=': T.COUNTER, '+': T.DOOR, '*': T.LOCKED, '%': T.VAULT, '&': T.GATE };
const FLOORS = ['.', ',', ':', ';', '~'];

// solid: you walk round it. tall: nobody sees past it. use: what E does. hold: for how long, in seconds
export const THINGS = {
    S: { kind: 'safe', solid: true, use: 'safe', hold: 2.4 },
    $: { kind: 'cash', touch: true, value: 60 },
    B: { kind: 'bag', use: 'bag', value: 400 },
    G: { kind: 'gold', use: 'bag', value: 900 },
    K: { kind: 'keycard', touch: true, key: 'red' },
    Q: { kind: 'bluecard', touch: true, key: 'blue' },
    C: { kind: 'console', solid: true, use: 'console', hold: 1.1 },
    F: { kind: 'fuse', solid: true, use: 'fuse', hold: 0.7 },
    H: { kind: 'locker', solid: true, tall: true, use: 'hide' },
    M: { kind: 'medkit', use: 'heal', hold: 0.9 },
    A: { kind: 'ammo', touch: true, ammo: 6 },
    E: { kind: 'till', solid: true, use: 'till', hold: 0.7, value: 120 },
    T: { kind: 'desk', solid: true },
    D: { kind: 'cabinet', solid: true },
    P: { kind: 'plant', solid: true },
    R: { kind: 'shelf', solid: true, tall: true },
    L: { kind: 'lamp', solid: true },
    V: { kind: 'vending', solid: true, tall: true },
    W: { kind: 'cooler', solid: true },
    O: { kind: 'chair' },
    J: { kind: 'sofa', solid: true },
    I: { kind: 'column', solid: true, tall: true },
    N: { kind: 'crate', solid: true },
    Y: { kind: 'boxes', solid: true, tall: true },
    Z: { kind: 'deposit', solid: true, use: 'deposit', hold: 1.2, value: 150 },
    '-': { kind: 'rope', solid: true },
    '^': { kind: 'camera', a: -Math.PI / 2 }, _: { kind: 'camera', a: Math.PI / 2 }, '<': { kind: 'camera', a: Math.PI }, '>': { kind: 'camera', a: 0 },
    '!': { kind: 'laser' },
    0: { kind: 'car', solid: true, wide: 2 },
};

export function readRoom(room) {
    const plan = room.plan.map((r) => [...r]), stuff = room.things.map((r) => [...r]);
    const h = plan.length, w = Math.max(...plan.map((r) => r.length));
    const kind = new Uint8Array(w * h), floor = new Array(w * h).fill(null), solid = new Uint8Array(w * h), tall = new Uint8Array(w * h);
    const marks = {}, things = [], exit = [], doors = [], cameras = [];
    const lasers = [];
    let start = { x: 0, y: 0 };
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? T.VOID : kind[y * w + x]);
    const mid = (x, y) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });

    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ch = plan[y][x] ?? ' ', i = y * w + x, f = FLOORS.indexOf(ch);
        kind[i] = f >= 0 ? T.FLOOR : PLAN[ch] ?? T.VOID;
        if (f >= 0) floor[i] = room.floors[f];
        if (kind[i] !== T.FLOOR && kind[i] !== T.DOOR) solid[i] = 1;
        if ([T.WALL, T.VOID, T.VAULT, T.DOOR, T.LOCKED].includes(kind[i])) tall[i] = 1;
    }
    // Doors, counters and gates stand on the floor of whoever is next to them
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (floor[i] || kind[i] === T.VOID || kind[i] === T.WALL || kind[i] === T.GLASS) continue;
        floor[i] = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => (at(x + a, y + b) === T.FLOOR ? floor[(y + b) * w + x + a] : null)).find(Boolean) ?? room.floors[0];
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if ([T.DOOR, T.LOCKED, T.VAULT, T.GATE].includes(kind[i])) {
            // Walls to the left and right: you walk through it up or down
            const across = (at(x - 1, y) !== T.FLOOR && at(x + 1, y) !== T.FLOOR);
            doors.push({ tx: x, ty: y, i, ...mid(x, y), kind: { [T.DOOR]: 'door', [T.LOCKED]: 'locked', [T.VAULT]: 'vault', [T.GATE]: 'gate' }[kind[i]], across, open: 0, key: kind[i] === T.VAULT ? 'vault' : 'red', ...room.doors?.[`${x},${y}`] });
        }
        const ch = stuff[y]?.[x];
        if (!ch || ch === ' ' || ch === '.') continue;
        const c = mid(x, y);
        if (ch === '@') { start = c; continue; }
        if (ch === 'X') { exit.push({ tx: x, ty: y, i, ...c }); continue; }
        if (/[a-z]/.test(ch) && !room.key?.[ch]) { marks[ch] = c; continue; }
        const spec = room.key?.[ch] ?? THINGS[ch];
        if (!spec) throw new Error(`${room.id}: nobody knows what '${ch}' is (${x}, ${y})`);
        if (spec.mark) { marks[spec.mark] = c; if (!spec.kind) continue; }
        if (spec.kind === 'camera') { cameras.push({ ...c, a0: spec.a, a: spec.a, sus: 0, id: `c${x}_${y}`, off: false }); continue; }
        if (spec.kind === 'laser') { lasers.push({ tx: x, ty: y, i, ...c }); continue; }
        things.push({ ...spec, ch, id: `${spec.kind}_${x}_${y}`, tx: x, ty: y, i, ...c });
        if (spec.solid) for (let k = -(spec.wide ?? 0); k <= (spec.wide ?? 0); k++) solid[i + k] = 1;
        if (spec.tall) tall[i] = 1;
    }
    // A run of laser letters is one beam between two walls
    const beams = [];
    const has = new Set(lasers.map((l) => l.i));
    for (const l of lasers) {
        const wide = has.has(l.i - 1) || has.has(l.i + 1);
        if (wide ? has.has(l.i - 1) : has.has(l.i - w)) continue;
        let n = 1;
        while (has.has(l.i + n * (wide ? 1 : w))) n++;
        beams.push({ x0: wide ? l.tx * TILE : l.x, y0: wide ? l.y : l.ty * TILE, x1: wide ? (l.tx + n) * TILE : l.x, y1: wide ? l.y : (l.ty + n) * TILE, wide, on: true, k: beams.length });
    }
    return { w, h, kind, floor, solid, tall, marks, things, exit, doors, cameras, beams, start, at, W: w * TILE, H: h * TILE };
}
