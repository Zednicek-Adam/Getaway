// Holding a key, a button or a finger for a moment leaves the scene. A tap never does: it only turns the page.
import { control } from '../ui/dom.js';
import { t } from '../i18n.js';

export const HOLD = 0.8;
const KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'Escape', 'KeyE']);
const SHOWN = 2.6;      // how long the reminder stays up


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
        el = document.createElement('div');
        el.className = 'film-skip';
        el.setAttribute('aria-hidden', 'true');
        const ring = document.createElement('div');
        ring.className = 'film-ring';
        word = document.createElement('span');
        el.append(control('ok'), word, ring);
        root.append(el);
        addEventListener('keydown', (e) => { if (on && !e.repeat && KEYS.has(e.code)) press(e.code); }, true);
        addEventListener('keyup', (e) => { if (down === e.code) letGo(true); }, true);
        addEventListener('pointerdown', (e) => { if (on) press(`p${e.pointerId}`); }, true);
        for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (down === `p${e.pointerId}`) letGo(true); }, true);
        addEventListener('blur', () => letGo());
    }
    function press(what) { down = what; held = 0; shown = SHOWN; }
    function letGo(tap) { if (tap && down && held < 0.35) me.onTap?.(); down = null; held = 0; }
    const padDown = () => !!ui?.pad?.pressed?.has?.('a');

    const me = {
        el, onTap: null,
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
            if (!pad) { padBusy = false; if (down === 'pad') letGo(true); } else if (!padBusy && !down) press('pad');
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
    return me;
}
