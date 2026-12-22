import * as THREE from 'three';

// The picture is drawn small and blown up with hard edges: 3D with pixel-art
// resolution. On the way it picks up one-pixel ink outlines where depth
// jumps, a soft bloom on anything bright, a dithered palette and the mood of
// the moment (wanted lights at the edges, a white hit flash, retro palettes).

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const BLUR = `varying vec2 vUv; uniform sampler2D tex; uniform vec2 dir; uniform float cut;
void main(){
    vec3 c = vec3(0.0); float w = 0.0;
    for (int i = -3; i <= 3; i++) {
        float k = exp(-float(i * i) / 5.0);
        vec3 s = texture2D(tex, vUv + dir * float(i)).rgb;
        c += max(s - cut, 0.0) * k; w += k;
    }
    gl_FragColor = vec4(c / w, 1.0);
}`;

const FINAL = `varying vec2 vUv;
uniform sampler2D tex, depth, bloom; uniform vec2 px; uniform float near, far;
uniform vec3 tint; uniform float heat, time, flash, vignette, grey; uniform vec3 flashColor; uniform int palette;
float z(vec2 uv){ float d = texture2D(depth, uv).r; return near * far / (far - d * (far - near)); }
float bayer(vec2 p){
    int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));
    int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
    return (float(m[y * 4 + x]) + 0.5) / 16.0 - 0.5;
}
vec3 ramp(float l, vec3 a, vec3 b, vec3 c, vec3 d){ return l < 0.25 ? a : l < 0.5 ? b : l < 0.75 ? c : d; }
void main(){
    vec3 c = texture2D(tex, vUv).rgb;
    float d0 = z(vUv);
    // Ink where the surface behind is well further away
    float e = 0.0;
    e = max(e, d0 - z(vUv + vec2(px.x, 0.0))); e = max(e, d0 - z(vUv - vec2(px.x, 0.0)));
    e = max(e, d0 - z(vUv + vec2(0.0, px.y))); e = max(e, d0 - z(vUv - vec2(0.0, px.y)));
    float ink = smoothstep(0.16, 0.34, e) * (1.0 - smoothstep(34.0, 52.0, d0));
    c *= 1.0 - ink * 0.62;
    c += texture2D(bloom, vUv).rgb * 0.85;
    c *= tint;
    // Filmic shoulder, then out to sRGB
    c = c * (1.0 + c * 0.16) / (1.0 + c * 0.42);
    c = pow(clamp(c * 1.12, 0.0, 1.0), vec3(1.0 / 2.2));
    c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.16 - grey);
    vec2 q = vUv - 0.5;
    float v = dot(q, q);
    c *= 1.0 - v * vignette;
    if (heat > 0.0) {
        float side = smoothstep(0.32, 0.52, abs(q.x)) + smoothstep(0.4, 0.55, abs(q.y)) * 0.5;
        float beat = sin(time * 9.0);
        vec3 siren = (q.x < 0.0 ? beat > 0.0 : beat <= 0.0) ? vec3(1.0, 0.1, 0.18) : vec3(0.12, 0.3, 1.0);
        c += siren * side * heat * 0.26;
    }
    c = mix(c, flashColor, flash);
    vec2 cell = vUv / px;
    float dither = bayer(floor(cell));
    c = floor(c * 26.0 + 0.5 + dither * 0.7) / 26.0;
    if (palette > 0) {
        float l = clamp(dot(c, vec3(0.32, 0.55, 0.13)) * 1.15 + dither * 0.2, 0.0, 0.999);
        if (palette == 1) c = ramp(l, vec3(.06,.22,.06), vec3(.19,.38,.19), vec3(.55,.67,.06), vec3(.61,.74,.06));
        else if (palette == 2) c = ramp(l, vec3(0.), vec3(.67,0.,.67), vec3(0.,.67,.67), vec3(1.));
        else c = ramp(l, vec3(.07,.03,.0), vec3(.42,.2,.0), vec3(.86,.5,.05), vec3(1.,.82,.4));
    }
    gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
    constructor(renderer) {
        this.renderer = renderer;
        this.scene = new THREE.Scene();
        this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
        this.quad.frustumCulled = false;
        this.scene.add(this.quad);
        const raw = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false });
        this.blur = raw(BLUR, { tex: { value: null }, dir: { value: new THREE.Vector2() }, cut: { value: 0 } });
        this.final = raw(FINAL, {
            tex: { value: null }, depth: { value: null }, bloom: { value: null }, px: { value: new THREE.Vector2() },
            near: { value: 1 }, far: { value: 100 }, tint: { value: new THREE.Vector3(1, 1, 1) }, heat: { value: 0 }, time: { value: 0 },
            flash: { value: 0 }, flashColor: { value: new THREE.Color(1, 1, 1) }, vignette: { value: 0.75 }, grey: { value: 0 }, palette: { value: 0 },
        });
        this.targets = new Map();
    }

    // A set of render targets per view size
    set(w, h) {
        const k = `${w}x${h}`;
        if (!this.targets.has(k)) {
            if (this.targets.size > 3) this.dispose();
            const main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
            main.depthTexture = new THREE.DepthTexture(w, h);
            main.depthTexture.type = THREE.UnsignedIntType;
            const bw = Math.max(1, w >> 1), bh = Math.max(1, h >> 1);
            const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
            this.targets.set(k, { main, a: new THREE.WebGLRenderTarget(bw, bh, opts), b: new THREE.WebGLRenderTarget(bw, bh, opts), w, h, bw, bh });
        }
        return this.targets.get(k);
    }

    pass(material, target) {
        this.quad.material = material;
        this.renderer.setRenderTarget(target);
        this.renderer.render(this.scene, this.camera);
    }

    // Draw `scene` through `camera` at w x h pixels into the rectangle
    // { x, y, width, height } of the canvas
    render(scene, camera, w, h, rect, mood) {
        const r = this.renderer;
        const t = this.set(w, h);
        r.setRenderTarget(t.main);
        r.setViewport(0, 0, w, h);
        r.setScissorTest(false);
        r.clear();
        r.render(scene, camera);

        const b = this.blur.uniforms;
        b.tex.value = t.main.texture;
        b.cut.value = mood.bloomCut ?? 0.72;
        b.dir.value.set(1.4 / t.bw, 0);
        this.pass(this.blur, t.a);
        b.tex.value = t.a.texture;
        b.cut.value = 0;
        b.dir.value.set(0, 1.4 / t.bh);
        this.pass(this.blur, t.b);

        const f = this.final.uniforms;
        f.tex.value = t.main.texture;
        f.depth.value = t.main.depthTexture;
        f.bloom.value = t.b.texture;
        f.px.value.set(1 / w, 1 / h);
        f.near.value = camera.near;
        f.far.value = camera.far;
        f.tint.value.set(...mood.tint);
        for (const k of ['heat', 'time', 'flash', 'grey', 'palette']) f[k].value = mood[k] ?? 0;
        f.flashColor.value.set(mood.flashColor ?? 0xffffff);
        r.setRenderTarget(null);
        r.setViewport(rect.x, rect.y, rect.width, rect.height);
        r.setScissor(rect.x, rect.y, rect.width, rect.height);
        r.setScissorTest(true);
        this.quad.material = this.final;
        r.render(this.scene, this.camera);
        r.setScissorTest(false);
    }

    dispose() {
        for (const t of this.targets.values()) { t.main.depthTexture.dispose(); t.main.dispose(); t.a.dispose(); t.b.dispose(); }
        this.targets.clear();
    }
}
