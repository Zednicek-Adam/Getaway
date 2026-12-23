// What you see while driving. Each thing has one place and is hidden until it matters.
import { t } from '../i18n.js';
import { REGIONS } from '../content/regions.js';
import { h, icon, control, setText, toggle, replay } from './dom.js';
import { clock } from './logic.js';

const INK = ['#0d0f1e', '#171a30', '#232845', '#343b5e', '#4a5379', '#667195', '#8893b3', '#b0b9d0', '#d9dfeb', '#f7f8fb'];
const GOLD = ['#5b3220', '#8d5020', '#c27d27', '#e9a936', '#ffcd5c', '#ffe79c', '#fff7da'];

// The boost bar: a glass tube with a glowing wire in it, 88 x 13 pixels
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
            rect(hot ? GOLD[1] : GOLD[0], x, y - 2, 1, 5);
            rect(hot ? GOLD[3] : GOLD[2], x, y - 1, 1, 3);
        }
    }
    for (let i = 0; i < len; i++) {
        const y = mid + wire(i) + (hot && (i * 7 + tick * 5) % 11 === 0 ? (tick % 2 ? 1 : -1) : 0);
        const tip = i >= lit - 2;
        rect(i < lit ? (hot || tip ? GOLD[6] : GOLD[4]) : INK[4], x0 + i, y, 1, 1);
    }
    // one glint on the glass
    rect(INK[7], 9, 2, 5, 1);
    rect(INK[7], 16, 2, 2, 1);
}

// Pulse dial: 20 x 20, fills clockwise from the top
export function drawPulse(ctx, ready) {
    ctx.clearRect(0, 0, 20, 20);
    const full = ready >= 1;
    for (let y = 0; y < 20; y++) {
        for (let x = 0; x < 20; x++) {
            const dx = x - 9.5;
            const dy = y - 9.5;
            const r = Math.hypot(dx, dy);
            let c = null;
            if (r < 10) c = INK[0];
            if (r < 9 && r >= 6.6) {
                const a = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
                c = a <= ready * Math.PI * 2 ? (full ? '#92e3d8' : '#2a9aa6') : INK[3];
            }
            if (r < 3.4) c = full ? '#f6fbfd' : INK[4];
            if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
        }
    }
}

export const MINI = 76; // art pixels across

export function createHud(root) {
    const pin = icon('pin', 'pin');
    const goal = h('span');
    const sub = h('div.sub');
    const timer = h('span.timer', { role: 'timer' });
    const count = h('span.count');
    const label = h('span.count-label');
    const meter = h('div.meter', null, timer, count, label);
    const objective = h('div.objective', { 'aria-live': 'polite' }, pin, goal);

    const chaseText = h('span.chase-text');
    const chaseFill = h('i');
    const chase = h('div.chase', { role: 'status' }, chaseText, h('div.chase-bar', null, chaseFill));

    const tube = h('canvas.tube', { width: TUBE.w, height: TUBE.h, 'aria-hidden': 'true' });
    const dial = h('canvas.dial', { width: 20, height: 20, 'aria-hidden': 'true' });
    const lamp = h('span.lamp', null, icon('lights_on', 'lamp-on'), icon('lights_off', 'lamp-off'));
    const health = h('div.health', { 'aria-label': t('Health') }, icon('hurt'), h('div.health-bar', null, h('i')));
    const lightsBox = h('div.skill.skill-lights', null, lamp, control('lights', { touch: null }));
    const pulseBox = h('div.skill.skill-pulse', null, dial, control('pulse', { touch: null }));
    const boostBox = h('div.boost', null, tube, control('boost', { touch: null }));
    const mini = h('canvas.mini-map', { width: MINI, height: MINI });
    const ring = h('canvas.mini-ring', { width: MINI, height: MINI });
    const miniBox = h('div.mini', { 'aria-hidden': 'true' }, mini, ring, control('map', { touch: null }));

    const el = h('div.hud.off', null,
        h('div.edge.edge-l'), h('div.edge.edge-r'),
        h('div.hud-job', null, objective, sub, meter),
        chase,
        h('div.hud-car', null, health, h('div.skills', null, lightsBox, pulseBox), boostBox),
        miniBox);
    root.append(el);

    const tctx = tube.getContext('2d');
    const dctx = dial.getContext('2d');
    const mctx = mini.getContext('2d');
    const last = {};
    let hot = false;
    let level = 1;
    let chasing = false;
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
        const racing = p?.label === 'place';
        setText(label, racing ? t('of {n}', { n: of }) : p?.label ? t(p.label) : '');
        if (!p) return;
        if (racing) {
            count.append(h(`strong.count-place${n === 1 ? '.gold' : ''}`, null, t(['1st', '2nd', '3rd'][n - 1] ?? `${n}th`)));
        } else if (value !== null) {
            count.append(h('span.count-bar', null, h('i', { style: { width: `${Math.round(value * 40) * 2.5}%` } }), p.mark && h('b', { style: { left: `${p.mark * 100}%` } })));
        } else if (of && of <= 10) {
            for (let i = 0; i < of; i++) count.append(h(`i.pane${i < n ? '.lit' : ''}${more && i === n - 1 ? '.new' : ''}`));
        } else count.append(of ? `${n} / ${of}` : `${n}`);
        count.setAttribute('aria-label', of ? `${n} / ${of}` : '');
    }

    function setPolice(p) {
        const on = p?.state === 'chase';
        if (on !== chasing) {
            chasing = on;
            toggle(el, 'chased', on);
            clearTimeout(lostTimer);
            if (!on && p?.state === 'calm' && last.lose > 60) {
                setText(chaseText, t('LOST THEM'));
                chaseFill.style.width = '100%';
                chase.classList.add('won');
                lostTimer = setTimeout(() => chase.classList.remove('on', 'won'), 1500);
            } else chase.classList.toggle('on', on);
            if (on) chase.classList.remove('won');
        }
        if (!on) return;
        const lose = Math.round((p.lose ?? 0) * 100);
        const hidden = p.seen === undefined ? lose > 1 : !p.seen;
        if (changed('hidden', hidden)) toggle(el, 'unseen', hidden);
        setText(chaseText, t(hidden ? 'HIDDEN' : 'LOSE THEM'));
        if (changed('lose', lose)) chaseFill.style.width = `${lose}%`;
    }

    const hud = {
        el,
        show(on) { toggle(el, 'off', !on); },
        set(s) {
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
            if ('boost' in s) {
                level = s.boost;
                hot = !!s.boosting;
                const key = `${Math.round(level * TUBE.len)}${hot ? 'h' : ''}`;
                if (changed('boost', key)) {
                    drawTube(tctx, level, hot, 0);
                    root.style.setProperty('--boost', level.toFixed(2));
                    toggle(boostBox, 'empty', level < 0.08);
                }
            }
            if ('health' in s) {
                const v = Math.round(s.health * 20) / 20;
                if (changed('health', v)) {
                    toggle(health, 'on', v < 1);
                    toggle(health, 'low', v < 0.35);
                    health.querySelector('i:last-child').style.width = `${v * 100}%`;
                }
            }
            if ('lights' in s && changed('lights', s.lights ?? null)) {
                toggle(root, 'has-lights', s.lights !== null && s.lights !== undefined);
                toggle(root, 'lights-off', s.lights === false);
            }
            if ('pulse' in s) {
                const v = s.pulse === null || s.pulse === undefined ? null : Math.round(s.pulse * 48) / 48;
                if (changed('pulse', v)) {
                    toggle(root, 'has-pulse', v !== null);
                    toggle(root, 'pulse-ready', v >= 1);
                    if (v !== null) {
                        drawPulse(dctx, v);
                        root.style.setProperty('--pulse', v);
                        if (v >= 1) replay(dial, 'blink');
                    }
                }
            }
            if ('map' in s && changed('map', !!s.map)) toggle(root, 'has-map', s.map);
            if ('region' in s && changed('region', s.region)) drawRing(s.region);
            if ('police' in s) setPolice(s.police);
        },
        // The wire shivers while boosting, twelve times a second
        tick(n) { if (hot) drawTube(tctx, level, true, n); },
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
        relabel() {
            for (const k of ['objective', 'sub', 'progress', 'hidden']) delete last[k];
        },
    };
    hud.set({ objective: '', sub: '', timer: null, progress: null, boost: 1, health: 1, lights: null, pulse: null, map: false });
    return hud;
}
