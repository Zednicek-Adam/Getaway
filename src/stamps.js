// Ticket stamps: sixteen things worth doing once. Each looks at the run in
// progress ({ run, world, session }) and the save, and says whether it's done.
import { REGIONS } from './core/regions';

const lineOnly = (c, test) => c.session.mode === 'line' && test;

export const STAMPS = [
    { id: 'paid', test: (c) => c.run.banked > 0 },
    { id: 'combo', test: (c) => c.run.bestCombo >= 30 },
    { id: 'gap', test: (c) => c.run.nearMisses >= 10 },
    { id: 'late', test: (c) => c.run.trainsBeaten >= 3 },
    { id: 'crossing', test: (c) => c.run.railroaded >= 3 },
    { id: 'gold', test: (c) => c.run.gold >= 10 },
    { id: 'wanted', test: (c) => c.run.fiveStarMs >= 60000 },
    { id: 'air', test: (c) => c.run.jumps >= 5 },
    { id: 'rush', test: (c) => c.run.policeDestroyed >= 25 },
    { id: 'luggage', test: (c) => c.run.biggestDeposit >= 2500 },
    { id: 'clean', test: (c) => lineOnly(c, c.session.legs >= 2 && c.run.busts === 0) },
    { id: 'round', test: (c) => lineOnly(c, c.session.legs >= 5) },
    { id: 'today', test: (c) => !!c.session.setup.daily && c.session.legs >= 1 },
    { id: 'crew', test: (c, save) => save.done.includes('desert') && save.done.includes('snow') },
    { id: 'lost', test: (c, save) => ['loaf', 'visitor', 'docks', 'snow', 'terminus'].every((id) => save.secrets.includes(id)) },
    { id: 'last', test: (c, save) => save.done.includes(REGIONS[REGIONS.length - 1].id) },
];

// The stamps this moment earns that the save doesn't have yet
export function newStamps(session, save) {
    const c = { session, run: session.run, world: session.world };
    return STAMPS.filter((s) => !save.stamps.includes(s.id) && s.test(c, save)).map((s) => s.id);
}
