import * as THREE from 'three';
import { Builder } from './builder';
import { KERB } from './ground';
import { TILE } from '../core/mapgen';

// Bystanders on the pavement. They're only for show: the game underneath
// doesn't know about them, nobody can be hit, and everybody gets out of the way.
// What lives there depends on the stop.

const person = (coat, extra) => (b) => {
    for (const z of [-0.028, 0.028]) b.box(0, 0, z, 0.045, 0.09, 0.04, '#23243a');
    b.box(0, 0.09, 0, 0.075, 0.12, 0.125, coat, { taper: 0.12 });
    b.box(0, 0.21, 0, 0.075, 0.075, 0.075, '#e8b48c');
    extra(b);
};
const hat = (c) => (b) => { b.box(0, 0.28, 0, 0.13, 0.014, 0.13, c); b.box(0, 0.29, 0, 0.08, 0.05, 0.08, c); };
const hair = (c) => (b) => b.box(-0.008, 0.265, 0, 0.085, 0.035, 0.085, c);
const umbrella = (c) => (b) => { b.box(0.03, 0.18, 0.05, 0.012, 0.2, 0.012, '#c8ccd8'); b.cyl(0.03, 0.37, 0.05, 0.17, 0.02, 0.07, c, { n: 8 }); };

function gull(b) {
    b.box(0, 0.05, 0, 0.15, 0.06, 0.07, '#f4f4f0', { taper: 0.25 });
    b.box(0.07, 0.09, 0, 0.055, 0.055, 0.05, '#ffffff');
    b.box(0.112, 0.1, 0, 0.035, 0.018, 0.02, '#f0a030');
    for (const z of [-0.055, 0.055]) b.box(-0.02, 0.085, z, 0.12, 0.02, 0.05, '#8d97a8');
    for (const z of [-0.02, 0.02]) b.box(0, 0, z, 0.012, 0.05, 0.012, '#f0a030');
}

function chicken(b) {
    b.box(0, 0.05, 0, 0.13, 0.085, 0.09, '#f7efe0', { taper: 0.15 });
    b.box(-0.07, 0.1, 0, 0.04, 0.07, 0.05, '#e6d6ba');
    b.box(0.06, 0.12, 0, 0.055, 0.075, 0.055, '#ffffff');
    b.box(0.06, 0.195, 0, 0.045, 0.028, 0.016, '#e2373f');
    b.box(0.097, 0.145, 0, 0.026, 0.018, 0.022, '#f0a030');
    for (const z of [-0.025, 0.025]) b.box(0, 0, z, 0.014, 0.05, 0.014, '#f0a030');
}

function penguin(b) {
    b.box(0, 0.02, 0, 0.1, 0.17, 0.12, '#1c2030', { taper: 0.2 });
    b.box(0.045, 0.03, 0, 0.022, 0.13, 0.08, '#f4f6fa');
    b.box(0.005, 0.19, 0, 0.08, 0.06, 0.08, '#1c2030');
    b.box(0.055, 0.205, 0, 0.04, 0.018, 0.028, '#f0a030');
    for (const z of [-0.07, 0.07]) b.box(0, 0.07, z, 0.045, 0.09, 0.016, '#2b3045');
    for (const z of [-0.03, 0.03]) b.box(0.025, 0, z, 0.06, 0.02, 0.04, '#f0a030');
}

// how: what it does when a car comes past
const KINDS = {
    city: { n: 210, how: 'leap', build: [person('#b8443f', umbrella('#e2373f')), person('#3a5f8f', hair('#3a2418')), person('#d8a03c', umbrella('#3f9fe8')), person('#5a4a78', hat('#2b2038'))] },
    docks: { n: 170, how: 'fly', build: [gull, gull, person('#e0842e', hat('#f4c531'))] },
    desert: { n: 120, how: 'flap', build: [chicken, chicken, person('#a8623c', hat('#c89a5c'))] },
    snow: { n: 150, how: 'slide', build: [penguin, penguin, person('#c23b4a', hat('#f4f4f8'))] },
    terminus: { n: 200, how: 'leap', build: [person('#2b2d3f', hat('#15131f')), person('#4a2434', hat('#1c1220')), person('#5a5148', hair('#d8d2c2')), person('#8a7a4a', hat('#2a2418'))] },
};
const FEATHERS = { fly: [0xffffff, 0xd8dde8], flap: [0xffffff, 0xf7efe0] };

const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), one = new THREE.Vector3();

export class Crowd {
    constructor(map, material) {
        const kind = KINDS[map.region.id];
        this.group = new THREE.Group();
        this.how = kind.how;
        const spots = kerbs(map);
        this.list = [];
        this.meshes = kind.build.map((build) => {
            const b = new Builder();
            build(b);
            const im = new THREE.InstancedMesh(b.geometry(), material, Math.ceil(kind.n / kind.build.length));
            im.frustumCulled = false;
            im.castShadow = true;
            this.group.add(im);
            return im;
        });
        let run = null, party = 0, spot = 0;
        for (let i = 0; i < kind.n && spots.length; i++) {
            // They come in twos and threes
            if (party-- <= 0) {
                run = spots[Math.floor(Math.random() * spots.length)];
                party = Math.floor(Math.random() * 3);
                spot = run.from + Math.random() * (run.to - run.from);
            }
            const m = i % kind.build.length;
            // Only the birds have their own way of leaving; people always jump
            const animal = kind.how !== 'leap' && m < 2;
            this.list.push({
                run, m, i: Math.floor(i / kind.build.length), how: animal ? kind.how : 'leap', size: (animal ? 1.45 : 1.2) + Math.random() * 0.25,
                at: Math.min(run.to, Math.max(run.from, spot + (Math.random() - 0.5) * 0.9)), way: Math.random() < 0.5 ? 1 : -1, speed: animal ? 0.12 : 0.16 + Math.random() * 0.14,
                pause: Math.random() * 4, step: Math.random() * 6, scared: 0, gone: 0, out: 0,
            });
        }
        this.meshes.forEach((im, m) => { im.count = this.list.filter((o) => o.m === m).length; });
    }

    // Something loud: everyone within r jumps
    startle(x, z, r) {
        for (const o of this.list) if (o.scared <= 0 && o.gone <= 0 && Math.hypot(o.x - x, o.z - z) < r) this.scare(o, Math.random() * 0.15);
    }

    scare(o, delay = 0) {
        o.scared = 1.1 + delay;
        o.spin = Math.random() < 0.5 ? 1 : -1;
        if (o.how === 'fly') o.gone = 7 + Math.random() * 5;
    }

    update(dt, cars, fx) {
        for (const o of this.list) {
            const { run } = o;
            if (o.scared > 0) {
                const before = o.scared;
                o.scared -= dt;
                if (before > 1.05 && o.scared <= 1.05 && o.near) this.onFright?.(o);
                if (before > 1.05 && o.scared <= 1.05 && FEATHERS[o.how] && o.near) fx.debris(o.x, 0.15, o.z, FEATHERS[o.how], 4, 1.2);
                if (o.scared <= 0) { o.pause = 0.6 + Math.random(); o.way = Math.random() < 0.5 ? 1 : -1; }
            } else if (o.gone > 0) {
                o.gone -= dt;
                if (o.gone <= 0) o.at = run.from + Math.random() * (run.to - run.from);
            } else if (o.pause > 0) o.pause -= dt;
            else {
                o.at += o.way * o.speed * dt;
                o.step += dt * 11;
                if (o.at < run.from || o.at > run.to) { o.at = Math.min(run.to, Math.max(run.from, o.at)); o.way *= -1; }
                if (Math.random() < dt * 0.12) o.pause = 1 + Math.random() * 3;
            }
            const t = o.scared > 0 ? Math.min(1, (1.1 - Math.min(1.1, o.scared)) / 1.1) : 0; // 0..1 through the fright
            const hop = Math.sin(Math.min(1, t * 1.7) * Math.PI);
            o.x = run.vertical ? run.line : o.at;
            o.z = run.vertical ? o.at : run.line;
            // Facing: along the kerb, or at the road while standing about
            let face = run.vertical ? (o.way > 0 ? -Math.PI / 2 : Math.PI / 2) : (o.way > 0 ? 0 : Math.PI);
            if (o.pause > 0) face = run.vertical ? (run.side > 0 ? Math.PI : 0) : (run.side > 0 ? Math.PI / 2 : -Math.PI / 2);
            let y = KERB, roll = 0, tip = 0, size = o.size, away = 0;
            if (o.scared > 0) {
                if (o.how === 'leap') { y += hop * 0.26; away = 0.06 * hop; face += o.spin * t * Math.PI * 2; tip = hop * 0.5; }
                if (o.how === 'flap') { y += Math.abs(Math.sin(t * 16)) * 0.13; away = 0.12 * Math.sin(t * Math.PI); roll = Math.sin(t * 60) * 0.4; face += Math.sin(t * 20) * 1.2; }
                if (o.how === 'slide') { y += hop * 0.1; tip = Math.sin(Math.min(1, t * 3) * Math.PI / 2) * -1.45 * (t < 0.8 ? 1 : (1 - t) * 5); }
                if (o.how === 'fly') { y += t * t * 4; away = t * 1.6; roll = Math.sin(t * 50) * 0.7; }
            } else if (o.gone > 0) size = 0;
            else if (o.pause <= 0) { y += Math.abs(Math.sin(o.step)) * 0.022; roll = Math.sin(o.step) * (o.how === 'slide' ? 0.22 : 0.07); }
            if (run.vertical) o.x += run.side * away; else o.z += run.side * away;

            o.near = false;
            for (const c of cars) {
                const d = Math.hypot(c.px - o.x, c.py - o.z);
                if (d < 12) o.near = true;
                if (o.scared <= 0 && o.gone <= 0 && d < 0.95) { this.scare(o); break; }
            }
            euler.set(roll, face, tip);
            mat4.compose(pos.set(o.x, y, o.z), quat.setFromEuler(euler), one.setScalar(size));
            this.meshes[o.m].setMatrixAt(o.i, mat4);
        }
        for (const im of this.meshes) im.instanceMatrix.needsUpdate = true;
    }
}

// Stretches of pavement: where a run of land tiles faces a run of road tiles.
// line: the fixed coordinate, from..to: how far along it goes, side: which way
// is away from the road.
function kerbs(map) {
    const out = [];
    const N = map.size;
    const land = (x, y) => map.get(x, y) === TILE.LAND || map.get(x, y) === TILE.BUILDING;
    const street = (x, y) => map.isRoad(x, y) && !map.isRail(x, y);
    const scan = (vertical, side) => {
        for (let a = 0; a < N; a++) {
            let start = null;
            for (let i = 0; i <= N; i++) {
                const [x, y] = vertical ? [a, i] : [i, a];
                const ok = i < N && street(x, y) && land(vertical ? x + side : x, vertical ? y : y + side);
                if (ok && start === null) start = i;
                if (!ok && start !== null) {
                    if (i - start >= 1) out.push({ vertical, side, line: a + (side > 0 ? 1.075 : -0.075), from: start + 0.12, to: i - 0.12 });
                    start = null;
                }
            }
        }
    };
    for (const vertical of [true, false]) for (const side of [1, -1]) scan(vertical, side);
    return out;
}
