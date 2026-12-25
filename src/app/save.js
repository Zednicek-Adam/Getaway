// What stays in the browser between visits: the story, the best classic runs, the settings. If the browser won't let us
// keep anything, play on without.
const KEY = 'getaway-dead-broke', SETTINGS = 'getaway-dead-broke-settings', RUNS = 'getaway-dead-broke-runs';

function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) ?? null; } catch { return null; }
}
function write(key, value) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
    } catch { /* full, blocked or private: never mind */ }
}
export const VERSION = 2;       // 1 was another story
export const loadGame = () => {
    const d = read(KEY);
    return d && typeof d === 'object' && d.v === VERSION ? d : null;
};
export const saveGame = (data) => write(KEY, data && { v: VERSION, ...data });
export const loadSettings = () => read(SETTINGS) ?? {};
export const saveSettings = (data) => write(SETTINGS, data);
export const loadRuns = () => read(RUNS);
export const saveRuns = (data) => write(RUNS, data);
