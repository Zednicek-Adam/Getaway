// The host's world, boiled down to what a guest needs to draw it and fill in
// a HUD. The guest builds the same map from the same seed and never steps it:
// applySnapshot writes over whatever moves. Pure, so it's tested without a
// network.

const r2 = (n) => Math.round(n * 100) / 100;

// Fields copied straight across, driver by driver
const DRIVER = ['dir', 'moving', 'waiting', 'halted', 'carried', 'lives', 'armor', 'dents', 'bombs', 'rockets', 'nitros', 'passes', 'riding', 'out', 'hasBag', 'combo'];
const DRIVER_NUM = ['px', 'py', 'h', 'fuel', 'nitro', 'nitroMeter', 'comboTime', 'invuln', 'air', 'score'];

const mover = (m) => ({ i: m.id, x: r2(m.px), y: r2(m.py), d: m.dir });

export function takeSnapshot(w) {
    const snap = {
        t: r2(w.time), s: w.stars, c: r2(w.chase), k: w.clock === undefined ? null : r2(w.clock), st: r2(w.storm),
        w: [w.wallet.bank, w.wallet.upgrades],
        tr: [r2(w.train.head), r2(w.train.v), r2(w.train.stopped), w.train.hp, w.train.dead],
        p: w.players.map((p) => [...DRIVER.map((k) => p[k] ?? null), ...DRIVER_NUM.map((k) => r2(p[k] ?? 0))]),
        u: w.police.units.map((u) => ({ ...mover(u), k: u.kind, s: u.siren, z: r2(u.stun) })),
        rb: w.police.roadblocks.map((r) => [r.id, r.x, r.y, r.vertical]),
        h: w.police.heli ? [r2(w.police.heli.x), r2(w.police.heli.y)] : null,
        cv: w.civilians.map((c) => ({ ...mover(c), l: c.look })),
        q: w.courier && mover(w.courier), v: w.van && mover(w.van),
        dv: w.devils.map(mover), li: w.lights.map(mover),
        pk: [...w.pickups.values()].map((o) => [o.id, o.type, o.x, o.y]),
        bo: w.bombs.map((b) => [b.id, b.x, b.y, r2(b.fuse)]),
        ro: w.rockets.map((o) => [o.id, r2(o.px), r2(o.py), o.dir]),
        ba: w.barrels.map((b) => [b.id, r2(b.px), r2(b.py)]),
        bg: w.bag && [w.bag.x, w.bag.y],
        sh: w.ship && [r2(w.ship.y), r2(w.ship.wait)],
        br: w.map.bridges.map((b) => !!b.up),
    };
    if (w.mission) snap.m = [w.mission.index, w.mission.count, w.mission.masts.map((m) => [m.id, m.x, m.y, m.up])];
    if (w.jobs) snap.j = w.jobs.now;
    return snap;
}

// Keep the same objects where an id carries over, so the view's easing does too
function merge(list, items, fill) {
    const old = new Map(list.map((o) => [o.id, o]));
    return items.map((it) => {
        const o = old.get(it.i) ?? { id: it.i };
        o.px = it.x;
        o.py = it.y;
        o.dir = it.d;
        fill?.(o, it);
        return o;
    });
}

export function applySnapshot(w, s) {
    w.time = s.t;
    w.stars = s.s;
    w.chase = s.c;
    if (s.k !== null) w.clock = s.k;
    w.storm = s.st;
    [w.wallet.bank, w.wallet.upgrades] = s.w;
    [w.train.head, w.train.v, w.train.stopped, w.train.hp, w.train.dead] = s.tr;
    w.train.updateCrossings();
    s.p.forEach((row, i) => {
        const p = w.players[i];
        if (!p) return;
        [...DRIVER, ...DRIVER_NUM].forEach((k, n) => { p[k] = row[n]; });
    });
    w.police.units = merge(w.police.units, s.u, (o, it) => { o.kind = it.k; o.siren = it.s; o.stun = it.z; });
    w.police.roadblocks = s.rb.map(([id, x, y, vertical]) => ({ id, x, y, vertical }));
    w.police.heli = s.h ? { x: s.h[0], y: s.h[1] } : null;
    w.civilians = merge(w.civilians, s.cv, (o, it) => { o.look = it.l; });
    [w.courier] = s.q ? merge(w.courier ? [w.courier] : [], [s.q]) : [null];
    [w.van] = s.v ? merge(w.van ? [w.van] : [], [s.v]) : [null];
    w.devils = merge(w.devils, s.dv);
    w.lights = merge(w.lights, s.li);
    w.pickups = new Map(s.pk.map(([id, type, x, y]) => [`${x},${y}`, { id, type, x, y }]));
    w.bombs = s.bo.map(([id, x, y, fuse]) => ({ id, x, y, fuse }));
    w.rockets = s.ro.map(([id, px, py, dir]) => ({ id, px, py, dir }));
    w.barrels = s.ba.map(([id, px, py]) => ({ id, px, py }));
    w.bag = s.bg ? { x: s.bg[0], y: s.bg[1] } : null;
    if (s.sh && w.ship) [w.ship.y, w.ship.wait] = s.sh;
    s.br.forEach((up, i) => { w.map.bridges[i].up = up; });
    if (w.jobs) w.jobs.now = s.j ?? null;
    if (s.m && w.mission) {
        w.mission.index = s.m[0];
        w.mission.count = s.m[1];
        w.mission.masts = s.m[2].map(([id, x, y, up]) => ({ id, x, y, up }));
    }
}
