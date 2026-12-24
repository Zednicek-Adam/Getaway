// What you know about the ways out of prison, and how far along each of them you are.
import { t } from '../../i18n.js';
import { h, icon, control } from '../dom.js';
import { itemIcon } from '../items.js';

export function plans(data, ctx) {
    const { memory: m, pack } = data;
    const have = (id, n = 1) => [...pack, ...(m.stash ?? [])].filter((x) => x === id).length >= n;
    const tick = (ok, text) => h(`li${ok ? '.ok' : ''}`, null, ok ? icon('check') : h('i.box'), h('span', null, t(text)));
    const steps = {
        wall: [[have('spoon') || m.dug > 0, 'A spoon'], [m.dug >= 1, 'A hole']],
        gate: [[data.uniform, 'A uniform'], [data.card, 'A keycard']],
        yard: [[have('rope') || have('sheet', 2), 'Two sheets'], [have('rope') || have('hook'), 'A hook'], [have('rope'), 'A rope'], [m.sawn, 'An open cell at night']],
    };
    const close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade.plans', { 'aria-label': t('Ways out') },
            h('div.column', null, h('h1', null, t('Ways out')),
                h('div.plans-row', null, data.plans.map((p) => h('section.plan', null,
                    h('h2', null, t(p.name)), h('p', null, t(p.text)),
                    h('ul', null, steps[p.id].map(([ok, text]) => tick(ok, text))),
                    p.id === 'wall' && m.dug > 0 && m.dug < 1 && h('div.dug', null, h('i', { style: { width: `${Math.round(m.dug * 100)}%` } }))))),
                h('div.mattress', null, h('span', null, t('In the mattress')), (m.stash ?? []).length ? m.stash.map((id) => itemIcon(id)) : h('small', null, t('Nothing yet'))),
                h('button.foot', { type: 'button', 'data-nav': true, onclick: close }, control('back', { touch: 'arrow' }), h('span', null, t('Back'))))),
        back: close,
    };
}
