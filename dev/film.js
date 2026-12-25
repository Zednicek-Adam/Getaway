// Films without the game. A still: /dev/film.html?set=kitchen&v={"heater":1}&cast=[["dan",-60,1,"table"]]&k=1&x=0&y=-88
// A whole scene: ?play=supper (&manual=1: nothing moves until somebody calls await window.go(seconds))
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '../src/ui/base.css';
import { createDirector } from '../src/film/index.js';
import { createSubs } from '../src/ui/subs.js';

const q = new URLSearchParams(location.search), err = document.getElementById('e'), root = document.getElementById('ui');
addEventListener('error', (e) => { err.textContent += `${e.message}\n${e.error?.stack ?? ''}\n`; });
root.className = 'ui'; root.dataset.device = 'keys';
root.style.setProperty('--f', `${Math.max(15, Math.min(26, innerHeight * 0.024))}px`);
const subs = createSubs(root), d = createDirector({ root, ui: {}, audio: null, subs }), n = (k, v) => +(q.get(k) ?? v);
const real = console.error; console.error = (...a) => { err.textContent += `${a.map((x) => x?.stack ?? x).join(' ')}\n`; real(...a); };
window.d = d;
if (q.get('play')) {
    let over = false;
    d.play(q.get('play')).then(() => { over = true; });
    window.go = async (s) => { for (let i = 0; i < s * 30 && !over; i++) { d.update(1 / 30); for (let k = 0; k < 4; k++) await null; } d.stage.redraw(); d.stage.draw(0); return over; };
    // seconds at which something is said, and how long the whole thing takes
    window.length = async () => { let t = 0; const at = []; let was = ''; while (!over && t < 240) { d.update(1 / 30); for (let k = 0; k < 4; k++) await null; t += 1 / 30; const now = root.querySelector('.subs.in-bar.on')?.innerText ?? ''; if (now !== was) { was = now; if (now) at.push([+t.toFixed(1), now.replace(/\n+/g, ': ')]); } } return [t, at]; };
} else {
    const s = d.stage;
    root.querySelector('.film').classList.add('on');
    s.set(q.get('set') ?? 'kitchen', JSON.parse(q.get('v') ?? '{}'));
    s.cam(n('x', 0), n('y', -88), n('k', 1));
    s.dark = 0;
    for (const [who, x, face, pose, o] of JSON.parse(q.get('cast') ?? '[]')) s.actor(who, { x, face, pose, ...o });
}
let last = performance.now();
(function f(now) { const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (q.get('play')) { if (!q.has('manual')) d.update(dt); } else { d.stage.update(dt); d.stage.redraw(); d.stage.draw(dt); } requestAnimationFrame(f); })(last);
