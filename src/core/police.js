import { CONFIG } from './config';
import { Mover, roamPick } from './mover';
import { DIRS, DX, DY, dirOf } from './dirs';
import { nextStep, nextStepOnIce } from '../pathfinding';
import { isOpposite } from '../turnQueue';

// The police: how many, how fast, where they're going. The fleet is
// reconciled to the star table every tick.
export class Police {
    constructor(world) {
        this.world = world;
        this.units = [];
        this.respawns = [];
        this.lastKnown = null;
        this.roadblocks = [];
        this.blockTimer = 0;
        this.heli = null;
        this.heliDown = 0;
        this.nextRoadblockId = 1;
    }

    row() {
        return CONFIG.POLICE.BY_STARS[this.world.stars];
    }

    update(dt) {
        const w = this.world;
        const row = this.row();
        if (!w.rules.noPolice) this.reconcile(row, dt);

        const speed = row.speed * (1 + CONFIG.POLICE.SPEED_PER_STOP * w.stop);
        for (const u of this.units) {
            u.stun = Math.max(0, u.stun - dt);
            u.siren = w.chase > 0 && w.stars > 0;
            if (u.stun > 0 && !u.moving) continue;
            u.drive(dt, u.kind === 'swat' ? CONFIG.POLICE.SWAT.SPEED : speed * u.pace, () => this.decide(u, row));
        }

        if (this.spotted()) {
            const p = this.quarry({ px: this.lastKnown?.x ?? 0, py: this.lastKnown?.y ?? 0 });
            if (p) this.lastKnown = { x: p.cx, y: p.cy };
        }
        this.updateRoadblocks(dt, row);
        this.updateHeli(dt, row);
    }

    reconcile(row, dt) {
        for (const r of this.respawns) r.in -= dt;
        this.respawns = this.respawns.filter((r) => r.in > 0);
        for (const kind of ['police', 'swat']) {
            const want = row[kind] ?? 0;
            const have = this.units.filter((u) => u.kind === kind);
            const waiting = this.respawns.filter((r) => r.kind === kind).length;
            for (let i = have.length + waiting; i < want; i++) this.spawn(kind);
            // Leavers slip away out of sight, farthest first
            const extra = have.length - want;
            if (extra > 0) {
                have.sort((a, b) => this.world.nearestRobberDist(b) - this.world.nearestRobberDist(a))
                    .slice(0, extra)
                    .filter((u) => this.world.nearestRobberDist(u) > CONFIG.HEAT.SPOT_RADIUS + 3)
                    .forEach((u) => this.remove(u));
            }
        }
    }

    spawn(kind) {
        const spot = this.world.spotAway(CONFIG.POLICE.SPAWN_DIST);
        const u = new Mover(kind, spot.x, spot.y, 0);
        u.hp = kind === 'swat' ? CONFIG.POLICE.SWAT.HP : 1;
        u.pace = this.world.rng.range(0.96, 1.04);
        u.nerve = this.world.rng.chance(CONFIG.POLICE.CROSSING_NERVE);
        u.grazed = 0;
        u.faceOpenRoad((d) => this.canMove(u, d));
        this.units.push(u);
        return u;
    }

    remove(u) {
        const i = this.units.indexOf(u);
        if (i >= 0) this.units.splice(i, 1);
    }

    // Hit a unit. Returns true if that finished it.
    damage(u, amount, cause) {
        u.hp -= amount;
        if (u.hp > 0) {
            u.stun = CONFIG.POLICE.STUN;
            this.world.emit('clang', { x: u.px, y: u.py });
            return false;
        }
        this.remove(u);
        this.respawns.push({ kind: u.kind, in: CONFIG.POLICE.RESPAWN });
        this.world.emit('wreck', { kind: u.kind, x: u.px, y: u.py, dir: u.dir, cause });
        return true;
    }

    canMove(u, dir) {
        const w = this.world;
        const x = u.x + DX[dir], y = u.y + DY[dir];
        if (!w.map.isRoad(x, y) || w.map.isBase(x, y)) return false;
        if (this.roadblockAt(x, y) || w.bridgeUp(x, y)) return false;
        // With Dutch's job on they all take the bait, or it would be down to luck
        const nerve = u.nerve || w.jobs?.now?.id === 'lure';
        if (w.crossingClosed(x, y) && (w.train.stopped > 0 || !(nerve && w.chase > 0))) return false;
        // Don't stack up nose to tail on one tile
        return !this.units.some((o) => o !== u && o.dir === dir && o.tx === x && o.ty === y && o.moving);
    }

    decide(u, row) {
        const w = this.world;
        const open = DIRS.filter((d) => this.canMove(u, d));
        if (open.length === 0) return null;
        // Ice takes the wheel off them too
        if (w.map.isIce(u.x, u.y) && open.includes(u.dir)) return u.dir;

        if (w.chase > 0 && row.ai !== 'roam') {
            const goal = this.goalFor(u, row.ai);
            if (goal) {
                const road = (x, y) => w.map.isRoad(x, y) && !w.map.isBase(x, y) && !this.roadblockAt(x, y) && !w.bridgeUp(x, y);
                const uturnPenalty = CONFIG.POLICE.UTURN_PENALTY;
                const next = w.map.ice.size > 0
                    ? nextStepOnIce(road, (x, y) => w.map.isIce(x, y), u.x, u.y, u.behind(), goal.x, goal.y, { uturnPenalty })
                    : nextStep(road, u.x, u.y, u.behind(), goal.x, goal.y, { uturnPenalty, maxNodes: 900 });
                if (next) {
                    const dir = dirOf(next.x - u.x, next.y - u.y);
                    if (open.includes(dir)) return dir;
                    if (w.crossingClosed(next.x, next.y)) return null; // wait at the barrier
                }
            }
        }
        return roamPick(w.rng, u, (d) => open.includes(d));
    }

    // The robber a unit is after: whoever's nearest and not safe at home
    quarry(u) {
        let best = null;
        let bestDist = Infinity;
        for (const p of this.world.targets()) {
            const d = Math.hypot(p.px - u.px, p.py - u.py);
            if (d < bestDist) { best = p; bestDist = d; }
        }
        return best;
    }

    goalFor(u, ai) {
        const p = this.quarry(u);
        if (!p) return null;
        // Out on the rails nobody can follow: make for the nearest crossing
        if (p.riding) {
            const c = this.world.map.crossings.reduce((a, b) =>
                (Math.hypot(b.x - p.cx, b.y - p.cy) < Math.hypot(a.x - p.cx, a.y - p.cy) ? b : a));
            return c;
        }
        const dist = Math.abs(p.cx - u.x) + Math.abs(p.cy - u.y);
        if (ai === 'direct') return { x: p.cx, y: p.cy };
        if (ai === 'intercept') {
            if (dist <= CONFIG.POLICE.LOOKAHEAD + 1) return { x: p.cx, y: p.cy };
            let { cx: x, cy: y } = p;
            for (let i = 0; i < CONFIG.POLICE.LOOKAHEAD && this.world.map.isRoad(x + DX[p.dir], y + DY[p.dir]); i++) {
                x += DX[p.dir];
                y += DY[p.dir];
            }
            return { x, y };
        }
        if (dist <= CONFIG.POLICE.AWARE_RADIUS) return { x: p.cx, y: p.cy };
        const seen = this.lastKnown;
        if (!seen) return null;
        if (seen.x === u.x && seen.y === u.y) u.searched = `${seen.x},${seen.y}`;
        return u.searched === `${seen.x},${seen.y}` ? null : seen;
    }

    spotRadius(p) {
        let r = CONFIG.HEAT.SPOT_RADIUS;
        if (this.world.storm > 0) r = CONFIG.STORM.SPOT;
        if (p.spec.trait === 'quiet') r *= 0.6;
        return r;
    }

    spotted() {
        const w = this.world;
        if (w.chase <= 0) return false;
        return w.targets().some((p) => this.heliOver(p) ||
            this.units.some((u) => Math.abs(u.px - p.px) + Math.abs(u.py - p.py) <= this.spotRadius(p)));
    }

    // --- roadblocks --------------------------------------------------------

    roadblockAt(x, y) {
        return this.roadblocks.find((r) => r.x === x && r.y === y) ?? null;
    }

    updateRoadblocks(dt, row) {
        for (const r of [...this.roadblocks]) {
            if (r.life === undefined) continue;
            r.life -= dt;
            if (r.life <= 0) this.clearRoadblock(r);
        }
        if (row.roadblocks && this.world.chase > 0) {
            this.blockTimer += dt;
            if (this.blockTimer >= CONFIG.ROADBLOCK.EVERY) {
                this.blockTimer = 0;
                if (this.roadblocks.length < CONFIG.ROADBLOCK.MAX) this.placeRoadblock();
            }
        } else if (this.roadblocks.some((r) => r.life === undefined)) {
            this.roadblocks = this.roadblocks.filter((r) => r.life !== undefined);
            this.blockTimer = 0;
        }
    }

    placeRoadblock() {
        const w = this.world;
        const p = w.rng.pick(w.targets());
        if (!p || p.riding) return;
        let { tx: x, ty: y } = p;
        let steps = 0;
        while (steps < CONFIG.ROADBLOCK.MAX_AHEAD && w.map.isRoad(x + DX[p.dir], y + DY[p.dir])) {
            x += DX[p.dir];
            y += DY[p.dir];
            steps++;
        }
        if (steps >= CONFIG.ROADBLOCK.MIN_AHEAD) this.addRoadblock(x, y, p.dir);
    }

    addRoadblock(x, y, dir, life) {
        const w = this.world;
        if (w.map.isPad(x, y) || w.map.isRail(x, y) || this.roadblockAt(x, y) || w.pickups.has(`${x},${y}`)) return false;
        if (w.players.some((p) => (p.x === x && p.y === y) || (p.tx === x && p.ty === y))) return false;
        this.roadblocks.push({ id: this.nextRoadblockId++, x, y, vertical: DY[dir] !== 0, life });
        w.emit('roadblock', { x: x + 0.5, y: y + 0.5 });
        return true;
    }

    clearRoadblock(r) {
        this.roadblocks = this.roadblocks.filter((o) => o !== r);
    }

    // --- helicopter ----------------------------------------------------------

    updateHeli(dt, row) {
        const w = this.world;
        this.heliDown = Math.max(0, this.heliDown - dt);
        const p = this.heli ? this.quarry({ px: this.heli.x, py: this.heli.y }) : w.targets()[0];
        if (!row.heli || w.chase <= 0 || !p) {
            // Peel off rather than blink out
            if (this.heli) {
                this.heli.y -= dt * 7;
                if (this.heli.y < -8) this.heli = null;
            }
            return;
        }
        if (this.heliDown > 0) return;
        if (!this.heli) {
            this.heli = { x: p.px, y: p.py - 12 };
            w.emit('heli', {});
        }
        const dx = p.px - this.heli.x, dy = p.py - this.heli.y;
        const d = Math.hypot(dx, dy);
        const step = Math.min(d, CONFIG.HELI.SPEED * dt * (d > 7 ? 2 : 1));
        if (d > 0.01) {
            this.heli.x += (dx / d) * step;
            this.heli.y += (dy / d) * step;
        }
    }

    heliOver(p) {
        return !!this.heli && Math.hypot(this.heli.x - p.px, this.heli.y - p.py) <= CONFIG.HELI.RADIUS;
    }

    downHeli() {
        this.world.emit('heliDown', { x: this.heli.x, y: this.heli.y });
        this.heli = null;
        this.heliDown = CONFIG.HELI.REBUILD;
    }

    standDown() {
        this.units = [];
        this.respawns = [];
        this.roadblocks = [];
        this.lastKnown = null;
        this.heli = null;
    }

    // Two chasers that meet right behind (or either side of) a robber who has
    // just slipped between them take each other out
    outplayed() {
        const hot = this.units.filter((u) => u.siren && u.stun <= 0 && u.kind === 'police');
        for (let i = 0; i < hot.length; i++) {
            for (let j = i + 1; j < hot.length; j++) {
                const a = hot[i], b = hot[j];
                if (a.dir === b.dir || a.distTo(b) > 0.45) continue;
                if (!isOpposite(a.dir, b.dir) && this.world.stars < 3) continue;
                const p = this.quarry(a);
                if (p && a.distTo(p) < 2.6 && a.distTo(p) > 0.7) return { a, b, p };
            }
        }
        return null;
    }
}
