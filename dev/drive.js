// The streets alone, without a story: /Getaway/dev/drive.html?at=garage&to=bank_old&stars=3&bot=1
import { createRenderer } from '../src/render/index.js';
import { buildCity } from '../src/core/city/build.js';
import { createCitySim } from '../src/core/city/sim.js';
import { createDriver } from '../src/core/city/bot.js';
import { STEP } from '../src/core/constants.js';
import { createStage } from '../src/app/stage.js';
import { createCityView, regionAt } from '../src/app/cityView.js';
import { createCamera } from '../src/app/camera.js';
import { createWeather } from '../src/app/weather.js';
import { createControls } from '../src/app/controls.js';
import VEHICLES from '../src/content/vehicles.json';

const q = new URLSearchParams(location.search), n = (k, d) => Number(q.get(k) ?? d);
const world = buildCity(7);
const r = createRenderer(document.getElementById('c'), { auto: false });
r.height = n('h', 440);
const cars = await fetch('/Getaway/art/vehicles.json').then((x) => x.json());
await r.load('/Getaway/art/');
r.setWorld(world);
const stage = createStage({ paint: cars.paint, vehicles: VEHICLES }), view = createCityView(stage), cam = createCamera(), weather = createWeather();
const controls = createControls({ ui: { touch: {}, device: 'keys' }, onPause() {}, onMap() {} });
controls.active = true;
cam.setBounds(world.bounds);
const from = world.places[q.get('at') ?? 'garage'];
const sim = createCitySim(world, { seed: n('seed', 3), start: { x: from.x, y: from.y, dir: 0 }, car: q.get('car') ?? 'wren', perks: { bombs: 3 } });
const names = Object.keys(world.places);
const go = (id) => sim.setGoal(world.places[id]);
sim.moveTo({ x: from.x, y: from.y, dir: 0 });
sim.press(1);
go(q.get('to') ?? 'bank_old');
if (n('stars', 0)) sim.setStars(n('stars', 0));
cam.snap(sim.player);
const bot = q.get('bot') ? createDriver(sim) : null;
let acc = 0, last = performance.now(), time = 0;
const log = [];
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now; time += dt; acc += dt;
    const c = controls.read();
    let first = true;
    while (acc >= STEP) {
        acc -= STEP;
        sim.step(bot ? bot() : { press: first ? c.press : [], held: c.held, boost: c.fast, item: first && c.gun });
        first = false;
        for (const e of sim.events) { if (e.type !== 'cell' && e.type !== 'coin') log.push(e.type); if (e.type === 'bay') { sim.press(1); go(names[(names.indexOf(e.place) + 5) % names.length]); } }
        sim.events.length = 0;
    }
    r.fx.update(dt);
    weather.update(dt, regionAt(sim.player.x, sim.player.y).weather);
    cam.update(dt, sim.player, r.view, {});
    r.draw(view.build(sim, { time, dt, cam: cam.view, weather: weather.out, size: r.view, behind: acc, goals: sim.goal ? [{ x: (sim.goal.x + .5) * 64, y: (sim.goal.y + .5) * 64, r: 22, kind: 'go' }] : [] }));
    window.ready = time > n('t', 2);
}
requestAnimationFrame(frame);
Object.assign(window, { r, sim, world, log, cam });
