// People talking: the big box that waits for you, the small line that does not,
// and the key lessons that share its place.
import { t } from '../i18n.js';
import { CHARACTERS, MOODS } from '../content/characters.js';
import { ART, h, icon, control, picture, lessonText, toggle, replay } from './dom.js';
import { typeDelay, readingTime, LESSONS, lessonCodes, lessonFor } from './logic.js';

const COLD = new Set(['voss', 'voice']);

function portrait() {
    const el = h('div.portrait', { 'aria-hidden': 'true' });
    el.show = (who, mood) => {
        el.classList.remove('talk');
        el.style.setProperty('--mood', Math.max(0, MOODS.indexOf(mood)));
        if (el.who === who) return;
        el.who = who;
        el.classList.add('nobody');
        el.style.removeProperty('background-image');
        const src = `${ART}portraits/${who}.png`;
        picture(src).then((im) => {
            if (!im || el.who !== who) return;
            el.classList.remove('nobody');
            el.style.setProperty('background-image', `url("${src}")`);
        });
    };
    return el;
}

export function createDialogue(root, { input, sound, talk }) {
    // ---- the box
    const face = portrait();
    const name = h('div.say-name');
    const typed = h('span');
    const rest = h('span.unsaid', { 'aria-hidden': 'true' });
    const more = h('div.say-more', null, control('ok'));
    const box = h('div.say', { role: 'dialog', 'aria-live': 'polite' }, face, h('div.say-body', null, name, h('p.say-text', null, typed, rest), more));
    root.append(box);

    let now = null; // the line on screen
    let hideTimer = 0;

    function finish() {
        if (!now) return;
        const line = now;
        now = null;
        clearTimeout(line.timer);
        face.classList.remove('talk');
        // Stay a moment: the next line usually follows at once and the box should not blink
        hideTimer = setTimeout(() => { box.classList.remove('on'); root.classList.remove('talking'); }, 90);
        line.done();
    }
    function complete() {
        typed.textContent = now.text;
        rest.textContent = '';
        now.typing = false;
        clearTimeout(now.timer);
        face.classList.remove('talk');
        box.classList.add('ready');
        if (now.auto) now.timer = setTimeout(finish, readingTime(now.text) * 1000);
    }
    function type(i) {
        if (!now) return;
        const { text } = now;
        // Whole text is laid out from the start, so words never jump to the next line
        typed.textContent = text.slice(0, i);
        rest.textContent = text.slice(i);
        if (i >= text.length) { complete(); return; }
        const wait = typeDelay(text[i - 1] ?? 'a', text[i]);
        toggle(face, 'talk', wait < 0.1);
        if (i % 3 === 0 && wait < 0.1) talk(now.who);
        now.timer = setTimeout(() => type(i + 1), wait * 1000);
    }
    const press = () => {
        if (!now) return false;
        if (performance.now() - now.since < 140) return true;
        if (now.typing) complete();
        else { sound('next'); finish(); }
        return true;
    };
    box.addEventListener('click', press);

    // ---- the low place: small line, then lesson
    const low = h('div.lowplace');
    root.append(low);
    let barkTimer = 0;
    const barkFace = portrait();
    const barkText = h('span');
    const bark = h('div.bark', { role: 'status' }, h('div.bark-face', null, barkFace), h('p', null, barkText));
    const lesson = h('div.lesson', { role: 'status' });
    low.append(bark, lesson);

    let task = null; // the lesson on screen
    function endLesson(learnt) {
        if (!task) return;
        const it = task;
        task = null;
        delete root.dataset.teach;
        if (learnt) {
            sound('learnt');
            lesson.classList.add('learnt');
            setTimeout(() => { if (!task) lesson.classList.remove('on', 'learnt'); }, 420);
        } else lesson.classList.remove('on', 'learnt');
        it.done(learnt);
    }

    return {
        get busy() { return !!now; },
        press,
        say({ who, name: who2, color, text, mood = 'calm', auto = false }) {
            clearTimeout(hideTimer);
            if (now) finish();
            clearTimeout(hideTimer);
            return new Promise((done) => {
                const person = CHARACTERS[who] || {};
                now = { who, text: t(text), auto, done, typing: true, since: performance.now(), timer: 0 };
                box.style.setProperty('--who', color ?? person.color ?? '#ffcd5c');
                toggle(box, 'cold', COLD.has(who));
                toggle(box, 'auto', auto);
                name.textContent = t(who2 ?? person.name ?? '');
                face.show(who, mood);
                box.classList.remove('ready');
                if (!box.classList.contains('on')) replay(box, 'on');
                root.classList.add('talking');
                bark.classList.remove('on');
                type(0);
            });
        },
        hush() { if (now) finish(); },
        bark({ who, text, mood = 'calm', color, time }) {
            const line = t(text);
            const person = CHARACTERS[who] || {};
            bark.style.setProperty('--who', color ?? person.color ?? '#ffcd5c');
            toggle(bark, 'cold', COLD.has(who));
            barkFace.show(who, mood);
            barkFace.classList.add('talk');
            barkText.textContent = line;
            replay(bark, 'on');
            talk(who);
            clearTimeout(barkTimer);
            setTimeout(() => barkFace.classList.remove('talk'), Math.min(1400, line.length * 40));
            barkTimer = setTimeout(() => bark.classList.remove('on'), (time ?? readingTime(line) + 0.4) * 1000);
        },
        // {id:'drive', dir?:'up'|['up','right'], text?} or {keys:['Space'], text}
        hint(q) {
            endLesson(false);
            if (!q) return Promise.resolve(false);
            const id = q.id ?? lessonFor(q.keys);
            const dirs = q.dir ? [].concat(q.dir) : null;
            return new Promise((done) => {
                task = { id, codes: id ? lessonCodes(id, q.dir) : q.keys || [], hold: LESSONS[id]?.hold ?? 0, pad: LESSONS[id]?.pad, held: 0, age: 0, done };
                lesson.replaceChildren(control(id ?? q.keys?.[0] ?? 'ok', { dirs, touch: null }), h('span.lesson-text', null, q.text ? t(q.text) : lessonText(id)));
                lesson.classList.remove('learnt');
                replay(lesson, 'on');
                if (id) root.dataset.teach = id;
            });
        },
        // Watches the player's hands: the lesson goes the moment it is done
        update(dt, touch) {
            if (!task) return;
            task.age += dt;
            const { id, codes, pad } = task;
            let doing = codes.some((c) => input.held.has(c));
            if (id === 'drive' || id === 'walk') doing ||= Math.hypot(input.pad.stick.x, input.pad.stick.y) > 0.5 || Math.hypot(touch.mx, touch.my) > 0.4 || touch.held >= 0;
            else doing ||= input.pad.pressed.has(pad) || ((id === 'fast' || id === 'run') && input.pad.pressed.has('rt')) || !!touch.now?.[id];
            if (doing) task.held += dt;
            // Something already held when the lesson appears still gets half a second to be read
            if (doing && task.held >= task.hold && task.age > 0.5) endLesson(true);
        },
    };
}
