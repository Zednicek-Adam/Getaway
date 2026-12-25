// The plain lists: title, pause, settings, credits, how to play, the question before a new story, and what comes when you are caught.
import { t, LANGUAGES } from '../../i18n.js';
import { h, control } from '../dom.js';
import { CHOICES, adjust } from '../logic.js';

// One line of a list. A thin amber mark stands in front of the one you are on
export const item = (label, onclick, note) => h('button.item', { type: 'button', 'data-nav': true, onclick }, h('span', null, t(label)), note && h('small', null, t(note)));
export const back = (onclick, word = 'Back') => h('button.foot', { type: 'button', onclick, 'data-nav': true }, control('back', { touch: 'arrow' }), h('span', null, t(word)));
export const logo = () => h('div.logo', { role: 'img', 'aria-label': 'Getaway: Dead Broke' }, h('b', null, 'Getaway'), h('span', null, 'Dead Broke'));

export function title(data, ctx) {
    const go = (type) => () => ctx.close({ type });
    const start = async () => { if (!data.save || (await ctx.open('newgame')).type === 'new') ctx.close({ type: 'new' }); };
    return {
        el: h('div.screen.title', { 'aria-label': 'Getaway: Dead Broke' },
            h('div.column', null, logo(), h('nav.list', null,
                data.save && item('Continue', go('continue')),
                item(data.save ? 'New story' : 'Story', start),
                item('Classic', async () => { if ((await ctx.open('classic', data)).type === 'classic') ctx.close({ type: 'classic' }); }),
                item('How to play', () => ctx.open('controls')),
                item('Settings', () => ctx.open('settings')),
                item('Credits', () => ctx.open('credits'))))),
        back: null,
        rebuildOn: 'language',
    };
}

export function pause(data, ctx) {
    const go = (type) => () => ctx.close({ type });
    return {
        el: h('div.screen.shade', { 'aria-label': t('Paused') },
            h('div.column', null, h('h1', null, t('Paused')), h('nav.list', null,
                item('Resume', go('resume')),
                data.plans && item('Ways out', go('map')),
                data.map && item('Map', go('map')),
                data.restart && item(data.classic ? 'Start the run over' : 'Start this over', go('restart')),
                data.leave && item('Leave the job', go('leave')),
                item('How to play', () => ctx.open('controls', { classic: data.classic })),
                item('Settings', () => ctx.open('settings')),
                item(data.classic ? 'End the run' : 'Quit to title', go('quit'))))),
        back: go('resume'),
        rebuildOn: 'language',
    };
}

export function newgame(data, ctx) {
    return {
        el: h('div.screen.shade', { role: 'alertdialog' },
            h('div.column', null, h('h1', null, t('Start again?')), h('p.dim', null, t('The story you have saved will be gone.')),
                h('nav.list', null, item('No, keep it', () => ctx.close({ type: 'back' })), item('Yes, from the beginning', () => ctx.close({ type: 'new' }))))),
        back: () => ctx.close({ type: 'back' }),
    };
}

export function settings(data, ctx) {
    const rows = [['music', 'Music'], ['sfx', 'Effects'], ['shake', 'Screen shake'], ['quality', 'Light quality'], ['language', 'Language'], ['textSize', 'Text size'], ['reducedFlash', 'Reduced flashing']];
    const build = ([key, name]) => {
        const choices = key === 'language' ? LANGUAGES : CHOICES[key], value = h('span.set-value');
        const row = h('button.item.set', { type: 'button', 'data-nav': true, 'data-key': key }, h('span.set-name', null, t(name)), h('i.arrow.arrow-l'), value, h('i.arrow.arrow-r'));
        const show = () => {
            const v = ctx.settings[key];
            if (choices) {
                const word = (choices.find(([c]) => c === v) || choices[0])[1];
                value.textContent = key === 'language' ? word : t(word);
            } else value.replaceChildren(...Array.from({ length: 10 }, (_, i) => h(`i.pane${i < Math.round(v * 10) ? '.lit' : ''}`)));
            row.setAttribute('aria-label', `${t(name)}: ${choices ? value.textContent : `${Math.round(v * 100)} %`}`);
        };
        row.adjust = (step) => { const next = adjust(key, ctx.settings[key], step, choices); ctx.sound('move'); ctx.set(key, next); show(); };
        row.addEventListener('click', (e) => {
            // Volume: click where you want it. Choices: the left arrow goes back, the rest goes on
            const r = value.getBoundingClientRect();
            if (!choices && e.clientX > r.left - 6 && e.detail) {
                ctx.set(key, Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 10) / 10);
                ctx.sound('move');
                show();
            } else if (!choices) row.adjust(ctx.settings[key] >= 1 ? -10 : 1);
            else row.adjust(e.target.classList.contains('arrow-l') ? -1 : 1);
        });
        show();
        return row;
    };
    const close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade.settings', { 'aria-label': t('Settings') }, h('div.column', null, h('h1', null, t('Settings')), h('nav.list', null, rows.map(build)), back(close))),
        back: close,
        rebuildOn: 'language',
    };
}

export function credits(data, ctx) {
    const lines = [['Built with', 'JavaScript, WebGL 2'], ['Typeface', 'Barlow Condensed (Jeremy Tribby)']], close = () => ctx.close({ type: 'close' });
    return {
        el: h('div.screen.shade', { 'aria-label': t('Credits') }, h('div.column', null, h('h1', null, t('Credits')),
            h('dl.pairs', null, lines.map(([a, b]) => h('div', null, h('dt', null, t(a)), h('dd', null, b)))),
            h('p.dim', null, t('Everything you see and hear is made by code.')), back(close))),
        back: close,
    };
}

// The keys, for the device in hand
export const KEYS = {
    car: [['drive', 'Turn. The car drives by itself'], ['fast', 'Nitro'], ['item', 'Drop nails behind you'], ['act', 'Go in, talk, respray'], ['map', 'Map']],
    foot: [['walk', 'Walk'], ['run', 'Run. They hear it'], ['act', 'Hold: doors, locks, bags, guards from behind'], ['item', 'Mask on. Later the gun']],
    classic: [['drive', 'Turn'], ['c_nitro', 'Nitro'], ['c_bomb', 'Dynamite'], ['c_rocket', 'Rocket, straight ahead'], ['c_stop', 'Stop. At a pump it fills up'], ['c_push', 'Tank empty: tap to push'], ['c_garage', 'At home: upgrades']],
};
const FACE = { fast: 'flame', run: 'push', act: 'hand', item: 'nails', map: 'map', drive: 'stick', walk: 'stick', c_nitro: 'flame', c_bomb: 'bomb', c_rocket: 'rocket', c_stop: 'stop', c_push: 'push', c_garage: 'house' };
export function controls(data, ctx) {
    const close = () => ctx.close({ type: 'close' });
    const part = (head, list) => h('section', null, h('h2', null, t(head)), h('dl.keys', null, list.map(([id, text]) => h('div', null, h('dt', null, control(id, { touch: FACE[id] })), h('dd', null, t(text))))));
    return {
        el: h('div.screen.shade.controls', { 'aria-label': t('How to play') }, h('div.column', null, h('h1', null, t('How to play')),
            h('div.sections', null, data?.classic ? part('Classic', KEYS.classic) : [part('In the car', KEYS.car), part('On foot', KEYS.foot), part('Classic', KEYS.classic)]), back(close))),
        back: close,
    };
}

export function fail(data, ctx) {
    return {
        el: h('div.screen.shade.fail', { role: 'alertdialog', 'aria-label': t(data.reason) },
            h('div.column', null, h('h1', null, t(data.reason ?? 'They got you.')), data.tip && h('p.dim', null, t(data.tip)), h('nav.list', null,
                item(data.leave === false && data.go ? data.go : 'Try again', () => ctx.close('retry')), data.leave !== false && item(data.leave ?? 'Leave the job', () => ctx.close('leave'))))),
        back: null,
    };
}
