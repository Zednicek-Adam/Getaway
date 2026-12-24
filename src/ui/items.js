// Pictures of things you can carry, cut out of the same sheet the rooms are drawn from.
import { ART, h, picture } from './dom.js';

let sheet = null;
const FRAMES = { rope: 'coil', keycard: 'keycard' };
const load = () => (sheet ??= Promise.all([picture(`${ART}inside.webp`), fetch(`${ART}inside.json`).then((r) => r.json()).catch(() => null)]));

export function itemIcon(id) {
    const el = h('canvas.thing', { width: 18, height: 18, 'aria-hidden': 'true' });
    load().then(([img, data]) => {
        const f = data?.frames[FRAMES[id] ?? id];
        if (!img || !f) return;
        const [x, y, w, hh] = f;
        el.getContext('2d').drawImage(img, x, y, w, hh, Math.round((18 - w) / 2), Math.round((18 - hh) / 2), w, hh);
    });
    return el;
}
