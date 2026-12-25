// A room as a picture: /dev/inside.html?room=bank_old&t=3&dark=1&alarm=1&bot=8
import { ROOMS } from '../src/content/rooms/index.js';
import { createFootSim } from '../src/core/foot/sim.js';
import { createRenderer } from '../src/gfx/renderer.js';
import { createArt } from '../src/gfx/world.js';
import { createRoomWorld } from '../src/gfx/interior.js';
import { createFootView, footTarget } from '../src/app/footView.js';
import { createCamera } from '../src/app/camera.js';
const q = new URLSearchParams(location.search), err = document.getElementById('e');
addEventListener('error', (e) => { err.textContent += e.message + '\n' + (e.error?.stack ?? '') + '\n'; });
const r = createRenderer(document.getElementById('c'), { auto: false });
r.height = +(q.get('h') ?? 340); r.resize();
const art = createArt(r), room = ROOMS[q.get('room') ?? 'bank_old'], sim = createFootSim(room, { seed: 2, look: room.look ?? 'dan_mask', gun: q.has('gun') });
const world = createRoomWorld(room, sim.map), view = createFootView(art), cam = createCamera();
r.setWorld(world);
if (q.has('x')) { sim.player.x = (+q.get('x') + 0.5) * 16; sim.player.y = (+q.get('y') + 0.5) * 16; }
for (let i = 0; i < +(q.get('t') ?? 2) * 60; i++) { sim.step(); sim.events.length = 0; }
if (q.has('dark')) { sim.lights = false; sim.lightsAt = 1e9; }
if (q.has('alarm')) sim.raise('test');
cam.setBounds({ x0: -20, y0: -20, x1: world.size[0] + 20, y1: world.size[1] + 20 }); cam.snap(sim.player);
let t = 0;
(function frame() {
    t += 1 / 60;
    sim.step(); sim.events.length = 0;
    r.fx.update(1 / 60); cam.update(1 / 60, sim.player, r.view);
    r.draw(view.build(sim, { time: t, cam: cam.view, world, target: footTarget(sim), car: { kind: 'estate' } }));
    requestAnimationFrame(frame);
})();
window.G = { r, sim, art };
