// Plays every scene and script without a game around them. ?scene=skyline&lit=4  or  ?play=intro ; &still=1 stops the clock (window.at(t) draws)
import '@fontsource/jersey-10/latin-400.css';
import { createStage } from '../src/cinema/stage.js';
import { SCENES } from '../src/cinema/scenes/index.js';

const q = Object.fromEntries(new URLSearchParams(location.search));
const base = import.meta.env.BASE_URL;
const root = document.getElementById('root');
const value = (v) => (v === 'true' ? true : v === 'false' ? false : v === 'null' ? null : v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v);

if (q.scene) {
    const stage = createStage(root, { base });
    const { scene, still, bars = 0, ...rest } = q;
    const params = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, value(v)]));
    await stage.show(scene, params, { cut: true });
    window.stage = stage;
    window.at = (t) => { stage.update(t - stage.time); stage.draw(Number(bars)); };
    window.at(0.01);
    window.ready = true;
    if (!still) { let last = performance.now(); const loop = (n) => { stage.update((n - last) / 1000); last = n; stage.draw(Number(bars)); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
window.SCENES = SCENES;
