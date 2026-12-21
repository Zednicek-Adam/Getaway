import { Car } from './Car';
import { DIRECTIONS } from '../constants';
import { CONFIG } from '../config';
import { nextStep } from '../pathfinding';

export class PoliceCar extends Car {
    constructor(scene, gridX, gridY, mapManager, target, manager = null, options = {}) {
        super(scene, gridX, gridY, mapManager, { textureKey: 'policeCar', ...options });
        this.target = target;   // The Player Car
        this.manager = manager; // PoliceManager (null-safe: standalone = permanent roam)

        // Baseline speed; PoliceManager re-applies the per-star duration each frame
        this.moveConfig.duration = CONFIG.POLICE.BY_STARS[0].duration;

        // Light bar: car_police.png / van_swat.png have three 4-frame rows —
        // lights off, red phase, blue phase. While chasing the bar alternates
        // red/blue and a matching additive glow washes over the road.
        this.sirenOn = false;
        this.sirenPhase = 0; // 0 off, 1 red, 2 blue
        this.sirenBlinkTimer = 0;
        this.sirenBlinkInterval = 150; // ms
        this.glow = scene.add.image(this.visual.x, this.visual.y, 'glow')
            .setBlendMode('ADD')
            .setDepth(0.9)
            .setScale(2.6)
            .setAlpha(0.5)
            .setVisible(false);

        // Combat state (ramDamage/unitType consumed by later WPs)
        this.stunRemaining = 0;
        this.ramDamage = 1;
        this.unitType = 'police';
        this.hp = 1; // regular police die to any single hit

        // 'near' AI: last-known tile this unit already reached and found
        // empty — it roams instead of circling back until the sighting moves
        this.searchedLastKnown = null;
    }

    update(time, delta) {
        this.updateSiren(delta);
        this.stunRemaining = Math.max(0, this.stunRemaining - delta);

        super.update(time, delta);

        // Keep siren updating even if not moving
        this.applyDirectionFrame();
        this.updateGlow();
    }

    updateGlow() {
        this.glow.setVisible(this.sirenOn);
        if (!this.sirenOn) return;
        this.glow.setPosition(this.visual.x, this.visual.y);
        this.glow.setTint(this.sirenPhase === 1 ? 0xff2a3a : 0x2a6aff);
    }

    destroy() {
        this.glow.destroy();
        super.destroy();
    }

    isChaseActive() {
        return !!this.manager && this.manager.state.isChasing();
    }

    updateSiren(delta) {
        if (this.isChaseActive()) {
            this.sirenBlinkTimer += delta;
            if (this.sirenBlinkTimer >= this.sirenBlinkInterval || !this.sirenOn) {
                this.sirenBlinkTimer = 0;
                this.sirenOn = true;
                this.sirenPhase = this.sirenPhase === 1 ? 2 : 1;
            }
        } else {
            this.sirenOn = false;
            this.sirenPhase = 0;
            this.sirenBlinkTimer = 0;
        }
    }

    getFrameForDirection(direction) {
        const baseFrame = super.getFrameForDirection(direction);
        if (baseFrame === undefined) return undefined;

        // Row 0: lights off (0-3), row 1: red phase (4-7), row 2: blue phase (8-11)
        return baseFrame + (this.sirenPhase || 0) * 4; // undefined during super()
    }

    // Override tryMove to evaluate routing at every tile/intersection
    tryMove() {
        // Stunned after a ram — hold position. Car.update only calls tryMove
        // when !isMoving, so a mid-move stun lets the current lerp finish.
        if (this.stunRemaining > 0) return;
        if (this.decideNextMove() === 'hold') return;
        super.tryMove();
    }

    // Freeze this unit for ms with a brief alpha flash cue
    stun(ms) {
        this.stunRemaining = ms;
        this.scene.tweens.add({
            targets: this.visual,
            alpha: 0.4,
            duration: 100,
            yoyo: true,
            repeat: 2,
            onComplete: () => this.visual.setAlpha(1),
        });
    }

    decideNextMove() {
        const validMoves = this.getValidMoves();
        if (validMoves.length === 0) return; // Stuck?

        const mode = this.isChaseActive()
            ? CONFIG.POLICE.BY_STARS[this.manager.state.stars].ai
            : 'roam';

        let bestMove = null;
        if (mode !== 'roam') {
            const goal = this.pickChaseGoal(mode);
            // Parked beside the crossing the rail-riding player must use: wait
            if (goal && goal.x === this.gridX && goal.y === this.gridY && this.manager.state.onRails) {
                return 'hold';
            }
            if (goal) {
                bestMove = this.stepTowards(goal.x, goal.y);
            }
        }

        // No goal or no path — fall back to roaming
        if (bestMove === null) {
            bestMove = this.pickRoamMove(validMoves);
        }

        if (bestMove !== null) {
            this.setBufferedInput(bestMove);
        }
    }

    // Chase target tile for the current AI mode; null means roam instead
    pickChaseGoal(mode) {
        const player = this.target;

        // The player is on the track where no cop can follow: wait for them
        // beside a crossing instead
        const rail = this.scene.railManager;
        if (rail && this.manager && this.manager.state.onRails) {
            return rail.policeGoal(this, player, mode);
        }

        if (mode === 'direct') {
            return { x: player.gridX, y: player.gridY };
        }

        const dist = Math.abs(player.gridX - this.gridX) + Math.abs(player.gridY - this.gridY);

        if (mode === 'intercept') {
            // Close in on the player once inside the lookahead: aiming ahead of
            // a slow or halted player from right next to them only circles
            if (dist <= CONFIG.POLICE.INTERCEPT_LOOKAHEAD + 1) {
                return { x: player.gridX, y: player.gridY };
            }
            return this.projectInterceptTile();
        }

        if (mode === 'near') {
            if (dist <= CONFIG.POLICE.AWARE_RADIUS) {
                return { x: player.gridX, y: player.gridY };
            }
            const lastKnown = this.manager?.lastKnown;
            if (!lastKnown) return null;
            if (lastKnown.x === this.gridX && lastKnown.y === this.gridY) {
                this.searchedLastKnown = { x: lastKnown.x, y: lastKnown.y };
            }
            const searched = this.searchedLastKnown;
            if (searched && searched.x === lastKnown.x && searched.y === lastKnown.y) {
                return null; // Already checked there — roam until a new sighting
            }
            return lastKnown;
        }

        return null;
    }

    // Player position projected forward along their facing, walking tile by
    // tile and stopping at the last road tile (falls back to the player tile)
    projectInterceptTile() {
        const player = this.target;

        let dx = 0;
        let dy = 0;
        switch (player.direction) {
            case DIRECTIONS.UP: dy = -1; break;
            case DIRECTIONS.DOWN: dy = 1; break;
            case DIRECTIONS.LEFT: dx = -1; break;
            case DIRECTIONS.RIGHT: dx = 1; break;
        }

        let x = player.gridX;
        let y = player.gridY;
        for (let i = 0; i < CONFIG.POLICE.INTERCEPT_LOOKAHEAD; i++) {
            if (!this.mapManager.isRoad(x + dx, y + dy)) break;
            x += dx;
            y += dy;
        }
        return { x, y };
    }

    // First step of the A* route towards (goalX, goalY), reluctant to U-turn
    // (see nextStep); null when unreachable
    stepTowards(goalX, goalY) {
        const next = nextStep(
            (x, y) => this.mapManager.isRoad(x, y) && !this.mapManager.isBlocked(x, y),
            this.gridX, this.gridY,
            this.tileBehind(),
            goalX, goalY,
            { uturnPenalty: CONFIG.POLICE.UTURN_PENALTY }
        );
        if (!next) return null;

        if (next.x > this.gridX) return DIRECTIONS.RIGHT;
        if (next.x < this.gridX) return DIRECTIONS.LEFT;
        if (next.y > this.gridY) return DIRECTIONS.DOWN;
        if (next.y < this.gridY) return DIRECTIONS.UP;
        return null;
    }

    // Tile the car just came from, opposite its facing
    tileBehind() {
        switch (this.direction) {
            case DIRECTIONS.UP: return { x: this.gridX, y: this.gridY + 1 };
            case DIRECTIONS.DOWN: return { x: this.gridX, y: this.gridY - 1 };
            case DIRECTIONS.LEFT: return { x: this.gridX + 1, y: this.gridY };
            case DIRECTIONS.RIGHT: return { x: this.gridX - 1, y: this.gridY };
            default: return null;
        }
    }

    // pickRoamMove / getValidMoves are inherited from Car
}
