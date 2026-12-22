import * as THREE from 'three';

// Voxel puffs, sparks and debris: two pools of tumbling cubes, one lit and
// one glowing, plus skid marks and expanding rings.
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
const col = new THREE.Color();

class CubePool {
    constructor(scene, size, material) {
        this.size = size;
        this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, size);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3);
        this.mesh.frustumCulled = false;
        this.live = [];
        scene.add(this.mesh);
    }

    add(p) {
        if (this.live.length >= this.size) this.live.shift();
        this.live.push({ age: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, spin: Math.random() * 6, grow: 0, floor: 0.02, ...p });
    }

    update(dt) {
        this.live = this.live.filter((p) => (p.age += dt) < p.life);
        this.live.forEach((p, i) => {
            const k = Math.exp(-p.drag * dt);
            p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            if (p.y < p.floor && p.g > 0) { p.y = p.floor; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; }
            const t = p.age / p.life;
            const size = (p.size + p.grow * t) * (t > 0.65 ? (1 - t) / 0.35 : 1);
            e.set(p.spin * p.age, p.spin * p.age * 1.3, 0);
            m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e), s.setScalar(Math.max(0.001, size)));
            this.mesh.setMatrixAt(i, m4);
            col.set(p.color);
            if (p.to) col.lerp(new THREE.Color(p.to), t);
            this.mesh.setColorAt(i, col);
        });
        this.mesh.count = this.live.length;
        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.instanceColor.needsUpdate = true;
    }
}

const r = (a, b) => a + Math.random() * (b - a);

export class Fx {
    constructor(scene) {
        this.scene = scene;
        this.solid = new CubePool(scene, 700, new THREE.MeshLambertMaterial());
        this.solid.mesh.castShadow = false;
        this.glow = new CubePool(scene, 500, new THREE.MeshBasicMaterial({ toneMapped: false }));
        this.rings = [];
        this.ringGeo = new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2);

        const skid = new THREE.PlaneGeometry(0.1, 0.055).rotateX(-Math.PI / 2);
        this.skids = new THREE.InstancedMesh(skid, new THREE.MeshBasicMaterial({ color: 0x12121a, transparent: true, opacity: 0.42, depthWrite: false }), 600);
        this.skids.count = 0;
        this.skids.frustumCulled = false;
        this.skidAt = 0;
        scene.add(this.skids);

        this.wrecks = [];
        this.flash = new THREE.PointLight(0xffa040, 0, 9, 1.4);
        scene.add(this.flash);
    }

    smoke(x, y, z, { n = 1, color = 0xb8bcc8, size = 0.12, spread = 0.1, up = 0.6, life = 0.8 } = {}) {
        for (let i = 0; i < n; i++) {
            this.solid.add({
                x: x + r(-spread, spread), y: y + r(0, spread), z: z + r(-spread, spread), vx: r(-0.3, 0.3), vy: r(up * 0.5, up), vz: r(-0.3, 0.3),
                size: size * r(0.7, 1.2), grow: size * 0.9, life: life * r(0.7, 1.2), color, drag: 1.2,
            });
        }
    }

    sparks(x, y, z, { n = 10, color = 0xffd040, speed = 3, size = 0.06, up = 3 } = {}) {
        for (let i = 0; i < n; i++) {
            const a = r(0, 6.28), k = r(0.4, 1) * speed;
            this.glow.add({ x, y, z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: r(up * 0.4, up), g: 9, size: size * r(0.7, 1.3), life: r(0.35, 0.75), color });
        }
    }

    debris(x, y, z, colors, n = 14, power = 3.4) {
        for (let i = 0; i < n; i++) {
            const a = r(0, 6.28), k = r(0.3, 1) * power;
            this.solid.add({
                x, y: y + r(0, 0.2), z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: r(2, 5.5), g: 11, drag: 0.5,
                size: r(0.05, 0.15), life: r(0.8, 1.8), color: colors[i % colors.length], spin: r(4, 14),
            });
        }
    }

    explosion(x, y, z, radius = 1) {
        for (let i = 0; i < 26; i++) {
            const a = r(0, 6.28), k = r(0.4, 2.6) * radius;
            this.glow.add({ x, y: y + r(0, 0.3), z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: r(0.6, 3.2), drag: 3, size: r(0.16, 0.36) * Math.sqrt(radius), grow: -0.1, life: r(0.25, 0.6), color: 0xfff0a0, to: 0xff4a10 });
        }
        for (let i = 0; i < 16; i++) {
            const a = r(0, 6.28), k = r(0.2, 1.4) * radius;
            this.solid.add({ x, y: y + 0.2, z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: r(0.8, 2.2), drag: 1.6, size: r(0.16, 0.3), grow: 0.22, life: r(0.8, 1.6), color: 0x3a3844, to: 0x8a8890 });
        }
        this.sparks(x, y + 0.2, z, { n: 14, color: 0xffc060, speed: 5, up: 5 });
        this.ring(x, z, 0xffd080, radius * 1.9);
        this.flash.position.set(x, 1.2, z);
        this.flash.color.set(0xffa040);
        this.flash.intensity = 26;
    }

    ring(x, z, color, size = 1, time = 0.45) {
        const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.position.set(x, 0.1, z);
        this.scene.add(m);
        this.rings.push({ m, age: 0, time, size });
    }

    skid(x, z, angle) {
        e.set(0, -angle, 0);
        m4.compose(v.set(x, 0.012, z), q.setFromEuler(e), s.set(1, 1, 1));
        this.skids.setMatrixAt(this.skidAt, m4);
        this.skidAt = (this.skidAt + 1) % 600;
        this.skids.count = Math.min(600, this.skids.count + 1);
        this.skids.instanceMatrix.needsUpdate = true;
    }

    // A car knocked off the road: tumbles, bounces, is gone
    wreck(mesh, x, z, angle, power = 1) {
        mesh.position.set(x, 0.15, z);
        this.scene.add(mesh);
        this.wrecks.push({
            m: mesh, age: 0, vx: Math.cos(angle) * 3 * power + r(-1, 1), vz: Math.sin(angle) * 3 * power + r(-1, 1), vy: r(4, 6) * Math.sqrt(power),
            rx: r(-9, 9), ry: r(-5, 5), rz: r(-9, 9), smoke: 0,
        });
    }

    update(dt) {
        this.solid.update(dt);
        this.glow.update(dt);
        this.flash.intensity *= Math.exp(-dt * 8);
        for (const o of [...this.rings]) {
            o.age += dt;
            const t = o.age / o.time;
            o.m.scale.setScalar(0.2 + t * o.size);
            o.m.material.opacity = 1 - t;
            if (t >= 1) {
                this.scene.remove(o.m);
                o.m.material.dispose();
                this.rings.splice(this.rings.indexOf(o), 1);
            }
        }
        for (const w of [...this.wrecks]) {
            w.age += dt;
            w.vy -= 13 * dt;
            w.m.position.x += w.vx * dt;
            w.m.position.y += w.vy * dt;
            w.m.position.z += w.vz * dt;
            if (w.m.position.y < 0.1 && w.vy < 0) {
                w.m.position.y = 0.1;
                w.vy *= -0.45; w.vx *= 0.6; w.vz *= 0.6; w.rx *= 0.5; w.rz *= 0.5; w.ry *= 0.5;
                this.sparks(w.m.position.x, 0.1, w.m.position.z, { n: 4, speed: 2 });
            }
            w.m.rotation.x += w.rx * dt;
            w.m.rotation.y += w.ry * dt;
            w.m.rotation.z += w.rz * dt;
            w.smoke -= dt;
            if (w.smoke <= 0) { w.smoke = 0.07; this.smoke(w.m.position.x, w.m.position.y + 0.2, w.m.position.z, { color: 0x4a4854, size: 0.14 }); }
            if (w.age > 1.7) {
                this.explosionSmall(w.m.position.x, w.m.position.z);
                this.scene.remove(w.m);
                this.wrecks.splice(this.wrecks.indexOf(w), 1);
            }
        }
    }

    explosionSmall(x, z) {
        this.sparks(x, 0.2, z, { n: 8, color: 0xffa040, speed: 2.4 });
        this.smoke(x, 0.2, z, { n: 6, color: 0x5a5864, size: 0.18, spread: 0.2 });
    }
}

// Rain, snow, dust or embers, drifting through a box that follows the camera.
// All the movement is in the vertex shader.
export function weatherMesh(kind) {
    const N = { rain: 900, snow: 700, dust: 380, embers: 170, mist: 140 }[kind] ?? 0;
    if (!N) return null;
    const lines = kind === 'rain';
    const pos = new Float32Array(N * (lines ? 2 : 1) * 3), tip = new Float32Array(N * (lines ? 2 : 1)), seed = new Float32Array(N * (lines ? 2 : 1));
    for (let i = 0; i < N; i++) {
        const p = [Math.random(), Math.random(), Math.random()], k = Math.random();
        for (let j = 0; j < (lines ? 2 : 1); j++) {
            const n = lines ? i * 2 + j : i;
            pos.set(p, n * 3);
            tip[n] = j;
            seed[n] = k;
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const P = {
        rain: { vel: [-1.6, -17, 1], color: 0xa8c0ff, alpha: 0.34, size: 1 },
        snow: { vel: [-0.8, -1.5, 0.5], color: 0xffffff, alpha: 0.95, size: 2 },
        dust: { vel: [5, -0.2, 0.8], color: 0xffe0a8, alpha: 0.5, size: 2 },
        embers: { vel: [0.6, 1.3, -0.3], color: 0xffa040, alpha: 0.95, size: 2 },
        mist: { vel: [0.5, 0.05, 0.1], color: 0xffe8d0, alpha: 0.35, size: 2 },
    }[kind];
    const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        blending: kind === 'embers' || kind === 'rain' ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: {
            time: { value: 0 }, center: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3(...P.vel) },
            color: { value: new THREE.Color(P.color) }, alpha: { value: P.alpha }, size: { value: P.size }, boost: { value: 1 },
        },
        vertexShader: `attribute float tip, seed; uniform float time, size, boost; uniform vec3 center, vel; varying float a;
            void main(){
                vec3 box = vec3(30.0, 11.0, 26.0);
                vec3 p = position * box + vel * time * (0.7 + seed * 0.6);
                p.x += sin(time * (0.6 + seed) + seed * 40.0) * 0.5;
                p = mod(p - center, box) - box * vec3(0.5, 0.0, 0.5) + vec3(center.x, 0.0, center.z);
                p += tip * normalize(vel) * -0.55;
                a = seed;
                gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
                gl_PointSize = size + step(0.8, seed) + boost - 1.0;
            }`,
        fragmentShader: 'uniform vec3 color; uniform float alpha; varying float a; void main(){ gl_FragColor = vec4(color, alpha * (0.5 + a * 0.5)); }',
    });
    const mesh = lines ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
    mesh.frustumCulled = false;
    return mesh;
}
