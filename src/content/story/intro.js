// The night it happens. When it is over anybody can say: Voss turned the lights off, he has my sister in his tower, I
// bring the light back.
export const intro = [
    { bars: 1, time: 0.8 },
    // Every window in town is lit
    { scene: 'skyline', params: { lit: 9 }, melt: 1.2 },
    { look: { zoom: 1.12, x: 0.5, y: 0.45, time: 5 } },
    { wait: 1.6 },

    { scene: 'drive', params: { region: 'old', lit: true }, melt: 0.5 },
    { sfx: 'radio' },
    { say: ['june', 'It\'s your sister! You\'re out driving again, I can hear it.', 'happy'] },
    { say: ['june', 'Listen. Voss is about to switch off the whole city.', 'worried'] },

    // The hand on the switch
    { music: { track: null } },
    { scene: 'office', params: { lit: 9, lever: 'up' }, cut: true },
    { look: { zoom: 1.16, x: 0.7, y: 0.6, time: 5 } },
    { wait: 0.5 },
    { say: ['voss', 'Good night, everyone.'] },
    { set: { lever: 'down' } },
    { sfx: 'powerdown' },
    { shake: 0.4 },
    { wait: 1.5 },

    { scene: 'skyline', params: { blackout: true, at: 0.1, step: 0.5 }, cut: true },
    { look: { zoom: 1.55, x: 0.52, y: 0.31, time: 7 } },
    { all: [
        [{ sfx: 'powerdown' }, { wait: 1.5 }, { sfx: 'powerdown', vol: 0.8 }, { wait: 1.5 }, { sfx: 'powerdown', vol: 0.6 }, { wait: 1.5 }, { sfx: 'powerdown' }, { wait: 1.3 }],
        [{ wait: 1.2 }, { say: ['june', 'From tonight, if you want light, you buy it from him.', 'angry'] }],
    ] },

    // One small window at the top of the tower
    { scene: 'call', params: { locks: 0, wide: 1.9, mood: 'worried' }, melt: 0.5 },
    { say: ['june', 'I tried to stop him, so he locked me in up here.', 'worried'] },
    { say: ['june', 'Switch it back on, block by block. Find Moss first, and then come and get m', 'worried'] },
    { sfx: 'lights_off' },
    { fade: { amount: 1, time: 0.05 } },
    { scene: 'skyline', params: { lit: 0 }, cut: true },
    { wait: 0.7 },
    { look: { zoom: 1.2, x: 0.5, y: 0.45, time: 6 } },
    { fade: { amount: 0, time: 0.6 } },
    { title: { big: 'BLACKOUT', small: 'Get the light back. Get June back.', color: '#ffcd5c', time: 3 } },
    { wait: 2.8 },

    // And you, in the dark, with two headlights
    { fade: { amount: 1, time: 0.3 } },
    { scene: null, time: 0 },
    { standin: 'player' },
    { cam: { from: 'player', at: 'player', fromZoom: 1.5, zoom: 1, time: 2.6 }, go: true },
    { fade: { amount: 0, time: 0.6 } },
    { wait: 1.2 },
];
