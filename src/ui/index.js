/*
THE INTERFACE

    import { createUI } from './ui/index.js';
    const ui = createUI(document.getElementById('ui'), options);

options (all optional)
    settings        saved settings, see DEFAULTS in logic.js:
                    {music 0..1, sfx 0..1, shake 0|.5|1, steering 'point'|'classic', quality 'auto'|'low'|'high',
                     language 'en'|'es', textSize 'normal'|'large', reducedFlash bool}
    onSetting       (key, value, settings) => {}      after every change; ui.settings always holds the current ones
    sound           (name) => {}                      'move' 'select' 'back' 'no' 'open' 'next' 'learnt' 'on'
    talk            (who) => {}                       a blip, about 16 a second while a line types out
    onPause, onMap  () => {}                          the touch buttons (keys and pad belong to the app)

The page scale: set --px on document.documentElement (css px per art pixel, e.g. 3px). The interface follows it, and on phones
picks its own readable size. It listens for resizes itself.

ALWAYS THERE
    ui.device       'keys' | 'pad' | 'touch', by last use. ui.onDevice = (device) => {}
    ui.blocking     true while a screen or a waiting line is up: hold the simulation, ignore game keys
    ui.touch        {mx, my, boost, lights, pulse}, live. ui.touch.take() returns a copy and clears the two edges: use this per tick
    ui.loading(p)   0..1 lights the windows of the loading page, null removes it, a string shows it as an error
    ui.update(dt)   optional: the interface runs its own frame loop

DRIVING
    ui.hud.show(bool)
    ui.hud.set({    any part of it, every frame if you like; the page is touched only on change
        objective   'Drive to the garage' | ''        sub  '320 m' | ''
        timer       seconds left | null               (goes coral under 10)
        progress    {n, of, label?} | {value 0..1, mark? 0..1, label?} | null     up to 10 = little windows, more = "12 / 30"
        boost 0..1, boosting bool                     health 0..1 (shown under 1)
        lights      true | false | null               null = not owned yet
        pulse       0..1 | null                       null = not owned yet
        map         bool                              true once M is taught: shows the key by the minimap
        region      'old'...                          tints the minimap's ring
        police      {state:'calm'|'alert'|'chase', lose 0..1, seen bool}     pass sim.police as it is
    })
    ui.minimap((ctx, r) => {})   draws one frame now. Origin in the middle, 1 unit = 1 art pixel, r = radius (35), north up. Already cleared
    ui.hint({id:'drive'|'boost'|'lights'|'pulse'|'map', dir?:'up'|['up','right'], text?}) -> Promise<bool>   true once the player did it
    ui.hint({keys:['Space'], text:'Boost'})      same thing the other way.   ui.hint(null) takes it away
    ui.bark({who, text, mood?, time?})           small line, never blocks
    ui.toast('Checkpoint')

TALKING
    ui.say({who, text, mood?:'calm'|'happy'|'worried'|'angry', auto?, name?, color?}) -> Promise
        name and colour come from characters.js. auto: goes on by itself. Voss and his machines get the cold white box.
    ui.hush()       ends the line on screen now (its promise resolves): for skipping scenes

CARDS
    ui.title({big:'THE DOCKS', small?:'Pearl', color?:'#40f2cc' | [r,g,b] 0..1, time?}) -> Promise     never blocks
    ui.done({title:'Hot bread', block:[1,7], name?:'Baker Row', lit?:12, car?:'barge', paint?:{name,color1,color2}}) -> Promise
        without a reward it leaves by itself after 3.4 s and does not block; with one it waits for a key
    ui.fail({reason:'They got you.', tip?}) -> Promise<'retry' | 'leave'>

SCREENS   ui.screen(name, data) -> Promise<action>
    'title'     {save: bool}                     -> {type:'start' | 'continue' | 'new'}
    'welcome'   {}                               -> {type:'start', language}          {again:true} = from the pause menu, 'close'
    'pause'     {job: bool, map: bool}           -> {type:'resume' | 'map' | 'restart' | 'quit'}
    'settings'  {}   'credits' {lines?:[['A game by', '...'], ...]} (pass who made it; the default names only tools and typefaces)   'newgame' {}    -> {type:'close'}, newgame 'new' | 'back'
        title and pause open these four (and "How to play") by themselves; you only see their final answer
    'map'       {blocks: [81] {state 0|1|2, name, role:'story'|'side', job?: title, reward?: 'The Barge'}, by index by*9+bx,
                 here:[bx,by], next:[bx,by] | null, waypoint?:[bx,by]}      (an index works too)
                                                 -> {type:'waypoint', block:[bx,by], index} | {type:'close'}
    'garage'    {owned:['wren', ...], paints:[{id, name, color1:'#rrggbb', color2?}] (the ones you own), car, paint, from?:{kei:'Clockwork'}}
                                                 -> {type:'drive', car, paint} | {type:'close'}
        pictures: public/art/cars_big.{webp,json}, frames named by kind; a missing one shows a grey outline
    ui.closeAll()   drops every screen; their promises resolve with {type:'close'}

Text goes through t(): pass English everywhere.
*/
import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/jersey-10/latin-ext-400.css';
import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/jersey-15/latin-ext-400.css';
import './base.css';
import './hud.css';
import './screens.css';
import { t, setLanguage, guessLanguage } from '../i18n.js';
import { REGIONS } from '../content/regions.js';
import VEHICLES from '../content/vehicles.json';
import { h, control, icon, replay } from './dom.js';
import { scale, mapScale, indexOf, cellOf, DEFAULTS } from './logic.js';
import { createInput, moveFocus } from './input.js';
import { createHud } from './hud.js';
import { createDialogue } from './dialogue.js';
import { createTouch } from './touch.js';
import * as menus from './screens/menus.js';
import { map } from './screens/map.js';
import { garage, drawCar } from './screens/garage.js';

const SCREENS = { ...menus, map, garage };
const css = (c) => (Array.isArray(c) ? `rgb(${c.map((v) => Math.round(v * 255)).join(',')})` : c);

export function createUI(root, options = {}) {
    const settings = { ...DEFAULTS, language: guessLanguage(), ...options.settings };
    const sound = options.sound ?? (() => {});
    const talk = options.talk ?? (() => {});
    root.classList.add('ui');
    setLanguage(settings.language);

    let size = { u: 2, k: 1, j: 2 };
    const ui = { settings, onDevice: null };
    const input = createInput((device) => {
        root.dataset.device = device;
        if (device !== 'touch') touch.reset();
        ui.onDevice?.(device);
    });
    root.dataset.device = input.device;

    const hud = createHud(root);
    const touch = createTouch(root, { unit: () => size.u, onPause: options.onPause, onMap: options.onMap, miniBox: hud.miniBox });
    const talkBox = createDialogue(root, { input, sound, talk });
    const cards = h('div.cards');
    const stackEl = h('div.stack');
    const toastEl = h('div.toast', { role: 'status' });
    root.append(cards, stackEl, toastEl);

    // ---------------------------------------------------------------- size
    function resize() {
        const w = innerWidth;
        const hh = innerHeight;
        const dpr = devicePixelRatio || 1;
        const art = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || 0;
        size = scale({ w, h: hh, dpr, art, large: settings.textSize === 'large' });
        const m = mapScale({ w, h: hh, dpr, portrait: size.portrait });
        for (const [k, v] of [['--u', size.u], ['--k', size.k], ['--j', size.j], ['--m', m]]) root.style.setProperty(k, `${v}px`);
        root.classList.toggle('phone', size.phone);
        root.classList.toggle('upright', size.portrait);
    }
    resize();
    addEventListener('resize', resize);
    // The app sets --px when it picks its scale; follow it
    const watcher = new MutationObserver(() => {
        const v = document.documentElement.style.getPropertyValue('--px');
        if (v !== watcher.last) { watcher.last = v; resize(); }
    });
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    const calm = () => root.classList.toggle('calm', settings.reducedFlash || matchMedia('(prefers-reduced-motion: reduce)').matches);
    calm();

    function set(key, value) {
        if (settings[key] === value) return;
        settings[key] = value;
        if (key === 'language') {
            setLanguage(value);
            touch.relabel();
            for (const s of stack) if (s.view.rebuildOn === 'language') s.rebuild();
        }
        if (key === 'textSize') resize();
        if (key === 'reducedFlash') calm();
        options.onSetting?.(key, value, settings);
    }

    // ---------------------------------------------------------------- screens
    const stack = [];
    let doneEnd = null; // takes the job-done card away; .waits when it holds a reward
    let resting = null; // what had the focus before a screen opened

    function steer() {
        const top = stack.at(-1);
        root.classList.toggle('has-screen', !!top || !!doneEnd?.waits);
        if (!top) {
            input.onDir = input.onOk = input.onBack = null;
            return;
        }
        input.onDir = (dir) => { if (moveFocus(top.view.el, dir) && dir) sound('move'); };
        input.onOk = () => {
            const el = document.activeElement;
            if (top.view.el.contains(el) && el !== top.view.el) el.click();
            else moveFocus(top.view.el, 'next');
        };
        input.onBack = (key) => {
            // M closes the map and nothing else
            if ((key === 'KeyM' || key === 'y') && top.name !== 'map') return;
            if (!top.view.back) return;
            sound('back');
            top.view.back();
        };
    }

    function screen(name, data = {}) {
        const make = SCREENS[name];
        if (!make) return Promise.reject(new Error(`no screen called ${name}`));
        return new Promise((resolve) => {
            const entry = { name, resolve };
            const ctx = {
                settings, set, sound,
                device: () => input.device,
                open: (n, d) => { sound('select'); return screen(n, d); },
                close: (action) => {
                    const at = stack.indexOf(entry);
                    if (at < 0) return;
                    for (const s of stack.splice(at)) {
                        s.view.el.remove();
                        if (s !== entry) s.resolve({ type: 'close' });
                    }
                    const below = stack.at(-1);
                    if (below) {
                        below.view.el.classList.remove('under');
                        (below.focus?.isConnected ? below.focus : below.view.el.querySelector('[data-nav]'))?.focus();
                    } else resting?.focus?.();
                    steer();
                    resolve(action);
                },
            };
            const mount = (first) => {
                const old = entry.view?.el;
                const key = old && [...old.querySelectorAll('[data-nav]')].indexOf(document.activeElement);
                entry.view = make(data, ctx);
                const { el } = entry.view;
                el.setAttribute('role', el.getAttribute('role') ?? 'dialog');
                el.setAttribute('aria-modal', 'true');
                el.tabIndex = -1;
                // The pointer moves the same marker the keys do, so only one thing is ever lit
                el.addEventListener('pointerover', (e) => {
                    if (e.pointerType === 'touch') return;
                    const b = e.target.closest?.('[data-nav]');
                    if (b && b !== document.activeElement) { b.focus({ preventScroll: true }); sound('move'); }
                });
                el.addEventListener('focusin', (e) => { if (e.target !== el) entry.focus = e.target; });
                if (old) old.replaceWith(el);
                else stackEl.append(el);
                if (first) el.classList.add('opening');
                const start = !first && key >= 0 ? el.querySelectorAll('[data-nav]')[key] : el.querySelector('[data-first]') ?? el.querySelector('[data-nav]');
                (start ?? el).focus({ preventScroll: true });
            };
            entry.rebuild = () => mount(false);
            if (!stack.length) resting = document.activeElement;
            stack.at(-1)?.view.el.classList.add('under');
            stack.push(entry);
            touch.reset();
            mount(true);
            sound('open');
            steer();
        });
    }

    // ---------------------------------------------------------------- cards
    let titleEnd = null;
    function title({ big, small, color, time = 3.4 }) {
        titleEnd?.();
        const word = t(big);
        const el = h('div.title-card', { role: 'status', 'aria-label': word, style: { '--key': css(color) ?? '#ffcd5c' } },
            h('div.title-big', { 'aria-hidden': 'true' }, word.split(' ').map((w, n) => [n ? ' ' : null, h('span.word', null, [...w].map((c) => h('b', { style: { '--d': `${Math.round(Math.random() * 420)}ms` } }, c)))])),
            h('i.title-wire'), small && h('div.title-small', null, t(small)));
        cards.append(el);
        sound('on');
        return new Promise((resolve) => {
            const leave = setTimeout(() => el.classList.add('leaving'), (time - 0.35) * 1000);
            const end = setTimeout(() => titleEnd?.(), time * 1000);
            titleEnd = () => {
                titleEnd = null;
                clearTimeout(leave);
                clearTimeout(end);
                el.remove();
                resolve();
            };
        });
    }

    function done({ title: job, block, name, lit, of = 81, car, paint }) {
        doneEnd?.();
        const i = Math.max(0, indexOf(block));
        const r = REGIONS.findIndex((q) => q.rx === Math.floor((i % 9) / 3) && q.ry === Math.floor(i / 27));
        const prize = car || paint;
        let gift = null;
        if (car) {
            const c = h('canvas.g-car', { 'data-kind': car, 'aria-hidden': 'true' });
            drawCar(c, car, paint ?? { color1: '#e9a936', color2: '#f7f8fb' });
            gift = h('div.gift', null, c, h('div', null, h('small', null, t('New car')), h('h2', null, t(VEHICLES[car]?.name ?? car)), h('p.dim', null, t('In the garage whenever you want it.'))));
        } else if (paint) {
            gift = h('div.gift', null, h('span.swatch.on', { style: { '--c1': paint.color1, '--c2': paint.color2 ?? paint.color1 } }, h('i')), h('div', null, h('small', null, t('New paint')), h('h2', null, t(paint.name ?? paint.id))));
        }
        const el = h(`div.done-card${prize ? '.prize' : ''}`, { role: 'status', style: { '--key': css(REGIONS[r].key) } },
            h('div.done-win', null, h('i.glass.dark', { style: { '--r': r, '--c': 9 } }), h('i.glass.lit', { style: { '--r': r, '--c': cellOf(i) } })),
            h('div.done-text', null, h('h1', null, t(name ?? job)), h('p', null, name ? t(job) : t('The lights are on.')),
                lit !== undefined && h('p.dim', null, t('{n} of {of} blocks lit', { n: lit, of }))),
            gift, prize && h('div.done-more', null, control('ok')));
        cards.append(el);
        sound('on');
        return new Promise((resolve) => {
            const timer = prize ? 0 : setTimeout(() => doneEnd?.(), 3400);
            const since = performance.now();
            doneEnd = () => {
                doneEnd = null;
                clearTimeout(timer);
                el.remove();
                steer();
                resolve();
            };
            doneEnd.waits = !!prize;
            doneEnd.since = since;
            steer();
            if (prize) el.addEventListener('click', () => doneEnd?.());
        });
    }

    let toastTimer = 0;
    function toast(text) {
        toastEl.textContent = t(text);
        replay(toastEl, 'on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2200);
    }

    // A key or button when no menu is up: turn the page
    const press = () => {
        if (stack.length) return false;
        if (doneEnd?.waits) {
            if (performance.now() - doneEnd.since > 700) { sound('next'); doneEnd(); }
            return true;
        }
        return talkBox.press();
    };
    input.onKey = (e) => {
        if (stack.length || !['Space', 'Enter', 'NumpadEnter'].includes(e.code)) return;
        if (press()) e.preventDefault();
    };
    input.onPad = (events) => { if (events.includes('a')) press(); };
    const tap = (e) => { if (e.pointerType === 'touch' && !stack.length && talkBox.busy && !e.target.closest('.say')) press(); };
    root.addEventListener('pointerup', tap);

    // ---------------------------------------------------------------- loop
    let frame = 0;
    let before = performance.now();
    let ticks = 0;
    function loop(now) {
        frame = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - before) / 1000);
        before = now;
        input.poll(now);
        talkBox.update(dt, touch);
        ticks += dt * 12;
        if (Math.floor(ticks) !== Math.floor(ticks - dt * 12)) hud.tick(Math.floor(ticks));
    }
    frame = requestAnimationFrame(loop);

    // Live values. Not in the list below: Object.assign would copy what they are now and stop there
    Object.defineProperties(ui, {
        device: { get: () => input.device },
        pad: { get: () => input.pad },
        blocking: { get: () => stack.length > 0 || talkBox.busy || !!doneEnd?.waits },
    });
    return Object.assign(ui, {
        hud, touch, screen, title, done, toast, resize, set,
        minimap: hud.minimap,
        say: talkBox.say,
        hush: talkBox.hush,
        bark: talkBox.bark,
        hint: talkBox.hint,
        fail: (data = {}) => screen('fail', data).then((a) => (a === 'leave' ? 'leave' : 'retry')),
        closeAll() {
            while (stack.length) {
                const s = stack.pop();
                s.view.el.remove();
                s.resolve({ type: 'close' });
            }
            steer();
        },
        clear() {
            ui.closeAll();
            talkBox.hush();
            talkBox.hint(null);
            titleEnd?.();
            doneEnd?.();
        },
        loading(p) {
            const el = document.getElementById('loading');
            if (!el) return;
            if (p === null) { el.classList.add('off'); setTimeout(() => el.remove(), 260); return; }
            if (typeof p === 'string') { el.dataset.error = p; return; }
            const panes = el.querySelectorAll('i');
            panes.forEach((pane, i) => pane.classList.toggle('lit', i < Math.round(p * panes.length)));
        },
        update() {},
        destroy() {
            cancelAnimationFrame(frame);
            input.destroy();
            watcher.disconnect();
            removeEventListener('resize', resize);
            root.removeEventListener('pointerup', tap);
            root.replaceChildren();
        },
    });
}
export { icon };
