// One car at a time, big, from the side. Left and right to look at the next.
import { t } from '../../i18n.js';
import VEHICLES from '../../content/vehicles.json';
import { ART, h, control, icon, picture, setText, replay } from '../dom.js';
import { CAR_LINES, CAR_FROM, bars, repaint, hex } from '../cars.js';

const KINDS = Object.keys(VEHICLES).filter((k) => ['hero', 'reward'].includes(VEHICLES[k].role));
const SPECS = KINDS.map((k) => VEHICLES[k]);
const sentence = (s) => s.toLowerCase().replace(/(^|\s)(?!of\b)\S/g, (c) => c.toUpperCase());

let atlas = null;
function loadAtlas() {
    atlas ??= Promise.all([
        picture(`${ART}cars_big.webp`),
        fetch(`${ART}cars_big.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        picture(`${ART}ui/car_unknown.png`),
    ]);
    return atlas;
}

// Draws a kind into a canvas at 1:1. `paint` null = a silhouette.
export async function drawCar(canvas, kind, paint) {
    const [im, json, unknown] = await loadAtlas();
    if (canvas.dataset.kind !== kind) return;
    const f = im && json?.frames?.[kind];
    const [x, y, w, hh] = f || [0, 0, unknown.width, unknown.height];
    canvas.width = w;
    canvas.height = hh;
    canvas.style.setProperty('--w', w);
    canvas.style.setProperty('--h', hh);
    if (canvas.closest('.garage')) {
        // As large as the room allows, in whole pixels
        const dpr = devicePixelRatio || 1;
        const fit = Math.min((innerWidth * 0.62) / w, (innerHeight * 0.4) / hh);
        canvas.style.setProperty('--cu', `${Math.max(1, Math.floor(fit * dpr)) / dpr}px`);
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(f ? im : unknown, x, y, w, hh, 0, 0, w, hh);
    if (!f) return;
    const img = ctx.getImageData(0, 0, w, hh);
    if (paint) repaint(img.data, hex(paint.color1), hex(paint.color2 ?? '#f7f8fb'));
    else {
        const px = img.data;
        for (let i = 0; i < px.length; i += 4) {
            if (!px[i + 3]) continue;
            // Flat, with a rim of light along the top so the shape reads
            const top = i < w * 4 || !px[i - w * 4 + 3];
            const c = top ? [74, 83, 121] : [23, 26, 48];
            px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
        }
    }
    ctx.putImageData(img, 0, 0);
}

export function garage(data, ctx) {
    const owned = new Set(data.owned ?? ['wren']);
    const kinds = [...KINDS.filter((k) => owned.has(k)), ...KINDS.filter((k) => !owned.has(k))];
    const paints = data.paints?.length ? data.paints : [{ id: 'red', name: 'Red', color1: '#c23a3f', color2: '#f7f8fb' }];
    let car = Math.max(0, kinds.indexOf(data.car ?? 'wren'));
    let paint = Math.max(0, paints.findIndex((p) => p.id === data.paint));

    const canvas = h('canvas.g-car', { 'aria-hidden': 'true' });
    const name = h('h1');
    const line = h('p.g-line');
    const stat = (label) => {
        const bar = h('span.stat-bar', null, Array.from({ length: 10 }, () => h('i.pane')));
        return { bar, el: h('div.stat', null, h('span', null, t(label)), bar) };
    };
    const speed = stat('Speed');
    const grip = stat('Grip');
    const strength = stat('Strength');
    const stage = h('button.g-stage', { type: 'button', 'data-nav': true, 'data-first': true }, h('i.arrow.arrow-l'), canvas, h('i.arrow.arrow-r'));
    const dots = h('div.g-dots', { 'aria-hidden': 'true' }, kinds.map((k) => h(`i${owned.has(k) ? '.own' : ''}`)));
    const swatches = h('div.g-paints', { role: 'group', 'aria-label': t('Paint') }, paints.map((p, i) => h('button.swatch', {
        type: 'button', 'data-nav': true, 'aria-label': t(p.name ?? p.id), style: { '--c1': p.color1, '--c2': p.color2 ?? p.color1 },
        onclick: () => { paint = i; ctx.sound('select'); show(); },
    }, h('i'))));
    const go = h('button.big', { type: 'button', 'data-nav': true, onclick: () => take() }, t('Drive it'));
    const locked = h('p.g-locked', null, icon('lock'), h('span'));

    const take = () => {
        if (!owned.has(kinds[car])) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close({ type: 'drive', car: kinds[car], paint: paints[paint].id });
    };
    function show(turned) {
        const kind = kinds[car];
        const spec = VEHICLES[kind];
        const own = owned.has(kind);
        canvas.dataset.kind = kind;
        drawCar(canvas, kind, own ? paints[paint] : null);
        if (turned) replay(canvas, turned > 0 ? 'in-r' : 'in-l');
        setText(name, own ? t(spec.name) : '? ? ?');
        const from = data.from?.[kind] ?? CAR_FROM[kind];
        setText(line, own ? t(CAR_LINES[kind] ?? '') : '');
        setText(locked.lastChild, from ? t('Win it in {place}', { place: sentence(t(from)) }) : t('Win it in a side job'));
        el.classList.toggle('is-locked', !own);
        const b = bars(spec, SPECS);
        for (const [s, v] of [[speed, b.speed], [grip, b.grip], [strength, b.strength]]) [...s.bar.children].forEach((p, i) => p.classList.toggle('lit', own && i < v));
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i === car));
        [...swatches.children].forEach((s, i) => s.classList.toggle('on', i === paint));
        go.disabled = !own;
        stage.setAttribute('aria-label', own ? t(spec.name) : t('Locked'));
    }
    stage.adjust = (step) => {
        car = (car + step + kinds.length) % kinds.length;
        ctx.sound('move');
        show(step);
    };
    stage.addEventListener('click', (e) => {
        if (e.target.classList.contains('arrow-l')) stage.adjust(-1);
        else if (e.target.classList.contains('arrow-r')) stage.adjust(1);
        else if (e.detail === 0 || e.target === canvas) take();
    });

    const el = h('div.screen.garage', { 'aria-label': t('Garage') },
        h('div.g-head', null, name, line, locked),
        stage, dots,
        h('div.g-low', null, h('div.g-stats', null, speed.el, grip.el, strength.el), h('div.g-side', null, swatches, go)),
        h('button.foot.g-close', { type: 'button', tabindex: '-1', onclick: () => ctx.close({ type: 'close' }) }, control('back', { touch: 'arrow' }), h('span', null, t('Close'))));
    show();
    // Not on the page yet on the first draw: size it once it is
    requestAnimationFrame(() => show());
    return { el, back: () => ctx.close({ type: 'close' }) };
}
