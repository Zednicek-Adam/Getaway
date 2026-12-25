/*
THE INTERFACE

    const ui = createUI(document.getElementById('ui'), {settings, onSetting(key, value, all), sound(name), onPause, onMap});

ALWAYS THERE
    ui.device       'keys' | 'pad' | 'touch', by last use
    ui.blocking     a page or somebody's line is up: hold the simulation
    ui.touch.take() -> {press, codes, held, mx, my, fast, act, acting, gun}: call it once per frame
    ui.loading(p)   0..1, or null to take it away
    ui.dark(0..1)   black over the game, under films, words and pages
    ui.mode(name)   'drive' | 'foot' | 'classic': what the thumbs do and what the corner shows

PLAYING
    ui.hud.show(bool)      ui.hud.set({any part of it, every frame if you like; the page is touched only on change
        objective, sub      'Drive to the garage', '320 m'
        timer               seconds | null
        progress            {n, of, label?} | {value 0..1, mark?, label?} | null
        pips                [{icon, n, of, tone?}]         the state of the car, of you
        gauge               {icon, value 0..1, hot, low} | null
        kit                 [{icon, name, act, n | null}]  what you carry and the key for it
        pack, pockets       what is in your pockets, in prison
        bags, cash, safe    bags on your shoulder, money on you, money at home
        heat                {stars, cool 0..1, seen} | {police: seconds} | null
        prompt              {text, x, y, hold 0..1 | null} | null
        lock                {lock, x, y, wide, time} | null
        map                 whether the map key is taught
    })
    ui.hud.pop(text, x, y, tone)    ui.minimap((ctx, w, h) => {})    ui.toast(text)
    ui.hint({id, dir?, text?}) -> Promise<bool>      a lesson from logic.js; null takes it away
    ui.bark({who, text})  ui.hushBark()              words that go by
    ui.speak({who, text}) -> Promise                 words that hold the game
    ui.subs                                          the words under a film, and the big card

CARDS
    ui.title({big, small?, time?})      ui.tally({title, rows: [[label, value, tone?]], total})      never block
    ui.fail({reason, tip?, leave?}) -> Promise<'retry' | 'leave'>

SCREENS   ui.screen(name, data) -> Promise<action>       title pause settings credits controls newgame fail map plans garage shop
          classic tuning results
    ui.closeAll()   drops every page; their promises resolve with {type: 'close'}

Text goes through t(): pass English everywhere.
*/
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-ext-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-ext-600.css';
import './base.css';
import './hud.css';
import './screens.css';
import { t, setLanguage, guessLanguage } from '../i18n.js';
import { h } from './dom.js';
import { fontSize, DEFAULTS } from './logic.js';
import { createInput, moveFocus } from './input.js';
import { createHud } from './hud.js';
import { createSubs } from './subs.js';
import { createTalk } from './dialogue.js';
import { createTouch } from './touch.js';
import { replay } from './dom.js';
import * as menus from './screens/menus.js';
import { map } from './screens/map.js';
import { plans } from './screens/plans.js';
import { garage, shop } from './screens/garage.js';
import * as runs from './screens/runs.js';

const SCREENS = { ...menus, ...runs, map, garage, shop, plans };

export function createUI(root, options = {}) {
    const settings = { ...DEFAULTS, language: guessLanguage(), ...options.settings };
    const sound = options.sound ?? (() => {});
    root.classList.add('ui');
    setLanguage(settings.language);

    const ui = { settings, onDevice: null };
    const input = createInput((device) => {
        root.dataset.device = device;
        if (device !== 'touch') touch.reset();
        ui.onDevice?.(device);
    });
    root.dataset.device = input.device;
    root.dataset.mode = 'drive';

    const hud = createHud(root);
    const touch = createTouch(root, { onPause: options.onPause, onMap: options.onMap, miniBox: hud.miniBox });
    const darkEl = h('div.dark', { 'aria-hidden': 'true' });
    root.append(darkEl);
    const subs = createSubs(root), talkBox = createTalk(root, { input, sound, subs });
    const cards = h('div.cards');
    const stackEl = h('div.stack');
    const toastEl = h('div.toast', { role: 'status' });
    root.append(cards, stackEl, toastEl);

    // ---------------------------------------------------------------- size
    function resize() {
        root.style.setProperty('--f', `${fontSize({ w: innerWidth, h: innerHeight, large: settings.textSize === 'large' })}px`);
        root.classList.toggle('phone', Math.min(innerWidth, innerHeight) < 500);
        root.classList.toggle('upright', innerHeight > innerWidth);
    }
    resize();
    addEventListener('resize', resize);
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
    let resting = null; // what had the focus before a screen opened

    function steer() {
        const top = stack.at(-1);
        root.classList.toggle('has-screen', !!top);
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
    function title({ big, small, time = 3 }) {
        titleEnd?.();
        const el = h('div.title-card', { role: 'status' }, h('b', null, t(big)), small && h('span', null, t(small)));
        cards.append(el);
        return new Promise((resolve) => {
            const leave = setTimeout(() => el.classList.add('leaving'), (time - 0.4) * 1000), end = setTimeout(() => titleEnd?.(), time * 1000);
            titleEnd = () => { titleEnd = null; clearTimeout(leave); clearTimeout(end); el.remove(); resolve(); };
        });
    }

    // What the job brought, counted up line by line
    let tallyEnd = null;
    function tally({ title: head, rows, total }) {
        tallyEnd?.();
        const el = h('div.tally', { role: 'status' }, h('h2', null, t(head)),
            h('dl', null, rows.map(([label, value, tone], i) => h(`div${tone ? `.${tone}` : ''}`, { style: { '--d': `${250 + i * 220}ms` } }, h('dt', null, t(label)), h('dd', null, value)))),
            h('strong', { style: { '--d': `${350 + rows.length * 220}ms` } }, total));
        cards.append(el);
        const leave = setTimeout(() => el.classList.add('leaving'), 4300), end = setTimeout(() => tallyEnd?.(), 4650);
        tallyEnd = () => { tallyEnd = null; clearTimeout(leave); clearTimeout(end); el.remove(); };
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
        return talkBox.press();
    };
    input.onKey = (e) => {
        if (stack.length || !['Space', 'Enter', 'NumpadEnter'].includes(e.code)) return;
        if (press()) e.preventDefault();
    };
    input.onPad = (events) => { if (events.includes('a')) press(); };
    const tap = (e) => { if (e.pointerType === 'touch' && !stack.length && talkBox.busy) press(); };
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
        ticks += dt * 20;
        if (Math.floor(ticks) !== Math.floor(ticks - dt * 20)) hud.tick();
    }
    frame = requestAnimationFrame(loop);

    // Live values. Not in the list below: Object.assign would copy what they are now and stop there
    Object.defineProperties(ui, {
        device: { get: () => input.device },
        modeNow: { get: () => root.dataset.mode },
        pad: { get: () => input.pad },
        blocking: { get: () => stack.length > 0 || talkBox.busy },
    });
    return Object.assign(ui, {
        hud, touch, subs, screen, title, tally, toast, resize, set,
        minimap: hud.minimap,
        speak: talkBox.speak,
        hushBark: talkBox.hushBark,
        bark: talkBox.bark,
        hint: talkBox.hint,
        fail: (data = {}) => screen('fail', data).then((a) => (a === 'leave' ? 'leave' : 'retry')),
        // What the thumbs do and what the corner shows
        mode(name) { if (root.dataset.mode === name) return; root.dataset.mode = name; touch.reset(); touch.relabel(); hud.relabel(); },
        foot(on) { ui.mode(on ? 'foot' : 'drive'); },
        film(on) { root.classList.toggle('covered', !!on); },
        dark(v) { const o = v <= 0.002 ? 0 : Math.round(v * 50) / 50; if (darkEl.__v !== o) { darkEl.__v = o; darkEl.style.opacity = o; darkEl.style.display = o ? 'block' : 'none'; } },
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
            hud.reset();
        },
        loading(p) {
            const el = document.getElementById('loading');
            if (!el) return;
            if (p === null) { el.classList.add('off'); setTimeout(() => el.remove(), 260); return; }
            if (typeof p === 'string') { el.dataset.error = p; return; }
            el.style.setProperty('--p', p);
        },
        destroy() {
            cancelAnimationFrame(frame);
            input.destroy();
            removeEventListener('resize', resize);
            root.removeEventListener('pointerup', tap);
            root.replaceChildren();
        },
    });
}
