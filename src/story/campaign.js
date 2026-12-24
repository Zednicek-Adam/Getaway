// The story as a machine: chapters are lists of steps, and this walks through them. It knows nothing of pictures or pages;
// whoever runs it (the game, or a test) hands it a `host` that can speak, show films and open doors.
//
// chapter  {id, title, act, start: place, hook: 'what the free city says', call?: [who, text], steps: [...], reward?: {car, paint}}
//
// Steps that take no time
//   {open: ['docks']}  {close: [...]}  {car: 'bus' | null}  {stars: 2, floor?}  {pay: 300, to}  {earn: 500}  {give: {...}}  {place: 'garage'}
//   {power: {neon: 0}}  light in a district, 0..1
//   {weather: kind | null}  {bark: [who, text, mood]}  {toast: text}  {flag: name}  {calm: bool}  {quiet: bool}
// Steps you wait for
//   {say: [[who, text, mood?], ...]}  {film: id, params?}  {title: big, small?}  {prize: {small, name, text, car}}
// Steps you play (each one is a place to start again from when it goes wrong)
//   {drive: place, text, timer?, clean?, tip?}     stop there. clean: not while the police are after you
//   {tour: [place, ...], text, timer?}             pass by all of them, in order
//   {lose: 2, text?}                               two stars (or what you have); get rid of them
//   {collect: 12, what: 'coin' | 'cash', text, timer?}
//   {ram: 1, van: {...spawn options}, text, timer?}     stop money trucks, or somebody who runs
//   {survive: 40, stars: 4, text}
//   {heist: room, text?, stars?}                   go in; comes back when it is done
import { centre } from '../core/constants.js';

const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
export const LINE = 3;      // most turns of phrase in one go; tests check it

export function createCampaign({ chapters, host, at = 0, step = 0, done = [] }) {
    let token = 0, live = null, tries = 0;
    const c = {
        state: 'free',              // 'free' | 'busy' (talking, films, inside) | 'play'
        index: at, step, done: new Set(done), hud: {}, goals: [], target: null,
        get chapter() { return chapters[c.index] ?? null; },
        get next() { return c.state === 'free' ? chapters[c.index] ?? null : null; },
        get over() { return c.index >= chapters.length; },
        get tries() { return tries; },
    };
    const sim = () => host.sim;
    const place = (id) => { const p = sim().city.places[id]; if (!p) throw new Error(`no place called ${id}`); return p; };

    // ---- steps that are played: return {tick(dt) -> true when done, event(e), hud, goal}
    const timed = (s, o) => {
        let left = s.timer ?? null;
        const { tick } = o;
        return Object.assign(o, {
            tick(dt) {
                if (left !== null) { left -= dt; c.hud.timer = Math.max(0, left); if (left <= 0) { fail(s.late ?? 'Too late.', s.tip); return false; } }
                return tick(dt);
            },
        });
    };
    const PLAY = {
        drive(s) {
            const p = place(s.drive);
            return timed(s, {
                goal: p, arrow: s.kind ?? 'go',
                tick() {
                    const hot = sim().stars > 0 && s.clean;
                    c.hud.objective = hot ? 'Lose the police first' : s.text;
                    return sim().parked?.id === s.drive && !hot;
                },
            });
        },
        tour(s) {
            let i = 0;
            const now = () => place(s.tour[i]);
            const o = timed(s, {
                goal: now(), arrow: 'go',
                tick() {
                    const p = now();
                    c.hud.progress = { n: i, of: s.tour.length };
                    if (!near({ x: centre(p.x), y: centre(p.y) + 64 }, sim().player, 80)) return false;
                    host.event?.('check');
                    if (++i >= s.tour.length) return true;
                    o.goal = now(); host.goal(o.goal);
                    return false;
                },
            });
            return o;
        },
        lose(s) {
            sim().setStars(Math.max(sim().stars, s.lose));
            return timed(s, { tick() { return sim().stars === 0; } });
        },
        collect(s) {
            let n = 0;
            if (s.drop) for (const q of s.drop) sim().addItem('cash', q[0], q[1], { own: true, value: q[2] ?? 100 });
            return timed(s, {
                event(e) { if (e.type === s.what || (s.what === 'cash' && e.type === 'item' && e.item.kind === 'cash')) n++; },
                tick() { c.hud.progress = { n: Math.min(n, s.collect), of: s.collect }; return n >= s.collect; },
            });
        },
        ram(s) {
            const vans = [];
            const more = () => vans.push(sim().spawnVan({ ...s.van, tag: 'story' }));
            for (let i = 0; i < (s.at ?? 1); i++) more();
            let down = 0;
            const o = timed(s, {
                arrow: 'smash', chase: true,
                event(e) { if (e.type === 'vandown' && e.van.tag === 'story') { down++; if (down + vans.filter((v) => !v.dead).length < s.ram) more(); } if (e.type === 'wreck' && e.car.tag === 'story') { down++; } },
                tick() {
                    const v = vans.filter((q) => !q.dead).sort((a, b) => Math.hypot(a.x - sim().player.x, a.y - sim().player.y) - Math.hypot(b.x - sim().player.x, b.y - sim().player.y))[0];
                    o.at = v ?? null;
                    if (v) host.goal({ x: v.cx, y: v.cy, moving: true });
                    c.hud.progress = s.ram > 1 ? { n: down, of: s.ram } : v ? { value: v.hp / v.maxHp, label: s.label } : null;
                    return down >= s.ram;
                },
            });
            return o;
        },
        survive(s) {
            let left = s.survive;
            sim().setStars(s.stars ?? 3); sim().floor = s.stars ?? 3;
            return { tick(dt) { left -= dt; c.hud.timer = Math.max(0, left); if (left <= 0) { sim().floor = 0; return true; } return false; } };
        },
    };
    const NOW = {
        open: (s) => host.open(s.open), close: (s) => host.close(s.close), car: (s) => host.car(s.car), pay: (s) => host.pay(s.pay, s.to), earn: (s) => host.earn(s.earn), give: (s) => host.give(s.give),
        stars: (s) => { sim().floor = s.floor ?? 0; sim().setStars(s.stars); }, place: (s) => host.place(s.place), weather: (s) => host.weather(s.weather), bark: (s) => host.bark(...s.bark), toast: (s) => host.toast(s.toast),
        flag: (s) => host.flag?.(s.flag), calm: (s) => { sim().calm = s.calm; }, quiet: (s) => { sim().noPatrols = s.quiet; }, music: (s) => host.music?.(s.music), power: (s) => host.power(s.power),
    };
    const WAIT = {
        say: (s) => host.say(s.say), film: (s) => host.film(s.film, s.params), title: (s) => host.title(s), heist: (s) => host.heist(s), prize: (s) => host.prize(s.prize),
    };
    const kindOf = (s) => { for (const k in s) if (k in PLAY || k in NOW || k in WAIT) return k; throw new Error(`a step nobody knows: ${Object.keys(s)}`); };

    function begin(i) {
        const mine = ++token, ch = chapters[c.index];
        live = null;
        c.hud = {}; c.target = null;
        c.step = i;
        const s = ch.steps[i];
        if (!s) { finish(); return; }
        const kind = kindOf(s);
        if (kind in NOW) { NOW[kind](s); begin(i + 1); return; }
        if (kind in WAIT) {
            c.state = 'busy';
            if (kind === 'heist') host.checkpoint(c.index, i);
            WAIT[kind](s).then((ok) => {
                if (mine !== token) return;
                tries = 0;
                if (ok !== false) begin(i + 1);
            });
            return;
        }
        host.checkpoint(c.index, i);
        c.state = 'play';
        c.hud.objective = s.text ?? (kind === 'lose' ? 'Lose the police' : '');
        live = PLAY[kind](s);
        live.spec = s;
        host.goal(live.goal ?? null);
        c.target = live;
        host.stage?.(s, kind);
    }
    function finish() {
        const ch = chapters[c.index];
        c.done.add(ch.id);
        c.index++; c.step = 0;
        c.state = 'free'; c.hud = {}; live = null; c.target = null;
        tries = 0;
        host.finished(ch);
        aim();
    }
    // Between chapters the gold line leads to the next one
    function aim() {
        const ch = chapters[c.index];
        if (c.state !== 'free') return;
        host.goal(ch?.start ? place(ch.start) : null);
        if (ch && !ch.start) start();
    }
    async function start() {
        const ch = chapters[c.index];
        c.state = 'busy';
        const mine = ++token;
        await host.chapter(ch);
        if (mine === token) begin(0);
    }
    function fail(reason, tip) {
        if (c.state === 'free') return;
        tries++;
        token++;
        live = null;
        c.state = 'busy';
        host.fail(reason, tries > 1 ? tip : null);
    }

    return Object.assign(c, {
        fail, aim,
        // Go again from the last thing you had to do
        retry() { begin(c.step); },
        resume() { if (c.step > 0) begin(c.step); else aim(); },
        event(e) {
            live?.event?.(e);
            if (c.state !== 'free' || e.type !== 'bay') return false;
            const ch = chapters[c.index];
            if (ch && e.place === ch.start) { if (sim().stars > 0) { host.toast('Lose the police first'); return true; } start(); return true; }
            return false;
        },
        tick(dt) {
            if (!live) return;
            const mine = token, was = c.step;
            if (live.tick(dt) && mine === token) { host.event?.('step'); begin(was + 1); }
        },
        // Give up for now: the chapter waits where it began
        abandon() { token++; live = null; tries = 0; c.state = 'free'; c.step = 0; c.hud = {}; c.target = null; sim().floor = 0; aim(); },
        // For tests and the curious
        jump(index, stepAt = 0) { token++; c.index = index; c.step = stepAt; c.state = 'free'; live = null; if (stepAt) begin(stepAt); else aim(); },
        begin: () => start(),
    });
}
