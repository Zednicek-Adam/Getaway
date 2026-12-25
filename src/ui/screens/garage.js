// One car at a time. Left and right to look at the next.
import { t } from '../../i18n.js';
import { h, control, icon, setText, replay } from '../dom.js';
import { carPicture } from '../carPicture.js';
import { money } from '../logic.js';
import { back } from './menus.js';

// data.cars: [{id, name, line, note, price | null (the story's gift), open: is its district open, district, owned, engine 0..1, hearts 0..1, tank 0..1}]
export function garage(data, ctx) {
    const cars = [...data.cars.filter((c) => c.owned), ...data.cars.filter((c) => !c.owned)], paints = data.paints;
    let car = Math.max(0, cars.findIndex((c) => c.id === data.car)), paint = Math.max(0, paints.findIndex((p) => p.id === data.paint));
    const canvas = h('canvas.g-car', { width: 190, height: 104, 'aria-hidden': 'true' }), name = h('h1'), line = h('p.dim');
    const stat = (label) => { const bar = h('i'); return { bar, el: h('div', null, h('dt', null, t(label)), h('dd', null, h('span.count-bar', null, bar))) }; };
    const stats = [stat('Speed'), stat('Bodywork'), stat('Nitro')], where = h('small');
    const stage = h('button.g-stage', { type: 'button', 'data-nav': true, 'data-first': true }, h('i.arrow.arrow-l'), canvas, h('i.arrow.arrow-r'));
    const swatches = h('div.g-paints', { role: 'group', 'aria-label': t('Paint') }, paints.map((p, i) => h(`button.swatch${p.color1 ? '' : '.factory'}`, { type: 'button', 'data-nav': true, 'aria-label': t(p.name), style: p.color1 ? { '--c1': p.color1, '--c2': p.color2 } : null, onclick: () => { paint = i; ctx.sound('select'); show(); } }, h('i'))));
    const go = h('button.big', { type: 'button', 'data-nav': true, onclick: () => take() });
    const shopBtn = h('button.big.plain', { type: 'button', 'data-nav': true, onclick: () => { ctx.sound('select'); ctx.close({ type: 'shop' }); } }, t('Upgrades'));

    const can = () => { const c = cars[car]; return c.owned || (c.price && c.open && data.cash >= c.price); };
    const take = () => {
        const c = cars[car];
        if (!can()) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close(c.owned ? { type: 'drive', car: c.id, paint: paints[paint].id } : { type: 'buy', car: c.id });
    };
    function show(turned) {
        const c = cars[car], known = c.owned || (c.price && c.open);
        canvas.getContext('2d').putImageData(carPicture(c.id, known ? (c.owned ? paints[paint] : {}) : null), 0, 0);
        if (turned) replay(canvas, turned > 0 ? 'in-r' : 'in-l');
        setText(where, `${car + 1} / ${cars.length}`);
        setText(name, known ? t(c.name) : t('Not yet'));
        setText(line, known ? t(c.line) : t('Moss can find you one once {place} is open.', { place: t(c.district ?? '') }));
        const v = [c.engine, c.hearts, c.tank];
        stats.forEach((s, k) => { s.bar.style.width = known ? `${Math.round(Math.max(0.04, Math.min(1, v[k])) * 100)}%` : '0'; });
        swatches.classList.toggle('off', !c.owned);
        [...swatches.children].forEach((s, i) => s.classList.toggle('on', i === paint));
        setText(go, c.owned ? t('Drive it') : known ? t('Buy for {n}', { n: money(c.price) }) : t('Not yet'));
        go.disabled = !can();
        stage.setAttribute('aria-label', known ? t(c.name) : t('Not yet'));
    }
    stage.adjust = (step) => { car = (car + step + cars.length) % cars.length; ctx.sound('move'); show(step); };
    stage.addEventListener('click', (e) => {
        if (e.target.classList.contains('arrow-l')) stage.adjust(-1);
        else if (e.target.classList.contains('arrow-r')) stage.adjust(1);
        else if (e.detail === 0 || e.target === canvas) take();
    });
    const close = () => ctx.close({ type: 'close' });
    show();
    return {
        el: h('div.screen.shade.garage', { 'aria-label': t('Garage') }, h('div.garage-in', null,
            stage,
            h('div.g-side', null, h('div.g-head', null, where, h('span.g-purse', null, money(data.cash))), name, line, h('dl.pairs', null, stats.map((s) => s.el)), swatches, h('div.g-go', null, go, shopBtn), back(close, 'Close')))),
        back: close,
    };
}

// What money buys, one line each. Stays open so you can buy several. Also the garage of a classic run
export function shop(data, ctx) {
    const purse = h('span.g-purse');
    let { cash } = data;
    const row = (it) => {
        const pips = h('span.shop-pips'), price = h('span.shop-price'), el = h('button.shop-row', { type: 'button', 'data-nav': true }, icon(it.icon), h('span.shop-text', null, h('b', null, t(it.name)), h('small', null, t(it.text))), pips, price);
        const show = (q) => {
            pips.replaceChildren(...Array.from({ length: q.max }, (_, i) => h(`i.pane${i < q.level ? '.lit' : ''}`)));
            setText(price, q.price === null ? t('Done') : money(q.price));
            el.classList.toggle('poor', q.price !== null && q.price > cash);
            el.classList.toggle('full', q.price === null);
        };
        el.addEventListener('click', () => {
            const now = data.buy(it.id);
            if (!now) { ctx.sound('no'); replay(el, 'shake'); return; }
            ctx.sound('learnt');
            cash = now.cash;
            setText(purse, money(cash));
            rows.forEach((r, i) => r.show(now.items[i]));
            replay(el, 'bought');
        });
        return { el, show };
    };
    setText(purse, money(cash));
    const rows = data.items.map(row);
    rows.forEach((r, i) => r.show(data.items[i]));
    const half = (on) => rows.filter((_, i) => data.items[i].on === on).map((r) => r.el), close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade.shop', { 'aria-label': t('Upgrades') }, h('div.column', null, h('header', null, h('h1', null, t('Upgrades')), purse), data.note && h('p.dim', null, t(data.note)),
            h('div.sections', null, h('section', null, h('h2', null, t('The car')), half('car')), half('foot').length > 0 && h('section', null, h('h2', null, t('You')), half('foot'))), back(close))),
        back: close,
    };
}
