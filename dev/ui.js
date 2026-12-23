// Every piece of the interface over a made-up night street.
//   /dev/ui.html?show=hud|chase|hidden|say|voss|bark|hint|welcome|title|map|...&lang=es&device=touch&large=1
import { createUI } from '../src/ui/index.js';
import { REGIONS } from '../src/content/regions.js';

const q = new URLSearchParams(location.search);
const show = q.get('show') ?? 'title';
const px = Math.max(1, Math.round(Math.min(innerHeight / 360, 6)));
document.documentElement.style.setProperty('--px', `${px}px`);

// A dark street with a few warm pools of light and one snow-white patch, to judge contrast on both
function city() {
    const c = document.getElementById('game');
    const w = (c.width = Math.ceil(innerWidth / px));
    const h = (c.height = Math.ceil(innerHeight / px));
    const g = c.getContext('2d');
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const box = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), a, b); };
    box('#1b1d2b', 0, 0, w, h);
    for (let y = -20; y < h; y += 118) {
        for (let x = -30; x < w; x += 128) {
            const ww = 74 + Math.floor(rnd() * 20);
            box('#2b1f2e', x, y, ww, 40);
            box('#3d2630', x, y + 40, ww, 34);
            for (let i = 0; i < 4; i++) {
                const lit = rnd() > 0.72;
                box(lit ? '#e9a936' : '#171a30', x + 8 + i * 18, y + 48, 9, 12);
            }
        }
    }
    const pool = (x, y, r, col) => {
        for (let k = 3; k > 0; k--) {
            g.globalAlpha = 0.14;
            g.fillStyle = col;
            g.beginPath();
            g.ellipse(x, y, (r * k) / 3, (r * k) / 4, 0, 0, 7);
            g.fill();
        }
        g.globalAlpha = 1;
    };
    pool(w * 0.5, h * 0.55, 90, '#ffcd5c');
    pool(w * 0.16, h * 0.12, 90, '#ddecf5');
    pool(w * 0.16, h * 0.12, 60, '#f6fbfd');
    pool(w * 0.85, h * 0.4, 70, '#40f2cc');
    box('#932637', w / 2 - 17, h * 0.55 - 8, 34, 14);
    box('#e65a4d', w / 2 - 10, h * 0.55 - 7, 18, 8);
}
city();
addEventListener('resize', city);

const log = (...a) => { (window.log ??= []).push(a); };
const ui = createUI(document.getElementById('ui'), {
    settings: { language: q.get('lang') ?? 'en', textSize: q.get('large') ? 'large' : 'normal', reducedFlash: !!q.get('calm') },
    sound: (n) => log('sound', n), onSetting: (k, v) => log('set', k, v), onPause: () => log('pause'), onMap: () => log('map'),
});
window.ui = ui;
if (q.get('device')) document.getElementById('ui').dataset.device = q.get('device');

const es = q.get('lang') === 'es';
const NAMES = ['Lantern Row', 'Bakers Hill', 'Chapel Steps', 'Old Cinema', 'Clock Square', 'Cobble End', 'Bell Yard', 'Nine Stairs', 'Market Lane'];
export const blocks = Array.from({ length: 81 }, (_, i) => {
    const bx = i % 9;
    const by = Math.floor(i / 9);
    const r = REGIONS.find((a) => a.rx === Math.floor(bx / 3) && a.ry === Math.floor(by / 3));
    const n = REGIONS.indexOf(r);
    const s = r.story.findIndex(([x, y]) => x === bx && y === by);
    const stage = Number(q.get('stage') ?? 2);
    const state = n < stage ? (s < 0 && (bx + by) % 3 === 0 ? 1 : 2) : n === stage ? (s >= 0 ? (s < 2 ? 2 : s === 2 ? 1 : 0) : by % 2 ? 1 : 0) : 0;
    return { state, name: NAMES[(i * 5) % 9], role: s >= 0 ? 'story' : 'side', job: s >= 0 ? 'Tow the line' : 'Hot soup', reward: s === 4 ? 'The Husky' : s < 0 ? 'Mint paint' : null };
});
const paints = [['red', 'Red', '#c23a3f', '#f7f8fb'], ['mint', 'Mint', '#52a785', '#fff7da'], ['night', 'Night', '#2a3f70', '#ffcd5c'], ['cream', 'Cream', '#efdeb6', '#964a43'], ['pink', 'Flamingo', '#f573ab', '#ffd9e6']]
    .map(([id, name, color1, color2]) => ({ id, name, color1, color2 }));

const drive = (more = {}) => {
    ui.hud.show(true);
    ui.hud.set({
        objective: es ? 'Lleva la pieza del horno a la panadería' : 'Take the oven part to the bakery', sub: '320 m', boost: 0.7, health: 1, region: 'old',
        police: { state: 'calm', lose: 0, seen: false }, map: false, ...more,
    });
    ui.minimap((c, r) => {
        c.fillStyle = '#343b5e';
        for (let i = -2; i <= 2; i++) { c.fillRect(-r, i * 26 - 4, r * 2, 6); c.fillRect(i * 26 - 4, -r, 6, r * 2); }
        c.fillStyle = '#ffcd5c';
        c.fillRect(-2, -26, 3, 26);
        c.fillRect(-2, -28, 5, 5);
        c.fillStyle = '#f7f8fb';
        c.fillRect(-2, -3, 4, 6);
    });
};
const all = { lights: true, pulse: 1, map: true };
const LINE = es ? 'Tú conduces y yo hablo, que para eso estoy. Lleva la pieza a Nino y no la rompas, que es muy vieja.' : 'You drive. I talk. That is how this works. Take the part to Nino, and do not break it.';

const shows = {
    hud: () => drive(),
    full: () => drive({ ...all, health: 0.55, pulse: 0.6, boosting: true, timer: 42, progress: { n: 3, of: 5, label: es ? 'Fusibles' : 'Fuses' } }),
    chase: () => drive({ ...all, timer: 8, health: 0.3, police: { state: 'chase', lose: 0, seen: true } }),
    hidden: () => drive({ ...all, lights: false, police: { state: 'chase', lose: 0.6, seen: false } }),
    say: () => { drive(); ui.say({ who: 'moss', text: LINE, mood: 'happy' }).then(() => log('said')); },
    voss: () => { drive(); ui.say({ who: 'voss', text: 'Light is not a right. It is a product. Good evening.', mood: 'calm' }); },
    bark: () => { drive(all); ui.bark({ who: 'moss', text: es ? '¡Te ha visto la patrulla! Piérdelos por los callejones.' : 'Patrol saw you! Lose them in the alleys.', time: 60 }); ui.hint({ id: 'boost' }).then((ok) => log('hint', ok)); },
    drive: () => { drive(); ui.hint({ id: 'drive', dir: q.get('dir') ?? undefined }).then((ok) => log('hint', ok)); },
    boost: () => { drive(); ui.hint({ keys: ['Space'], text: 'Boost' }).then((ok) => log('hint', ok)); },
    lights: () => { drive(all); ui.hint({ id: 'lights' }).then((ok) => log('hint', ok)); },
    card: () => { drive(); ui.title({ big: 'THE DOCKS', small: 'Pearl', color: REGIONS[1].key, time: 60 }); },
    done: () => { drive(); ui.done({ title: es ? 'Pan caliente' : 'Hot bread', block: [1, 7], name: 'Bakers Hill', lit: 2 }).then(() => log('done')); },
    prize: () => { drive(); ui.done({ title: 'Lock two', block: [1, 3], name: 'Drawbridge', lit: 14, car: 'barge' }).then(() => log('done')); },
    fail: () => { drive(); ui.fail({ reason: 'They got you.' }).then((a) => log('fail', a)); },
    map: () => ui.screen('map', { blocks, here: [2, 3], next: [0, 1] }).then((a) => log('map', a)),
    garage: () => ui.screen('garage', { owned: ['wren', 'barge', 'kei'], paints, car: q.get('car') ?? 'wren', paint: 'red' }).then((a) => log('garage', a)),
    title: () => ui.screen('title', { save: q.get('save') === '1' }).then((a) => log('title', a)),
    pause: () => ui.screen('pause', { job: true, map: true }).then((a) => log('pause', a)),
    welcome: () => ui.screen('welcome').then((a) => log('welcome', a)),
};
for (const name of ['settings', 'credits', 'newgame']) shows[name] = () => ui.screen(name).then((a) => log(name, a));
document.fonts.ready.then(() => shows[show]?.());
