/*
THE INTERFACE

    import { createUI } from './ui/index.js';
    const ui = createUI(document.getElementById('ui'), options);

options (all optional)
    settings        saved settings, see DEFAULTS in logic.js
    onSetting       (key, value, settings) => {}      after every change; ui.settings always holds the current ones
    sound           (name) => {}                      'move' 'select' 'back' 'no' 'open' 'next' 'learnt' 'on'
    talk            (who) => {}                       a blip, about 16 a second while a line types out
    onPause, onMap  () => {}                          the touch buttons (keys and pad belong to the app)

The page scale: set --px on document.documentElement (css px per art pixel, e.g. 3px). The interface follows it, and on phones
picks its own readable size. It listens for resizes itself.

ALWAYS THERE
    ui.device       'keys' | 'pad' | 'touch', by last use. ui.onDevice = (device) => {}
    ui.blocking     true while a screen or a waiting line is up: hold the simulation, ignore game keys
    ui.touch        thumbs. ui.touch.take() -> {press: [0..3], held, mx, my, fast, act, acting, gun}: call it once per frame
    ui.loading(p)   0..1 lights the windows of the loading page, null removes it, a string shows it as an error

PLAYING
    ui.hud.show(bool)
    ui.hud.set({    any part of it, every frame if you like; the page is touched only on change
        foot        bool                              inside a building: hides what belongs to the car
        objective, sub      'Drive to the garage', '320 m'
        timer       seconds left | null               (goes coral under 10)
        progress    {n, of, label?} | {value 0..1, mark? 0..1, label?} | null     up to 10 = little windows, more = "12 / 30"
        hearts, maxHearts, nitro 0..1, boosting bool
        arm         {kind: 'bomb' | 'gun' | 'mask', n} | null       what Q does
        bags        how many are in the car
        cash, safe  the money on you, the money at home
        heat        {stars, cool 0..1, seen} on the road | {police: seconds} inside | null
        prompt      {text, x, y (css px), hold: 0..1 | null} | null       what E would do, over the thing itself
        map, region the key by the minimap once M is taught; tints the ring
    })
    ui.hud.pop(text, x, y, 'gold' | 'ice' | 'red')   a word that jumps up
    ui.minimap((ctx, r) => {})   draws one frame now. Origin in the middle, 1 unit = 1 art pixel, r = radius (35), north up. Already cleared
    ui.hint({id: a lesson in logic.js, dir?, text?}) -> Promise<bool>   true once the player did it. ui.hint(null) takes it away
    ui.bark({who, text, mood?, time?})           small line, never blocks
    ui.toast('Checkpoint')

TALKING
    ui.say({who, text, mood?:'calm'|'happy'|'worried'|'angry', auto?, name?, color?}) -> Promise
    ui.hush()       ends the line on screen now (its promise resolves): for skipping scenes

CARDS
    ui.title({big, small?, color?, time?}) -> Promise         never blocks
    ui.tally({title, rows: [[label, '+$300', tone?], ...], total})     what the job brought. Never blocks
    ui.prize({small: 'New car', name, text?, car?, paint?, icon?}) -> Promise      waits for a key
    ui.fail({reason, tip?, leave?: 'Leave the job' | false}) -> Promise<'retry' | 'leave'>

SCREENS   ui.screen(name, data) -> Promise<action>
    'title' {save}  -> start | continue | new        'welcome' {}  -> start        'pause' {map, garage, restart, leave} -> resume | map | restart | leave | quit
    'settings'  'credits'  'newgame'                 title and pause open these by themselves
    'map'     {picture, here, places: [...], districts: [...], next, lines}    -> {type: 'waypoint', id} | {type: 'close'}
    'garage'  {cars, owned, paints, car, paint, cash}                 -> {type: 'drive', car, paint} | {type: 'buy', car} | {type: 'shop'} | {type: 'close'}
    'shop'    {items: [{id, icon, name, text, level, max, price}], cash, buy: (id) => {items, cash} | null}     -> {type: 'close'}
    ui.closeAll()   drops every screen; their promises resolve with {type: 'close'}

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
import { h, control, icon, replay } from './dom.js';
import { scale, mapScale, DEFAULTS } from './logic.js';
import { createInput, moveFocus } from './input.js';
import { createHud } from './hud.js';
import { createDialogue } from './dialogue.js';
import { createTouch } from './touch.js';
import * as menus from './screens/menus.js';
import { map } from './screens/map.js';
import { plans } from './screens/plans.js';
import { garage, shop, drawCar } from './screens/garage.js';

const SCREENS = { ...menus, map, garage, shop, plans };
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
            hud.relabel();
            for (const s of stack) if (s.view.rebuildOn === 'language') s.rebuild();
        }
        if (key === 'textSize') resize();
        if (key === 'reducedFlash') calm();
        options.onSetting?.(key, value, settings);
    }

    // ---------------------------------------------------------------- screens
    const stack = [];
    let doneEnd = null; // takes the prize card away; .waits while it is up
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
            if ((key === 'KeyM' || key === 'y') && !['map', 'plans'].includes(top.name)) return;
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

    // What the job brought, counted up line by line
    let tallyEnd = null;
    function tally({ title: head, rows, total }) {
        tallyEnd?.();
        const el = h('div.tally', { role: 'status' }, h('h1', null, t(head)),
            h('dl', null, rows.map(([label, value, tone], i) => h(`div${tone ? `.${tone}` : ''}`, { style: { '--d': `${250 + i * 220}ms` } }, h('dt', null, t(label)), h('dd', null, value)))),
            h('strong', { style: { '--d': `${350 + rows.length * 220}ms` } }, total));
        cards.append(el);
        const leave = setTimeout(() => el.classList.add('leaving'), 4300), end = setTimeout(() => tallyEnd?.(), 4650);
        tallyEnd = () => { tallyEnd = null; clearTimeout(leave); clearTimeout(end); el.remove(); };
    }

    // Something new is yours. Waits for a key
    function prize({ small, name, text, car, paint, icon: ic }) {
        doneEnd?.();
        let gift = null;
        if (car) {
            gift = h('canvas.g-car', { 'data-kind': car, 'aria-hidden': 'true' });
            drawCar(gift, car, paint ?? { color1: '#e9a936', color2: '#f7f8fb' });
        } else if (paint) gift = h('span.swatch.on', { style: { '--c1': paint.color1, '--c2': paint.color2 ?? paint.color1 } }, h('i'));
        else if (ic) gift = h('span.prize-icon', null, icon(ic));
        const el = h('div.prize-card', { role: 'status' }, gift, h('div', null, h('small', null, t(small)), h('h1', null, t(name)), text && h('p.dim', null, t(text))), h('div.done-more', null, control('ok')));
        cards.append(el);
        sound('on');
        return new Promise((resolve) => {
            const since = performance.now();
            doneEnd = () => { doneEnd = null; el.remove(); steer(); resolve(); };
            doneEnd.waits = true;
            doneEnd.since = since;
            steer();
            el.addEventListener('click', () => doneEnd?.());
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
        hud, touch, screen, title, tally, prize, toast, resize, set,
        minimap: hud.minimap,
        say: talkBox.say,
        hush: talkBox.hush,
        bark: talkBox.bark,
        hint: talkBox.hint,
        fail: (data = {}) => screen('fail', data).then((a) => (a === 'leave' ? 'leave' : 'retry')),
        // Inside a building the thumbs mean something else
        foot(on) { root.classList.toggle('on-foot', on); hud.set({ foot: on }); touch.reset(); touch.relabel(); },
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
            tallyEnd?.();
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
