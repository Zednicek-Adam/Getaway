// The classic run: what it is, what came of it, and the five best so far.
import { t } from '../../i18n.js';
import { h } from '../dom.js';
import { clock, money } from '../logic.js';
import { item, back } from './menus.js';

const table = (runs, mine) => h('ol.runs', null, runs.length ? runs.map((r) => h(`li${r === mine ? '.mine' : ''}`, null, h('span', null, r.name), h('b', null, money(r.banked)))) : h('li.dim', null, t('Nobody yet')));

export function classic(data, ctx) {
    const close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade.classic', { 'aria-label': t('Classic') }, h('div.column', null, h('h1', null, t('Classic')),
            h('div.sections', null,
                h('section', null, h('p', null, t('No story. One car, one tank of petrol, a city full of money.')), h('p.dim', null, t('Every note you pick up makes the police angrier. Bring it home before they stop you: only what is in the garage counts. Three lives.')),
                    h('nav.list', null, item('Start', () => ctx.close({ type: 'classic' })), item('How to play', () => ctx.open('controls', { classic: true })))),
                h('section', null, h('h2', null, t('Best runs')), table(data.runs?.top ?? []))), back(close))),
        back: close,
    };
}

// data: {run: {...}, best: {...}, broke: [keys that are records], top, place (0..4 or -1), name, save(name)}
const ROWS = [['banked', 'Brought home', money], ['biggestDeposit', 'Most in one go', money], ['longestChase', 'Longest chase', clock], ['timeAtFiveStars', 'Time with five stars', clock], ['policeDestroyed', 'Police cars wrecked', String], ['diamondsStolen', 'Couriers robbed', String], ['timeSurvived', 'On the road', clock]];
export function results(data, ctx) {
    const { run, best } = data;
    const name = data.place >= 0 && h('input.name', { type: 'text', maxlength: '12', value: data.name, 'aria-label': t('Your name'), 'data-nav': true, spellcheck: 'false', autocomplete: 'off' });
    const go = (type) => () => { if (name) data.save(name.value.trim() || data.name); ctx.close({ type }); };
    const list = h('div', null, table(data.top, data.top[data.place]));
    if (name) {
        name.addEventListener('input', () => { const li = list.querySelector('.mine span'); if (li) li.textContent = name.value || data.name; });
        name.addEventListener('focus', () => name.select());
    }
    const el = h('div.screen.shade.results', { 'aria-label': t('The run is over') }, h('div.column', null, h('h1', null, t(data.why)), h('strong.sum', null, money(run.banked)),
        h('div.sections', null,
            h('section', null, h('dl.pairs', null, ROWS.slice(1).map(([k, label, f]) => h(`div${data.broke.includes(k) ? '.record' : ''}`, null, h('dt', null, t(label)), h('dd', null, f(run[k]), h('small', null, data.broke.includes(k) ? t('Record') : f(best[k]))))))),
            h('section', null, h('h2', null, t('Best runs')), list, name && h('label.name-row', null, h('small', null, t('Your name')), name))),
        h('nav.list.across', null, item('Again', go('again')), item('Quit to title', go('quit')))));
    return { el, back: null };
}
