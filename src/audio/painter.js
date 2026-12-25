// Draws sounds on another thread, so a new one never costs a frame. Without workers everything still works, a little later.
import { render } from './sfx.js';
import { renderBed } from './beds.js';
import { ENGINES, firingLoop, tyreLoop } from './engine.js';

const DRAW = {
    sfx: (name, variant) => ({ channels: render(name, variant) }),
    bed: (name) => ({ channels: [renderBed(name)] }),
    engine: (name) => { const l = firingLoop(ENGINES[name]); return { channels: [l.data], hz: l.hz }; },
    tyres: () => ({ channels: [tyreLoop()] }),
};
export const draw = (kind, name, variant) => DRAW[kind](name, variant);

// This same file is the worker
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
    globalThis.onmessage = ({ data: { id, kind, name, variant } }) => {
        const r = draw(kind, name, variant);
        globalThis.postMessage({ id, ...r }, r.channels.map((c) => c.buffer));
    };
}

export function createPainter() {
    let worker = null, id = 0;
    const waiting = new Map(), later = [];
    let timer = 0;
    // No worker: one job at a time, with air in between
    function slow() {
        timer = 0;
        const j = later.shift();
        if (!j) return;
        try { j.done(draw(j.kind, j.name, j.variant)); } catch { /* that one stays silent */ }
        if (later.length) timer = setTimeout(slow, 40);
    }
    const queue = (j) => { later.push(j); timer ||= setTimeout(slow, 20); };
    try {
        worker = new Worker(new URL('./painter.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => { const j = waiting.get(data.id); waiting.delete(data.id); j?.done(data); };
        worker.onerror = () => { worker = null; for (const j of waiting.values()) queue(j); waiting.clear(); };
    } catch { worker = null; }
    return {
        ask(kind, name, variant, done) {
            const j = { kind, name, variant, done };
            if (!worker) { queue(j); return; }
            waiting.set(++id, j);
            worker.postMessage({ id, kind, name, variant });
        },
    };
}
