// Stand-in until the real one is written.
export function createDirector() {
    return { active: false, covers: false, view: null, has: () => false, async play() {}, update() {}, skip() {}, attach() {}, async backdrop() {} };
}
