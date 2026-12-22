import { describe, it, expect } from 'vitest';
import { isUnlocked, regionOpen, unlockHint } from '../src/progress';
import { defaultSave } from '../src/storage';
import { CARS, PAINTS } from '../src/core/cars';
import { STRINGS } from '../src/i18n';
import { CHAPTERS } from '../src/core/story';
import { REGIONS } from '../src/core/regions';

describe('progress', () => {
    it('starts with the first stop and the unlocked cars only', () => {
        const save = defaultSave();
        expect(REGIONS.filter((r) => regionOpen(save, r.id)).map((r) => r.id)).toEqual(['city']);
        expect(CARS.filter((c) => isUnlocked(save, c.unlock)).map((c) => c.id)).toEqual(['brick', 'cabbie']);
    });

    it('opens the next stop by finishing the one before', () => {
        const save = { ...defaultSave(), done: ['city'], secrets: ['loaf'] };
        expect(regionOpen(save, 'docks')).toBe(true);
        expect(regionOpen(save, 'desert')).toBe(false);
        expect(isUnlocked(save, 'city')).toBe(true);
        expect(isUnlocked(save, 'secret:loaf')).toBe(true);
        expect(isUnlocked(save, 'secret:visitor')).toBe(false);
    });

    it('has words for every car, paint, place, hint and line of dialogue', () => {
        const keys = [
            ...CARS.flatMap((c) => [`car.${c.id}`, `car.${c.id}.text`]), ...PAINTS.map((p) => `paint.${p.id}`),
            ...[...CARS, ...PAINTS].filter((c) => c.unlock).map((c) => unlockHint(c.unlock)),
            ...REGIONS.flatMap((r) => [`region.${r.id}`, `region.${r.id}.tip`, `secret.${r.id}`]),
            ...CHAPTERS.flatMap((c) => [...c.intro.map((_, i) => `ch.${c.id}.intro.${i}`), ...c.outro.map((_, i) => `ch.${c.id}.outro.${i}`), ...c.steps.map((s) => `step.${s.type}`)]),
        ];
        for (const key of keys) expect(STRINGS.en, key).toHaveProperty([key]);
    });
});
