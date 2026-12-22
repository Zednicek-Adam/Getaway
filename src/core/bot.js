import { DIRS, DX, DY, dirOf } from './dirs';
import { nextStep, nextStepOnIce } from '../pathfinding';
import { oppositeOf } from '../turnQueue';

// A driver without a person: rivals in Hot Bag, the demo behind the title
// screen, and the test suite's playtesters. It only uses what a player has:
// it returns the same actions the keyboard would.
export function botThink(w, p, dt) {
    const out = [];
    p.think = (p.think ?? 0) - dt;
    weapons(w, p, out, dt);

    // Look ahead once per tile, just before the next junction
    const at = p.moving ? { x: p.tx, y: p.ty } : { x: p.x, y: p.y };
    const k = `${at.x},${at.y}`;
    if (p.decidedAt === k && p.think > 0) return out;
    if (p.moving && p.t < 0.35 && p.think > 0) return out;
    p.decidedAt = k;
    p.think = 0.45;
    if (p.fuel <= 0) out.push({ type: 'push' });
    if (p.air > 0) return out;

    const rail = railPlan(w, p, at);
    if (rail === 'ride') return out;
    if (rail !== null) {
        out.push({ type: 'steer', dir: rail });
        return out;
    }

    const goal = pickGoal(w, p);
    if (!goal) return p.waiting ? leaveHome(w, p, out) : out;
    if (goal.wait && p.cx === goal.x && p.cy === goal.y) {
        if (!p.halted && !p.moving) out.push({ type: 'stop' });
        if (p.moving && p.t > 0.5 && p.tx === goal.x && p.ty === goal.y && !p.halted) out.push({ type: 'stop' });
        return out;
    }
    if (goal.wait && at.x === goal.x && at.y === goal.y) {
        if (!p.halted) out.push({ type: 'stop' });
        return out;
    }
    const step = route(w, p, at, goal);
    if (!step) return p.waiting ? leaveHome(w, p, out) : out;
    const dir = dirOf(step.x - at.x, step.y - at.y);
    if (dir === p.dir && !p.waiting && !p.halted && p.queue.length === 0) return out;
    if (dir === oppositeOf(p.dir) && p.queue.length > 0) p.queue.clear();
    p.queue.clear();
    out.push({ type: 'steer', dir });
    return out;
}

function leaveHome(w, p, out) {
    const dir = DIRS.find((d) => w.map.isRoad(p.x + DX[d], p.y + DY[d]));
    if (dir !== undefined) out.push({ type: 'steer', dir });
    return out;
}

function route(w, p, at, goal) {
    const road = (x, y) => w.map.isRoad(x, y) && !w.bridgeUp(x, y) && !w.police.roadblockAt(x, y) &&
        !(w.crossingClosed(x, y) && w.train.touching(x + 0.5, y + 0.5, 1.6) >= 0);
    // Everyone who could ram it: the police once they're after you, and a
    // person in a police car always
    const threats = p.team !== 'robber' || p.nitro > 0 ? [] : [
        ...(w.chase > 0 ? w.police.units : []), ...w.players.filter((o) => o.team === 'cop')];
    const clear = (x, y) => road(x, y) && !(threats.some((u) =>
        (Math.abs(u.tx - x) + Math.abs(u.ty - y) <= 1) && Math.abs(u.tx - at.x) + Math.abs(u.ty - at.y) <= 6));
    const behind = { x: at.x - DX[p.dir], y: at.y - DY[p.dir] };
    if (w.map.ice.size > 0) {
        const icy = (x, y) => w.map.isIce(x, y);
        return nextStepOnIce(clear, icy, at.x, at.y, behind, goal.x, goal.y, { uturnPenalty: 5 }) ??
            nextStepOnIce(road, icy, at.x, at.y, behind, goal.x, goal.y, { uturnPenalty: 5 });
    }
    const opts = { uturnPenalty: 5, maxNodes: 1500 };
    return nextStep(clear, at.x, at.y, behind, goal.x, goal.y, opts) ??
        nextStep(road, at.x, at.y, behind, goal.x, goal.y, opts);
}

const near = (p, list) => list.reduce((a, b) =>
    (Math.abs(b.x - p.cx) + Math.abs(b.y - p.cy) < Math.abs(a.x - p.cx) + Math.abs(a.y - p.cy) ? b : a), list[0]);

function pickGoal(w, p) {
    const base = w.map.base.pad;
    if (p.team === 'cop') {
        const r = w.players.find((o) => o.team === 'robber' && !o.out);
        return r && !w.map.isBase(r.cx, r.cy) ? { x: r.tx, y: r.ty } : near(p, w.map.crossings);
    }
    if (w.mode === 'hotbag') {
        if (!p.hasBag) {
            const holder = w.players.find((o) => o.hasBag);
            if (holder) return { x: holder.tx, y: holder.ty };
            return w.bag ?? null;
        }
        // Run: the pickup farthest from everyone else
        const others = w.players.filter((o) => o !== p);
        const items = [...w.pickups.values()];
        const far = (c) => Math.min(...others.map((o) => Math.abs(o.px - c.x) + Math.abs(o.py - c.y)));
        if (!p.flee || (p.cx === p.flee.x && p.cy === p.flee.y) || w.rng.chance(0.08)) p.flee = items.sort((a, b) => far(b) - far(a))[w.rng.int(0, 5)];
        return p.flee ?? base;
    }

    if (p.fuel < (w.mission?.freeRails ? 45 : 22)) return near(p, w.map.fuel.map((f) => f.pad));
    const step = w.mission?.step;
    const items = [...w.pickups.values()];
    const coins = () => {
        const useful = items.filter((i) => ['coin', 'bag', 'gold', 'loose'].includes(i.type) ||
            (i.type === 'armor' && p.armor < w.armorCap(p)) || (i.type === 'bomb' && p.bombs < w.bombCap()) ||
            (i.type === 'nitro' && p.nitros < 3) || (i.type === 'rocket' && p.rockets < w.rocketCap()));
        // Stick with a target until it's gone; the nearest one as the crow
        // flies keeps changing on winding streets
        const same = useful.find((i) => i.id === p.targetId);
        if (same) return same;
        const pick = near(p, useful);
        p.targetId = pick?.id;
        return pick;
    };
    if (step) {
        const m = w.mission.markers().map((o) => ({ x: Math.floor(o.x), y: Math.floor(o.y) }));
        switch (step.type) {
            case 'bank': return p.carried + w.mission.count >= w.mission.goal || p.carried > 700 ? base : coins();
            case 'van': return w.van ? { x: w.van.tx, y: w.van.ty } : null;
            case 'deliver': return base;
            case 'crates': return near(p, m);
            case 'gold': return items.some((i) => i.type === 'gold') ? near(p, m) : coins();
            case 'masts': {
                if (p.bombs === 0) return near(p, items.filter((i) => i.type === 'bomb'));
                return near(p, w.mission.masts.filter((o) => o.up).map((o) => o.pad));
            }
            case 'board': return { ...w.map.station.pad, wait: true };
            default: return coins();
        }
    }
    // The fare's in the bank: wait on the platform
    if (w.mode === 'line' && w.wallet.bank >= w.fare() && p.carried < 600) return { ...w.map.station.pad, wait: true };
    if (p.carried > 900 || (w.stars >= 3 && p.carried > 400)) return base;
    return coins();
}

// For anything on the train: get to a crossing just behind it and follow
function railPlan(w, p, at) {
    const type = w.mission?.step?.type;
    // Nothing left to chase: off at the next crossing
    if (p.riding) return (type === 'gold' || type === 'boss') || w.crossingIndex(at.x, at.y) < 0 ? 'ride' : null;
    if (type !== 'gold' && type !== 'boss') return null;
    if (!w.hasRails(p) || w.train.dead || p.fuel < 45) return null;
    if ([...w.pickups.values()].some((i) => i.type === 'gold') && type === 'gold') return null;
    const i = w.crossingIndex(at.x, at.y);
    if (i >= 0) {
        const c = w.map.crossings[i];
        const behindTrain = w.map.rail.ahead(c.s, w.train.tail);
        if (w.crossingClosed(at.x, at.y) || behindTrain > w.map.rail.length * 0.75) return null;
        const a = w.map.rail.at(c.s).angle;
        return dirOf(Math.round(Math.cos(a)), Math.round(Math.sin(a)));
    }
    const goal = near(p, w.map.crossings.filter((c) => !w.crossingClosed(c.x, c.y)));
    if (!goal) return null;
    const step = route(w, p, at, goal);
    return step ? dirOf(step.x - at.x, step.y - at.y) : null;
}

function weapons(w, p, out, dt) {
    if (p.air > 0 || p.waiting) return;
    if (p.fuel <= 0 && w.rng.chance(dt * 6)) out.push({ type: 'push' });
    if (p.riding) {
        if (p.nitros > 0 && p.nitro <= 0 && w.rng.chance(dt * 0.6)) out.push({ type: 'nitro' });
        return;
    }
    const step = w.mission?.step;
    if (step?.type === 'masts' && p.bombs > 0) {
        const m = w.mission.masts.find((o) => o.up && o.pad.x === p.cx && o.pad.y === p.cy);
        if (m) out.push({ type: 'bomb' });
    }
    if (p.team === 'cop') {
        const r = w.players.find((o) => o.team === 'robber');
        if (p.nitros > 0 && p.distTo(r) < 6 && w.rng.chance(dt * 0.5)) out.push({ type: 'nitro' });
        return;
    }
    if (w.chase <= 0) return;
    for (const u of w.police.units) {
        const d = p.distTo(u);
        if (d > 5) continue;
        const ahead = Math.sign(Math.round(u.px - p.px)) === DX[p.dir] && Math.sign(Math.round(u.py - p.py)) === DY[p.dir];
        if (ahead && d < 2.2 && p.nitros > 0 && p.nitro <= 0) out.push({ type: 'nitro' });
        else if (ahead && p.rockets > 0 && w.rng.chance(dt * 5)) out.push({ type: 'rocket' });
        else if (!ahead && d < 2.5 && p.bombs > (step?.type === 'masts' ? 2 : 0) && w.rng.chance(dt * 3)) out.push({ type: 'bomb' });
    }
}
