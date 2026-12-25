// The city as a picture: /dev/night.html?x=10&y=10&rain=1&sun=0&h=480&stars=3&drive=1
import { createCity } from '../src/core/city/city.js';
import { createCitySim } from '../src/core/city/sim.js';
import { createDriver } from '../src/core/city/bot.js';
import { createRenderer } from '../src/gfx/renderer.js';
import { createArt, createCityWorld } from '../src/gfx/world.js';
import { createCityView } from '../src/app/cityView.js';
import { createCamera } from '../src/app/camera.js';
import { centre } from '../src/core/constants.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? +q.get(k) : d);
const err = document.getElementById('e');
addEventListener('error', (e) => { err.textContent += e.message + '\n' + (e.error?.stack ?? '') + '\n'; });
const canvas = document.getElementById('c');
const T0 = performance.now(), city = createCity(), r = createRenderer(canvas, { auto: false });
const T1 = performance.now();
if (q.has('h')) r.height = num('h');
r.resize();
const art = createArt(r), world = createCityWorld(city, art);
const T2 = performance.now();
r.setWorld(world);
console.log('shaders', Math.round(T1 - T0), 'paint', Math.round(T2 - T1), 'upload', Math.round(performance.now() - T2));
const view = createCityView(art), place = city.places[q.get('at')];
const at = place ? { x: place.x, y: place.y, dir: 0 } : { x: num('x', 21), y: num('y', 50), dir: num('dir', 0) };
const sim = createCitySim(city, { start: at, seed: num('seed', 3), car: q.get('car') ?? 'estate', calm: true });
sim.moveTo(at);
if (num('stars', 0)) { sim.setStars(num('stars')); sim.floor = num('stars'); }
const goal = city.places[q.get('to') ?? 'bank_docks'];
sim.setGoal(goal);
const drive = createDriver(sim), cam = createCamera();
cam.setBounds(city.bounds); cam.snap(sim.player);
if (q.has('drive')) { sim.press(1); for (let i = 0; i < num('drive') * 60; i++) { sim.step(drive()); sim.events.length = 0; } cam.snap(sim.player); }
window.G = { r, sim, world, city, view, art };
let t = 0, frames = 0, spent = 0;
function frame() {
    t += 1 / 60;
    const a = performance.now(), p = sim.player;
    if (q.has('drive')) { sim.step(drive()); sim.events.length = 0; } else sim.time += 1 / 60;
    r.fx.k = 0.625; r.fx.update(1 / 60);
    const size = r.view;
    cam.update(1 / 60, p, { w: size.w / 0.625, h: size.h / 0.625 });
    r.draw(view.build(sim, { time: t, cam: { ...cam.view }, weather: { rain: num('rain', 0), snow: num('snow', 0), fog: num('fog', 0), wind: [0.3, 0] }, sun: num('sun', 0), size, goals: [{ x: centre(goal.x), y: centre(goal.y), kind: 'go' }] }));
    if (frames % 10 === 0) { r.gl.finish(); }
    spent += performance.now() - a; frames++;
    window.ms = spent / frames;
    requestAnimationFrame(frame);
}
frame();
document.title = 'ready';
