// Pictures of things you can carry, drawn from the same shapes as the ones on the floor.
import { h } from './dom.js';
import { FURN } from '../gfx/interior.js';
import { draw } from '../gfx/sprites.js';
import { R, O, L, rgb } from '../gfx/px.js';

const DARK = rgb('#121316'), CLOTH = rgb('#b9b4a4'), FOLD = rgb('#8f8b7e'), HEMP = rgb('#a58a5a'), HEMP2 = rgb('#7c6641');
const OWN = {
    rope: [O(0, 0, 6.6, 5.4, DARK), O(0, 0, 5.8, 4.6, HEMP), O(0, 0, 4.3, 3.2, HEMP2), O(0, 0, 3.3, 2.2, HEMP), O(0, 0, 1.9, 1, DARK), L([4, 3], [7, 5.6], 1.6, HEMP)],
    sheet: [R(-6.6, -4.6, 13.2, 9.2, DARK, 1), R(-5.8, -3.8, 11.6, 7.6, CLOTH, 0.8), R(-5.8, -1.2, 11.6, 0.9, FOLD), R(-5.8, 1.5, 11.6, 0.9, FOLD)],
    file: [L([-6, 3.4], [0, 0], 3.4, DARK), L([-6, 3.4], [-0.6, 0.3], 2.2, rgb('#8a5a38')), L([0, 0], [6.4, -3.8], 2.6, DARK), L([0, 0], [6, -3.5], 1.6, rgb('#a7abad'))],
};
export function itemIcon(id) {
    const shapes = OWN[id] ?? FURN[id]?.s, el = h('canvas.thing', { width: 17, height: 17, 'aria-hidden': 'true' });
    if (!shapes) return el;
    const p = draw(shapes, { size: 17 }), img = new ImageData(new Uint8ClampedArray(p.d.slice().buffer), 17, 17);
    for (let i = 3; i < img.data.length; i += 4) if (img.data[i]) img.data[i] = 255;
    el.getContext('2d').putImageData(img, 0, 0);
    return el;
}
