// Plays every scene and script without a game around them.
//   ?scene=skyline&lit=4            one scene; &still=1 stops the clock (window.at(t) draws)
//   ?play=intro                     one script, over an empty city (shots of the real city need the game:
//                                   open the game and call game.director.play('docks_intro') in the console)
import { createStage } from '../src/cinema/stage.js';
import { createDirector } from '../src/cinema/index.js';
import { SCENES } from '../src/cinema/scenes/index.js';
import { STORY } from '../src/content/story/index.js';
import { createUI } from '../src/ui/index.js';

const q = Object.fromEntries(new URLSearchParams(location.search));
const base = import.meta.env.BASE_URL;
const root = document.getElementById('ui');
const value = (v) => (v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v);
const every = (step) => { let last = performance.now(); const loop = (n) => { step(Math.min(0.1, (n - last) / 1000)); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); };

if (q.scene) {
    const stage = createStage(root, { base });
    const { scene, still, bars = 0, ...rest } = q;
    await stage.show(scene, Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, value(v)])), { cut: true });
    window.stage = stage;
    window.at = (t) => { stage.update(t - stage.time); stage.draw({ bars: Number(bars) }); };
    window.at(0.01);
    if (!still) every((dt) => { stage.update(dt); stage.draw({ bars: Number(bars) }); });
} else {
    const ui = createUI(root, { settings: {} });
    const director = window.director = createDirector({ root, ui, base });
    every((dt) => director.update(dt));
    if (q.play) director.play(q.play);
}
const menu = document.getElementById('menu');
const link = (text, href) => { const a = document.createElement('a'); a.textContent = text; a.href = href; menu.append(a); };
for (const id of Object.keys(SCENES)) link(id, `?scene=${id}`);
for (const id of Object.keys(STORY)) link(`> ${id}`, `?play=${id}`);
if (!q.scene && !q.play) menu.style.opacity = 1;
window.SCENES = SCENES;
window.ready = true;
