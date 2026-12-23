import { describe, expect, it } from 'vitest';
import * as L from '../src/ui/logic.js';
import { bars, repaint, hex, CAR_LINES } from '../src/ui/cars.js';
import { t, setLanguage } from '../src/i18n.js';
import { es } from '../src/i18n/es.js';
import VEHICLES from '../src/content/vehicles.json';

describe('scale', () => {
    const whole = (v, dpr) => expect(Math.abs(v * dpr - Math.round(v * dpr))).toBeLessThan(1e-6);
    it('lands on whole device pixels at normal text size', () => {
        for (const [w, h, dpr, art] of [[1920, 1080, 1, 3], [1366, 768, 1, 2], [844, 390, 3, 1], [390, 844, 3, 1], [2560, 1440, 1, 4]]) {
            const s = L.scale({ w, h, dpr, art });
            for (const v of [s.u, s.k, s.j]) whole(v, dpr);
        }
    });
    it('follows the game picture on a desktop', () => {
        expect(L.scale({ w: 1920, h: 1080, art: 3 }).u).toBe(3);
        expect(L.scale({ w: 390, h: 844, dpr: 3, art: 1 })).toMatchObject({ phone: true, portrait: true });
    });
    it('fits the map tower in the window', () => {
        for (const [w, h, dpr] of [[1920, 1080, 1], [1366, 768, 1], [844, 390, 3], [390, 844, 3]]) {
            const m = L.mapScale({ w, h, dpr, portrait: h > w });
            expect(m * 240).toBeLessThanOrEqual(w);
            expect(m * (h < 500 ? 260 : 286)).toBeLessThanOrEqual(h);
        }
    });
});

describe('clock', () => {
    it('counts up to the whole second and never below zero', () => {
        expect(['1:05', '0:10', '0:01', '0:00', '0:00']).toEqual([64.2, 10, 0.1, 0, -3].map(L.clock));
    });
});

describe('moving round a menu', () => {
    const list = [0, 1, 2].map((i) => ({ x: 0, y: i * 30, w: 100, h: 20 }));
    it('goes to the next line and wraps', () => {
        expect(L.nextFocus(list, 0, 'down')).toBe(1);
        expect(L.nextFocus(list, 2, 'down')).toBe(0);
        expect(L.nextFocus(list, 0, 'up')).toBe(2);
    });
    it('reaches all 81 windows of the map from any corner', () => {
        const grid = Array.from({ length: 81 }, (_, i) => ({ x: (i % 9) * 22 + Math.floor((i % 9) / 3) * 6, y: Math.floor(i / 9) * 22 + Math.floor(i / 27) * 15, w: 20, h: 20 }));
        for (let i = 0; i < 81; i++) {
            if (i % 9 < 8) expect(L.nextFocus(grid, i, 'right')).toBe(i + 1);
            if (i < 72) expect(L.nextFocus(grid, i, 'down')).toBe(i + 9);
        }
    });
    it('stays put with nowhere to go', () => expect(L.nextFocus([list[0]], 0, 'left')).toBe(0));
});

describe('stick', () => {
    it('has a dead middle and never passes 1', () => {
        expect(L.stick(2, 2, 40)).toEqual({ mx: 0, my: 0 });
        const s = L.stick(300, 400, 40);
        expect(Math.hypot(s.mx, s.my)).toBeCloseTo(1);
        expect(s.my / s.mx).toBeCloseTo(4 / 3);
    });
});

describe('the city in numbers', () => {
    const states = (lit) => Uint8Array.from({ length: 81 }, (_, i) => (i < lit ? 2 : 0));
    it('never rounds to nothing or to finished', () => {
        expect([0, 1, 80, 81].map((n) => L.litPercent(states(n)))).toEqual([0, 1, 99, 100]);
    });
    it('gives a block the same window every time', () => {
        expect(L.cellOf(L.indexOf([1, 8]))).toBe(7);
        expect(L.indexOf(40)).toBe(40);
        expect(L.indexOf(null)).toBe(-1);
    });
});

describe('lessons', () => {
    it('knows a lesson from its keys', () => {
        expect(L.lessonFor(['Space'])).toBe('boost');
        expect(L.lessonFor(['W', 'A', 'S', 'D'])).toBe('drive');
        expect(L.lessonFor(['E'])).toBe('lights');
        expect(L.lessonFor(['F13'])).toBe(null);
    });
    it('listens to one direction when asked for one', () => expect(L.lessonCodes('drive', 'up')).toEqual(['KeyW', 'ArrowUp']));
});

describe('settings', () => {
    it('stops volumes at the ends and goes round choices', () => {
        expect(L.adjust('music', 1, 1)).toBe(1);
        expect(L.adjust('music', 0.7, -1)).toBe(0.6);
        expect(L.adjust('shake', 1, 1)).toBe(0);
        expect(L.adjust('quality', 'auto', -1)).toBe('high');
    });
    it('has a real choice as every default', () => {
        for (const [k, list] of Object.entries(L.CHOICES)) expect(list.map(([v]) => v)).toContain(L.DEFAULTS[k]);
    });
});

describe('cars', () => {
    const own = Object.entries(VEHICLES).filter(([, v]) => ['hero', 'reward'].includes(v.role));
    it('has a line for each one you can win, in both languages', () => {
        for (const [id] of own) {
            expect(CAR_LINES[id], id).toBeTruthy();
            expect(es[CAR_LINES[id]], id).toBeTruthy();
        }
    });
    it('keeps bars between 1 and 10', () => {
        for (const [, spec] of own) for (const v of Object.values(bars(spec, own.map(([, s]) => s)))) expect(v >= 1 && v <= 10).toBe(true);
    });
    it('paints only the key colours', () => {
        const px = Uint8ClampedArray.from([170, 0, 170, 255, 0, 85, 85, 255, 90, 80, 70, 255]);
        repaint(px, hex('#c23a3f'), hex('#ffffff'));
        expect([...px]).toEqual([194, 58, 63, 255, 128, 128, 128, 255, 90, 80, 70, 255]);
    });
});

describe('t', () => {
    it('falls back to the English line and fills in values', () => {
        setLanguage('es');
        expect(t('Boost')).toBe('Turbo');
        expect(t('Nobody translated this')).toBe('Nobody translated this');
        expect(t('{n} of {of} blocks lit', { n: 2, of: 81 })).toBe('2 de 81 manzanas con luz');
        setLanguage('en');
        expect(t('{n} left', {})).toBe('{n} left');
    });
    it('keeps the same blanks in every translation', () => {
        const blanks = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
        for (const [en, other] of Object.entries(es)) expect(blanks(other), en).toBe(blanks(en));
    });
});
