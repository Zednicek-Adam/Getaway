import * as THREE from 'three';
import { DX, DY } from '../core/dirs';
import { paintById } from '../core/cars';
import { CONFIG } from '../core/config';
import { solidMaterial, shared } from './builder';
import { buildGround } from './ground';
import { buildProps } from './props';
import { vehicleGeometry } from './vehicles';
import { Crowd } from './crowd';
import { Fx, weatherMesh } from './fx';
import { Post } from './post';

// Draws a World (or an online guest's mirror of one). The world is only ever
// read: positions are eased towards it, so cars round corners and lean even
// though the rules move them tile by tile.

const LANE = 0.1;                       // everyone keeps a little to the right
const LIVERY = { city: 0, docks: 0x2f6f7f, desert: 0x9a6a3a, snow: 0x3a5a9a, terminus: 0xc89a3c };
const TRAIN_PAINT = 0, BOSS_PAINT = 0x2a1c30;
const PICKUP_MODEL = { coin: 'coin', bag: 'bag', gold: 'goldbar', loose: 'loose', crate: 'crate', bomb: 'bomb', rocket: 'rocket', nitro: 'nitro', armor: 'armor', pass: 'pass', life: 'life' };
const RING = { bomb: 0x9aa0c0, rocket: 0xff8a3c, nitro: 0x3fa8ff, armor: 0x5fe08a, pass: 0xffe0a0, life: 0xff5a78, crate: 0xff5a3c, gold: 0xffc93c, loose: 0x9fffb0 };

const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), vec = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
const angleOf = (dir) => Math.atan2(DY[dir], DX[dir]);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Shapes that come and go with whoever is wearing them, built once
const shapes = new Map();
function shape(id, make) {
    if (!shapes.has(id)) { const g = make(); g.userData.keep = true; shapes.set(id, g); }
    return shapes.get(id);
}

export class View {
    constructor(canvas, { pixel = 1 } = {}) {
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
        this.renderer.setPixelRatio(1);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.shadowMap.autoUpdate = false;
        this.post = new Post(this.renderer);
        this.pixel = pixel;
        this.palette = 0;
        this.shake = 1;
        this.level = 0; // of corners cut for speed, see ease()
        this.time = 0;
        this.cams = [];
        this.world = null;
    }

    // One notch lighter: shadows every other frame, bigger pixels, no shadows
    ease() {
        if (this.level >= 3) return;
        this.level++;
        if (this.level === 3) this.sun.castShadow = false;
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
        this.renderer.setSize(width, height, false);
    }

    // --- building a region ----------------------------------------------------

    setWorld(world) {
        this.clear();
        this.world = world;
        const { map, region } = world;
        const look = region.look;
        const scene = new THREE.Scene();
        this.scene = scene;
        scene.background = new THREE.Color(look.sky);
        scene.fog = new THREE.Fog(look.fog, look.fogNear, look.fogFar);
        shared.uNight.value = look.night;

        this.sun = new THREE.DirectionalLight(look.sun, look.sunPower);
        this.sun.castShadow = this.level < 3;
        this.sun.shadow.mapSize.set(1536, 1536);
        this.sun.shadow.bias = -0.0008;
        this.sun.shadow.normalBias = 0.02;
        const sc = this.sun.shadow.camera;
        [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far] = [-15, 15, 15, -15, 1, 60];
        scene.add(this.sun, this.sun.target);
        scene.add(new THREE.HemisphereLight(look.ambSky, look.ambGround, look.amb));

        const props = buildProps(map);
        this.props = props;
        scene.add(props.group);
        this.ground = buildGround(map, look, props.lamps);
        scene.add(this.ground);

        this.mat = solidMaterial({ windows: true });
        // The people playing are lifted out of the gloom a little
        this.heroMat = solidMaterial({ lift: 0.1 + 0.3 * look.night });
        this.fx = new Fx(scene);
        this.crowd = new Crowd(map, this.mat);
        this.crowd.onFright = (o) => this.onFright?.(o);
        scene.add(this.crowd.group);
        this.weather = weatherMesh(look.weather);
        if (this.weather) scene.add(this.weather);

        // Two lights for whichever police are closest, colour by lamp phase
        this.policeLights = [0, 1].map(() => {
            const l = new THREE.PointLight(0xff2030, 0, 5, 1.2);
            scene.add(l);
            return l;
        });

        this.actors = new Map();
        this.buildCrossings();
        this.buildBridges();
        this.buildTrain();
        this.buildPickups();
        this.beams = [];
        this.misc = new Map();
        this.flashAmount = 0;
        this.heat = 0;
        this.storm = 0;
        this.cams.forEach((c) => { c.ready = false; });
    }

    clear() {
        if (!this.scene) return;
        this.sun.dispose(); // takes the shadow map with it
        this.scene.traverse((o) => {
            if (o.isInstancedMesh) o.dispose();
            // Vehicles and the discs below are shared between regions
            if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
        });
        this.props.group.children.forEach((m) => m.geometry.dispose());
        this.props.group.userData.dispose();
        this.ground.children.forEach((m) => m.geometry.dispose());
        this.ground.userData.dispose();
        this.scene.clear();
        this.scene = null;
    }

    mesh(name, paint = 0, shadow = true) {
        const m = new THREE.Mesh(vehicleGeometry(name, paint), this.mat);
        m.castShadow = shadow;
        m.receiveShadow = true;
        return m;
    }

    buildCrossings() {
        this.crossings = this.world.map.crossings.map((c) => {
            const g = new THREE.Group();
            const arms = [], lamps = [];
            // Rails north-south means the road runs east-west, and the other way
            for (const s of [-1, 1]) {
                const post = this.mesh('barrierPost');
                const arm = new THREE.Group();
                const pole = this.mesh('barrierArm');
                arm.add(pole);
                const lamp = [this.mesh('lampRed', 0, false), this.mesh('lampRed', 0, false)];
                if (c.vertical) {
                    post.position.set(c.x + 0.5 + s * 0.62, 0, c.y + 0.5 - s * 0.52);
                    arm.position.set(c.x + 0.5 + s * 0.62, 0.24, c.y + 0.5 - s * 0.5);
                    arm.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
                    lamp.forEach((l, i) => l.position.set(c.x + 0.44 + s * 0.62 + i * 0.12, 0.34, c.y + 0.55 - s * 0.52));
                } else {
                    post.position.set(c.x + 0.5 - s * 0.52, 0, c.y + 0.5 + s * 0.62);
                    arm.position.set(c.x + 0.5 - s * 0.5, 0.24, c.y + 0.5 + s * 0.62);
                    arm.rotation.y = s > 0 ? 0 : Math.PI;
                    lamp.forEach((l, i) => l.position.set(c.x + 0.44 - s * 0.52 + i * 0.12, 0.34, c.y + 0.55 + s * 0.62));
                }
                pole.rotation.z = 1.35;
                g.add(post, arm, ...lamp);
                arms.push(pole);
                lamps.push(lamp);
            }
            this.scene.add(g);
            return { arms, lamps, open: 1, broken: 0 };
        });
    }

    buildBridges() {
        this.bridges = this.world.map.bridges.map((b) => {
            const left = this.mesh('bridgeLeaf'), right = this.mesh('bridgeLeaf');
            const x = b.cells[0].x;
            left.position.set(x, 0, b.y + 0.5);
            right.position.set(x + 2, 0, b.y + 0.5);
            right.rotation.y = Math.PI;
            this.scene.add(left, right);
            return { left, right, up: 0 };
        });
        this.ship = null;
        if (this.world.ship) {
            this.ship = this.mesh('ship');
            this.ship.rotation.y = -Math.PI / 2;
            this.scene.add(this.ship);
        }
    }

    buildTrain() {
        const { train } = this.world;
        const paint = train.boss ? BOSS_PAINT : TRAIN_PAINT;
        this.wagons = train.wagons.map((type) => {
            const m = this.mesh(type, paint);
            this.scene.add(m);
            return m;
        });
        this.headlamp = this.cone(0xfff2c0, 4.2, 1.1);
        this.wagons[0].add(this.headlamp);
        this.headlamp.position.set(0.7, 0.02, 0);
        this.trainHead = train.head;
        this.puff = 0;
    }

    // A fan of light lying on the road ahead of a car
    cone(color, length = 2.6, width = 0.75) {
        const n = 6, pos = [0, 0, 0], a = [1], idx = [];
        for (let i = 0; i <= n; i++) {
            const t = (i / n) * 2 - 1;
            pos.push(length * (1 - 0.16 * t * t), 0, t * width);
            a.push(0);
            if (i) idx.push(0, i + 1, i);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('a', new THREE.Float32BufferAttribute(a, 1));
        g.setIndex(idx);
        const m = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
            uniforms: { color: { value: new THREE.Color(color) }, power: { value: 0.16 + 0.42 * this.world.region.look.night } },
            vertexShader: 'attribute float a; varying float vA; void main(){ vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'uniform vec3 color; uniform float power; varying float vA; void main(){ gl_FragColor = vec4(color * power * sqrt(vA), 1.0); }',
        });
        const mesh = new THREE.Mesh(g, m);
        mesh.position.y = 0.03;
        return mesh;
    }

    buildPickups() {
        this.piles = {};
        for (const [type, model] of Object.entries(PICKUP_MODEL)) {
            const im = new THREE.InstancedMesh(vehicleGeometry(model), this.mat, 80);
            im.count = 0;
            im.castShadow = true;
            im.frustumCulled = false;
            this.scene.add(im);
            this.piles[type] = im;
        }
        const ring = new THREE.RingGeometry(0.27, 0.36, 18).rotateX(-Math.PI / 2);
        this.halos = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }), 60);
        this.halos.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(180), 3);
        this.halos.count = 0;
        this.halos.frustumCulled = false;
        this.scene.add(this.halos);
        this.seenAt = new Map(); // pickup id -> time first drawn, for the pop-in
    }

    // --- actors -----------------------------------------------------------------

    // The display object for a moving thing, made on first sight
    actor(key, make) {
        let a = this.actors.get(key);
        if (!a) {
            const g = new THREE.Group();
            const body = make(g);
            g.add(body);
            this.scene.add(g);
            a = { g, body, x: null, z: 0, yaw: 0, lean: 0, seen: 0, speed: 0 };
            this.actors.set(key, a);
        }
        a.seen = this.frameNo;
        return a;
    }

    // Ease an actor towards (px, py) facing dir
    follow(a, o, dt, { height = 0, lane = LANE, lag = 0.055 } = {}) {
        const face = o.angle ?? angleOf(o.dir);
        const tx = o.px - Math.sin(face) * lane, tz = o.py + Math.cos(face) * lane;
        if (a.x === null || Math.hypot(tx - a.x, tz - a.z) > 3) { a.x = tx; a.z = tz; a.yaw = face; a.lean = 0; }
        const k = 1 - Math.exp(-dt / lag);
        const nx = a.x + (tx - a.x) * k, nz = a.z + (tz - a.z) * k;
        a.speed = Math.hypot(nx - a.x, nz - a.z) / Math.max(dt, 1e-4);
        a.x = nx;
        a.z = nz;
        const turn = wrap(face - a.yaw);
        a.yaw += turn * (1 - Math.exp(-dt * 15));
        a.turn = turn;
        a.lean += (Math.max(-1, Math.min(1, turn)) * 0.2 - a.lean) * (1 - Math.exp(-dt * 12));
        a.g.position.set(a.x, height, a.z);
        a.g.rotation.y = -a.yaw;
        a.body.rotation.x = a.lean;
    }

    paintOf(p) {
        if (p.team === 'cop') return LIVERY[this.world.region.id];
        return paintById(p.paint).hex;
    }

    syncPlayers(dt) {
        const w = this.world;
        for (const p of w.players) {
            if (p.out) continue;
            const a = this.actor(`p${p.index}`, (g) => {
                g.add(this.cone(0xfff0c0));
                const body = this.mesh(p.team === 'cop' ? 'police' : p.spec.id, this.paintOf(p));
                body.material = this.heroMat;
                // Their own pool of light, so the car is the brightest thing on the street
                const pool = new THREE.Mesh(shape('pool', () => new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2)), this.glowMat(0xffd9a0, 0.1 + 0.24 * w.region.look.night));
                pool.position.y = 0.035;
                g.add(pool);
                if (p.team === 'cop') this.addLightbar(body);
                // A ring underneath in the driver's colour when there's more than one
                if (w.players.length > 1) {
                    const r = new THREE.Mesh(shape('ring', () => new THREE.RingGeometry(0.46, 0.54, 24).rotateX(-Math.PI / 2)),
                        new THREE.MeshBasicMaterial({ color: [0x5fe0ff, 0xff7ab0, 0xffd040, 0x8cff9a][p.index], transparent: true, opacity: 0.85, depthWrite: false }));
                    r.position.y = 0.025;
                    g.add(r);
                }
                return body;
            });
            const h = p.h ?? 0;
            this.follow(a, p, dt, { height: h, lane: p.riding ? 0 : LANE, lag: 0.05 });
            a.body.rotation.z = (p.nitro > 0 ? 0.07 : 0) + (p.air > 0 ? Math.sin(p.air * 9) * 0.35 : 0);
            if (p.air > 0) a.body.rotation.x += Math.sin(this.time * 9) * 0.5;
            a.body.position.y = p.spec.id === 'visitor' ? 0.06 + Math.sin(this.time * 4) * 0.03 : p.moving ? Math.abs(Math.sin(this.time * 26)) * 0.006 : 0;
            a.g.visible = !(p.invuln > 0.05 && Math.sin(this.time * 32) > 0.35);
            if (a.lightbar) this.blink(a);

            // Tyres, exhaust, trouble
            const back = { x: a.x - Math.cos(a.yaw) * 0.38, z: a.z - Math.sin(a.yaw) * 0.38 };
            a.timer = (a.timer ?? 0) + dt;
            if (Math.abs(a.turn) > 0.35 && a.speed > 1 && h < 0.05 && p.spec.id !== 'visitor') {
                if (!a.skidding) { a.skidding = true; this.onSkid?.(p); }
                for (const s of [-1, 1]) this.fx.skid(back.x - Math.sin(a.yaw) * 0.15 * s, back.z + Math.cos(a.yaw) * 0.15 * s, a.yaw);
                if (Math.random() < 0.4) this.fx.smoke(back.x, 0.06, back.z, { color: this.dustColor(), size: 0.09, up: 0.3, life: 0.5 });
            }
            if (Math.abs(a.turn) < 0.1) a.skidding = false;
            if (p.nitro > 0 && a.speed > 0.5) {
                for (let i = 0; i < 2; i++) {
                    this.fx.glow.add({
                        x: back.x, y: h + 0.1, z: back.z, vx: -Math.cos(a.yaw) * 2.4 + (Math.random() - 0.5), vz: -Math.sin(a.yaw) * 2.4 + (Math.random() - 0.5), vy: 0.3,
                        size: 0.15, life: 0.24, color: 0xbff0ff, to: 0x2060ff,
                    });
                }
            }
            const soft = ['desert', 'snow'].includes(w.region.id);
            if (a.timer > 0.09) {
                a.timer = 0;
                if (p.dents > 0) this.fx.smoke(a.x + Math.cos(a.yaw) * 0.28, 0.25, a.z + Math.sin(a.yaw) * 0.28, { color: p.armor > 0 ? 0xa8acb8 : 0x44424c, size: 0.1 });
                else if (soft && a.speed > 2 && h < 0.05) this.fx.smoke(back.x, 0.04, back.z, { color: this.dustColor(), size: 0.07, up: 0.25, life: 0.5 });
                if (p.riding && a.speed > 3) this.fx.sparks(back.x, 0.05, back.z, { n: 2, speed: 1.6, up: 1.2, size: 0.04 });
            }
            if (p.hasBag) {
                const b = this.miscMesh('hotbag', () => this.mesh('hotbag'));
                b.position.set(a.x, h + 0.55 + Math.sin(this.time * 5) * 0.05, a.z);
                b.rotation.y = this.time * 2;
            }
        }
    }

    dustColor() {
        return { desert: 0xe0b078, snow: 0xf4faff, docks: 0xd8d0c0 }[this.world.region.id] ?? 0xb8b8c8;
    }

    glowMat(color, power) {
        return new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: { color: { value: new THREE.Color(color) }, power: { value: power } },
            vertexShader: 'varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'varying vec2 p; uniform vec3 color; uniform float power; void main(){ float k = max(0.0, 1.0 - length(p)); gl_FragColor = vec4(color * k * k * power, 1.0); }',
        });
    }

    addLightbar(body) {
        const bar = new THREE.Mesh(vehicleGeometry('lightbar'), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        bar.position.set(-0.05, 0.32, 0);
        body.add(bar);
        const pool = new THREE.Mesh(shape('copPool', () => new THREE.CircleGeometry(1.15, 18).rotateX(-Math.PI / 2)), this.glowMat(0xffffff, 0));
        pool.position.y = 0.04;
        body.add(pool);
        body.userData.bar = bar;
        body.userData.pool = pool;
    }

    blink(a, on = true, offset = 0) {
        const { bar, pool } = a.body.userData;
        const red = Math.sin(this.time * 14 + offset) > 0;
        const c = !on ? 0x3a4058 : red ? 0xff2a3a : 0x2a7aff;
        bar.material.color.set(c);
        pool.material.uniforms.color.value.set(c);
        pool.material.uniforms.power.value = on ? 0.55 : 0;
    }

    syncUnits(dt) {
        const w = this.world;
        const lit = [];
        for (const u of w.police.units) {
            const a = this.actor(`u${u.id}`, (g) => {
                g.add(this.cone(0xe8f0ff, 2.2, 0.65));
                const body = this.mesh(u.kind, LIVERY[w.region.id]);
                body.material = this.heroMat; // stays black and white under its own lamps
                this.addLightbar(body);
                if (u.kind === 'swat') body.userData.bar.position.set(0.12, 0.42, 0);
                return body;
            });
            this.follow(a, u, dt, { lag: 0.07 });
            this.blink(a, u.siren, u.id);
            if (u.stun > 0) { a.body.rotation.x = Math.sin(this.time * 40) * 0.05; if (Math.random() < 0.15) this.fx.smoke(a.x, 0.3, a.z, { color: 0x8a8890 }); }
            if (u.siren) lit.push(a);
        }
        const cam = this.cams[0];
        lit.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z));
        this.policeLights.forEach((l, i) => {
            const a = lit[i];
            if (!a) { l.intensity = 0; return; }
            l.position.set(a.x, 0.7, a.z);
            l.color.copy(a.body.userData.bar.material.color);
            l.intensity = 2.6;
        });
    }

    syncTraffic(dt) {
        const w = this.world;
        for (const c of w.civilians) {
            const a = this.actor(`c${c.id}`, (g) => { g.add(this.cone(0xfff0c0, 1.8, 0.5)); return this.mesh(`civ${c.look ?? 0}`); });
            this.follow(a, c, dt, { lag: 0.1 });
        }
        if (w.courier) this.follow(this.actor(`q${w.courier.id}`, () => this.mesh('courier')), w.courier, dt, { lag: 0.08 });
        if (w.van) this.follow(this.actor(`v${w.van.id}`, () => this.mesh('van')), w.van, dt, { lag: 0.08 });
        for (const d of w.devils) {
            const a = this.actor(`d${d.id}`, () => this.mesh('devil'));
            this.follow(a, d, dt, { lane: 0, lag: 0.2 });
            a.body.rotation.set(0, this.time * 9, 0);
            if (Math.random() < 0.6) this.fx.smoke(a.x, 0.05, a.z, { color: 0xe8b878, size: 0.12, spread: 0.3, up: 1.6 });
        }
        for (const l of w.lights) {
            const a = this.actor(`l${l.id}`, () => {
                const R = CONFIG.SEARCHLIGHT.RADIUS;
                const m = new THREE.Mesh(new THREE.CircleGeometry(R, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, R, 9, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
                shaft.position.y = 4.5;
                m.add(shaft);
                return m;
            });
            this.follow(a, l, dt, { lane: 0, lag: 0.3, height: 0.09 });
            a.body.rotation.x = 0;
        }
    }

    miscMesh(key, make) {
        let m = this.misc.get(key);
        if (!m) {
            m = make();
            this.scene.add(m);
            this.misc.set(key, m);
        }
        m.userData.seen = this.frameNo;
        m.visible = true;
        return m;
    }

    syncThings(dt) {
        const w = this.world;
        this.crowd.update(dt, this.level < 3 ? [...w.players.filter((p) => !p.out && !p.riding), ...w.police.units] : w.players, this.fx);
        // Pickups, as instances
        const n = Object.fromEntries(Object.keys(this.piles).map((k) => [k, 0]));
        let halo = 0;
        const col = new THREE.Color();
        for (const p of w.pickups.values()) {
            const im = this.piles[p.type];
            if (!im || n[p.type] >= 80) continue;
            if (!this.seenAt.has(p.id)) this.seenAt.set(p.id, this.time + (this.tossed?.has(`${p.x},${p.y}`) ? 0.55 : 0));
            const age = this.time - this.seenAt.get(p.id);
            const pop = age < 0 ? 0 : Math.min(1, age * 5) * (age < 0.3 ? 1 + Math.sin(age * 10) * 0.3 : 1);
            const phase = this.time * 2.6 + (p.x + p.y) * 0.5;
            const big = p.type === 'coin' ? 1 : 1.25;
            eul.set(0, phase, 0);
            m4.compose(vec.set(p.x + 0.5, 0.05 + Math.abs(Math.sin(phase)) * 0.09, p.y + 0.5), quat.setFromEuler(eul), one.setScalar(Math.max(0.001, pop * big)));
            im.setMatrixAt(n[p.type]++, m4);
            if (RING[p.type] && halo < 60) {
                m4.compose(vec.set(p.x + 0.5, 0.02, p.y + 0.5), quat.identity(), one.setScalar(0.9 + Math.sin(this.time * 4) * 0.12));
                this.halos.setMatrixAt(halo, m4);
                this.halos.setColorAt(halo++, col.set(RING[p.type]));
            }
        }
        for (const [k, im] of Object.entries(this.piles)) { im.count = n[k]; im.instanceMatrix.needsUpdate = true; }
        this.halos.count = halo;
        this.halos.instanceMatrix.needsUpdate = true;
        this.halos.instanceColor.needsUpdate = true;

        for (const b of w.bombs) {
            const m = this.miscMesh(`b${b.id}`, () => this.mesh('bomb'));
            const hot = b.fuse < 1.2;
            m.position.set(b.x + 0.5, 0, b.y + 0.5);
            m.scale.setScalar(1.3 + Math.sin(this.time * (hot ? 30 : 12)) * (hot ? 0.18 : 0.06));
            if (Math.random() < 0.5) this.fx.sparks(b.x + 0.52, 0.45, b.y + 0.5, { n: 1, speed: 0.8, up: 1.4, size: 0.045 });
        }
        for (const r of w.rockets) {
            const m = this.miscMesh(`r${r.id}`, () => this.mesh('rocket'));
            m.position.set(r.px, 0.12, r.py);
            m.rotation.y = -angleOf(r.dir);
            this.fx.glow.add({ x: r.px, y: 0.25, z: r.py, size: 0.16, life: 0.25, color: 0xffd080, to: 0xff5010, vy: 0.3 });
            this.fx.smoke(r.px, 0.25, r.py, { color: 0xd8d8e0, size: 0.1 });
        }
        for (const b of w.barrels) {
            const m = this.miscMesh(`k${b.id}`, () => this.mesh('barrel'));
            m.position.set(b.px, 0, b.py);
            if (Math.random() < 0.4) this.fx.glow.add({ x: b.px, y: 0.4, z: b.py, size: 0.12, life: 0.4, color: 0xffd060, to: 0xff4010, vy: 1 });
        }
        for (const r of w.police.roadblocks) {
            const m = this.miscMesh(`x${r.id}`, () => this.mesh('roadblock'));
            m.position.set(r.x + 0.5, 0, r.y + 0.5);
            m.rotation.y = r.vertical ? Math.PI / 2 : 0;
        }
        if (w.bag) {
            const m = this.miscMesh('hotbag', () => this.mesh('hotbag'));
            m.position.set(w.bag.x + 0.5, 0.12 + Math.sin(this.time * 4) * 0.08, w.bag.y + 0.5);
            m.rotation.y = this.time * 2;
        }
        for (const mast of w.mission?.masts ?? []) {
            if (!mast.up) continue;
            this.miscMesh(`m${mast.id}`, () => this.mesh('mast')).position.set(mast.x + 0.5, 0, mast.y + 0.5);
        }
        const heli = w.police.heli;
        if (heli) {
            const g = this.miscMesh('heli', () => {
                const o = new THREE.Group();
                const body = this.mesh('heli');
                const rotor = this.mesh('rotor', 0, false);
                rotor.position.y = 0.32;
                const spot = new THREE.Mesh(shape('spot', () => new THREE.CircleGeometry(CONFIG.HELI.RADIUS, 28).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }));
                const shaft = new THREE.Mesh(shape('shaft', () => new THREE.CylinderGeometry(0.1, CONFIG.HELI.RADIUS, 3.2, 20, 1, true)), new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
                body.add(rotor);
                body.position.y = 3.2;
                body.scale.setScalar(1.3);
                spot.position.y = 0.1;
                shaft.position.y = 1.6;
                o.add(body, spot, shaft);
                o.userData = { body, rotor, x: heli.x, z: heli.y };
                return o;
            });
            const d = g.userData;
            const vx = heli.x - d.x, vz = heli.y - d.z;
            d.x += vx * Math.min(1, dt * 8);
            d.z += vz * Math.min(1, dt * 8);
            if (Math.hypot(vx, vz) > 0.02) d.yaw = (d.yaw ?? 0) + wrap(Math.atan2(vz, vx) - (d.yaw ?? 0)) * Math.min(1, dt * 4);
            g.position.set(d.x, 0, d.z);
            d.body.rotation.y = -(d.yaw ?? 0);
            d.body.position.y = 3.2 + Math.sin(this.time * 2) * 0.1;
            d.rotor.rotation.y = this.time * 34;
        }

        for (const [k, m] of this.misc) {
            if (m.userData.seen === this.frameNo) continue;
            this.scene.remove(m);
            this.misc.delete(k);
        }
    }

    syncRail(dt) {
        const w = this.world;
        const { train, map } = w;
        const gap = wrap(((train.head - this.trainHead) / map.rail.length) * Math.PI * 2) / (Math.PI * 2) * map.rail.length;
        this.trainHead = Math.abs(gap) > 4 ? train.head : this.trainHead + gap * (1 - Math.exp(-dt / 0.05));
        this.wagons.forEach((m, i) => {
            const at = map.rail.at(this.trainHead - (i + 0.5) * CONFIG.TRAIN.CAR_LEN);
            m.position.set(at.x, train.v > 0.3 ? Math.abs(Math.sin(this.time * 17 + i)) * 0.012 : 0, at.y);
            m.rotation.y = -at.angle;
        });
        const front = map.rail.at(this.trainHead - 0.32);
        this.puff += dt * (0.7 + train.v * 0.8);
        if (this.puff > 0.42) {
            this.puff = 0;
            this.fx.smoke(front.x, 0.8, front.y, { n: 3, color: train.dead ? 0x2a2830 : 0xe8e4e8, size: 0.24, up: 1.6, life: 1.6, spread: 0.08 });
        }
        if (train.dead && Math.random() < dt * 9) {
            const b = map.rail.at(this.trainHead - Math.random() * train.length);
            this.fx.glow.add({ x: b.x, y: 0.5, z: b.y, size: 0.3, life: 0.6, color: 0xffd060, to: 0xff3010, vy: 1.4 });
            this.fx.smoke(b.x, 0.6, b.y, { color: 0x2a2830, size: 0.3, up: 1.5, life: 1.4 });
        }
        this.crossings.forEach((c, i) => {
            const shut = train.closed.has(i);
            c.broken = Math.max(0, c.broken - dt);
            c.open += ((shut && c.broken <= 0 ? 0 : 1) - c.open) * (1 - Math.exp(-dt * 7));
            c.arms.forEach((a) => { a.rotation.z = c.open * 1.35; });
            const phase = Math.sin(this.time * 11) > 0;
            c.lamps.forEach(([a, b]) => { a.visible = shut && phase; b.visible = shut && !phase; });
        });
        this.bridges.forEach((b, i) => {
            const up = map.bridges[i].up ? 1 : 0;
            b.up += (up - b.up) * (1 - Math.exp(-dt * 3.2));
            b.left.rotation.z = b.up * 1.15;
            b.right.rotation.z = b.up * 1.15;
        });
        if (this.ship) {
            this.ship.visible = w.ship.wait <= 0;
            const y = this.shipY === undefined || Math.abs(w.ship.y - this.shipY) > 3 ? w.ship.y : this.shipY + (w.ship.y - this.shipY) * Math.min(1, dt * 6);
            this.shipY = y;
            this.ship.position.set(map.canalX + 1, -0.1 + Math.sin(this.time * 1.4) * 0.03, y);
        }
    }

    // --- pointers: beams over whatever matters right now ------------------------

    setMarkers(list) {
        while (this.beams.length < list.length) {
            const m = new THREE.Mesh(shape('beam', () => new THREE.CylinderGeometry(0.34, 0.34, 3.4, 14, 1, true)), new THREE.ShaderMaterial({
                transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
                uniforms: { color: { value: new THREE.Color() }, time: { value: 0 } },
                vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                fragmentShader: 'varying float y; uniform vec3 color; uniform float time; void main(){ float k = pow(1.0 - y, 1.6) * (0.42 + 0.16 * sin(y * 26.0 - time * 7.0)); gl_FragColor = vec4(color * k, 1.0); }',
            }));
            this.scene.add(m);
            this.beams.push(m);
        }
        this.beams.forEach((m, i) => {
            const at = list[i];
            m.visible = !!at;
            if (!at) return;
            m.position.set(at.x, 1.7, at.y);
            m.material.uniforms.color.value.set(at.color ?? 0xffd040);
            m.material.uniforms.time.value = this.time;
        });
    }

    // --- cameras ------------------------------------------------------------------

    // One camera per driver on this screen. `players` are driver indexes.
    setCameras(players, { zoom = 1, shift = 0 } = {}) {
        this.shift = shift; // slides the picture right, to make room for a menu
        this.cams = players.map((index) => ({
            index, cam: new THREE.PerspectiveCamera(30, 1, 6, 80), x: 22, z: 22, ready: false, kick: 0, zoom, lead: { x: 0, z: 0 },
        }));
    }

    moveCamera(c, dt) {
        const p = this.world.players[c.index];
        const a = this.actors.get(`p${c.index}`);
        const tx = a ? a.x : p.px, tz = a ? a.z : p.py;
        const lead = p.moving ? (p.nitro > 0 || p.riding ? 2.2 : 1.5) : 0;
        const k = 1 - Math.exp(-dt * 2.6);
        c.lead.x += (Math.cos(angleOf(p.dir)) * lead - c.lead.x) * k;
        c.lead.z += (Math.sin(angleOf(p.dir)) * lead - c.lead.z) * k;
        if (!c.ready) { c.x = tx; c.z = tz; c.lead.x = c.lead.z = 0; c.ready = true; c.pull = 1; }
        const f = 1 - Math.exp(-dt * 9);
        c.x += (tx + c.lead.x - c.x) * f;
        c.z += (tz + c.lead.z * 0.8 - c.z) * f;
        const want = 1 + (p.nitro > 0 ? 0.07 : 0) + (p.riding ? 0.12 : 0) + (p.air > 0 ? 0.18 : 0);
        c.pull += (want - c.pull) * (1 - Math.exp(-dt * 3));
        c.kick *= Math.exp(-dt * 7);
        const s = c.kick * 0.32 * this.shake;
        const jx = Math.sin(this.time * 71) * s, jz = Math.cos(this.time * 83) * s;
        // Far enough back that about 12 tiles fit top to bottom, whatever the shape
        const aspect = c.cam.aspect;
        const dist = 15.4 * c.pull * c.zoom * (aspect < 1 ? 1.12 / Math.max(0.62, aspect) * 0.8 : 1);
        const pitch = 0.98;
        c.cam.position.set(c.x + jx, Math.sin(pitch) * dist, c.z + Math.cos(pitch) * dist + jz);
        c.cam.lookAt(c.x + jx, 0, c.z + jz - 0.2);
        c.cam.updateMatrixWorld();
    }

    kick(index, amount) {
        for (const c of this.cams) if (index === undefined || c.index === index) c.kick = Math.min(2.2, c.kick + amount);
    }

    // Where a tile position lands on camera i, in 0..1 of the whole canvas
    project(i, x, y, h = 0.4) {
        const c = this.cams[i];
        if (!c) return null;
        vec.set(x, h, y).project(c.cam);
        const r = this.rects(this.cams.length)[i];
        return { x: r.x + (vec.x * 0.5 + 0.5) * r.w, y: r.y + (0.5 - vec.y * 0.5) * r.h, on: Math.abs(vec.x) < 1 && Math.abs(vec.y) < 1, rect: r };
    }

    // Split side by side on a wide screen, stacked on a tall one
    rects(n) {
        if (n <= 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
        return this.width >= this.height
            ? [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }]
            : [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }];
    }

    // --- events -------------------------------------------------------------------

    onEvent(e) {
        const fx = this.fx;
        const mine = e.p === undefined || this.cams.some((c) => c.index === e.p);
        switch (e.type) {
            case 'pickup':
                fx.sparks(e.x, 0.3, e.y, { n: e.kind === 'coin' ? 5 : 10, color: RING[e.kind] ?? 0xffd040, speed: 2.2 });
                fx.ring(e.x, e.y, RING[e.kind] ?? 0xffd040, e.kind === 'coin' ? 0.6 : 1, 0.35);
                break;
            case 'horn': this.crowd.startle(e.x, e.y, 2.6); break;
            case 'explosion': this.crowd.startle(e.x, e.y, 3.5); fx.explosion(e.x, 0.1, e.y, e.radius ?? 1); this.kickNear(e, 1.1); break;
            case 'wreck': {
                const paint = e.kind === 'police' || e.kind === 'swat' ? LIVERY[this.world.region.id] : 0;
                fx.wreck(this.mesh(e.kind, paint), e.x, e.y, angleOf(e.dir ?? 3) + (e.cause === 'ram' ? 0 : Math.random() * 6), e.cause === 'train' ? 1.8 : 1);
                fx.debris(e.x, 0.2, e.y, [0xf2f4f8, 0x1e2230, 0x2a7aff, 0xff2a3a]);
                fx.sparks(e.x, 0.3, e.y, { n: 16, speed: 4, up: 5 });
                this.kickNear(e, 0.7);
                break;
            }
            case 'smash':
                if (e.what === 'civilian') fx.wreck(this.mesh(`civ${e.look ?? 0}`), e.x, e.y, angleOf(e.dir), 1.15);
                else fx.debris(e.x, 0.2, e.y, [0xf4f4f8, 0xe2373f]);
                fx.sparks(e.x, 0.3, e.y, { n: 8, speed: 3 });
                if (mine) this.kick(e.p, 0.35);
                break;
            case 'bust':
                fx.explosion(e.x, 0.1, e.y, 1.1);
                fx.wreck(this.mesh(this.world.players[e.p].spec.id, this.paintOf(this.world.players[e.p])), e.x, e.y, Math.random() * 6, 1.2);
                if (mine) { this.kick(e.p, 1.8); this.flash(0xff3040, 0.55); }
                break;
            case 'ram': fx.debris(e.x, 0.2, e.y, [0xffffff, 0xffd040, 0x8a90a4], 8, 2.4); fx.sparks(e.x, 0.3, e.y, { n: 12 }); if (mine) { this.kick(e.p, 0.9); this.flash(0xffffff, 0.3); } break;
            case 'clang': case 'bounce': fx.sparks(e.x, 0.25, e.y, { n: 7, color: 0xfff0c0 }); if (e.p !== undefined && mine) this.kick(e.p, 0.4); break;
            case 'shunt': fx.sparks(e.x, 0.25, e.y, { n: 18, color: 0xffe080, speed: 4 }); this.kick(e.p, 0.8); break;
            case 'trainHit': fx.sparks(e.x, 0.5, e.y, { n: 14, color: 0xffd040, speed: 3.4, up: 5 }); fx.debris(e.x, 0.5, e.y, [0xffc93c, 0xffe58a, 0x8a2436], 8); break;
            case 'toss': {
                (this.tossed ??= new Map()).set(`${e.x - 0.5},${e.y - 0.5}`, this.time);
                const t = 0.55;
                fx.glow.add({ x: e.x0, y: 0.6, z: e.y0, vx: (e.x - e.x0) / t, vz: (e.y - e.y0) / t, vy: 9.8 * t * 0.5 + 0.4 / t, g: 9.8, drag: 0, size: 0.2, life: t, color: RING[e.kind] ?? 0xffc93c });
                break;
            }
            case 'trainStrike': fx.debris(e.x, 0.3, e.y, [0xffffff, 0x8a90a4, 0xe2373f], 18, 5); this.kickNear(e, 1.2); break;
            case 'nitro': fx.ring(e.x, e.y, 0x5fc0ff, 1.6); if (mine) this.kick(e.p, 0.5); break;
            case 'bank': for (let i = 0; i < 3; i++) fx.sparks(e.x, 0.3, e.y, { n: 12, color: [0xffd040, 0xfff0a0, 0x7dff9a][i], speed: 2 + i, up: 5 }); fx.ring(e.x, e.y, 0xffd040, 2); break;
            case 'pump': if (e.splash) { fx.ring(e.x, e.y, 0x7dffb0, 1.4); fx.sparks(e.x, 0.3, e.y, { n: 8, color: 0x7dffb0 }); } break;
            case 'land': fx.smoke(e.x, 0.05, e.y, { n: 10, color: this.dustColor(), size: 0.16, spread: 0.3 }); if (mine) this.kick(e.p, 0.8); break;
            case 'launch': fx.smoke(e.x, 0.05, e.y, { n: 8, color: this.dustColor(), size: 0.14, spread: 0.3 }); break;
            case 'barrier': if (this.crossings[e.i]) this.crossings[e.i].broken = 1.2; fx.debris(e.x, 0.3, e.y, [0xf6f6fa, 0xe2373f], 9, 2.6); break;
            case 'mastDown': fx.explosion(e.x, 0.4, e.y, 1.6); fx.debris(e.x, 1, e.y, [0xc8433c, 0xf4f4f8, 0x5a6478], 24, 4); this.kick(undefined, 0.9); break;
            case 'heliDown': fx.explosion(e.x, 3, e.y, 1.5); fx.wreck(this.mesh('heli'), e.x, e.y, 1, 1.4); this.kick(undefined, 0.8); break;
            case 'bossDown': for (let i = 0; i < 4; i++) fx.explosion(e.x + Math.random() * 2 - 1, 0.3, e.y + Math.random() * 2 - 1, 2); this.kick(undefined, 2.2); this.flash(0xffffff, 0.8); break;
            case 'push': fx.smoke(e.x - DX[e.dir] * 0.4, 0.1, e.y - DY[e.dir] * 0.4, { n: 3, color: 0xd8c8a0 }); break;
            case 'secret': fx.sparks(e.x, 0.8, e.y, { n: 40, color: 0xff8af0, speed: 4, up: 7 }); fx.ring(e.x, e.y, 0xff8af0, 3, 0.8); break;
            case 'kick': if (mine) this.kick(e.p, e.amount); break;
            case 'bag': fx.ring(e.x, e.y, 0xffd040, 2); fx.sparks(e.x, 0.4, e.y, { n: 16 }); break;
            default:
        }
    }

    kickNear(e, amount) {
        for (const c of this.cams) {
            const d = Math.hypot(c.x - e.x, c.z - e.y);
            if (d < 10) c.kick = Math.min(2.2, c.kick + amount * (1 - d / 12));
        }
    }

    flash(color, amount) {
        if (this.flashes === false) return;
        this.flashColor = color;
        this.flashAmount = Math.max(this.flashAmount, amount);
    }

    // --- the frame -------------------------------------------------------------------

    render(dt) {
        const w = this.world;
        if (!w || !this.width) return;
        this.time += dt;
        this.frameNo = (this.frameNo ?? 0) + 1;
        shared.uTime.value = this.time;
        this.syncPlayers(dt);
        this.syncUnits(dt);
        this.syncTraffic(dt);
        this.syncThings(dt);
        this.syncRail(dt);
        for (const [k, a] of this.actors) {
            if (a.seen === this.frameNo) continue;
            this.scene.remove(a.g);
            this.actors.delete(k);
        }
        this.fx.update(dt);

        const look = w.region.look;
        this.storm += ((w.storm > 0 ? 1 : 0) - this.storm) * (1 - Math.exp(-dt * 1.2));
        this.scene.fog.near = look.fogNear * (1 - 0.35 * this.storm);
        this.scene.fog.far = look.fogFar * (1 - 0.46 * this.storm);
        this.heat += ((w.chase > 0 && w.stars >= 3 ? (w.stars - 2) / 3 : 0) - this.heat) * (1 - Math.exp(-dt * 2));
        this.flashAmount *= Math.exp(-dt * 9);

        const rects = this.rects(this.cams.length);
        this.renderer.info.autoReset = false;
        this.cams.forEach((c, i) => {
            const r = rects[i];
            const pw = Math.round(r.w * this.width), ph = Math.round(r.h * this.height);
            c.cam.aspect = pw / ph;
            const shift = this.width > this.height ? this.shift : 0;
            if (shift) c.cam.setViewOffset(pw, ph, -shift * pw, 0, pw, ph); else c.cam.clearViewOffset();
            c.cam.updateProjectionMatrix();
            this.moveCamera(c, dt);

            // Shadows follow the camera in whole texels, so edges don't crawl
            const step = 30 / 1536 * 4;
            const sx = Math.round(c.x / step) * step, sz = Math.round((c.z - 1) / step) * step;
            const d = look.sunDir;
            this.sun.target.position.set(sx, 0, sz);
            this.sun.position.set(sx + d[0] * 24, d[1] * 24, sz + d[2] * 24);
            if (this.level < 3) this.renderer.shadowMap.needsUpdate = this.level < 1 || this.frameNo % 2 === 0;

            // Cut buildings away from in front of the driver
            const a = this.actors.get(`p${c.index}`);
            const cut = shared.uCut.value;
            cut[1].w = 0;
            if (a) {
                vec.set(a.x, 0.2, a.z);
                const depth = -vec.clone().applyMatrix4(c.cam.matrixWorldInverse).z;
                vec.project(c.cam);
                cut[0].set(vec.x, vec.y, depth, 0.17);
            }
            shared.uAspect.value = c.cam.aspect;

            if (this.weather) {
                const u = this.weather.material.uniforms;
                u.time.value = this.time;
                u.center.value.set(c.x, 0, c.z);
                u.boost.value = 1 + this.storm * 2;
                if (look.weather === 'dust') { u.alpha.value = 0.3 + this.storm * 0.6; u.vel.value.x = 5 + this.storm * 14; }
            }
            // One picture pixel per `scale` screen pixels
            const scale = Math.max(1, Math.round((ph / 400) * this.pixel * [1, 1, 1.4, 1.8][this.level]));
            this.post.render(this.scene, c.cam, Math.ceil(pw / scale), Math.ceil(ph / scale),
                { x: Math.round(r.x * this.width), y: this.height - Math.round(r.y * this.height) - ph, width: pw, height: ph },
                { tint: look.tint, heat: this.heat, time: this.time, flash: this.flashAmount, flashColor: this.flashColor, palette: this.palette, grey: 0, bloomCut: look.night > 0.5 ? 0.62 : 0.95 });
        });
    }
}
