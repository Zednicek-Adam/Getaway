// Voices while you drive: one short line at a time, never talking over each other.
export function createRadio(emit) {
    let queue = [];
    let left = 0;
    return {
        get busy() { return left > 0 || queue.length > 0; },
        // story lines get said in turn; asides are dropped when somebody is already talking
        say(lines, { aside = false, stage = null, bark = false } = {}) {
            if (aside && (queue.length > 0 || left > 1.2)) return false;
            for (const [who, text, mood] of lines) queue.push({ who, text, mood: mood ?? 'calm', stage, bark });
            return true;
        },
        // A quick player is a stage ahead of the talking: what is still waiting about the old stages is no news any more
        forget(stage) {
            queue = queue.filter((l) => l.stage == null || l.stage >= stage || (!l.bark && l.stage === stage - 1));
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
            emit({ type: 'bark', who: line.who, text: line.text, mood: line.mood, time });
        },
        clear() {
            queue = [];
            left = 0;
        },
    };
}
