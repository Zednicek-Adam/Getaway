// The city as the game needs it: streets, places, barriers. What it looks like is somebody else's business.
import { CELL, WORLD, DX, DY, E, W, cellIndex, centre } from '../constants.js';
import { makePlan } from './plan.js';

export function createCity(plan = makePlan()) {
    // A barrier stands on the line between the avenue and the street
    const gates = plan.gates.map((g) => ({ i: g.i, id: `gate${g.i}`, region: g.region, x: centre(g.x) + DX[g.d] * CELL / 2, y: centre(g.y) + DY[g.d] * CELL / 2, vertical: g.d === E || g.d === W, cell: cellIndex(g.x, g.y), d: g.d }));
    return { kind: 'city', plan, places: plan.places, gates, blockSize: CELL * 7, bounds: { x0: 0, y0: 0, x1: WORLD, y1: WORLD } };
}
