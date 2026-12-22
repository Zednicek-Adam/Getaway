import { DAILY_MS, dailyDispatch, recordDaily } from './daily';
import { GameState } from './GameState';
import { newWallet } from './garage';
import { CARS, DUEL_MS, REGIONS, clearRegion, isStory, settingsFor } from './campaign';
import { recordBests, recordTopRun, renameTopRun, summarizeRun } from './bests';
import { getBrowserStorage, loadSave, writeSave } from './storage';
import { t } from './i18n';

// A run owns the wallet(s), individual cars and result. Phaser scenes can come
// and go between chapters without recording a quit or resetting the garage.
export class Run {
    constructor(options = {}, storage = getBrowserStorage()) {
        this.storage = storage;
        this.save = loadSave(storage);
        this.progress = this.save.progress;
        this.daily = options.mode === 'daily';
        this.options = this.daily ? dailyDispatch() : settingsFor(this.progress, options);
        this.mode = this.options.mode;
        this.index = this.options.region;
        this.story = isStory(this.mode);
        this.versus = this.mode === 'rivals';
        this.team = this.mode === 'crew';
        this.timed = this.daily || this.versus;
        this.timer = this.daily ? DAILY_MS : DUEL_MS;
        this.recorded = false;
        this.rank = null;
        const crew = this.team ? { lives: 5 } : undefined;
        const wallet = this.wallet();
        this.states = this.options.cars.map((n, i) =>
            new GameState({ car: CARS[n], crew, wallet: i && this.versus ? this.wallet() : wallet }));
        this.prepareStage();
    }

    wallet() {
        // Timed events supply one ticket to everyone, even on a fresh save.
        return { ...newWallet(), unlocks: this.timed ? { railPass: true } : { ...this.save.unlocks } };
    }
    get region() { return REGIONS[this.index]; }
    get final() { return this.index === REGIONS.length - 1; }
    get score() { return this.states.reduce((total, s) => total + s.run.banked, 0); }
    get remaining() { return Math.max(0, Math.ceil(this.timer / 1000)); }

    // Faster cars trade protection for speed. Fresh rivals can get back
    // into the chase even after a bust far from their last pickup.
    resupply(state) {
        const floor = Math.floor((state.car.plates - 1) / 2);
        state.armor = Math.max(state.armor, floor + (this.versus ? 1 : 0));
        if (this.versus) {
            state.nitros = Math.max(1, state.nitros);
            state.bombs = Math.max(1, state.bombs);
        }
    }

    prepareStage() {
        for (const state of this.states) {
            state.stars = state.heat = state.chaseCountdown = state.starDecayTimer = 0;
            state.invulnRemaining = state.nitroRemaining = state.run.chaseMs = 0;
            state.onRails = false;
            state.heistTimer = state.pushMeter = 0;
            state.fuel = state.maxFuel;
            this.resupply(state);
            // Put a few tools in reach from the first drive. Armor is still earned.
            state.bombs = Math.max(state.bombs, 1 + (state.car.bombs ?? 0));
            state.rockets = Math.max(state.rockets, 1);
            state.nitros = Math.max(state.nitros, 1);
            if (state.car.ticket || this.index >= 4 || state.wallet.unlocks.railPass) state.pickupRailPass();
        }
    }

    clear(job) {
        const result = clearRegion(this.progress, this.index, job.elapsed, job.busts);
        // Any spoils still in the second car cross the county line safely.
        for (const s of this.states) if (s.carried > 0) s.deposit();
        this.persist();
        return result;
    }

    advance() {
        if (this.final || this.recorded) return false;
        this.index++;
        this.states[0].addLife();
        this.prepareStage();
        return true;
    }

    persist() { writeSave(this.storage, this.save); }

    unlock(wallet) {
        if (this.timed) return;
        this.save.unlocks = { ...wallet.unlocks };
        this.persist();
    }

    collectRecord() {
        const bit = 1 << this.index;
        if (this.timed || this.progress.records & bit) return null;
        this.progress.records |= bit;
        this.progress.paint |= bit;
        this.persist();
        return CARS[this.index];
    }

    discover(secret) {
        if (this.progress.secrets.includes(secret)) return false;
        this.progress.secrets.push(secret);
        this.persist();
        return true;
    }

    // One score per ruleset. Split-screen never takes over the solo leaderboard.
    finish() {
        if (this.recorded) return null;
        this.recorded = true;
        if (this.daily) {
            const result = recordDaily(this.save.daily, this.options.day, this.score);
            this.persist();
            return result;
        }
        if (this.versus) {
            const [a, b] = this.states.map(s => s.run.banked);
            return { winner: a === b ? 0 : a > b ? 1 : 2, scores: [a, b] };
        }
        if (this.team) {
            const best = this.score > this.progress.crewBest;
            this.progress.crewBest = Math.max(this.progress.crewBest, this.score);
            this.persist();
            return { score: this.score, best };
        }
        this.save.runsPlayed++;
        const name = t('runs.defaultName', { n: this.save.runsPlayed });
        const summary = summarizeRun(this.states[0].run);
        const { bests, newBests } = recordBests(this.save.bests, summary);
        const { topRuns, rank } = recordTopRun(this.save.topRuns, { ...summary, name });
        this.save.bests = bests;
        this.save.topRuns = topRuns;
        this.rank = rank;
        this.persist();
        return { summary, bests, newBests, rank, name };
    }

    name(name) {
        if (!this.rank || name == null) return;
        this.save.topRuns = renameTopRun(this.save.topRuns, this.rank, name);
        this.persist();
    }
}
