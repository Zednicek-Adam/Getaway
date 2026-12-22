// The layer screens live on. One screen at a time; it knows how to move a
// highlight around with arrows or a pad, and what "back" means here.

export class UI {
    constructor(root, sound) {
        this.root = root;
        this.sound = sound;
        this.current = null;
    }

    get open() { return !!this.current; }

    // opts: { back, submit, focus (selector), keys (fn(name) -> handled) }
    show(el, opts = {}) {
        this.close();
        this.current = { el, ...opts };
        this.root.append(el);
        el.addEventListener('mouseover', (e) => {
            const b = e.target.closest('button:not(:disabled), a[href]');
            if (b && el.contains(b) && document.activeElement !== b && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLTextAreaElement)) b.focus({ preventScroll: true });
        });
        el.addEventListener('focusin', (e) => { if (this.quiet) return; if (e.target.matches('button, a')) this.sound.play('move'); });
        el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled && !b.dataset.mute) this.sound.play('select'); });
        const first = (opts.focus && el.querySelector(opts.focus)) || el.querySelector('button:not(:disabled):not([hidden])');
        this.quiet = true;
        first?.focus({ preventScroll: true });
        this.quiet = false;
        return el;
    }

    close() {
        if (!this.current) return;
        this.current.el.remove();
        this.current = null;
    }

    menu(name) {
        const c = this.current;
        if (!c) return;
        if (c.keys?.(name)) return;
        if (name === 'back') { if (c.back) { this.sound.play('back'); c.back(); } return; }
        if (name === 'submit') { c.submit?.(); return; }
        const items = [...c.el.querySelectorAll('button:not(:disabled), a[href], input, textarea')].filter((b) => b.offsetParent !== null);
        const at = document.activeElement;
        if (name === 'ok') { if (items.includes(at)) at.click(); else items[0]?.click(); return; }
        if (!items.includes(at)) { items[0]?.focus(); return; }
        // The nearest thing in that direction, straight lines preferred
        const mid = (b) => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
        const from = mid(at);
        const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[name];
        const score = (b) => {
            const m = mid(b);
            const along = (m.x - from.x) * dx + (m.y - from.y) * dy;
            const across = Math.abs((m.x - from.x) * dy) + Math.abs((m.y - from.y) * dx);
            return along < 4 ? Infinity : along + across * 2.4;
        };
        const best = items.filter((b) => b !== at).map((b) => [score(b), b]).sort((a, b) => a[0] - b[0])[0];
        if (best && best[0] < Infinity) { best[1].focus(); best[1].scrollIntoView({ block: 'nearest' }); } else if (dy) {
            // Off the end: wrap round
            const line = items.sort((a, b) => mid(a).y - mid(b).y);
            (dy > 0 ? line[0] : line[line.length - 1]).focus();
        }
    }
}
