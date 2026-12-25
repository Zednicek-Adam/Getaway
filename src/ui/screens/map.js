// The whole city from above: where you are, where the story goes on, and every place worth stopping at.
import { t } from '../../i18n.js';
import { h, icon, control, setText } from '../dom.js';

const rgb = (key) => `rgb(${key.map((v) => Math.round(v * 255)).join(',')})`;

// data: {picture: canvas (1 px = 1 tile), size, here: {x, y} 0..1, next: id, course: id, lines: [[label, value]],
//        places: [{id, name, text, kind: 'story' | 'bank' | 'garage' | 'spray' | 'done', x, y 0..1, key}], districts: [{name, key, open, x, y}]}
export function map(data, ctx) {
    const canvas = h('canvas.map-pic', { width: data.size, height: data.size, 'aria-hidden': 'true' });
    canvas.getContext('2d').drawImage(data.picture, 0, 0);
    const name = h('h2'), kind = h('p.map-region'), text = h('p.map-text');
    const go = h('div.map-go', null, h('button.foot', { type: 'button', tabindex: '-1', onclick: () => pick(at) }, control('ok', { touch: null }), h('span', null, t('Set course'))));
    const panel = h('aside.map-side', null,
        h('dl.map-lines', null, data.lines.map(([a, b]) => [h('dt', null, t(a)), h('dd', null, b)])),
        h('div.map-info', { 'aria-live': 'polite' }, kind, name, text), go,
        h('button.foot.map-close', { type: 'button', tabindex: '-1', onclick: () => ctx.close({ type: 'close' }) }, control('back', { touch: 'arrow' }), h('span', null, t('Close'))));
    let at = null;
    const tapped = new Set();
    const look = (p) => {
        if (p === at) return;
        at = p;
        panel.style.setProperty('--key', rgb(p.key));
        setText(kind, t(p.district));
        setText(name, t(p.name));
        setText(text, t(p.text ?? ''));
        text.className = p.kind === 'story' ? 'map-text story' : 'map-text';
        go.classList.toggle('gone', false);
    };
    const pick = (p) => {
        if (!p) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close({ type: 'waypoint', id: p.id });
    };
    const ICON = { story: 'pin', bank: 'cash', garage: 'wheel', spray: 'hand', done: 'check', spot: 'dot' };
    const pins = data.places.map((p) => h(`button.spot.${p.kind}`, {
        type: 'button', 'data-nav': true, 'data-first': p.id === (data.next ?? data.places[0]?.id), 'aria-label': `${t(p.name)}, ${t(p.district)}`,
        class: [p.id === data.course && 'course'].filter(Boolean).join(' '), style: { left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--key': rgb(p.key) },
        onfocus: () => look(p), onpointerenter: () => look(p),
        onclick: () => { if (ctx.device() === 'touch' && !tapped.has(p.id)) { tapped.clear(); tapped.add(p.id); look(p); return; } pick(p); },
    }, icon(ICON[p.kind] ?? 'dot')));
    // A district's name goes where no pin covers it: the row with the most room above and below, the higher one if there are two
    const row = (d) => {
        const near = data.places.filter((p) => Math.abs(p.x - d.x - 1 / 6) < 0.11).map((p) => (p.y - d.y) * 3), room = (r) => Math.min(0.24, ...near.map((y) => Math.abs(y - r)));
        return [0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8].reduce((a, r) => (room(r) > room(a) + 0.01 ? r : a));
    };
    const districts = data.districts.map((d) => h(`div.district${d.open ? '' : '.shut'}`, { style: { left: `${d.x * 100}%`, top: `${d.y * 100}%`, '--key': rgb(d.key) } }, d.open ? h('span', { style: { top: `${row(d) * 100}%` } }, t(d.name)) : icon('lock')));
    const you = h('div.map-you', { style: { left: `${data.here.x * 100}%`, top: `${data.here.y * 100}%` } }, icon('here'));
    if (data.places[0]) look(data.places.find((p) => p.id === data.next) ?? data.places[0]);
    return {
        el: h('div.screen.shade.map', { 'aria-label': t('Map') }, h('div.map-wrap', null, h('div.map-city', null, canvas, districts, pins, you), panel)),
        back: () => ctx.close({ type: 'close' }),
    };
}
