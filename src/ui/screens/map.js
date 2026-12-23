// The city as a tower block: 81 windows, one for every block.
import { t } from '../../i18n.js';
import { REGIONS } from '../../content/regions.js';
import { h, icon, control, setText } from '../dom.js';
import { cellOf, indexOf, litPercent } from '../logic.js';

const rgb = (key) => `rgb(${key.map((v) => Math.round(v * 255)).join(',')})`;
const STATES = ['sealed', 'open', 'lit'];

export function map(data, ctx) {
    const blocks = data.blocks;
    const here = indexOf(data.here);
    const next = indexOf(data.next);
    const course = indexOf(data.waypoint);
    const from = here >= 0 ? here : 40;
    const states = blocks.map((b) => b.state);

    const region = h('div.map-region');
    const name = h('h2');
    const state = h('p.map-state');
    const job = h('p.map-job');
    const prize = h('p.map-prize');
    const go = h('div.map-go', null, h('button.foot', { type: 'button', tabindex: '-1', onclick: () => pick(at) }, control('ok', { touch: null }), h('span', null, t('Set course'))));
    let at = -1;

    const look = (i) => {
        if (i === at) return;
        at = i;
        const b = blocks[i];
        const r = REGIONS.find((q) => q.rx === Math.floor((i % 9) / 3) && q.ry === Math.floor(i / 27));
        panel.style.setProperty('--key', rgb(r.key));
        setText(region, t(r.name));
        setText(name, t(b.name ?? r.name));
        setText(state, i === here ? t('You are here') : t(['Sealed off', 'Dark', 'Lit'][b.state]));
        panel.dataset.state = STATES[b.state];
        setText(job, b.state && b.job ? t(b.job) : '');
        job.className = `map-job ${i === next ? 'gold' : b.role === 'side' ? 'side' : ''}`;
        // What it pays only matters while there is something to win
        const pay = b.state === 1 && b.reward;
        setText(prize, pay ? `${t('Wins')}: ${t(b.reward)}` : '');
        go.classList.toggle('gone', b.state === 0 || i === here);
    };
    const pick = (i) => {
        if (i < 0 || blocks[i].state === 0 || i === here) { ctx.sound('no'); return; }
        ctx.sound('select');
        ctx.close({ type: 'waypoint', block: [i % 9, Math.floor(i / 9)], index: i });
    };

    const pane = (i) => {
        const b = blocks[i];
        const r = REGIONS.findIndex((q) => q.rx === Math.floor((i % 9) / 3) && q.ry === Math.floor(i / 27));
        const far = Math.hypot((i % 9) - (from % 9), Math.floor(i / 9) - Math.floor(from / 9));
        const side = b.role === 'side' && b.state === 1;
        return h(`button.win.${STATES[b.state]}`, {
            type: 'button', 'data-nav': true, 'data-i': i, 'data-first': i === (next >= 0 && data.focusNext !== false ? next : from),
            'aria-label': `${t(b.name ?? '')}, ${t(['Sealed off', 'Dark', 'Lit'][b.state])}${i === next ? `, ${t('NEXT')}` : ''}`,
            class: [i === next && 'next', i === here && 'here', i === course && 'course'].filter(Boolean).join(' '),
            style: { '--r': r, '--c': b.state === 2 ? cellOf(i) : b.state === 1 ? 9 : 10, '--d': `${Math.round(120 + far * 55)}ms` },
            onfocus: () => look(i), onpointerenter: () => look(i), onclick: () => {
                // On a phone the first tap shows, the second goes
                if (ctx.device() === 'touch' && !tapped.has(i)) { tapped.clear(); tapped.add(i); look(i); return; }
                pick(i);
            },
        }, h('i.glass'), b.state === 0 && icon('lock'), side && icon('dot'), i === here && icon('here'), i === next && h('em', null, t('NEXT')));
    };
    const tapped = new Set();

    // Regions stand on the page as they lie in the city
    const groups = [];
    for (let ry = 0; ry < 3; ry++) {
        for (let rx = 0; rx < 3; rx++) {
            const r = REGIONS.find((q) => q.rx === rx && q.ry === ry);
            const cells = [];
            for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) cells.push((ry * 3 + y) * 9 + rx * 3 + x);
            const open = cells.some((i) => blocks[i].state > 0);
            groups.push(h(`section.region${open ? '.open' : ''}`, { style: { '--key': rgb(r.key) } }, h('h3', null, t(r.name)), h('div.wins', null, cells.map(pane))));
        }
    }
    const percent = litPercent(states);
    const panel = h('aside.map-side', null,
        h('div.map-lit', null, h('b', null, `${percent} %`), h('span', null, t('of the city is lit'))),
        h('div.map-info', { 'aria-live': 'polite' }, region, name, state, job, prize),
        go,
        h('button.foot.map-close', { type: 'button', tabindex: '-1', onclick: () => ctx.close({ type: 'close' }) }, control('back', { touch: 'arrow' }), h('span', null, t('Close'))));
    return {
        el: h('div.screen.shade.map', { 'aria-label': t('Map') }, h('div.map-wrap', null, h('div.tower', null, h('div.roof'), h('div.wall', null, groups)), panel)),
        back: () => ctx.close({ type: 'close' }),
        silentMove: false,
    };
}
