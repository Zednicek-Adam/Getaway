// Look at any corner of the city: /Getaway/dev/city.html?x=8&y=50&lit=1&h=500 (x, y in cells)
import { createRenderer } from '../src/render/index.js';
import { buildCity } from '../src/core/city/build.js';
import { CELL } from '../src/core/constants.js';
import { lookOf } from '../src/core/city/plan.js';
import { REGION } from '../src/content/regions.js';
const q = new URLSearchParams(location.search), n = (k, d) => Number(q.get(k) ?? d);
const world = buildCity(n('seed', 7));
const r = createRenderer(document.getElementById('c'), { auto: false });
r.height = n('h', 500);
await r.load('/Getaway/art/');
r.setWorld(world);
const place = world.places[q.get('at')];
const x = place ? place.x : n('x', 8), y = place ? place.y - 1 : n('y', 50);
const region = REGION[lookOf(x, y)];
let t = 0;
function frame() {
    t += 1 / 60;
    r.draw({ time: t, cam: { x: (x + 0.5) * CELL, y: (y + 0.5) * CELL, zoom: n('zoom', 1) }, region: { ambient: region.ambient, key: region.key }, weather: { rain: n('rain', 0), wet: n('wet', 0.5), snow: n('snow', 0), sun: n('sun', 0), fog: n('fog', 0) },
        power: new Float32Array(81).fill(n('lit', 1)), gates: new Uint8Array(world.gates.length).fill(n('open', 1)), sprites: [], lights: [], goals: [] });
    window.ready = t > 0.3;
    requestAnimationFrame(frame);
}
frame();
window.r = r; window.world = world;
