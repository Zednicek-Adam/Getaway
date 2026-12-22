import { h, icon, money } from './dom';
import { flapRow } from './flap';
import { face } from './portraits';
import { t, getLanguage, nextLanguage, setLanguage } from '../i18n';
import { REGIONS } from '../core/regions';
import { CARS, PAINTS } from '../core/cars';
import { CHAPTERS } from '../core/story';
import { CONFIG } from '../core/config';
import { STAMPS } from '../stamps';
import { dailyRegion, dayKey } from '../daily';
import { isUnlocked, regionOpen, unlockHint } from '../progress';
import { TRACKS, priceForNextLevel, canPurchase } from '../garage';
import { BEST_STATS, summarizeRun, formatDuration, filterRunNameInput, RUN_NAME_MAX } from '../bests';
import { Turntable } from '../render/turntable';

// Every screen that isn't the road. Each takes the app, builds its DOM and
// hands it to app.ui.show().

const btn = (label, onclick, cls = '', more = {}) => h(`button.btn${cls}`, { onclick, ...more }, label);
const panel = (cls, ...kids) => h(`div.screen${cls}`, ...kids);
const heading = (text) => h('h2', flapRow(text, text.length));
const backBtn = (app, to) => btn(t('common.back'), () => { app.sound.play('back'); to(); }, '.ghost', { 'data-mute': '1' });

// --- departures ---------------------------------------------------------------

export function title(app) {
    const { save } = app;
    const story = save.story;
    const rows = [
        ['18:05', 'story', story ? (story.chapter >= CHAPTERS.length ? t('note.done') : t('note.continue', { n: story.chapter + 1 })) : t('note.new'), () => storyMenu(app)],
        ['18:20', 'line', save.topRuns.length ? t('note.line', { amount: money(save.topRuns[0].banked) }) : t('note.lineNew'), () => route(app, (region) => app.startLine(region), () => app.title(), true)],
        ['18:35', 'duo', t('note.duo'), () => duo(app)],
        ['18:50', 'online', t('note.online'), () => app.online()],
        ['19:05', 'garage', t('note.garage', { n: CARS.filter((c) => isUnlocked(save, c.unlock)).length, total: CARS.length }), () => garage(app, 0, () => app.title())],
        ['19:20', 'records', t('note.records', { n: save.runsPlayed }), () => records(app)],
        ['19:35', 'settings', t('note.settings', { mode: t(`sound.${app.sound.mode}`) }), () => settings(app, () => app.title())],
        ['19:50', 'help', '', () => help(app, () => app.title())],
        ['20:05', 'credits', '', () => credits(app)],
    ];
    const wide = innerWidth > 760;
    const el = panel('.title',
        h('header.logo', h('span.the', t('title.the')), h('h1', t('title.name')), h('p', t('title.sub'))),
        h('div.board',
            h('div.boardhead', h('span', t('board.departures')), h('span.clock', app.clockText())),
            h('div.cols', h('span', t('board.time')), h('span', t('board.to')), h('span', t('board.note'))),
            rows.map(([time, id, note, go], i) => h('button.dep', { onclick: go, 'data-id': id },
                flapRow(time, 5, { delay: i * 2 }),
                flapRow(t(`menu.${id}`), 14, { delay: i * 2 + 2, cls: '.dest' }),
                flapRow(note, wide ? 17 : 0, { delay: i * 2 + 4, cls: '.note' }))),
            h('div.foot', app.input.touch ? t('title.hintTouch') : t('title.hintKeys'))));
    app.ui.show(el, { focus: `[data-id="${app.lastMenu ?? 'story'}"]` });
    el.addEventListener('click', (e) => { const b = e.target.closest('.dep'); if (b) app.lastMenu = b.dataset.id; }, true);
}

function storyMenu(app, coop = false) {
    const { save } = app;
    const s = save.story;
    const back = () => (coop ? duo(app) : app.title());
    const done = s && s.chapter >= CHAPTERS.length;
    const at = s ? Math.min(s.chapter, CHAPTERS.length - 1) : 0;
    const el = panel('.sheet', heading(coop ? t('duo.coop') : t('story.title')), line(app, { at: s ? s.chapter : 0, crew: true }),
        h('div.actions',
            s && !done && btn(`${t('story.continue')}: ${t(`region.${CHAPTERS[at].region}`)}`, () => app.startStory(at, { coop }), '.go'),
            btn(t('story.new'), () => {
                if (s && !done && !el.dataset.sure) { el.dataset.sure = '1'; el.querySelector('.warn').hidden = false; return; }
                app.newStory({ coop });
            }, s && !done ? '' : '.go'),
            backBtn(app, back)),
        h('p.warn', { hidden: true }, t('story.newWarn')));
    app.ui.show(el, { back, focus: '.go' });
}

// The five stops as a strip: where you've been and who's aboard
export function line(app, { at = -1, crew = false, pick = null } = {}) {
    return h('div.line', REGIONS.map((r, i) => {
        const open = pick ? regionOpen(app.save, r.id) : i <= at;
        const c = CHAPTERS[i].crew;
        const joined = crew && c && at > i;
        return h(`${pick ? 'button' : 'div'}.stop${i === at ? '.here' : ''}${i < at ? '.been' : ''}${open ? '' : '.shut'}`,
            { ...(pick && open ? { onclick: () => pick(r.id) } : {}), ...(pick ? { disabled: !open } : {}), 'data-region': r.id, vars: { '--sky': `#${r.look.sky.toString(16).padStart(6, '0')}`, '--land': r.look.land, '--glow': r.look.lamp } },
            h('i.view', h('i'), h('i'), h('i'), joined ? portrait(c) : null),
            h('i.dot'),
            h('b', open || !pick ? t(`region.${r.id}`) : t('common.locked')),
            h('small', pick ? (open ? t('route.pay', { n: 1 + CONFIG.LINE.PAY_STEP * i }) : t('route.reach')) : t('route.stop', { n: i + 1 })));
    }));
}

function portrait(who) {
    const c = h('canvas.face', { width: 32, height: 32 });
    c.getContext('2d').drawImage(face(who), 0, 0);
    return c;
}

export function route(app, go, back = () => app.title(), daily = false) {
    const day = dayKey();
    const best = app.save.daily?.day === day ? app.save.daily.banked : 0;
    const today = daily && h('button.today', { onclick: () => app.startDaily() },
        h('b', t('daily.title')), h('span', `${day.split('-').reverse().join('.')}  ${t(`region.${dailyRegion(day)}`)}`), h('small', best ? t('note.line', { amount: money(best) }) : t('daily.text')));
    const el = panel('.sheet', heading(t('route.title')), h('p.lead', t('route.pick')), line(app, { pick: go }),
        h('p.tip', t('route.rules')), today, h('div.actions', backBtn(app, back)));
    const tip = el.querySelector('.tip');
    el.addEventListener('focusin', (e) => { const id = e.target.dataset?.region; tip.textContent = id ? t(`region.${id}.tip`) : t('route.rules'); });
    app.ui.show(el, { back });
}

// --- two players ----------------------------------------------------------------

function card(id, text, onclick) {
    return h('button.card', { onclick }, h('b', t(`duo.${id}`)), h('span', text));
}

export function versusCards(app, start) {
    const goal = money(CONFIG.DUEL.GOAL);
    return h('div.cards',
        card('coop', t('duo.coop.text'), () => start('story')),
        card('line', t('duo.line.text'), () => start('line')),
        card('duel', t('duo.duel.text', { goal, n: CONFIG.DUEL.BUSTS }), () => start('duel')),
        card('hotbag', t('duo.hotbag.text'), () => start('hotbag')));
}

export function duo(app) {
    const back = () => app.title();
    const pick = (mode) => {
        if (mode === 'story') storyMenu(app, true);
        else route(app, (region) => app.startDuo(mode, region), () => duo(app));
    };
    app.ui.show(panel('.sheet', heading(t('duo.title')), versusCards(app, pick),
        h('p.tip', app.input.touch ? t('duo.touch') : t('duo.keys')),
        h('div.actions', btn(`${t('menu.garage')}: ${t('common.player', { n: 2 })}`, () => garage(app, 1, () => duo(app))), backBtn(app, back))), { back });
}

// --- garage: which car, what colour ------------------------------------------------

export function garage(app, who, back) {
    const { save } = app;
    const carKey = who ? 'car2' : 'car', paintKey = who ? 'paint2' : 'paint';
    let i = Math.max(0, CARS.findIndex((c) => c.id === save[carKey]));
    const canvas = h('canvas.turntable');
    const name = h('h3'), text = h('p.cartext'), stats = h('div.stats'), lock = h('div.lock');
    const paints = h('div.paints');
    const take = btn('', () => { save[carKey] = CARS[i].id; app.persist(); refresh(); app.sound.play('buy'); }, '.go', { 'data-mute': '1' });
    let table = null;
    const bar = (label, v, max) => h('div.stat', h('span', label), h('i.bar', h('i', { style: { width: `${(v / max) * 100}%` } })));

    const refresh = () => {
        const c = CARS[i];
        const open = isUnlocked(save, c.unlock);
        name.textContent = open ? t(`car.${c.id}`) : t('common.locked');
        text.textContent = open ? t(`car.${c.id}.text`) : t(unlockHint(c.unlock));
        stats.replaceChildren(bar(t('cars.speed'), c.speed - 2.6, 1.1), bar(t('cars.tank'), c.tank, 150), bar(t('cars.armor'), c.armor, 4));
        take.disabled = !open;
        take.textContent = save[carKey] === c.id ? t('cars.chosen') : t('cars.choose');
        take.classList.toggle('picked', save[carKey] === c.id);
        lock.textContent = `${i + 1}/${CARS.length}`;
        table?.show(c.id, open ? PAINTS.find((p) => p.id === save[paintKey]).hex : 0x4a4660, !open);
        paints.replaceChildren(...PAINTS.map((p) => {
            const ok = isUnlocked(save, p.unlock);
            return h(`button.paint${save[paintKey] === p.id ? '.on' : ''}${ok ? '' : '.shut'}`, {
                title: ok ? t(`paint.${p.id}`) : t(unlockHint(p.unlock)), 'aria-label': t(`paint.${p.id}`), vars: { '--c': `#${p.hex.toString(16).padStart(6, '0')}` },
                onclick: () => {
                    if (!ok) { text.textContent = t(unlockHint(p.unlock)); app.sound.play('denied'); return; }
                    save[paintKey] = p.id; app.persist(); refresh(); paints.querySelector('.on')?.focus();
                },
            });
        }));
    };
    const turn = (d) => { i = (i + d + CARS.length) % CARS.length; refresh(); };
    const el = panel('.sheet.garage', heading(who ? `${t('cars.title')} P2` : t('cars.title')),
        h('div.showroom', btn('<', () => turn(-1), '.side'), h('div.stage', canvas, lock), btn('>', () => turn(1), '.side')),
        h('div.about', name, text, stats, paints),
        h('div.actions', take, backBtn(app, back)));
    app.ui.show(el, { back, focus: '.side:last-child' });
    table = new Turntable(canvas);
    table.palette = app.view.palette;
    refresh();
}

// --- the shop at the safehouse ---------------------------------------------------------

export function shop(app, player) {
    const s = app.session;
    const w = s.world;
    const p = w.players[player];
    const rows = h('div.shop');
    const purse = h('b.purse');
    const draw = (keep) => {
        purse.textContent = t('shop.wallet', { amount: money(w.wallet.bank) });
        rows.replaceChildren(...TRACKS.map((track) => {
            const level = w.wallet.upgrades[track];
            const price = priceForNextLevel(level);
            return h('button.ware', { 'data-mute': '1', 'data-track': track, onclick: () => {
                if (!canPurchase(w.wallet, track).ok || !app.buy(player, track)) { app.sound.play('denied'); return; }
                setTimeout(() => app.ui.current?.el === el && draw(track), app.net ? 160 : 0);
            } },
            h('div', h('b', t(`shop.${track}`)), h('small', t(`shop.${track}.text`))),
            h('div.levels', [0, 1, 2].map((n) => h(`i${n < level ? '.on' : ''}`))),
            h(`span.price${canPurchase(w.wallet, track).ok ? '' : '.no'}`, price === null ? t('shop.max') : money(price)));
        }));
        if (keep) rows.querySelector(`[data-track="${keep}"]`)?.focus();
    };
    const leave = () => app.resume();
    const el = panel('.sheet.small', heading(t('shop.title')), purse, rows, h('div.actions', btn(t('shop.leave'), leave, '.go')));
    draw();
    app.ui.show(el, { back: leave, focus: '.ware' });
    return p;
}

// --- pause, settings, help, credits, records -----------------------------------------------

export function pause(app) {
    const again = () => pause(app);
    app.ui.show(panel('.sheet.small', heading(t('pause.title')), h('div.actions.stack',
        btn(t('pause.resume'), () => app.resume(), '.go'),
        !app.net && btn(t('pause.restart'), () => app.restart()),
        btn(t('menu.settings'), () => settings(app, again)),
        btn(t('menu.help'), () => help(app, again)),
        btn(t('pause.quit'), () => app.quit()))), { back: () => app.resume() });
}

export function settings(app, back) {
    const { save } = app;
    const s = save.settings;
    const row = (label, value, act) => h('button.option', { onclick: () => { act(); const at = [...el.querySelectorAll('.option')].indexOf(document.activeElement); app.persist(); app.applySettings(); settings(app, back); app.ui.current.el.querySelectorAll('.option')[at]?.focus(); } }, h('span', label), h('b', value));
    const cycle = (list, v) => list[(list.indexOf(v) + 1) % list.length];
    const el = panel('.sheet.small', heading(t('settings.title')),
        h('div.options',
            row(t('settings.sound'), t(`sound.${app.sound.mode}`), () => app.sound.cycleMode()),
            row(t('settings.language'), t('lang.name'), () => setLanguage(app.storage, nextLanguage(getLanguage()))),
            row(t('settings.pixels'), t(`settings.pixels.${s.pixels}`), () => { s.pixels = cycle(['fine', 'normal', 'chunky'], s.pixels); }),
            row(t('settings.shake'), t(s.shake ? 'settings.on' : 'settings.off'), () => { s.shake = !s.shake; }),
            row(t('settings.flash'), t(s.flash ? 'settings.on' : 'settings.off'), () => { s.flash = !s.flash; }),
            document.fullscreenEnabled && row(t('settings.screen'), t(document.fullscreenElement ? 'settings.on' : 'settings.off'), () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); })),
        h('div.actions', backBtn(app, back)));
    app.ui.show(el, { back });
}

export function help(app, back) {
    const pad = app.input.usingPad;
    const { touch } = app.input;
    const key = (id, who = 0) => (id === 'drive' && (pad || who) ? t(pad ? 'help.stick' : 'help.arrows') : app.input.keyName(who, id));
    const ids = ['drive', 'stop', 'bomb', 'rocket', 'nitro', 'horn', 'push', 'garage'];
    app.ui.show(panel('.sheet.help', heading(t('help.title')),
        h('div.keys', touch && Object.entries({ drive: t('help.swipe'), stop: h('i.brake'), bomb: icon('bomb'), rocket: icon('rocket'), nitro: icon('bolt'), horn: '!', garage: icon('wrench') })
            .map(([id, face]) => h('div', h('kbd', face), h('span', t(`help.${id}`)))),
            !touch && !pad && h('div.who', h('kbd', 'P1'), h('kbd.two', 'P2')),
            !touch && ids.map((id) => h('div', h('kbd', key(id)), !pad && h('kbd.two', key(id, 1)), h('span', t(`help.${id}`))))),
        h('ol', [1, 2, 3, 4, 5, 6].map((n) => h('li', t(`help.${n}`)))),
        h('div.actions', backBtn(app, back))), { back });
}

export function credits(app) {
    const back = () => app.title();
    app.ui.show(panel('.sheet.small.credits', heading(t('credits.title')),
        h('p', t('credits.by')), h('b', 'ADAM ZEDNICEK'), h('p', t('credits.with')), h('b', 'THREE.JS + VITE'),
        h('p.tip', t('credits.thanks')),
        h('div.actions', h('a.btn', { href: 'https://github.com/zednicek-adam/Getaway', target: '_blank', rel: 'noopener' }, 'GITHUB'), backBtn(app, back))), { back });
}

const format = (kind, v) => (kind === 'money' ? money(v) : kind === 'time' ? formatDuration(v) : String(v));

export function records(app) {
    const { save } = app;
    const back = () => app.title();
    app.ui.show(panel('.sheet', heading(t('records.title')),
        h('div.twocol',
            h('section', h('h3', t('records.top')), save.topRuns.length === 0 ? h('p', t('records.none')) : h('table', save.topRuns.map((r, i) => h('tr', h('td', `${i + 1}`), h('td', r.name), h('td', formatDuration(r.timeSurvived)), h('td.num', money(r.banked)))))),
            h('section', h('h3', t('records.bests')), h('table', BEST_STATS.map(({ key, kind }) => h('tr', h('td', t(`stat.${key}`)), h('td.num', format(kind, save.bests[key]))))))),
        h('div.actions', btn(`${t('stamps.title')} ${save.stamps.length}/${STAMPS.length}`, () => stamps(app)), backBtn(app, back))), { back });
}

export function stamps(app) {
    const back = () => records(app);
    app.ui.show(panel('.sheet', heading(t('stamps.title')), h('p.lead', t('stamps.text')),
        h('div.stamps', STAMPS.map(({ id }) => h(`div.punch${app.save.stamps.includes(id) ? '.got' : ''}`, h('b', t(`stamp.${id}`)), h('span', t(`stamp.${id}.text`))))),
        h('div.actions', backBtn(app, back))), { back });
}

// --- talking -------------------------------------------------------------------------------

// lines: [{ who, text }]. Any key finishes the line, then moves on.
export function dialogue(app, lines, done, { place = null } = {}) {
    let i = -1, shown = 0, timer = null;
    const pic = h('canvas.face.big', { width: 32, height: 32 });
    const who = h('b'), text = h('p'), box = h('div.talk', pic, h('div', who, text), h('i.more'));
    const paint = (open) => pic.getContext('2d').drawImage(face(lines[i].who, open), 0, 0);
    const finish = () => { clearInterval(timer); timer = null; text.textContent = lines[i].text; paint(false); box.classList.add('ready'); };
    const next = () => {
        if (timer) { finish(); return; }
        i++;
        if (i >= lines.length) { app.ui.close(); done(); return; }
        const l = lines[i];
        shown = 0;
        box.classList.remove('ready');
        box.dataset.who = l.who;
        who.textContent = t(`name.${l.who}`);
        if (l.who === 'vane') app.sound.play('chime'); else app.sound.play('radio');
        timer = setInterval(() => {
            shown++;
            text.textContent = l.text.slice(0, shown);
            const c = l.text[shown - 1];
            if (shown % 2 && /[A-Z0-9ÑÜ]/.test(c)) app.sound.blip(l.who);
            if (shown % 3 === 0) paint(shown % 6 < 3);
            if (shown >= l.text.length) finish();
        }, 26);
        paint(false);
    };
    const skip = () => { clearInterval(timer); app.ui.close(); done(); };
    const el = panel('.scene', place && h('div.place', h('small', place.over), flapRow(place.name, place.name.length), h('span', place.under)), box,
        h('div.actions', btn(t('common.next'), next, '.go', { 'data-mute': '1' }), btn(t('common.skip'), skip, '.ghost', { 'data-mute': '1' })));
    box.addEventListener('click', next);
    app.ui.show(el, { back: skip, focus: '.go' });
    next();
}

// --- tickets ----------------------------------------------------------------------------------

const barcode = () => h('i.barcode', Array.from({ length: 34 }, () => h('i', { style: { width: `${1 + Math.floor(Math.random() * 3)}px` } })));

// Put the result on the clipboard, for showing off
function shareBtn(text) {
    const b = btn(t('end.share'), async () => {
        try { await navigator.clipboard.writeText(text); b.textContent = t('net.copied'); } catch { b.textContent = t('end.shareFail'); }
    });
    return b;
}

// The stub every run ends on. opts: { title, stamp, sub, rows: [[label, value, best?]], name, actions, extra }
export function ticket(app, { title: head, sub, stamp, rows, extra, actions, name, share, good = false }) {
    let field = null;
    const submit = () => { if (field) name.save(field.value); };
    if (name) {
        field = h('input.runname', { value: name.value, maxLength: RUN_NAME_MAX, spellcheck: false, autocomplete: 'off', 'aria-label': t('end.name') });
        field.addEventListener('input', () => { const v = filterRunNameInput(field.value); if (v !== field.value) field.value = v; });
        field.addEventListener('focus', () => field.select());
        field.addEventListener('blur', submit);
    }
    const el = panel('.end',
        h(`div.stub${good ? '.good' : ''}`,
            h('div.main',
                h('div.over', h('span', t('route.title')), h('span', t('end.admit'))),
                h('h2', head), sub && h('p.sub', sub),
                extra,
                h('div.rows', rows.map(([label, value, best]) => h('div', h('span', label), h('b', value), best ? h('em', t('end.best')) : null))),
                name && h('label.name', h('span', `${t('end.place', { n: name.rank })}. ${t('end.name')}`), field)),
            h('div.tear', barcode(), h('span', `NO. ${String(app.save.runsPlayed).padStart(5, '0')}`)),
            h('i.stamp', stamp)),
        h('div.actions', actions.map(([label, fn, cls]) => btn(label, () => { submit(); fn(); }, cls ?? '')), share && shareBtn(share)));
    app.ui.show(el, { focus: '.actions .btn', back: actions[actions.length - 1][1], submit: () => { submit(); el.querySelector('.actions .btn').focus(); } });
    setTimeout(() => app.sound.play('punch', { guard: 0 }), 420);
    return el;
}

export function runRows(run, newBests = []) {
    const s = summarizeRun(run);
    return [
        [t('stat.banked'), money(s.banked), newBests.includes('banked')],
        [t('stat.biggestDeposit'), money(s.biggestDeposit), newBests.includes('biggestDeposit')],
        [t('end.combo'), `${run.bestCombo}`],
        [t('end.nearMisses'), `${run.nearMisses}`],
        ...(run.jobs ? [[t('end.jobs'), `${run.jobs}`]] : []),
        [t('end.wrecks'), `${s.policeDestroyed}`, newBests.includes('policeDestroyed')],
        [t('end.gold'), `${run.gold}`],
        [t('stat.longestChase'), formatDuration(s.longestChase), newBests.includes('longestChase')],
        [t('end.time.taken'), formatDuration(s.timeSurvived), newBests.includes('timeSurvived')],
    ];
}

// A new passenger, or a new car on the forecourt
export function announce(app, { who, title: head, text, car }, done) {
    const canvas = car ? h('canvas.turntable') : null;
    const el = panel('.sheet.small.news', heading(head), who ? portrait(who) : canvas, h('p', text), h('div.actions', btn(t('common.next'), () => { app.ui.close(); done(); }, '.go')));
    app.ui.show(el, { back: () => { app.ui.close(); done(); } });
    if (car) { const table = new Turntable(canvas); table.show(car, PAINTS.find((p) => p.id === app.save.paint).hex); }
    app.sound.play('stepDone');
}

// --- online: swapping codes ----------------------------------------------------------------------

export function onlineMenu(app, { host, join, back }) {
    app.ui.show(panel('.sheet.small', heading(t('net.title')), h('p.lead', t('net.intro')),
        h('div.actions.stack', btn(t('net.host'), host, '.go'), btn(t('net.join'), join), backBtn(app, back)),
        h('p.tip', t('net.privacy'))), { back });
}

function copyBox(app, code) {
    const box = h('textarea.code', { readOnly: true, value: code, rows: 3 });
    const b = btn(t('net.copy'), async () => {
        box.select();
        try { await navigator.clipboard.writeText(code); } catch { document.execCommand('copy'); }
        b.textContent = t('net.copied');
    });
    return h('div.codebox', box, b);
}

// code: shown for sending (or null while it's made); onReply(text) when given one back
export function onlineCodes(app, { sendLabel, code, pasteLabel, onPaste, note, back }) {
    const input = pasteLabel && h('textarea.code', { rows: 3, spellcheck: false });
    const status = h('p.tip', note ?? '');
    const submit = async () => {
        const ok = await onPaste(input.value.trim());
        status.textContent = ok ? t('net.wait') : t('net.bad');
        if (!ok) app.sound.play('denied');
    };
    const el = panel('.sheet.small', heading(t('net.title')),
        sendLabel && [h('p.lead', sendLabel), code ? copyBox(app, code) : h('p', t('net.making'))],
        pasteLabel && [h('p.lead', pasteLabel), h('div.codebox', input, btn(t('net.connect'), submit, '.go'))],
        status, h('div.actions', backBtn(app, back)));
    app.ui.show(el, { back, focus: sendLabel && code ? '.codebox .btn' : 'textarea' });
    return status;
}

export function notice(app, head, text, actions) {
    app.ui.show(panel('.sheet.small', heading(head), h('p.lead', text), h('div.actions', actions.map(([label, fn, cls]) => btn(label, fn, cls ?? '')))), { back: actions[actions.length - 1][1] });
}

export { icon };
