// Holding a key, a button or a finger for a moment leaves the scene. A tap never does: it only turns the page.
import { control } from '../ui/dom.js';
import { t } from '../i18n.js';

export const HOLD = 0.8;
const KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'Escape']);
const SHOWN = 2.6;      // how long the reminder stays up

const CSS = `
.film-skip { position: absolute; right: var(--sr); bottom: var(--sb); display: flex; align-items: center; gap: calc(var(--u) * 5); opacity: 0; transition: opacity .25s;
    font: 400 calc(var(--j) * 18.6667) / 1 'Jersey 10', sans-serif; color: var(--ink7);
    text-shadow: var(--edge) 0 var(--ink0), calc(var(--edge) * -1) 0 var(--ink0), 0 var(--edge) var(--ink0), 0 calc(var(--edge) * -1) var(--ink0); }
.film-skip.on { opacity: 1; }
.film-skip.hold { color: var(--gold6); }
.film-ring { position: relative; width: calc(var(--u) * 24); height: calc(var(--u) * 24); border-radius: 50%; display: grid; place-items: center; background: rgba(13, 15, 30, .7); }
.film-ring::before { content: ''; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--gold) calc(var(--done, 0) * 1turn), var(--ink3) 0);
    mask: radial-gradient(closest-side, transparent calc(100% - var(--u) * 3), #000 0); -webkit-mask: radial-gradient(closest-side, transparent calc(100% - var(--u) * 3), #000 0); }
.film-ring .icon { --u: var(--s); }
/* Lines come on where they stand */
.film .say.on { animation: appear .12s steps(2); }
/* Nothing but the film: no small lines, no lessons. A face that is in the picture is not shown twice */
.film .lowplace { visibility: hidden; }
.film-face .say .portrait { display: none; }
.film-face .say { width: min(calc(var(--u) * 330), 100vw - var(--sl) - var(--sr)); }
.film-face .say-body { margin: 0; min-height: calc(var(--u) * 56); }
.upright .film-skip { bottom: auto; top: var(--st); }
`;

export function createSkip({ root, ui, onSkip }) {
    const dom = typeof document !== 'undefined' && root?.append;
    let el = null;
    let word = null;
    let on = false;
    let down = null;        // what is being held
    let padBusy = false;    // the button was already down when the scene began
    let held = 0;
    let shown = 0;

    if (dom) {
        const style = document.createElement('style');
        style.textContent = CSS;
        document.head.append(style);
        el = document.createElement('div');
        el.className = 'film-skip';
        el.setAttribute('aria-hidden', 'true');
        const ring = document.createElement('div');
        ring.className = 'film-ring';
        word = document.createElement('span');
        el.append(control('ok'), word, ring);
        root.append(el);
        addEventListener('keydown', (e) => { if (on && !e.repeat && KEYS.has(e.code)) press(e.code); }, true);
        addEventListener('keyup', (e) => { if (down === e.code) letGo(); }, true);
        addEventListener('pointerdown', (e) => { if (on) press(`p${e.pointerId}`); }, true);
        for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (down === `p${e.pointerId}`) letGo(); }, true);
        addEventListener('blur', letGo);
    }
    function press(what) { down = what; held = 0; shown = SHOWN; }
    function letGo() { down = null; held = 0; }
    const padDown = () => !!ui?.pad?.pressed?.has?.('a');

    return {
        el,
        begin(remind = true) {
            on = true;
            letGo();
            padBusy = padDown();
            shown = remind ? SHOWN : 0;
            if (word) word.textContent = t('Skip');
        },
        end() { on = false; letGo(); el?.classList.remove('on', 'hold'); },
        update(dt) {
            if (!on) return;
            const pad = padDown();
            if (!pad) { padBusy = false; if (down === 'pad') letGo(); } else if (!padBusy && !down) press('pad');
            shown = Math.max(0, shown - dt);
            if (down) held += dt;
            if (el) {
                el.classList.toggle('on', shown > 0 || held > 0.12);
                el.classList.toggle('hold', held > 0.12);
                el.style.setProperty('--done', Math.min(1, held / HOLD).toFixed(3));
            }
            if (held >= HOLD) { letGo(); onSkip(); }
        },
    };
}
