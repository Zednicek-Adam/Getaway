// h('div.card', { onclick }, 'text', child): the smallest thing that works.
export function h(spec, props, ...children) {
    const [tag, ...classes] = spec.split('.');
    const el = document.createElement(tag || 'div');
    if (classes.length) el.className = classes.join(' ');
    if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { children.unshift(props); props = null; }
    for (const [k, v] of Object.entries(props ?? {})) {
        if (v === undefined || v === null || v === false) continue;
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'style') Object.assign(el.style, v);
        else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
        else if (k in el && k !== 'list') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(3)) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
}

export const money = (n) => `$${Math.floor(n).toLocaleString('en-US')}`;
export const icon = (name, cls = '') => h(`i.ico.ico-${name}${cls}`);

// Only touch the DOM when the value changed
export function setText(el, text) {
    if (el.dataset.v === text) return false;
    el.dataset.v = text;
    el.textContent = text;
    return true;
}
