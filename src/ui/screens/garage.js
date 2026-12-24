// One car at a time, big, from the side. Left and right to look at the next.
import { t } from '../../i18n.js';
import VEHICLES from '../../content/vehicles.json';
import { ART, h, control, icon, picture, setText, replay } from '../dom.js';
import { CAR_LINES, repaint, hex } from '../cars.js';
import { money } from '../hud.js';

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

// data.cars: [{id, name, note, price | null (a gift of the story), open: is its district open, owned, engine 0..1, hearts, tank 0..1}]
export function garage(data, ctx) {
    const cars = [...data.cars.filter((c) => c.owned), ...data.cars.filter((c) => !c.owned)];
    const paints = data.paints?.length ? data.paints : [{ id: 'red', name: 'Red', color1: '#c23a3f', color2: '#f7f8fb' }];
    let car = Math.max(0, cars.findIndex((c) => c.id === data.car));
    let paint = Math.max(0, paints.findIndex((p) => p.id === data.paint));

    const canvas = h('canvas.g-car', { 'aria-hidden': 'true' });
    const name = h('h1');
    const line = h('p.g-line');
    const stat = (label) => {
        const bar = h('span.stat-bar', null, Array.from({ length: 10 }, () => h('i.pane')));
        return { bar, el: h('div.stat', null, h('span', null, t(label)), bar) };
    };
    const stats = [stat('Speed'), stat('Hearts'), stat('Nitro')];
    const stage = h('button.g-stage', { type: 'button', 'data-nav': true, 'data-first': true }, h('i.arrow.arrow-l'), canvas, h('i.arrow.arrow-r'));
    const dots = h('div.g-dots', { 'aria-hidden': 'true' }, cars.map((c) => h(`i${c.owned ? '.own' : ''}`)));
    const swatches = h('div.g-paints', { role: 'group', 'aria-label': t('Paint') }, paints.map((p, i) => h('button.swatch', {
        type: 'button', 'data-nav': true, 'aria-label': t(p.name ?? p.id), style: { '--c1': p.color1, '--c2': p.color2 ?? p.color1 },
        onclick: () => { paint = i; ctx.sound('select'); show(); },
    }, h('i'))));
    const go = h('button.big', { type: 'button', 'data-nav': true, onclick: () => take() });
    const upgrades = h('button.big.plain', { type: 'button', 'data-nav': true, onclick: () => { ctx.sound('select'); ctx.close({ type: 'shop' }); } }, t('Upgrades'));
    const purse = h('div.g-purse', null, icon('cash'), h('span', null, money(data.cash)));

    const can = () => { const c = cars[car]; return c.owned || (c.price && c.open && data.cash >= c.price); };
    const take = () => {
        const c = cars[car];
        if (!can()) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close(c.owned ? { type: 'drive', car: c.id, paint: paints[paint].id } : { type: 'buy', car: c.id });
    };
    function show(turned) {
        const c = cars[car], known = c.owned || (c.price && c.open);
        canvas.dataset.kind = c.id;
        drawCar(canvas, c.id, c.owned ? paints[paint] : known ? { color1: c.color1 ?? '#8893b3', color2: c.color2 ?? '#d9dfeb' } : null);
        if (turned) replay(canvas, turned > 0 ? 'in-r' : 'in-l');
        setText(name, known ? t(c.name) : '? ? ?');
        setText(line, known ? t(CAR_LINES[c.id] ?? '') : c.price ? t('Moss will find one once the police leave its district.') : t('Somebody in the story owes you this one.'));
        el.classList.toggle('is-locked', !c.owned);
        const v = [c.engine, c.hearts, c.tank];
        stats.forEach((s, k) => [...s.bar.children].forEach((p, i) => p.classList.toggle('lit', !!known && i < Math.round(v[k] * 10))));
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i === car));
        [...swatches.children].forEach((s, i) => s.classList.toggle('on', i === paint));
        setText(go, c.owned ? t('Drive it') : known ? t('Buy for {n}', { n: money(c.price) }) : t('Locked'));
        go.disabled = !can();
        stage.setAttribute('aria-label', known ? t(c.name) : t('Locked'));
    }
    stage.adjust = (step) => {
        car = (car + step + cars.length) % cars.length;
        ctx.sound('move');
        show(step);
    };
    stage.addEventListener('click', (e) => {
        if (e.target.classList.contains('arrow-l')) stage.adjust(-1);
        else if (e.target.classList.contains('arrow-r')) stage.adjust(1);
        else if (e.detail === 0 || e.target === canvas) take();
    });

    const el = h('div.screen.garage', { 'aria-label': t('Garage') },
        h('div.g-head', null, name, line), purse,
        stage, dots,
        h('div.g-low', null, h('div.g-stats', null, stats.map((s) => s.el)), h('div.g-side', null, swatches, h('div.g-go', null, upgrades, go))),
        h('button.foot.g-close', { type: 'button', tabindex: '-1', onclick: () => ctx.close({ type: 'close' }) }, control('back', { touch: 'arrow' }), h('span', null, t('Close'))));
    show();
    // Not on the page yet on the first draw: size it once it is
    requestAnimationFrame(() => show());
    return { el, back: () => ctx.close({ type: 'close' }) };
}

// What money buys, one line each. Stays open so you can buy several
export function shop(data, ctx) {
    const purse = h('span');
    const row = (it) => {
        const pips = h('span.shop-pips'), price = h('span.shop-price'), el2 = h('button.shop-row', { type: 'button', 'data-nav': true }, icon(it.icon), h('span.shop-text', null, h('strong', null, t(it.name)), h('small', null, t(it.text))), pips, price);
        const show = (q) => {
            pips.replaceChildren(...Array.from({ length: q.max }, (_, i) => h(`i.pane${i < q.level ? '.lit' : ''}`)));
            setText(price, q.price === null ? t('Done') : money(q.price));
            el2.classList.toggle('poor', q.price !== null && q.price > cash);
            el2.classList.toggle('full', q.price === null);
        };
        el2.addEventListener('click', () => {
            const now = data.buy(it.id);
            if (!now) { ctx.sound('no'); replay(el2, 'shake'); return; }
            ctx.sound('learnt');
            cash = now.cash;
            setText(purse, money(cash));
            rows.forEach((r, i) => r.show(now.items[i]));
            replay(el2, 'bought');
        });
        return { el: el2, show };
    };
    let { cash } = data;
    setText(purse, money(cash));
    const rows = data.items.map(row);
    rows.forEach((r, i) => r.show(data.items[i]));
    const half = (on) => rows.filter((_, i) => data.items[i].on === on).map((r) => r.el);
    const close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade.shop', { 'aria-label': t('Upgrades') },
            h('div.shop-in', null,
                h('header', null, h('h1', null, t('Upgrades')), h('div.g-purse', null, icon('cash'), purse)),
                h('div.shop-cols', null, h('section', null, h('h2', null, t('The car')), half('car')), h('section', null, h('h2', null, t('You')), half('foot'))),
                h('button.foot', { type: 'button', 'data-nav': true, onclick: close }, control('back', { touch: 'arrow' }), h('span', null, t('Back'))))),
        back: close,
    };
}
