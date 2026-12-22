import * as THREE from 'three';
import { vehicleGeometry } from './vehicles';
import { solidMaterial, shared } from './builder';
import { Post } from './post';

// One car on a slowly turning plate, for the garage screen
export class Turntable {
    constructor(canvas) {
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
        this.renderer.shadowMap.enabled = true;
        this.post = new Post(this.renderer);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x171527);
        this.camera = new THREE.PerspectiveCamera(26, 1.6, 1, 20);
        this.camera.position.set(0, 1.75, 3.1);
        this.camera.lookAt(0, 0.12, 0);
        const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
        sun.position.set(-2, 4, 2.5);
        sun.castShadow = true;
        sun.shadow.mapSize.set(512, 512);
        Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 10 });
        sun.shadow.normalBias = 0.02;
        const back = new THREE.DirectionalLight(0x6a8cff, 1.4);
        back.position.set(3, 1.5, -3);
        this.scene.add(sun, back, new THREE.HemisphereLight(0x8a90d8, 0x4a3040, 1.3));
        this.plate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.12, 24), new THREE.MeshLambertMaterial({ color: 0x3a3654, flatShading: true }));
        this.plate.position.y = -0.061;
        this.plate.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.015, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc83d }));
        rim.position.y = -0.02;
        this.scene.add(this.plate, rim);
        this.mat = solidMaterial({});
        this.spin = 0.6;
        this.size(canvas.clientWidth || 480, canvas.clientHeight || 300);
        let last = performance.now();
        const loop = (now) => {
            if (!canvas.isConnected) { this.renderer.dispose(); this.post.dispose?.(); return; }
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            this.spin += dt * 0.7;
            if (this.car) this.car.rotation.y = this.spin;
            this.hop = Math.max(0, (this.hop ?? 0) - dt * 2.6);
            if (this.car) this.car.position.y = Math.sin(this.hop * Math.PI) * 0.16;
            const night = shared.uNight.value, cut = shared.uCut.value[0].w;
            shared.uNight.value = 0.8;
            shared.uCut.value[0].w = 0;
            this.post.render(this.scene, this.camera, Math.ceil(this.w / 3), Math.ceil(this.h / 3), { x: 0, y: 0, width: this.w, height: this.h },
                { tint: [1, 1, 1], heat: 0, time: now / 1000, flash: 0, palette: this.palette ?? 0, grey: this.locked ? 1 : 0, bloomCut: 0.95 });
            shared.uNight.value = night;
            shared.uCut.value[0].w = cut;
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    size(w, h) {
        this.w = w;
        this.h = h;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    show(car, hex, locked = false) {
        if (this.car) this.scene.remove(this.car);
        this.car = new THREE.Mesh(vehicleGeometry(car, hex), this.mat);
        this.car.castShadow = this.car.receiveShadow = true;
        this.locked = locked;
        this.hop = 1;
        this.scene.add(this.car);
    }
}
