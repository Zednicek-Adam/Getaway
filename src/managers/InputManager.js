import { DIRECTIONS } from '../constants';
import { bindPad } from '../gamepad';

// Capture edges in event order, even a press and release between two frames.
// The driver on the left always gets WASD. Solo can use either set of arrows.
const WASD = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const P1 = { ...WASD, Space: 'bomb', KeyE: 'rocket', KeyF: 'stop', KeyQ: 'push', KeyR: 'nitro', KeyH: 'horn', KeyG: 'garage', KeyT: 'gps', KeyC: 'pump' };
const P2 = { ...ARROWS, KeyJ: 'bomb', KeyL: 'rocket', KeyK: 'stop', KeyU: 'push', KeyI: 'nitro', KeyO: 'horn', KeyP: 'garage', KeyY: 'gps', KeyM: 'pump' };
const TURNS = { up: DIRECTIONS.UP, down: DIRECTIONS.DOWN, left: DIRECTIONS.LEFT, right: DIRECTIONS.RIGHT };

export class InputManager {
    constructor(scene, index, split, garage, pause) {
        this.scene = scene;
        this.index = index;
        this.split = split;
        this.queue = [];
        this.swipes = new Map();
        const push = value => () => this.queue.push(value);
        this.actions = { garage, pause };
        for (const key of ['bomb', 'rocket', 'nitro', 'stop', 'push', 'pump', 'horn', 'gps']) {
            this.actions[key] = push(key);
        }
        for (const [key, dir] of Object.entries(TURNS)) this.actions[key] = push(dir);

        const keys = split ? (index ? P2 : P1) : { ...P1, ...ARROWS };
        scene.input.keyboard.on('keydown', event => {
            if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || scene.gameOver) return;
            const key = keys[event.code];
            if (key) this.actions[key]();
        });
        const { up, down, left, right, stop, rocket, bomb, nitro, push: shove, horn } = this.actions;
        bindPad(scene, {
            up, down, left, right, a: stop, x: rocket, rt: rocket, b: bomb, lt: bomb,
            rb: nitro, lb: shove, y: garage, start: pause, select: horn, l3: this.actions.gps, r3: this.actions.pump,
        }, split ? index : null);
        scene.input.on('pointerdown', this.onPointerDown, this);
        scene.input.on('pointerup', this.onPointerUp, this);
        scene.input.on('pointerupoutside', pointer => this.swipes.delete(pointer.id));
        const reset = () => { this.queue.length = 0; this.swipes.clear(); };
        scene.events.on('pause', reset);
        scene.events.once('shutdown', () => scene.events.off('pause', reset));
    }

    onPointerDown(pointer, over) {
        if (over.length || this.scene.gameOver) return;
        if (this.split) {
            const { width, height } = this.scene.scale;
            const second = width >= height ? pointer.x >= width / 2 : pointer.y >= height / 2;
            if (Number(second) !== this.index) return;
        }
        this.swipes.set(pointer.id, { x: pointer.x, y: pointer.y });
    }

    onPointerUp(pointer) {
        const start = this.swipes.get(pointer.id);
        if (!start) return;
        this.swipes.delete(pointer.id);
        const dx = pointer.x - start.x, dy = pointer.y - start.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
        this.queue.push(Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT)
            : (dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP));
    }

    drainInputs() {
        const queue = this.queue;
        this.queue = [];
        return queue;
    }
}
