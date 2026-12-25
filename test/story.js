// Plays the story without pictures: the real streets, the real campaign, a robot at the wheel, and every heist taken as done.
import { createCity } from '../src/core/city/city.js';
import { createCitySim } from '../src/core/city/sim.js';
import { createDriver } from '../src/core/city/bot.js';
import { createCampaign } from '../src/story/campaign.js';
import { REGIONS } from '../src/content/regions.js';
import { wander } from '../dev/autoplay.js';

export async function playStory({ chapters, from = 0, to = chapters.length, seed = 7, calm = true, minutes = 60, log = () => {} }) {
    const world = createCity(), open = new Set(['old']);
    // Everything the chapters before have opened
    for (const c of chapters.slice(0, from)) for (const s of c.steps) (s.open ?? []).forEach((r) => open.add(r));
    const shut = () => REGIONS.map((r) => r.id).filter((id) => !open.has(id));
    const sim = createCitySim(world, { seed, closed: shut(), start: { x: world.places.home.x, y: world.places.home.y, dir: 0 }, perks: { engine: 1, tank: 1, hearts: 0, bombs: 1 } });
    sim.moveTo({ ...world.places.home, dir: 0 });
    sim.calm = calm;
    const drive = createDriver(sim), told = [], done = [], left = [], fails = [];
    let camp = null;
    const now = () => Promise.resolve(true), films = [];
    const host = {
        get sim() { return sim; },
        goal(g) { sim.setGoal(g ? { x: g.x, y: g.y } : null); },
        checkpoint() {}, bark: (...a) => told.push(a), toast: (t) => told.push(['toast', t]), stage(s) { if (s.say) told.push(s.say); }, music() {}, event() {}, flag() {}, weather() {}, sun() {}, pay() {}, earn() {}, give() {}, car() {},
        pace(v) { sim.slow = v; }, film(id) { films.push(id); return now(); }, chapter: now,
        heist(s) { done.push(s.heist); if (s.stars) sim.setStars(s.stars); return now(); },
        open(l) { l.forEach((r) => open.add(r)); sim.setClosed(shut()); }, close(l) { l.forEach((r) => open.delete(r)); sim.setClosed(shut()); },
        place(id) { const p = world.places[id]; sim.moveTo({ x: p.x, y: p.y, dir: 0 }); },
        fail(reason) { fails.push(`${camp.chapter.id} ${camp.step}: ${reason}`); camp.retry(); },
        finished(c) { log(`${c.id} ${(sim.time / 60).toFixed(1)} min`); },
    };
    camp = createCampaign({ chapters, host, at: from });
    if (from) { const c = chapters[from]; if (c.start) host.place(c.start); }
    camp.aim();
    if (chapters[from].start) camp.begin();
    let step = null, began = 0, spare = null;
    for (let i = 0; i < minutes * 3600 && camp.index < to && fails.length < 6; i++) {
        if (camp.state !== 'busy') {
            const key = `${camp.chapter?.id}.${camp.step}`;
            if (camp.hud.timer !== undefined && camp.state === 'play') spare = { key, s: camp.hud.timer, of: camp.target?.spec?.timer }; else if (spare) { left.push(spare); spare = null; }
            if (key !== step) { if (spare && spare.key !== key) { left.push(spare); spare = null; } step = key; began = sim.time; }
            if (sim.time - began > 400) throw new Error(`stuck in ${key} "${camp.hud.objective}" at ${sim.player.cx},${sim.player.cy}`);
            wander(sim, camp, Object.values(world.places).filter((p) => open.has(p.region)), i);
            if (camp.state === 'free' && sim.parked?.id === camp.next?.start) { sim.setStars(0); camp.begin(); continue; }
            const input = drive();
            if (camp.target?.chase) input.boost = sim.nitro > 0.1;
            sim.step(input);
            for (const e of sim.events.splice(0)) { if (e.type === 'bay' && camp.state === 'play' && !camp.target?.goal) sim.setGoal(null);
                if (e.type === 'busted') { camp.fail('Busted.'); continue; } camp.event(e); }
            if (sim.stars && calm && i % 600 === 0) sim.setStars(0);
            camp.tick(1 / 60);
        }
        if (i % 60 === 0 || camp.state === 'busy') await null;
    }
    return { sim, camp, told, films, heists: done, left, fails };
}
