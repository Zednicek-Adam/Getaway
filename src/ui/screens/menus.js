// The plain lists: title, pause, settings, credits, the question before a new game.
import { t, LANGUAGES } from '../../i18n.js';
import { h, icon, control } from '../dom.js';
import { CHOICES, adjust } from '../logic.js';

// One line of a list. The gold marker sits in front of the one you are on.
export const item = (label, onclick, cls = '') => h(`button.item${cls ? `.${cls}` : ''}`, { type: 'button', 'data-nav': true, onclick }, icon('pin', 'item-pin'), h('span', null, t(label)));
export const logo = () => h('div.logo', { role: 'img', 'aria-label': 'Getaway: Dead Broke' });
const foot = (onBack) => h('button.foot', { type: 'button', onclick: onBack, 'data-nav': true }, control('back', { touch: 'arrow' }), h('span', null, t('Back')));

export function title(data, ctx) {
    const go = (type) => () => ctx.close({ type });
    return {
        el: h('div.screen.title', { 'aria-label': 'Getaway: Dead Broke' },
            h('div.column', null, logo(), h('nav.list', null,
                data.save && item('Continue', go('continue')),
                data.save ? item('New game', async () => { if ((await ctx.open('newgame')).type === 'new') ctx.close({ type: 'new' }); }) : item('Start', go('start')),
                item('Settings', () => ctx.open('settings')),
                item('Credits', () => ctx.open('credits'))))),
        back: null,
    };
}

export function pause(data, ctx) {
    const go = (type) => () => ctx.close({ type });
    return {
        el: h('div.screen.shade.pause', { 'aria-label': t('Paused') },
            h('div.column', null, h('h1', null, t('Paused')), h('nav.list', null,
                item('Resume', go('resume')),
                data.plans && item('Ways out', go('map')),
                data.map !== false && item('Map', go('map')),
                data.restart && item('Start this over', go('restart')),
                data.leave && item('Leave the job', go('leave')),
                item('How to play', () => ctx.open('welcome', { again: true })),
                item('Settings', () => ctx.open('settings')),
                item('Quit to title', go('quit'))))),
        back: go('resume'),
    };
}

export function newgame(data, ctx) {
    return {
        el: h('div.screen.shade.ask', { role: 'alertdialog' },
            h('div.column', null,
                h('h2', null, t('Start again with empty pockets?')),
                h('p.dim', null, t('The money, the cars, the story: all gone.')),
                h('nav.list', null,
                    item('No, keep my money', () => ctx.close({ type: 'back' })),
                    item('Yes, start again', () => ctx.close({ type: 'new' }))))),
        back: () => ctx.close({ type: 'back' }),
    };
}

export function settings(data, ctx) {
    const rows = [
        ['music', 'Music'], ['sfx', 'Effects'], ['shake', 'Screen shake'], ['quality', 'Light quality'],
        ['language', 'Language'], ['textSize', 'Text size'], ['reducedFlash', 'Reduced flashing'],
    ];
    const build = ([key, name]) => {
        const choices = key === 'language' ? LANGUAGES : CHOICES[key];
        const value = h('span.set-value');
        const row = h('button.item.set', { type: 'button', 'data-nav': true, 'data-key': key }, icon('pin', 'item-pin'), h('span.set-name', null, t(name)), h('i.arrow.arrow-l'), value, h('i.arrow.arrow-r'));
        const show = () => {
            const v = ctx.settings[key];
            if (choices) {
                const word = (choices.find(([c]) => c === v) || choices[0])[1];
                value.textContent = key === 'language' ? word : t(word);
            } else value.replaceChildren(...Array.from({ length: 10 }, (_, i) => h(`i.pane${i < Math.round(v * 10) ? '.lit' : ''}`)));
            row.setAttribute('aria-label', `${t(name)}: ${choices ? value.textContent : `${Math.round(v * 100)} %`}`);
        };
        row.adjust = (step) => {
            const next = adjust(key, ctx.settings[key], step, choices);
            ctx.sound('move');
            ctx.set(key, next);
            show();
        };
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
    return {
        el: h('div.screen.shade.settings', { 'aria-label': t('Settings') },
            h('div.column', null, h('h1', null, t('Settings')), h('nav.list', null, rows.map(build)), foot(() => ctx.close({ type: 'close' })))),
        back: () => ctx.close({ type: 'close' }),
        rebuildOn: 'language',
    };
}

export function credits(data, ctx) {
    const lines = data?.lines || [
        ['Built with', 'JavaScript, WebGL, Python'],
        ['Typefaces', 'Jersey 10, Jersey 15 (Sarah Cadigan-Fried)'],
    ];
    return {
        el: h('div.screen.shade.credits', { 'aria-label': t('Credits') },
            h('div.column', null, h('h1', null, t('Credits')),
                h('dl', null, lines.map(([a, b]) => [h('dt', null, t(a)), h('dd', null, b)])),
                h('p.dim', null, t('No banks were harmed. Well, one.')), foot(() => ctx.close({ type: 'close' })))),
        back: () => ctx.close({ type: 'close' }),
    };
}

// First thing anybody ever sees: who you are, why you do it, the three keys, go.
export function welcome(data, ctx) {
    const done = () => ctx.close({ type: data?.again ? 'close' : 'start', language: ctx.settings.language });
    const lesson = (id, name, text) => h('div.teach', null,
        h('div.teach-key', null, control(id, { touch: null }), h('span.for-touch', null, id === 'drive' ? h('span.mini-stick') : h('span.mini-boost', null, icon({ fast: 'bolt', act: 'hand', bomb: 'bomb' }[id])))),
        h('strong', null, t(name)), h('small', null, t(text)));
    const lang = h('button.lang', {
        type: 'button', 'data-nav': true, 'aria-label': t('Language'),
        onclick: () => ctx.set('language', LANGUAGES[(LANGUAGES.findIndex(([id]) => id === ctx.settings.language) + 1) % LANGUAGES.length][0]),
    }, LANGUAGES.map(([id, label]) => h(`span${id === ctx.settings.language ? '.on' : ''}`, { lang: id }, label)));
    return {
        el: h('div.screen.shade.welcome', { 'aria-label': t('How to play') },
            h('div.card', null,
                logo(),
                h('div.premise', null,
                    h('p', null, t('You are Ray. You drove the number 9 bus for eleven years.')),
                    h('p', null, t('Then Victor Voss bought the bus line, the bank and your street.')),
                    h('p.light', null, t('The rent is due. You have a borrowed car.'))),
                h('div.teaches', null,
                    lesson('drive', 'Steer', 'The car drives. You choose the turns.'),
                    lesson('fast', 'Faster', 'Nitro in the car, running on foot.'),
                    lesson('act', 'Do it', 'Doors, safes, guards from behind.')),
                h('div.card-foot', null, lang, h('button.big', { type: 'button', 'data-nav': true, 'data-first': true, onclick: done }, t(data?.again ? 'Back' : 'Start driving'))))),
        back: data?.again ? done : null,
        rebuildOn: 'language',
    };
}

export function fail(data, ctx) {
    return {
        el: h('div.screen.shade.fail', { role: 'alertdialog', 'aria-label': t(data.reason) },
            h('div.column', null, h('h1', null, t(data.reason ?? 'They got you.')), data.tip && h('p.dim', null, t(data.tip)), h('nav.list', null,
                item('Try again', () => ctx.close('retry')),
                data.leave !== false && item(data.leave ?? 'Leave the job', () => ctx.close('leave'))))),
        back: null,
    };
}
