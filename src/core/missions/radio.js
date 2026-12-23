// Voices while you drive: one short line at a time, never talking over each other.
export function createRadio(emit) {
    let queue = [];
    let left = 0;
    return {
        get busy() { return left > 0 || queue.length > 0; },
        // story lines always get said; asides are dropped when somebody is already talking
        say(lines, { aside = false } = {}) {
            if (aside && (queue.length > 0 || left > 1.2)) return false;
            for (const [who, text, mood] of lines) queue.push({ who, text, mood: mood ?? 'calm' });
            return true;
        },
        update(dt) {
            if (left > 0) {
                left -= dt;
                return;
            }
            const line = queue.shift();
            if (!line) return;
            const time = Math.min(5.2, Math.max(1.8, 1.1 + line.text.length * 0.047));
            left = time + 0.25;
            emit({ type: 'bark', ...line, time });
        },
        clear() {
            queue = [];
            left = 0;
        },
    };
}
