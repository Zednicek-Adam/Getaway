import { rearVector } from '../fx';

// Small fixed pools are drawn above the world and below every instrument.
// Distances are in HUD pixels so weather stays light on wide screens.
const particles = {
    rain: { count: 122, vx: -172, vy: 676, color: 0x96d5ff },
    foam: { count: 42, vx: -116, vy: 18, color: 0xb9fbff },
    dust: { count: 66, vx: 242, vy: -25, color: 0xffca71 },
    motes: { count: 42, vx: -12, vy: -18, color: 0xdbff70 },
    snow: { count: 118, vx: -48, vy: 78, color: 0xffffff },
    sun: { count: 29, vx: 52, vy: -28, color: 0xffda7c },
};

const mod = (x, n) => ((x % n) + n) % n;

export class Atmosphere {
    constructor(scene) {
        this.scene = scene;
        this.weather = scene.run.region.weather;
        this.layer = scene.hudSpace.layer(80);
        this.graphics = scene.add.graphics();
        this.edges = scene.views.map(() => scene.add.image(0, 0, 'vignette').setOrigin(0));
        this.layer.add([...this.edges, this.graphics]);
        this.lights = scene.drivers.map(d => {
            const cone = scene.add.image(0, 0, 'headlights').setOrigin(0.5, 1)
                .setAlpha(this.weather === 'sun' || this.weather === 'dust' ? 0.26 : 0.68)
                .setDepth(0.24).setBlendMode('ADD');
            const tail = scene.add.image(0, 0, 'glow').setTint(0xff183c).setDepth(0.86).setBlendMode('ADD');
            const under = scene.add.image(0, 0, 'glow').setTint(d.state.car.color).setDepth(0.84).setBlendMode('ADD');
            return { cone, tail, under };
        });
        this.lastFrame = -1;
        this.relayout();
    }

    relayout() {
        const { views, hudSpace: { uiScale: scale } } = this.scene;
        views.forEach((v, i) => this.edges[i].setPosition(v.x / scale, v.y / scale)
            .setDisplaySize(v.width / scale, v.height / scale));
    }

    update() {
        const { drivers, elapsed, reduced, hudSpace } = this.scene;
        drivers.forEach(({ car, state }, i) => {
            const { cone, tail, under } = this.lights[i];
            const { x, y, cameraFilter } = car.visual;
            const rear = rearVector(car.direction);
            // Diagonal rail headings come from the actual train spline.
            const frame = Number(car.visual.frame.name);
            let angle = Math.atan2(-rear.x, rear.y);
            if (state.onRails && frame >= 4) angle = (frame - 4.0) * Math.PI / 2 + Math.PI / 4;
            const dx = Math.sin(angle), dy = -Math.cos(angle);
            cone.setPosition(x + dx * 22, y + dy * 22).setRotation(angle)
                .setScale(state.isNitroActive() ? 1.24 : 1);
            tail.setPosition(x - dx * 26, y - dy * 26).setAlpha(car.isMoving ? 0.37 : 0.73);
            under.setPosition(x, y).setScale(1.45).setAlpha(car.isMoving ? 0.32 : 0.22);
            cone.cameraFilter = tail.cameraFilter = under.cameraFilter = cameraFilter;
        });
        if (reduced || Math.floor(elapsed / 33) === this.lastFrame) return;
        this.lastFrame = Math.floor(elapsed / 33);
        const g = this.graphics.clear();
        const t = elapsed * 0.001;
        const { width, height } = hudSpace;
        const { count, vx, vy, color } = particles[this.weather];
        for (let i = 0; i < count; i++) {
            const phase = i * 0.33817 % 1;
            const drift = t * (0.56 + phase);
            const swirl = this.weather === 'rain' ? 0 : Math.sin(i + drift * 1.8) * 24;
            const x = Math.round(mod(i * 833.623 + drift * vx + swirl, width));
            const y = Math.round(mod(i * 135.71 + i * i * 0.836 + drift * vy, height));
            const a = 0.14 + phase * 0.38;
            if (this.weather === 'rain') {
                const len = 5 + Math.round(phase * 9);
                g.lineStyle(1.5, color, a * 0.74).lineBetween(x, y, x + 3, y - len);
            } else if (this.weather === 'dust' || this.weather === 'foam') {
                g.fillStyle(color, a * 0.75).fillRect(x, y, i % 2 ? 8 : 3, 2);
            } else {
                const size = i % 3 + 2;
                const snow = this.weather === 'snow';
                const opacity = snow ? a + 0.16 : (Math.sin(t * 3 + i) + 1) * 0.45;
                g.fillStyle(color, opacity).fillRect(x, y, size, size);
                if (!snow && phase > 0.5) g.fillStyle(color, opacity / 4).fillRect(x - 2, y - 2, size + 4, size + 4);
            }
        }
    }
}
