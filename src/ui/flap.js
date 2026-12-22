import { h } from './dom';

// The split-flap board every screen hangs off. A row is a string of cells;
// setting it riffles each cell through a few letters before it lands.

const ALPHABET = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.$';
const TICK = 38;

let clack = () => {};
export function onClack(fn) { clack = fn; }

const running = new Set();
let timer = null;

function run() {
    timer ??= setInterval(() => {
        let moved = false;
        for (const cell of running) {
            if (!cell.el.isConnected) { running.delete(cell); continue; }
            if (cell.wait-- > 0) continue;
            moved = true;
            cell.left--;
            const done = cell.left <= 0;
            cell.el.textContent = done ? cell.to : ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
            cell.el.classList.toggle('turn', !done && cell.left % 2 === 0);
            if (done) running.delete(cell);
        }
        if (moved) clack(running.size);
        if (running.size === 0) { clearInterval(timer); timer = null; }
    }, TICK);
}

export function flapRow(text, length = text.length, { delay = 0, still = false, cls = '' } = {}) {
    const row = h(`span.flap${cls}`, { 'aria-label': text });
    const cells = [];
    for (let i = 0; i < length; i++) {
        const el = h('b', ' ');
        el.setAttribute('aria-hidden', 'true');
        cells.push({ el, to: ' ', shown: null, left: 0, wait: 0 });
        row.append(el);
    }
    row.set = (value, { delay: d = 0, still: s = false } = {}) => {
        row.setAttribute('aria-label', value);
        cells.forEach((c, i) => {
            const to = value[i] ?? ' ';
            if (c.shown === to) return;
            c.shown = c.to = to;
            if (s) { c.el.textContent = to; running.delete(c); return; }
            c.left = 3 + Math.floor(Math.random() * 5);
            c.wait = d + Math.floor(i * 0.7);
            running.add(c);
        });
        if (!s) run();
    };
    // Cells are matched against the document, so wait until they're in it
    if (still) row.set(text, { still });
    else queueMicrotask(() => requestAnimationFrame(() => row.set(text, { delay })));
    return row;
}
