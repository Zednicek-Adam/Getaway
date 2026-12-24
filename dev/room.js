// One room alone: /Getaway/dev/room.html?room=bank_old&x=10&y=8&h=300&gun=1&do=act
import { createRenderer } from '../src/render/index.js';
import { createRoomWorld } from '../src/render/room.js';
import { createFootSim } from '../src/core/foot/sim.js';
import { STEP } from '../src/core/constants.js';
import { createStage } from '../src/app/stage.js';
import { createFootView, footTarget } from '../src/app/footView.js';
import { createCamera } from '../src/app/camera.js';
import { createControls } from '../src/app/controls.js';
import VEHICLES from '../src/content/vehicles.json';

const rooms = Object.assign({}, ...Object.values(import.meta.glob('../src/content/rooms/*.js', { eager: true })));
const q = new URLSearchParams(location.search), n = (k, d) => Number(q.get(k) ?? d);
const room = rooms[q.get('room') ?? 'bank_old'];
const r = createRenderer(document.getElementById('c'), { auto: false });
r.height = n('h', 300);
const cars = await fetch('/Getaway/art/vehicles.json').then((x) => x.json());
await r.load('/Getaway/art/');
const sim = createFootSim(room, { seed: n('seed', 3), gun: q.has('gun') });
r.setWorld(createRoomWorld(room, sim.map));
if (q.has('x')) { sim.player.x = (n('x', 0) + 0.5) * 16; sim.player.y = (n('y', 0) + 0.5) * 16; }
if (q.has('dark')) { sim.lights = false; sim.lightsAt = 1e9; }
if (q.has('calm')) sim.calm = true;
const stage = createStage({ paint: cars.paint, vehicles: VEHICLES }), view = createFootView(stage), cam = createCamera();
const controls = createControls({ ui: { touch: {}, device: 'keys' }, onPause() {}, onMap() {} });
controls.active = true;
cam.setBounds({ x0: -40, y0: -30, x1: sim.map.W + 40, y1: sim.map.H + 20 });
cam.snap(sim.player);
for (let i = 0; i < n('skip', 0) * 60; i++) sim.step({});
const label = document.getElementById('t');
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
        sim.step({ ...c, act: first && c.act, gun: first && c.gun });
        first = false;
        for (const e of sim.events) if (e.type !== 'step') log.push(e.type);
        sim.events.length = 0;
    }
    r.fx.update(dt);
    cam.update(dt, sim.player, r.view, {});
    r.draw(view.build(sim, { time, dt, cam: cam.view, size: r.view, target: footTarget(sim) }));
    label.textContent = `${sim.goal()?.text ?? ''}\n${'♥'.repeat(sim.hearts)}  bags ${sim.bags}  $${sim.cash + sim.loot}  ${sim.police !== null ? `police ${sim.police.toFixed(0)}` : ''}\n${sim.prompt ? `[E] ${sim.prompt.text}${sim.use ? ` ${(sim.use.t / sim.use.hold * 100).toFixed(0)}%` : ''}` : ''}\n${log.slice(-6).join(' ')}${sim.caught ? '\nCAUGHT' : sim.done ? '\nDONE' : ''}`;
    window.ready = time > n('t', 1.5);
}
requestAnimationFrame(frame);
Object.assign(window, { r, sim, log, cam });
