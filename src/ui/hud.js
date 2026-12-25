// What you see while you drive and while you creep about. Each thing has one place and is hidden until it matters.
//   top left      what to do                    top right      money, and under it the police
//   bottom left   the city in small, the state you are in, nitro or fuel
//   bottom right  what you carry and the key for it            on the thing itself: what E would do
import { t } from '../i18n.js';
import { h, icon, control, setText, toggle, replay } from './dom.js';
import { clock, money } from './logic.js';
import { itemIcon } from './items.js';
import { createLockPanel } from './lock.js';

export function createHud(root) {
    const goal = h('b'), sub = h('span.job-sub'), timer = h('span.job-timer', { role: 'timer' }), count = h('span.job-count');
    const job = h('div.job.gone', { 'aria-live': 'polite' }, goal, h('div.job-row', null, timer, count, sub));

    const purse = h('b'), safe = h('small');
    const stars = Array.from({ length: 5 }, () => icon('star')), cool = h('i'), word = h('span.heat-word');
    const heat = h('div.heat', { role: 'status' }, h('div.stars', null, stars), h('div.heat-line', null, cool), word);
    const cashBox = h('div.cash', null, purse, safe, heat);

    const mini = h('canvas.mini-map'), miniBox = h('div.mini', { 'aria-hidden': 'true' }, mini, control('map', { touch: null }));
    const pips = h('div.pips'), gaugeFill = h('i'), gauge = h('div.gauge', null, h('span.gauge-icon'), h('span.gauge-bar', null, gaugeFill));
    const state = h('div.state', null, miniBox, pips, gauge);

    const pack = h('div.pack.gone'), bags = h('div.bags.gone', null, icon('bag'), h('b')), kit = h('div.kit');
    const carry = h('div.carry', null, pack, bags, kit);

    const promptText = h('span'), promptFill = h('i');
    const prompt = h('div.prompt', null, control('act', { touch: null }), h('b', null, promptText, h('span.prompt-bar', null, promptFill)));
    const pops = h('div.pops', { 'aria-hidden': 'true' }), lock = createLockPanel();

    const el = h('div.hud.off', null, h('div.edge'), pops, prompt, lock.el, job, cashBox, state, carry);
    root.append(el);

    const last = {}, ctx = mini.getContext('2d');
    let shown = 0, want = 0, lostTimer = 0;     // the money on the counter runs after the money you have
    const changed = (k, v) => (last[k] === v ? false : ((last[k] = v), true));

    // {n, of, label?} up to ten as strokes, {value 0..1, mark?, label?} as a line
    function setProgress(p) {
        const v = p?.value ?? null, key = p ? `${p.n}/${p.of}/${v === null ? '' : Math.round(v * 60)}/${p.label ?? ''}/${p.mark ?? ''}` : '';
        if (!changed('progress', key)) return;
        toggle(count, 'gone', !p);
        count.replaceChildren();
        if (!p) return;
        if (v !== null) count.append(h('span.count-bar', null, h('i', { style: { width: `${Math.round(v * 60) / 0.6}%` } }), p.mark && h('b', { style: { left: `${p.mark * 100}%` } })));
        else if (p.of && p.of <= 10) count.append(...Array.from({ length: p.of }, (_, i) => h(`i.pane${i < p.n ? '.lit' : ''}`)));
        else count.append(p.of ? `${p.n} / ${p.of}` : `${p.n}`);
        if (p.label) count.append(h('span.job-sub', null, t(p.label)));
    }
    // [{icon, n, of, tone?}]: the state of the car, of you
    function setPips(list) {
        if (!changed('pips', list.map((p) => `${p.icon}${p.n}/${p.of}`).join())) return;
        const was = last.pipsN ?? {};
        pips.replaceChildren(...list.map((p) => h(`span.pip-row${p.n <= 1 && p.of > 1 && !p.tone ? '.low' : ''}${p.tone ? `.${p.tone}` : ''}`, { role: 'img', 'aria-label': `${p.n} / ${p.of}` }, icon(p.icon), Array.from({ length: p.of }, (_, i) => h(`i.pip${i < p.n ? '.on' : ''}${i >= p.n && i < (was[p.icon] ?? 0) ? '.lost' : ''}`)))));
        last.pipsN = Object.fromEntries(list.map((p) => [p.icon, p.n]));
    }
    function setGauge(g) {
        toggle(gauge, 'gone', !g);
        if (!g) { delete last.gauge; return; }
        if (changed('gaugeIcon', g.icon)) gauge.firstChild.replaceChildren(icon(g.icon));
        const v = Math.round(g.value * 100);
        if (changed('gauge', `${v}${g.hot}${g.low}`)) { gaugeFill.style.width = `${v}%`; root.style.setProperty('--gauge', g.value.toFixed(2)); toggle(gauge, 'hot', g.hot); toggle(gauge, 'low', g.low); }
    }
    // [{icon, name, act, n}]
    function setKit(list) {
        if (!changed('kit', list.map((k) => `${k.icon}${k.name}${k.n}`).join())) return;
        kit.replaceChildren(...list.map((k) => h(`span.kit-item${k.n === 0 ? '.none' : ''}`, { 'aria-label': `${t(k.name)}${k.n === null || k.n === undefined ? '' : `: ${k.n}`}` }, icon(k.icon), k.n === null || k.n === undefined ? h('b', null, t(k.name)) : h('b', null, `${k.n}`), control(k.act, { touch: null }))));
        root.__kit?.(list);
    }
    // {stars, cool 0..1, seen} on the road, {police: seconds} inside once somebody has called them
    function setHeat(q) {
        const n = q?.stars ?? 0, inside = q?.police !== undefined && q?.police !== null, on = n > 0 || inside, now = on ? (inside ? 'in' : 'out') : '';
        const was = last.heatOn;
        if (changed('heatOn', now)) {
            clearTimeout(lostTimer);
            toggle(el, 'chased', on); toggle(heat, 'inside', inside);
            if (!on && was === 'out') { setText(word, t('You lost them')); heat.classList.add('won'); lostTimer = setTimeout(() => heat.classList.remove('on', 'won'), 1900); } else { toggle(heat, 'on', on); heat.classList.remove('won'); }
            delete last.heatWord;
        }
        if (changed('stars', n)) stars.forEach((s, i) => { toggle(s, 'lit', i < n); if (i === n - 1) replay(s, 'new'); });
        if (!on) return;
        const hidden = !inside && !q.seen;
        toggle(el, 'unseen', hidden);
        const say = inside ? (q.police > 0 ? t('Police in {n}', { n: clock(q.police) }) : t('The police are here')) : q.text ? q.text : hidden ? t('Out of sight') : '';
        if (changed('heatWord', say)) setText(word, say);
        const c = Math.round((q.cool ?? 0) * 60);
        if (changed('cool', c)) cool.style.width = `${c / 0.6}%`;
    }
    // {text, x, y (css px), hold 0..1 | null, act?}
    function setPrompt(q) {
        toggle(prompt, 'on', !!q);
        toggle(root, 'has-prompt', !!q);
        if (!q) { delete last.promptText; return; }
        if (changed('promptAct', q.act ?? 'act')) prompt.firstChild.replaceWith(control(q.act ?? 'act', { touch: null }));
        if (changed('promptText', q.text)) { setText(promptText, t(q.text)); replay(prompt, 'new'); }
        prompt.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px) translate(-50%, -100%)`;
        const v = q.hold === null || q.hold === undefined ? -1 : Math.round(q.hold * 40);
        if (changed('promptHold', v)) { toggle(prompt, 'busy', v >= 0); promptFill.style.width = `${Math.max(0, v) * 2.5}%`; }
        root.style.setProperty('--hold', Math.max(0, q.hold ?? 0).toFixed(2));
    }

    const hud = {
        el, miniBox,
        show(on) { toggle(el, 'off', !on); },
        set(s) {
            if ('objective' in s && changed('objective', s.objective)) { setText(goal, t(s.objective)); toggle(job, 'gone', !s.objective); if (s.objective) replay(job, 'fresh'); }
            if ('sub' in s && changed('sub', s.sub)) { setText(sub, t(s.sub)); toggle(sub, 'gone', !s.sub); }
            if ('timer' in s) {
                const text = s.timer === null || s.timer === undefined ? '' : clock(s.timer), low = !!text && s.timer <= 10;
                if (changed('timer', text)) { setText(timer, text); toggle(timer, 'gone', !text); toggle(timer, 'low', low); if (low) replay(timer, 'tick'); }
            }
            if ('progress' in s) setProgress(s.progress);
            if ('pips' in s) setPips(s.pips);
            if ('gauge' in s) setGauge(s.gauge);
            if ('kit' in s) setKit(s.kit);
            // What is in your pockets: a list of things, and how many fit
            if ('pack' in s && changed('pack', s.pack ? `${s.pack.join()}/${s.pockets}` : '')) {
                const was = last.packN ?? 0;
                toggle(pack, 'gone', !s.pack);
                pack.replaceChildren(...(s.pack ? Array.from({ length: s.pockets }, (_, i) => h(`span.pocket${i >= was && s.pack[i] ? '.new' : ''}`, null, s.pack[i] ? itemIcon(s.pack[i]) : null)) : []));
                last.packN = s.pack?.length ?? 0;
            }
            if ('bags' in s && changed('bags', s.bags)) { toggle(bags, 'gone', !s.bags); setText(bags.lastChild, `${s.bags}`); if (s.bags) replay(bags, 'new'); }
            if ('cash' in s) { want = s.cash; if (last.purse === undefined) { shown = last.purse = want; setText(purse, money(shown)); } }
            if ('purse' in s && changed('purseOn', !!s.purse)) { toggle(purse, 'gone', !s.purse); toggle(safe, 'gone', !s.purse); }
            if ('safe' in s && changed('safe', s.safe)) setText(safe, s.safe ? t('{n} at home', { n: money(s.safe) }) : '');
            if ('heat' in s) setHeat(s.heat);
            if ('map' in s && changed('map', !!s.map)) toggle(root, 'has-map', s.map);
            if ('prompt' in s) setPrompt(s.prompt);
            if ('lock' in s) { lock.set(s.lock); toggle(root, 'has-prompt', !!s.lock || !!s.prompt); }
        },
        // The counter rolls, twenty times a second
        tick() {
            if (shown === want) return;
            const d = want - shown, step = Math.max(1, Math.ceil(Math.abs(d) / 6));
            shown = last.purse = Math.abs(d) <= step ? want : shown + Math.sign(d) * step;
            setText(purse, money(shown));
        },
        // A word that goes up where something happened
        pop(text, x, y, tone = '') {
            const e = h(`span.pop${tone ? `.${tone}` : ''}`, null, t(text));
            e.style.left = `${Math.round(x)}px`; e.style.top = `${Math.round(y)}px`;
            pops.append(e);
            if (pops.childElementCount > 9) pops.firstElementChild.remove();
            setTimeout(() => e.remove(), 1100);
        },
        // draw(ctx, w, h) with the origin in the middle, half the resolution of the screen
        minimap(draw) {
            const w = Math.round(mini.clientWidth / 1.5), hh = Math.round(mini.clientHeight / 1.5);
            if (!w) return;
            if (mini.width !== w || mini.height !== hh) { mini.width = w; mini.height = hh; }
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#0f1113'; ctx.fillRect(0, 0, w, hh);
            ctx.setTransform(1, 0, 0, 1, w / 2, hh / 2);
            draw(ctx, w, hh);
        },
        relabel() { for (const k of ['objective', 'sub', 'progress', 'safe', 'kit', 'promptText', 'heatWord']) delete last[k]; },
        // A new game counts from its own money, without rolling there
        reset() { delete last.purse; clearTimeout(lostTimer); heat.classList.remove('on', 'won'); last.heatOn = ''; },
    };
    hud.set({ objective: '', sub: '', timer: null, progress: null, pips: [], gauge: null, kit: [], bags: 0, pack: null, cash: 0, safe: 0, heat: null, prompt: null, map: false });
    return hud;
}
