// Words under the picture: who, small and grey, and what they say. The same for films, for talk inside a building and for
// whatever comes over the phone while you drive.
import { h } from './dom.js';

export function createSubs(root) {
    const line = () => { const name = h('b'), text = h('span'), el = h('p.subs', { 'aria-live': 'polite' }, name, text); return { el, name, text }; };
    const talk = line(), bark = line(), big = h('b'), small = h('span'), card = h('div.film-card', null, big, small);
    bark.el.classList.add('subs-bark');
    root.append(bark.el, talk.el, card);
    let timer = 0;
    const put = (l, { name, text }) => { l.name.textContent = name ?? ''; l.text.textContent = text; l.el.classList.add('on'); };
    return {
        show(o) { put(talk, o); talk.el.classList.toggle('in-bar', !!o.film); root.classList.add('talking'); },
        hide() { talk.el.classList.remove('on'); root.classList.remove('talking'); },
        bark(o, seconds) { clearTimeout(timer); put(bark, o); timer = setTimeout(() => bark.el.classList.remove('on'), seconds * 1000); },
        hush() { clearTimeout(timer); bark.el.classList.remove('on'); },
        card(a, b) { card.classList.toggle('on', a !== null && a !== undefined); if (a) { big.textContent = a; small.textContent = b ?? ''; } },
    };
}
