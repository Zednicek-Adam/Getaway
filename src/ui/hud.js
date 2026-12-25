// What you see while you drive and while you creep about. Each thing has one place and is hidden until it matters.
//   top left      what to do          top middle    stars, or how far off the police are
//   top right     money               bottom left   hearts, nitro, bombs, bullets
//   bottom right  the city in small   on the thing itself: what E would do
import { t } from '../i18n.js';
import { REGIONS } from '../content/regions.js';
import { h, icon, control, setText, toggle, replay } from './dom.js';
import { clock } from './logic.js';
import { itemIcon } from './items.js';
import { createLockPanel } from './lock.js';

const INK = ['#0d0f1e', '#171a30', '#232845', '#343b5e', '#4a5379', '#667195', '#8893b3', '#b0b9d0', '#d9dfeb', '#f7f8fb'];
const GOLD = ['#5b3220', '#8d5020', '#c27d27', '#e9a936', '#ffcd5c', '#ffe79c', '#fff7da'];
const COLD = ['#12305a', '#1f5490', '#3b86cf', '#66b4f0', '#9fd9ff', '#d3f0ff', '#f6fbfd'];

// The nitro bar: a glass tube with a glowing wire in it, 88 x 13 pixels
export const TUBE = { w: 88, h: 13, x: 7, len: 74 };
const wire = (x) => [0, 0, -1, -2, -2, -1, 0, 0, 1, 2, 2, 1][x % 12];

export function drawTube(ctx, level, hot, tick) {
    const { w, h: hh, x: x0, len } = TUBE;
    const rect = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); };
    ctx.clearRect(0, 0, w, hh);
    rect(INK[0], 3, 0, w - 6, hh);
    rect(INK[0], 0, 2, w, hh - 4);
    rect(INK[4], 5, 1, w - 10, 1);
    rect(INK[3], 5, hh - 2, w - 10, 1);
    // brass ends
    for (const x of [1, w - 5]) {
        rect(GOLD[1], x, 3, 4, hh - 6);
        rect(GOLD[3], x, 3, 4, 2);
        rect(GOLD[0], x, hh - 5, 4, 1);
    }
    const lit = Math.round(level * len);
    const mid = 6;
    for (let i = 0; i < len; i++) {
        const y = mid + wire(i) + (hot && (i * 7 + tick * 5) % 11 === 0 ? (tick % 2 ? 1 : -1) : 0);
        const x = x0 + i;
        if (i < lit) {
            // glow, then the wire: two flat steps, no blur
            rect(hot ? COLD[1] : COLD[0], x, y - 2, 1, 5);
            rect(hot ? COLD[3] : COLD[2], x, y - 1, 1, 3);
        }
    }
    for (let i = 0; i < len; i++) {
        const y = mid + wire(i) + (hot && (i * 7 + tick * 5) % 11 === 0 ? (tick % 2 ? 1 : -1) : 0);
        const tip = i >= lit - 2;
        rect(i < lit ? (hot || tip ? COLD[6] : COLD[4]) : INK[4], x0 + i, y, 1, 1);
    }
    // one glint on the glass
    rect(INK[7], 9, 2, 5, 1);
    rect(INK[7], 16, 2, 2, 1);
}

export const MINI = 76; // art pixels across
export const money = (n) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',')}`;

export function createHud(root) {
    const pin = icon('pin', 'pin');
    const goal = h('span');
    const sub = h('div.sub');
    const timer = h('span.timer', { role: 'timer' });
    const count = h('span.count');
    const label = h('span.count-label');
    const meter = h('div.meter', null, timer, count, label);
    const objective = h('div.objective', { 'aria-live': 'polite' }, pin, goal);

    // Heat: five stars and how long until one goes out
    const stars = Array.from({ length: 5 }, () => h('span.star', null, icon('star_off', 'off'), icon('star', 'on')));
    const heatFill = h('i');
    const heatText = h('span.heat-text');
    const heat = h('div.heat', { role: 'status' }, h('div.stars', null, stars), h('div.heat-bar', null, heatFill), heatText);

    const purse = h('span.purse-n');
    const safe = h('span.purse-safe');
    const purseBox = h('div.purse', null, h('div', null, icon('cash'), purse), safe);

    const hearts = h('div.hearts', { role: 'img' });
    const tube = h('canvas.tube', { width: TUBE.w, height: TUBE.h, 'aria-hidden': 'true' });
    const nitro = h('div.nitro', null, tube, control('fast', { touch: null }));
    const armN = h('span.arm-n');
    const armIcon = h('span.arm-icon', null, icon('bomb', 'i-bomb'), icon('gun', 'i-gun'));
    const arm = h('div.arm', null, armIcon, armN, control('bomb', { touch: null }));
    const pack = h('div.pack.gone', null);
    const bagN = h('span');
    const bags = h('div.bags', null, icon('bag'), bagN);

    const mini = h('canvas.mini-map', { width: MINI, height: MINI });
    const ring = h('canvas.mini-ring', { width: MINI, height: MINI });
    const miniBox = h('div.mini', { 'aria-hidden': 'true' }, mini, ring, control('map', { touch: null }));

    const promptText = h('span');
    const promptFill = h('i');
    const prompt = h('div.prompt', null, control('act', { touch: null }), h('b', null, promptText, h('span.prompt-bar', null, promptFill)));
    const pops = h('div.pops', { 'aria-hidden': 'true' });
    const lock = createLockPanel();

    const el = h('div.hud.off', null,
        h('div.edge.edge-l'), h('div.edge.edge-r'), pops, prompt, lock.el,
        h('div.hud-job', null, objective, sub, meter), heat, purseBox,
        h('div.hud-car', null, h('div.hud-row', null, hearts, bags), h('div.hud-row', null, arm, nitro, pack)),
        miniBox);
    root.append(el);

    const tctx = tube.getContext('2d');
    const mctx = mini.getContext('2d');
    const last = {};
    let hot = false;
    let level = 1;
    let shown = 0;          // the money on the counter runs after the money you have
    let want = 0;
    let lostTimer = 0;

    function drawRing(region) {
        const key = REGIONS.find((r) => r.id === region)?.key ?? [1, 0.8, 0.36];
        const tint = `rgb(${key.map((v) => Math.round(v * 190)).join(',')})`;
        const c = ring.getContext('2d');
        const mid = (MINI - 1) / 2;
        c.clearRect(0, 0, MINI, MINI);
        for (let y = 0; y < MINI; y++) {
            for (let x = 0; x < MINI; x++) {
                const r = Math.hypot(x - mid, y - mid);
                if (r > mid + 0.4 || r < mid - 3.4) continue;
                c.fillStyle = r > mid - 0.8 ? INK[0] : r > mid - 2.4 ? tint : INK[0];
                c.fillRect(x, y, 1, 1);
            }
        }
        // north
        const n = Math.floor(mid);
        c.fillStyle = INK[0];
        c.fillRect(n - 3, 0, 8, 7);
        c.fillStyle = INK[9];
        for (let i = 0; i < 4; i++) c.fillRect(n - i, 1 + i, 2 + i * 2, 1);
    }
    drawRing(null);

    // Round, with hard pixel edges
    const mask = h('canvas', { width: MINI, height: MINI });
    {
        const c = mask.getContext('2d');
        const mid = (MINI - 1) / 2;
        for (let y = 0; y < MINI; y++) for (let x = 0; x < MINI; x++) if (Math.hypot(x - mid, y - mid) < mid - 2) c.fillRect(x, y, 1, 1);
    }

    const changed = (k, v) => (last[k] === v ? false : ((last[k] = v), true));

    function setProgress(p) {
        const n = p?.n ?? null;
        const of = p?.of ?? null;
        const value = p?.value ?? null;
        const key = p ? `${n}/${of}/${value === null ? '' : Math.round(value * 40)}/${p.label ?? ''}/${p.mark ?? ''}` : '';
        if (!changed('progress', key)) return;
        const more = p && last.pn !== undefined && n > last.pn;
        last.pn = p ? n : undefined;
        count.replaceChildren();
        toggle(count, 'gone', !p);
        setText(label, p?.label ? t(p.label) : '');
        if (!p) return;
        if (value !== null) {
            count.append(h('span.count-bar', null, h('i', { style: { width: `${Math.round(value * 40) * 2.5}%` } }), p.mark && h('b', { style: { left: `${p.mark * 100}%` } })));
        } else if (of && of <= 10) {
            for (let i = 0; i < of; i++) count.append(h(`i.pane${i < n ? '.lit' : ''}${more && i === n - 1 ? '.new' : ''}`));
        } else count.append(of ? `${n} / ${of}` : `${n}`);
        count.setAttribute('aria-label', of ? `${n} / ${of}` : '');
    }

    const hud = {
        el,
        show(on) { toggle(el, 'off', !on); },
        set(s) {
            if ('foot' in s && changed('foot', !!s.foot)) { toggle(root, 'on-foot', s.foot); delete last.purse; }
            if ('objective' in s && changed('objective', s.objective)) {
                setText(goal, t(s.objective));
                toggle(objective, 'gone', !s.objective);
                if (s.objective) replay(objective, 'fresh');
            }
            if ('sub' in s && changed('sub', s.sub)) {
                setText(sub, t(s.sub));
                toggle(sub, 'gone', !s.sub);
            }
            if ('timer' in s) {
                const text = s.timer === null || s.timer === undefined ? '' : clock(s.timer);
                if (changed('timer', text)) {
                    setText(timer, text);
                    toggle(timer, 'gone', !text);
                    toggle(timer, 'low', text && s.timer <= 10);
                    if (text && s.timer <= 10) replay(timer, 'tick');
                }
            }
            if ('progress' in s) setProgress(s.progress);
            if ('nitro' in s) {
                level = s.nitro;
                hot = !!s.boosting;
                if (changed('nitro', `${Math.round(level * TUBE.len)}${hot ? 'h' : ''}`)) {
                    drawTube(tctx, level, hot, 0);
                    root.style.setProperty('--boost', level.toFixed(2));
                    toggle(nitro, 'empty', level < 0.08);
                }
            }
            if ('hearts' in s && changed('hearts', `${s.hearts}/${s.maxHearts}`)) {
                const was = hearts.childElementCount ? last.heartsN : s.hearts;
                hearts.replaceChildren(...Array.from({ length: s.maxHearts }, (_, i) => h(`span.heart${i >= s.hearts && i < was ? '.lost' : ''}${i < s.hearts && i >= was ? '.back' : ''}`, null, icon(i < s.hearts ? 'heart' : 'heart_off'))));
                last.heartsN = s.hearts;
                hearts.setAttribute('aria-label', `${s.hearts} / ${s.maxHearts}`);
                toggle(hearts, 'low', s.hearts === 1);
            }
            // {kind: 'bomb' | 'gun' | 'mask', n} or null
            if ('arm' in s && changed('arm', s.arm ? `${s.arm.kind}${s.arm.n}` : '')) {
                toggle(arm, 'gone', !s.arm);
                toggle(root, 'has-arm', !!s.arm);
                if (s.arm) { toggle(arm, 'is-gun', s.arm.kind !== 'bomb'); toggle(root, 'arm-gun', s.arm.kind !== 'bomb'); setText(armN, s.arm.kind === 'mask' ? t('Mask on') : `x${s.arm.n}`); toggle(arm, 'none', s.arm.n === 0); }
            }
            // What is in your pockets: a list of things, and how many fit
            if ('pack' in s && changed('pack', s.pack ? `${s.pack.join()}/${s.pockets}` : '')) {
                const was = last.packN ?? 0;
                toggle(pack, 'gone', !s.pack);
                pack.replaceChildren(...(s.pack ? Array.from({ length: s.pockets }, (_, i) => h(`span.pocket${i >= was && s.pack[i] ? '.new' : ''}`, null, s.pack[i] ? itemIcon(s.pack[i]) : null)) : []));
                last.packN = s.pack?.length ?? 0;
            }
            if ('bags' in s && changed('bags', s.bags)) { toggle(bags, 'gone', !s.bags); setText(bagN, `x${s.bags}`); if (s.bags) replay(bags, 'new'); }
            if ('cash' in s) { want = s.cash; if (last.purse === undefined) { shown = want; last.purse = shown; setText(purse, money(shown)); } }
            if ('safe' in s && changed('safe', s.safe)) { setText(safe, s.safe ? t('{n} at home', { n: money(s.safe) }) : ''); }
            if ('heat' in s) setHeat(s.heat);
            if ('map' in s && changed('map', !!s.map)) toggle(root, 'has-map', s.map);
            if ('region' in s && changed('region', s.region)) drawRing(s.region);
            if ('prompt' in s) setPrompt(s.prompt);
            if ('lock' in s) { lock.set(s.lock); toggle(root, 'has-prompt', !!s.lock || !!s.prompt); }
        },
        // The wire shivers while it burns; the counter rolls. Twelve times a second
        tick(n) {
            if (hot) drawTube(tctx, level, true, n);
            if (shown !== want) {
                const d = want - shown, step = Math.max(1, Math.ceil(Math.abs(d) / 5));
                shown = Math.abs(d) <= step ? want : shown + Math.sign(d) * step;
                last.purse = shown;
                setText(purse, money(shown));
                if (d > 0) replay(purseBox, 'up'); else replay(purseBox, 'down');
            }
        },
        // A word that jumps up where something happened
        pop(text, x, y, tone = '') {
            const e = h(`span.pop${tone ? `.${tone}` : ''}`, null, t(text));
            e.style.left = `${Math.round(x)}px`; e.style.top = `${Math.round(y)}px`;
            pops.append(e);
            if (pops.childElementCount > 9) pops.firstElementChild.remove();
            setTimeout(() => e.remove(), 900);
        },
        minimap(draw) {
            mctx.globalCompositeOperation = 'source-over';
            mctx.setTransform(1, 0, 0, 1, 0, 0);
            mctx.fillStyle = INK[1];
            mctx.fillRect(0, 0, MINI, MINI);
            mctx.setTransform(1, 0, 0, 1, MINI / 2, MINI / 2);
            draw(mctx, MINI / 2 - 3);
            mctx.setTransform(1, 0, 0, 1, 0, 0);
            mctx.globalAlpha = 1;
            mctx.globalCompositeOperation = 'destination-in';
            mctx.drawImage(mask, 0, 0);
        },
        miniBox,
        relabel() { for (const k of ['objective', 'sub', 'progress', 'safe', 'arm', 'promptText', 'heatWord']) delete last[k]; },
    };

    // {stars, cool 0..1, seen} on the road, {police: seconds | 0} inside once somebody has called them, or null
    function setHeat(q) {
        const n = q?.stars ?? 0, inside = q?.police !== undefined && q?.police !== null;
        const on = n > 0 || inside;
        if (changed('heatOn', on ? (inside ? 'in' : 'out') : '')) {
            clearTimeout(lostTimer);
            toggle(el, 'chased', on);
            toggle(heat, 'inside', inside);
            if (!on && last.heatWas === 'out') { setText(heatText, t('LOST THEM')); heat.classList.add('won'); lostTimer = setTimeout(() => heat.classList.remove('on', 'won'), 1500); } else { heat.classList.toggle('on', on); heat.classList.remove('won'); }
            last.heatWas = on ? (inside ? 'in' : 'out') : '';
            delete last.heatWord;
        }
        if (changed('stars', n)) stars.forEach((s, i) => { toggle(s, 'lit', i < n); if (i === n - 1) replay(s, 'new'); });
        if (!on) return;
        const hidden = !inside && !q.seen;
        if (changed('hidden', hidden)) toggle(el, 'unseen', hidden);
        const word = inside ? (q.police > 0 ? t('Police in {n}', { n: clock(q.police) }) : t('POLICE!')) : hidden ? t('HIDDEN') : '';
        if (changed('heatWord', word)) setText(heatText, word);
        const cool = Math.round((q.cool ?? 0) * 40);
        if (changed('cool', cool)) heatFill.style.width = `${cool * 2.5}%`;
    }

    // {text, x, y (css px), hold 0..1 | null}
    function setPrompt(q) {
        toggle(prompt, 'on', !!q);
        toggle(root, 'has-prompt', !!q);
        if (!q) { delete last.promptText; return; }
        if (changed('promptText', q.text)) { setText(promptText, t(q.text)); replay(prompt, 'new'); }
        prompt.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px) translate(-50%, -100%)`;
        const v = q.hold === null || q.hold === undefined ? -1 : Math.round(q.hold * 40);
        if (changed('promptHold', v)) { toggle(prompt, 'busy', v >= 0); promptFill.style.width = `${Math.max(0, v) * 2.5}%`; }
        root.style.setProperty('--hold', Math.max(0, q.hold ?? 0).toFixed(2));
    }

    hud.set({ objective: '', sub: '', timer: null, progress: null, nitro: 1, arm: null, bags: 0, cash: 0, safe: 0, heat: null, prompt: null, map: false, foot: false });
    return hud;
}
