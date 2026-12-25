// Everything that is said while you play, and the keys you are taught. Films have their own words (src/film), in the same place
// under the picture. speak() is for a scene inside a building: the game holds its breath. bark() goes by while you carry on.
import { t } from '../i18n.js';
import { CHARACTERS } from '../content/characters.js';
import { h, control, lessonText, replay } from './dom.js';
import { readingTime, LESSONS, lessonCodes } from './logic.js';

export function createTalk(root, { input, sound, subs }) {
    let now = null;             // the line somebody is saying
    const nameOf = (who) => t(CHARACTERS[who]?.name ?? '');
    function finish() {
        if (!now) return;
        const line = now;
        now = null;
        clearTimeout(line.timer);
        subs.hide();
        line.done();
    }
    // A tap goes on to the next line
    const press = () => {
        if (!now) return false;
        if (performance.now() - now.since > 200) finish();
        return true;
    };

    // ---- lessons: a key and one word, gone the moment you have done it
    const lesson = h('div.lesson', { role: 'status' });
    root.append(lesson);
    let task = null;
    function endLesson(learnt) {
        if (!task) return;
        const it = task;
        task = null;
        delete root.dataset.teach;
        lesson.classList.toggle('learnt', learnt);
        if (learnt) { sound('learnt'); setTimeout(() => { if (!task) lesson.classList.remove('on', 'learnt'); }, 420); } else lesson.classList.remove('on');
        it.done(learnt);
    }

    return {
        get busy() { return !!now; },
        press,
        // Resolves when it has been read, or tapped away
        speak({ who, text }) {
            if (now) finish();
            return new Promise((done) => {
                const line = t(text);
                now = { done, since: performance.now(), timer: setTimeout(finish, readingTime(line) * 1000) };
                subs.show({ name: nameOf(who), text: line });
            });
        },
        hush() { finish(); subs.hush(); },
        bark({ who, text, time }) { const line = t(text); subs.bark({ name: nameOf(who), text: line }, time ?? readingTime(line) + 0.7); },
        hushBark: () => subs.hush(),
        // {id: a lesson in logic.js, dir?, text?} -> Promise<bool>, true once the player did it. null takes it away
        hint(q) {
            endLesson(false);
            if (!q) return Promise.resolve(false);
            const { id } = q;
            return new Promise((done) => {
                task = { id, codes: lessonCodes(id, q.dir), hold: LESSONS[id]?.hold ?? 0, pad: LESSONS[id]?.pad, held: 0, age: 0, done };
                lesson.replaceChildren(control(id, { dirs: q.dir ? [].concat(q.dir) : null, touch: null }), h('span', null, q.text ? t(q.text) : lessonText(id)));
                lesson.classList.remove('learnt');
                replay(lesson, 'on');
                root.dataset.teach = id;
            });
        },
        // Watches the player's hands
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
