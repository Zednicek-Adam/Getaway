// Looks every room over: are the two pictures the same size, does everything stand on a floor, can you get to all of it,
// and can a careless robot get through? node tools/check_rooms.mjs [room] [--trace]
import { ROOMS } from '../src/content/rooms/index.js';
import { readRoom, T } from '../src/core/foot/map.js';
import { createFootSim } from '../src/core/foot/sim.js';
import { createWalker } from '../src/core/foot/bot.js';

export function lookOver(room) {
    const bad = [], w = room.plan[0].length;
    if (room.plan.length !== room.things.length) bad.push(`plan has ${room.plan.length} rows, things ${room.things.length}`);
    room.plan.forEach((r, y) => { if (r.length !== w) bad.push(`plan row ${y} is ${r.length} wide, not ${w}`); });
    room.things.forEach((r, y) => { if (r.length > w) bad.push(`things row ${y} is ${r.length} wide, more than ${w}`); });
    let map;
    try { map = readRoom(room); } catch (e) { return [...bad, e.message]; }
    const tile = (o) => Math.floor(o.y / 16) * map.w + Math.floor(o.x / 16);
    const stands = (o, what) => {
        const k = map.kind[tile(o)];
        if (k === T.FLOOR || (k === T.COUNTER && /till/.test(what)) || (k === T.DOOR && /^mark/.test(what))) return;
        bad.push(`${what} at ${Math.floor(o.x / 16)},${Math.floor(o.y / 16)} is not on a floor`);
    };
    for (const t of map.things) stands(t, t.id);
    for (const [k, m] of Object.entries(map.marks)) stands(m, `mark ${k}`);
    // Everything you can use must be reachable when all doors are open
    const seen = new Uint8Array(map.w * map.h), todo = [tile(map.start)];
    seen[todo[0]] = 1;
    const door = new Set(map.doors.map((d) => d.i));
    while (todo.length) {
        const i = todo.pop();
        for (const d of [1, -1, map.w, -map.w]) {
            const j = i + d;
            if (j < 0 || j >= seen.length || seen[j] || (map.solid[j] && !door.has(j)) || map.kind[j] === T.VOID) continue;
            seen[j] = 1; todo.push(j);
        }
    }
    const beside = (t) => [0, 1, -1, map.w, -map.w].some((d) => seen[t.i + d]);
    for (const t of map.things) if ((t.use || t.touch) && !beside(t)) bad.push(`nobody can get to ${t.id}`);
    for (const [k, m] of Object.entries(map.marks)) if (!seen[tile(m)]) bad.push(`nobody can get to mark ${k}`);
    if (!map.exit.length) bad.push('no way out');
    return bad;
}

const DULL = ['step', 'door', 'notice', 'use', 'usestop', 'useend', 'grind', 'huh', 'shot', 'spang'];
export function walkThrough(room, { seed = 1, calm = true, seconds = 400, fast = false, brave = false, trace = false, ...o } = {}) {
    const sim = createFootSim(room, { seed, ...o }), go = createWalker(sim, { fast, brave });
    sim.calm = calm;
    let g = null;
    for (let i = 0; i < seconds * 60 && !sim.done && !sim.caught; i++) {
        sim.step(go());
        for (const e of sim.events.splice(0)) {
            if (e.type === 'say') e.then?.();
            if (trace && !DULL.includes(e.type)) console.log(`    ${sim.time.toFixed(1)} ${e.type} ${e.item ?? e.what ?? e.why ?? ''}`);
        }
        if (trace && sim.goal()?.text !== g) { g = sim.goal()?.text; console.log(`  ${sim.time.toFixed(1)} > ${g}`); }
    }
    return { sim, time: sim.time, done: sim.done, caught: sim.caught, goal: sim.goal()?.text };
}

if (process.argv[1]?.endsWith('check_rooms.mjs')) {
    const only = process.argv.slice(2).find((a) => !a.startsWith('--')), trace = process.argv.includes('--trace');
    const say = (r) => `${r.done ? 'out' : r.caught ? 'caught' : `stuck at "${r.goal}"`} ${r.time.toFixed(0)}s${r.sim.alarm ? ` alarm(${r.sim.alarm.why})` : ''}${r.done ? ` $${r.done.cash + r.done.loot}` : ''}`;
    let wrong = 0;
    for (const [id, room] of Object.entries(ROOMS)) {
        if (only && id !== only) continue;
        const bad = lookOver(room);
        wrong += bad.length;
        if (bad.length) { console.log(id, bad); continue; }
        const easy = walkThrough(room, { trace });
        // Ten goes by somebody who pays attention
        const l = Array.from({ length: 10 }, (_, i) => walkThrough(room, { seed: i + 1, calm: false, brave: true, gun: true, ammo: 12, seconds: 200 })), out = l.filter((r) => r.done), stuck = l.find((r) => !r.done && !r.caught);
        if (trace) { const t = {}; for (const r of l) { const k = r.done ? 'out' : `${r.caught ? 'caught' : 'stuck'} at "${r.goal}", alarm ${r.sim.alarm?.why ?? 'no'} ${r.sim.alarm ? (r.time - r.sim.alarm.t).toFixed(0) : ''}s, end ${r.time.toFixed(0)}s, ammo ${r.sim.ammo}, down ${r.sim.stats.knocks}+${r.sim.stats.kills}`; t[k] = (t[k] ?? 0) + 1; } console.log(t); }
        if (!easy.done) wrong++;
        console.log(id.padEnd(14), say(easy).padEnd(40), `brave ${out.length}/10, unseen ${out.filter((r) => !r.sim.alarm).length}, ${(out.reduce((n, r) => n + r.time, 0) / (out.length || 1)).toFixed(0)}s`, stuck ? `stuck at "${stuck.goal}"` : '');
    }
    process.exit(wrong ? 1 : 0);
}
