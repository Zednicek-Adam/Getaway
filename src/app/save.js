// One save, kept in the browser. If the browser won't let us keep anything, play on without.
const KEY = 'getaway-dead-broke', SETTINGS = 'getaway-dead-broke-settings';

function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) ?? null; } catch { return null; }
}
function write(key, value) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
    } catch { /* full, blocked or private: never mind */ }
}
export const loadGame = () => {
    const d = read(KEY);
    return d && typeof d === 'object' && d.v === 1 ? d : null;
};
export const saveGame = (data) => write(KEY, data);
export const loadSettings = () => read(SETTINGS) ?? {};
export const saveSettings = (data) => write(SETTINGS, data);
