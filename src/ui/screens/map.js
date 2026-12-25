// The whole city from above: where you are, where the story goes on, and every place worth stopping at.
import { t } from '../../i18n.js';
import { h, icon, control, setText } from '../dom.js';
import { back } from './menus.js';

// data: {picture: canvas (1 px = 1 tile), here: {x, y 0..1, a}, next: id, course: id, choose, lines: [[label, value]],
//        places: [{id, name, text, kind, district, x, y 0..1}], districts: [{id, name, open, x, y 0..1}]}
const ICON = { story: 'pin', bank: 'cash', garage: 'wheel', spray: 'spray', done: 'check', spot: 'dot', home: 'house', fuel: 'fuel', mark: 'star' };
export function map(data, ctx) {
    const { picture } = data, canvas = h('canvas.map-pic', { width: picture.width, height: picture.height, 'aria-hidden': 'true' });
    canvas.getContext('2d').drawImage(picture, 0, 0);
    const where = h('small'), name = h('h2'), text = h('p.dim'), close = () => ctx.close({ type: 'close' });
    const go = h('button.foot.gone', { type: 'button', tabindex: '-1', onclick: () => pick(at) }, control('ok', { touch: null }), h('span', null, t('Go there')));
    const panel = h('aside.map-side', null, h('h1', null, t('Map')),
        h('dl.pairs', null, data.lines.map(([a, b]) => h('div', null, h('dt', null, t(a)), h('dd', null, b)))),
        h('div.map-info', { 'aria-live': 'polite' }, where, name, text, go), back(close, 'Close'));
    let at = null;
    const tapped = new Set();
    const look = (p) => {
        if (p === at) return;
        at = p;
        setText(where, t(p.district)); setText(name, t(p.name)); setText(text, t(p.text ?? ''));
        go.classList.toggle('gone', !data.choose || p.kind === 'mark');
    };
    const pick = (p) => {
        if (!p || !data.choose) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close({ type: 'waypoint', id: p.id });
    };
    const pins = data.places.map((p) => h(`button.spot.${p.kind}${p.id === data.course ? '.course' : ''}`, {
        type: 'button', 'data-nav': true, 'data-first': p.id === (data.next ?? data.places[0]?.id), 'aria-label': `${t(p.name)}, ${t(p.district)}`, style: { left: `${p.x * 100}%`, top: `${p.y * 100}%` },
        onfocus: () => look(p), onpointerenter: () => look(p),
        onclick: () => { if (ctx.device() === 'touch' && !tapped.has(p.id)) { tapped.clear(); tapped.add(p.id); look(p); return; } pick(p); },
    }, icon(ICON[p.kind] ?? 'dot')));
    // A district's name goes where no pin covers it: the row with the most room above and below
    const row = (d) => {
        const near = data.places.filter((p) => Math.abs(p.x - d.x - 1 / 6) < 0.11).map((p) => (p.y - d.y) * 3), room = (r) => Math.min(0.24, ...near.map((y) => Math.abs(y - r)));
        return [0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8].reduce((a, r) => (room(r) > room(a) + 0.01 ? r : a));
    };
    const districts = data.districts.map((d) => h(`div.district${d.open ? '' : '.shut'}`, { style: { left: `${d.x * 100}%`, top: `${d.y * 100}%` } }, d.open ? h('span', { style: { top: `${row(d) * 100}%` } }, t(d.name)) : icon('lock')));
    const you = h('div.map-you', { style: { left: `${data.here.x * 100}%`, top: `${data.here.y * 100}%`, '--a': `${(data.here.a ?? 0) + Math.PI / 2}rad` } }, icon('here'));
    if (data.places[0]) look(data.places.find((p) => p.id === data.next) ?? data.places[0]);
    return { el: h('div.screen.shade.map', { 'aria-label': t('Map') }, h('div.map-wrap', null, panel, h('div.map-city', null, canvas, districts, pins, you))), back: close };
}
