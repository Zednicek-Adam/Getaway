// All the GLSL. Inside the low-res targets row 0 is the top of the screen, so
// gl_FragCoord.xy is an art pixel with y running south, like everything else in the game.
// uOrg is the whole-pixel world position of that top-left pixel.

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp usampler2D;
`;

const COMMON = `${HEAD}
uniform vec2 uOrg;
uniform vec2 uRes;
uniform float uTime;
uniform float uTiles0;  // the world is this many tiles each way
uniform float uBlock;   // one square of the power grid, px
float bayer(ivec2 p) {
    p &= 3;
    int x = p.x ^ p.y;
    return (float(((x & 1) << 3) | ((p.y & 1) << 2) | (x & 2) | ((p.y & 2) >> 1)) + .5) / 16.;
}
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float hash2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 normalOf(vec4 g) { vec2 n = (g.rg * 255. - 128.) / 127.; return vec3(n, sqrt(max(0., 1. - dot(n, n)))); }
float max3(vec3 c) { return max(c.r, max(c.g, c.b)); }
`;

// What the city grid gives a point: 1 when its block has power, or once the wave has
// passed it. Things strike like old tubes: a few stutters, too bright, then steady.
const POWER = `
uniform float uPower[81];
uniform vec4 uWave[4];
float strike(float past, float seed) {
    if (past < 0.) return 0.;
    float f = hash1(floor(past / 6.) + floor(seed * 97.));
    float on = past < 90. ? step(.55 - past * .005, f) : 1.;
    return on * (1. + 1.5 * exp(-past / 60.));
}
float powerAt(int block, vec2 at, float seed) {
    if (block < 0 || block > 80) return 0.;
    float v = uPower[block];
    for (int i = 0; i < 4; i++)
        if (int(uWave[i].w) == block && v < 1.) v = max(v, strike(uWave[i].z - distance(at, uWave[i].xy), seed));
    return v;
}
int blockAt(vec2 w) { ivec2 b = ivec2(floor(w / uBlock)); return any(lessThan(b, ivec2(0))) || any(greaterThan(b, ivec2(8))) ? -1 : b.y * 9 + b.x; }
`;

const SHADOW = `
uniform sampler2D uOcc;
uniform vec2 uOccOrg;
uniform vec2 uOccSize;
// March from a surface to a light across the height map. Things the ray starts inside
// (a car lighting its own bonnet) don't count until it has been in the open.
float shadow(vec3 a, vec3 b, float jitter, float stepLen, int most) {
    vec3 d = b - a;
    float len = length(d.xy);
    int n = clamp(int(len / stepLen), 2, most);
    float clear = texture(uOcc, (a.xy - uOccOrg) / uOccSize).r * 255. - a.z <= 1. ? 1. : 0., sh = 1.;
    for (int i = 0; i < n; i++) {
        float t = (float(i) + .25 + jitter * .6) / float(n);
        if ((1. - t) * len < 5.) break;
        vec3 q = a + d * t;
        float over = texture(uOcc, (q.xy - uOccOrg) / uOccSize).r * 255. - q.z;
        if (over <= 1.) clear = 1.;
        else if (clear > 0.) { sh = min(sh, 1. - over / 5.); if (sh <= 0.) return 0.; }
    }
    return sh;
}
// How many pixels of houses lie between a light and a point, both on the ground
float buried(vec2 from, vec2 to, int most) {
    float len = distance(from, to);
    int n = clamp(int(len / 5.) + 1, 2, most);
    float deep = 0.;
    for (int i = 0; i < n; i++) {
        vec2 q = mix(from, to, (float(i) + .5) / float(n));
        if (distance(q, from) > 20.) deep += step(15., texture(uOcc, (q - uOccOrg) / uOccSize).r * 255.);
    }
    return deep * len / float(n);
}
`;

export const QUAD_VS = `${HEAD}
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// ---------------------------------------------------------------- height map for shadows

export const OCC_TILES_FS = `${HEAD}
uniform sampler2D uHeights;
uniform vec2 uOccOrg;
uniform float uTiles0;
out vec4 o;
void main() {
    ivec2 t = ivec2(floor((uOccOrg + gl_FragCoord.xy * 4.) / 16.));
    o = vec4(all(greaterThanEqual(t, ivec2(0))) && all(lessThan(t, ivec2(uTiles0))) ? texelFetch(uHeights, t, 0).r : 0.);
}`;

export const OCC_BOX_VS = `${HEAD}
layout(location=0) in vec4 aBox;   // x, y, half length, half width
layout(location=1) in vec2 aMore;  // angle, height
uniform vec2 uOccOrg;
uniform vec2 uOccSize;
flat out float vH;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    vec2 f = vec2(cos(aMore.x), sin(aMore.x));
    vec2 w = aBox.xy + f * c.x * aBox.z + vec2(-f.y, f.x) * c.y * aBox.w;
    vH = aMore.y / 255.;
    gl_Position = vec4((w - uOccOrg) / uOccSize * 2. - 1., 0., 1.);
}`;
export const OCC_BOX_FS = `${HEAD}
flat in float vH; out vec4 o; void main() { o = vec4(vH); }`;

// ---------------------------------------------------------------- ground

export const GROUND_FS = `${COMMON}${POWER}
uniform usampler2D uIdx;
uniform usampler2D uKind;
uniform usampler2D uTiles;
uniform sampler2D uGC;
uniform sampler2D uGN;
uniform sampler2D uGE;
uniform sampler2D uNoise;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
void main() {
    ivec2 wp = ivec2(uOrg) + ivec2(gl_FragCoord.xy);
    vec2 w = vec2(wp) + .5;
    ivec2 t = wp >> 4, l = wp & 15;
    bool inside = all(greaterThanEqual(t, ivec2(0))) && all(lessThan(t, ivec2(uTiles0)));
    ivec2 tc = clamp(t, ivec2(0), ivec2(uTiles0 - 1.));
    uvec2 id = texelFetch(uIdx, tc, 0).rg;
    uint kind = texelFetch(uKind, tc, 0).r;
    vec4 c = vec4(.12, .13, .2, 1.), n = vec4(.502, .502, 0., .502), e = vec4(0.);
    if (id.r > 0u) {
        ivec2 at = ivec2(texelFetch(uTiles, ivec2(int(id.r - 1u) & 255, int(id.r - 1u) >> 8), 0).rg) + l;
        c = texelFetch(uGC, at, 0); n = texelFetch(uGN, at, 0); e = texelFetch(uGE, at, 0);
    }
    if (id.g > 0u) {
        ivec2 at = ivec2(texelFetch(uTiles, ivec2(int(id.g - 1u) & 255, int(id.g - 1u) >> 8), 0).rg) + l;
        vec4 over = texelFetch(uGC, at, 0);
        if (over.a > .5) { c = over; n = texelFetch(uGN, at, 0); e = texelFetch(uGE, at, 0); }
    }
    bool water = n.a > .995 || (id.r == 0u && kind == 7u);
    float gloss = water ? 1. : clamp((n.a * 255. - 128.) / 122., 0., 1.) * .9;
    vec2 nxy = (n.rg * 255. - 128.) / 127.;
    if (water) {
        // Flat water with short bright strokes that drift, stepped to whole pixels
        float ch = texture(uNoise, (w * vec2(1.2, 6.) + uTime * vec2(-9., 5.)) / 256.).g;
        nxy = vec2(0.);
        c.rgb *= ch > .8 ? 1.75 : ch > .7 ? 1.3 : 1.;
    }
    // The world ends in the dark
    vec2 past = max(max(-w, w - uTiles0 * 16.), 0.);
    if (!inside) c.rgb = mix(vec3(.035, .04, .07), c.rgb, exp(-max(past.x, past.y) / 14.));
    if (kind == 14u) {
        float flow = texture(uNoise, (w + vec2(uTime * 7., uTime * 2.)) / 128.).r;
        e.rgb *= .55 + flow * .9;
    }
    float glow = e.a > .75 ? min(1., .7 * powerAt(blockAt(w), w, hash2(vec2(t)))) : 1.;
    o0 = vec4(c.rgb, gloss);
    o1 = vec4((nxy * 127. + 128.) / 255., n.b, 0.);
    o2 = vec4(e.rgb * glow, 1.);
}`;

// ---------------------------------------------------------------- flat things painted on the ground

export const DECAL_VS = `${COMMON}
layout(location=0) in vec4 aBox;   // x, y, half length, half width
layout(location=1) in vec4 aMore;  // angle, strength, shape, spare
out vec2 vUv; flat out vec4 vMore; flat out vec2 vHalf;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    vec2 f = vec2(cos(aMore.x), sin(aMore.x));
    vec2 w = aBox.xy + f * c.x * aBox.z + vec2(-f.y, f.x) * c.y * aBox.w;
    vUv = c; vMore = aMore; vHalf = aBox.zw;
    gl_Position = vec4((w - uOrg) / uRes * 2. - 1., 0., 1.);
}`;
// Darkens the ground: blob shadows (shape 0) and tyre marks (shape 1)
export const DECAL_FS = `${COMMON}
in vec2 vUv; flat in vec4 vMore; flat in vec2 vHalf; out vec4 o;
void main() {
    float b = bayer(ivec2(uOrg) + ivec2(gl_FragCoord.xy));
    float k = vMore.y;
    if (vMore.z < .5) {
        float d = 1. - length(vUv);
        k *= step(.12, d);
    } else k *= step(b * .8, 1.15 - abs(vUv.y));
    if (k <= 0.) discard;
    o = vec4(vec3(1. - k), 1.);
}`;

export const TRAIL_VS = `${COMMON}
layout(location=0) in vec4 aPoint; // x, y, distance along, -1..1 across
out vec2 vAt;
void main() {
    vAt = aPoint.zw;
    gl_Position = vec4((aPoint.xy - uOrg) / uRes * 2. - 1., 0., 1.);
}`;
// Light running along the road: a faint lane with bright arrowheads flowing forward
export const TRAIL_FS = `${COMMON}
in vec2 vAt; uniform vec3 uColor; uniform float uLength; uniform float uWidth; out vec4 o;
void main() {
    float s = vAt.x, v = abs(vAt.y) * uWidth;
    float ends = smoothstep(14., 52., s) * smoothstep(0., 30., uLength - s) * (1. - .45 * smoothstep(220., 520., s));
    float at = mod(s - uTime * 58. + v * .9, 30.);
    float head = (at < 6. && v < 6.5) ? 1. : 0.;
    float tail = (v < 2. && at > 6. && at < 17.) ? .35 * (1. - (at - 6.) / 11.) : 0.;
    float b = bayer(ivec2(uOrg) + ivec2(gl_FragCoord.xy));
    float lane = v < 8. ? .10 + .07 * step(b, 1. - v / 8.) : 0.;
    float pulse = .8 + .35 * sin((s - uTime * 130.) * .024);
    float k = (max(head, tail) * pulse + lane) * step(b, ends * 1.05);
    if (k <= .01) discard;
    o = vec4(uColor * min(k, 1.), 1.);
}`;

export const GOAL_VS = `${COMMON}
layout(location=0) in vec4 aBox;   // x, y, r, fill
layout(location=1) in vec4 aColor; // rgb, style
out vec2 vP; flat out vec4 vBox; flat out vec4 vColor;
uniform float uColumn;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 w;
    if (uColumn > .5) w = aBox.xy + vec2((c.x * 2. - 1.) * aBox.z, -c.y * 170.);
    else w = aBox.xy + (c * 2. - 1.) * (aBox.z + 8.);
    vP = uColumn > .5 ? vec2(c.x * 2. - 1., c.y) : w - aBox.xy;
    vBox = aBox; vColor = aColor;
    float depth = 1. - (aBox.y + 2. - uOrg.y + 1024.) / 4096.;
    gl_Position = vec4((w - uOrg) / uRes * 2. - 1., uColumn > .5 ? depth * 2. - 1. : 0., 1.);
}`;
export const GOAL_FS = `${COMMON}
in vec2 vP; flat in vec4 vBox; flat in vec4 vColor; uniform float uColumn; out vec4 o;
void main() {
    float b = bayer(ivec2(uOrg) + ivec2(gl_FragCoord.xy));
    vec3 c = vColor.rgb;
    if (vColor.a > 1.5) {
        // A turn you called: two chevrons painted on the road, running the way you will go
        if (uColumn > .5) discard;
        int d = int(vColor.a - 1.5);
        vec2 q = d == 0 ? vec2(vP.x, -vP.y) : d == 1 ? vec2(vP.y, vP.x) : d == 2 ? vP : vec2(vP.y, -vP.x);
        float run = q.y + 14. - mod(uTime * 26., 13.), near2 = abs(q.x) + 0.;
        float bar = mod(run + near2, 13.);
        float k = (bar < 5. && near2 < 13. && abs(q.y) < 17.) ? 1. : 0.;
        k *= step(b * .8, 1.2 - abs(q.y) / 17.);
        if (k <= .01) discard;
        o = vec4(c * k, 1.);
        return;
    }
    if (uColumn > .5) {
        // A soft shaft of light, brighter at its edges like a tube, thinning upwards
        float x = abs(vP.x);
        float k = (.22 + .4 * smoothstep(.4, .92, x)) * (1. - smoothstep(.92, 1., x)) * pow(1. - vP.y, 2.4) * 1.25;
        float rise = .75 + .5 * step(.72, fract(vP.y * 5. - uTime * .7 + hash1(floor(vP.x * 5.)) ));
        k *= rise;
        k = floor(k * 26. + b) / 26.;
        o = vec4(c * k * .5, 1.);
        return;
    }
    float r = vBox.z, l = length(vP), ang = atan(vP.y, vP.x);
    float beat = .5 + .5 * sin(uTime * 3.2);
    float rim = 1. - smoothstep(1., 2.2, abs(l - r));
    float dash = step(.32, fract(ang / 6.28318 * floor(r * .42) * .5 + uTime * .22));
    float inner = 1. - smoothstep(.6, 1.4, abs(l - (r - 5.)));
    float wave = 1. - smoothstep(0., 3., abs(l - r * fract(uTime * .55)));
    float full = vBox.w > 0. && l < r - 3. && fract(ang / 6.28318 + .25) < vBox.w ? .62 : 0.;
    float disc = l < r ? .07 + .13 * step(b, l / r * l / r) : 0.;
    float k = rim * (.85 + .4 * beat) + inner * dash * .8 + wave * .3 * step(l, r) * (1. - fract(uTime * .55)) + disc + full;
    if (vColor.a > .5) k += (abs(abs(vP.x) - abs(vP.y)) < 1.6 && l < r * .45) ? .8 : 0.; // smash: a cross
    k += (1. - smoothstep(r, r + 8., l)) * .12 * step(r, l);
    if (k <= .01) discard;
    o = vec4(c * min(k, 1.), 1.);
}`;

// ---------------------------------------------------------------- sprites

export const SPRITE_VS = `${COMMON}
layout(location=0) in vec4 aPos;   // x, y, z, sort y
layout(location=1) in vec4 aRect;  // atlas u, v, w, h
layout(location=2) in vec4 aMisc;  // anchor x, y, flip, block
layout(location=3) in vec4 aP1;    // paint 1, own glow
layout(location=4) in vec4 aP2;    // paint 2, mains (-1 = ask the block)
layout(location=5) in vec4 aTint;
layout(location=6) in vec4 aFx;    // seed, sway, cut, order
out vec2 vT;
flat out vec4 vRect; flat out vec4 vP1; flat out vec4 vP2; flat out vec4 vTint; flat out vec4 vFx; flat out vec3 vBase; flat out vec2 vFlip;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 size = aRect.zw;
    vec2 at = floor(vec2(aPos.x, aPos.y - aPos.z) + .5);
    at -= vec2(aMisc.z > .5 ? size.x - 1. - aMisc.x : aMisc.x, aMisc.y);
    vT = vec2(aMisc.z > .5 ? 1. - c.x : c.x, c.y) * size;
    vRect = aRect; vP1 = aP1; vP2 = aP2; vTint = aTint; vFx = aFx;
    vBase = vec3(aPos.y, aPos.z, aMisc.w); vFlip = vec2(aMisc.z > .5 ? -1. : 1., aMisc.y);
    float depth = 1. - (aPos.w + aFx.w - uOrg.y + 1024.) / 4096.;
    gl_Position = vec4((at + c * size - uOrg) / uRes * 2. - 1., depth * 2. - 1., 1.);
}`;
export const SPRITE_FS = `${COMMON}${POWER}
in vec2 vT;
flat in vec4 vRect; flat in vec4 vP1; flat in vec4 vP2; flat in vec4 vTint; flat in vec4 vFx; flat in vec3 vBase; flat in vec2 vFlip;
uniform sampler2D uC;
uniform sampler2D uN;
uniform sampler2D uE;
uniform vec3 uCut;      // screen x, y of what must stay visible, radius
uniform float uOutline;
uniform vec3 uKey;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
bool solidAt(ivec2 t) { return all(greaterThanEqual(t, ivec2(0))) && all(lessThan(t, ivec2(vRect.zw))) && texelFetch(uC, ivec2(vRect.xy) + t, 0).a > .5; }
// Paint: the key's value is the shade. Shadows lean cool, highlights lean to white
vec3 paint(vec3 p, float v) {
    vec3 c = p * min(v * 1.25, 1.);
    c = mix(c * vec3(.82, .86, 1.12), c, smoothstep(.15, .6, v));
    return mix(c, vec3(1.), smoothstep(.72, 1., v) * .55);
}
void main() {
    ivec2 t = ivec2(floor(vT));
    // Leaves move, trunks don't: rows shift by whole pixels, more towards the top
    if (vFx.y > 0.) {
        float up = clamp((vFlip.y - float(t.y)) / vRect.w, 0., 1.);
        t.x += int(floor(sin(uTime * 1.3 + vFx.x * 40. + float(t.y) * .09) * vFx.y * up * up * 2.2 + .5));
    }
    if (!solidAt(t)) discard;
    ivec2 p = ivec2(gl_FragCoord.xy);
    ivec2 at = ivec2(vRect.xy) + t;
    vec4 n = texelFetch(uN, at, 0);
    if (uOutline > .5) {
        if (solidAt(t + ivec2(1, 0)) && solidAt(t - ivec2(1, 0)) && solidAt(t + ivec2(0, 1)) && solidAt(t - ivec2(0, 1))) discard;
        o0 = vec4(0.); o1 = vec4(0.);
        o2 = vec4(mix(uKey, vec3(1.), .5) * .55, 1.);
        return;
    }
    if (vFx.z > 0. && n.b * 255. > 7.) {
        float d = length((vec2(p) - uCut.xy) * vec2(1., 1.12)) / uCut.z;
        if (bayer(p) < (1. - smoothstep(.62, 1., d)) * .97 * vFx.z) discard;
    }
    vec4 c = texelFetch(uC, at, 0);
    vec4 e = texelFetch(uE, at, 0);
    if (c.r > .02 && c.g == 0. && abs(c.r - c.b) < .002) c.rgb = paint(vP1.rgb, c.r);
    else if (c.g > .02 && c.r == 0. && abs(c.g - c.b) < .002) c.rgb = paint(vP2.rgb, c.g);
    c.rgb = mix(c.rgb, vTint.rgb, vTint.a);
    float power = vP1.a;
    if (e.a > .75) power = vP2.a >= 0. ? vP2.a : min(1.4, powerAt(int(vBase.z), vec2(uOrg.x + float(p.x), vBase.x), vFx.x + hash2(floor(vec2(t) / vec2(14., 18.)))));
    float gloss = clamp((n.a * 255. - 128.) / 122., 0., 1.) * .9;
    o0 = vec4(c.rgb, gloss);
    float nx = ((n.r * 255. - 128.) * vFlip.x + 128.) / 255.;
    // The last channel says whose pixel this is: 0 the ground, anything else a thing. The outlines need it
    o1 = vec4(nx, n.g, min(1., n.b + vBase.y / 255.), vFx.x < 0. ? 1. : .08 + .84 * fract(vFx.x));
    o2 = vec4(e.rgb * power * .7, 1.);
}`;

// ---------------------------------------------------------------- lights

export const LIGHT_VS = `${COMMON}
layout(location=0) in vec4 aPos;   // x, y, z, radius
layout(location=1) in vec4 aColor; // rgb * intensity, casts shadows
layout(location=2) in vec4 aCone;  // direction, tan of the half angle (0 = all round), softness
layout(location=3) in vec4 aRect;  // what it can reach, in screen pixels before uOrg
layout(location=4) in vec2 aMore;  // half the gap between a pair of headlights, halo size
flat out vec4 vPos; flat out vec4 vColor; flat out vec4 vCone; flat out vec2 vMore;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vPos = aPos; vColor = aColor; vCone = aCone; vMore = aMore;
    gl_Position = vec4((mix(aRect.xy, aRect.zw, c) - uOrg) / uRes * 2. - 1., 0., 1.);
}`;
export const LIGHT_FS = `${COMMON}${SHADOW}
flat in vec4 vPos; flat in vec4 vColor; flat in vec4 vCone; flat in vec2 vMore;
uniform sampler2D uG0;
uniform sampler2D uG1;
uniform sampler2D uNoise;
uniform float uSteps;
uniform float uLampShadows;
layout(location=0) out vec4 oL;    // light on the surface; alpha: somebody is looking here
layout(location=1) out vec4 oA;    // light in the air in front of it; alpha: here the night gives the colours back
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 g = texelFetch(uG1, p, 0);
    float z = g.b * 255.;
    vec2 s = uOrg + vec2(p) + .5;
    vec3 P = vec3(s.x, s.y + z, z);
    vec3 d = vPos.xyz - P;
    float flat2 = length(d.xy);
    if (vColor.a > 1.5 && vColor.a < 2.5) {
        // Somebody looking: exactly what the rules say they can see, edge and all
        float fw = dot(-d.xy, vCone.xy), sd = dot(-d.xy, vec2(-vCone.y, vCone.x));
        if (g.a > .04 || flat2 > vPos.w || (vCone.z > 0. && (fw < 0. || abs(sd) > fw * vCone.z))) discard;
        if (shadow(P + vec3(0., 3., 1.), vPos.xyz, .5, 3., int(uSteps) * 2) < .5) discard;   // 3 px south, or it leaks under walls
        oL = vec4(0., 0., 0., 1.);
        oA = vec4(vColor.rgb * 6., 0.);
        return;
    }
    if (vColor.a > 2.5) {
        // Lamps and headlights in the night, drawn on the plan of the city and not on its surfaces: whatever stands in
        // the light gets its colours back, roof and all, and the heart of it is bright. Houses stop it after a few steps
        float fw = dot(-d.xy, vCone.xy), sd = abs(dot(-d.xy, vec2(-vCone.y, vCone.x))) - vMore.x;
        bool beam = vCone.z > 0., on = flat2 < vPos.w && max3(vColor.rgb) > .25;
        if (beam) on = on && fw > 0. && sd < fw * vCone.z;
        if (on && vMore.x >= 0.) on = buried(vPos.xy, P.xy, max(int(uSteps), 32)) < (z > 5. ? 52. : 17.);
        bool core = on && z < 34. && (beam ? flat2 < vPos.w * .86 && sd < fw * vCone.z * vCone.w : flat2 < vPos.w * vCone.w);
        float l = beam ? 1. : length(s - vec2(vPos.x, vPos.y - vPos.z)) / max(vMore.y, .01);   // the glow round a bulb
        oL = vec4(core ? vColor.rgb : vec3(0.), 0.);
        oA = vec4(vColor.rgb * (core && beam && z < 12. ? 1. : l < 1. ? (1. - l) * (1. - l) : 0.), on ? 1. : 0.);
        return;
    }
    float q = length(d) / vPos.w;
    float at = q < 1. ? (1. - q * q) * (1. - q * q) : 0.;
    bool cone = vCone.z > 0.;
    // Under a street lamp the pool has a bright heart
    float shape = !cone && vPos.z > 18. ? .82 + .75 * smoothstep(.42, .05, flat2 / vPos.w) : 1.;
    if (cone) {
        vec2 r = -d.xy;
        float fw = dot(r, vCone.xy), sd = dot(r, vec2(-vCone.y, vCone.x));
        if (fw < -3.) discard;
        float lo = vCone.z * (1. - vCone.w), hi = vCone.z * (1. + vCone.w * .6), run = max(fw + 5., 1.);
        float a = 1. - smoothstep(lo, hi, abs(sd - vMore.x) / run);
        float b = 1. - smoothstep(lo, hi, abs(sd + vMore.x) / run);
        shape = vMore.x > 0. ? (a + b) * .62 : a;
        shape *= smoothstep(-3., 6., fw) * (1. + .9 * exp(-fw / 46.));
        shape *= 1. - smoothstep(.16, .5, (z - vPos.z - 8.) / max(fw, 30.));
    }
    vec3 L = vec3(0.);
    float sh = 1.;
    float lum = max3(vColor.rgb);
    if (at * shape > .002) {
        vec3 n = normalOf(g);
        if (vColor.a > .5 && (cone || uLampShadows > .5)) {
            vec3 from = P + vec3(n.xy * 3.5, 1.);
            sh = shadow(from, vPos.xyz, bayer(ivec2(uOrg) + p), cone ? 5.5 : 7., int(uSteps));
            sh = mix(cone ? .03 : .12, 1., sh);
        }
        // Low lamps would graze flat ground to nothing, so tilt them up, unless we look
        // down on them from a roof
        float lift = (.46 * flat2 + 3.) * clamp((vPos.z + 8. - z) / 14., 0., 1.);
        vec3 dir = normalize(vec3(d.xy, max(d.z, lift)));
        float nl = clamp((dot(n, dir) + .16) / 1.16, 0., 1.);
        float k = at * shape * nl * sh;
        vec3 c = vColor.rgb / max(lum, .001);
        vec3 edge = c * sqrt(c) * vec3(1., .85, .9) + vec3(.02, 0., .06);
        vec3 core = mix(c, vec3(1., .95, .82), .3);
        c = mix(edge, mix(c, core, smoothstep(.55, .95, at)), smoothstep(.0, .45, at));
        L = c * lum * k;
    }
    oL = vec4(L, 0.);
    // The air: a halo round the bulb, a tent of light under it, or the beam itself
    float air;
    if (cone) air = shape * at * sh * (1. - smoothstep(9., 26., z)) * .55;
    else {
        vec2 v = s - vec2(vPos.x, vPos.y - vPos.z);
        float hr = vMore.y;
        float l = length(v) / hr;
        float halo = l < 1. ? (1. - l) * (1. - l) : 0.;
        float tent = 0.;
        if (v.y > 0. && vPos.z > 20.) {
            float w = v.y * .85 + 3.;
            tent = (1. - smoothstep(.35, 1., abs(v.x) / w)) * max(0., 1. - v.y / (vPos.z * 1.35)) * .3;
        }
        air = halo + tent + at * .22 * (1. - smoothstep(16., 60., z - vPos.z));
        if (P.y > vPos.y + 10. && z > 8.) air *= .05; // something stands in front of it
    }
    oA = vec4(vColor.rgb * air, 0.);
}`;

// ---------------------------------------------------------------- putting it together

// Every colour on the screen is one of the palette's. The table is made in palette.js
const SNAP = `
uniform sampler2D uLut;
vec3 snap(vec3 c) {
    ivec3 q = ivec3(clamp(c, 0., 1.) * 31. + .5);
    return texelFetch(uLut, ivec2(q.r + q.b * 32, q.g), 0).rgb;
}
`;

// Flat colour under hard steps of light. Rooms have two: in the shade or lit. The city at night has three: the dark,
// where everything is the same deep blue, then the true colours, then full light
export const SCENE_FS = `${COMMON}
uniform sampler2D uG0;
uniform sampler2D uG1;
uniform sampler2D uG2;
uniform sampler2D uL0;
uniform sampler2D uL1;
uniform sampler2D uNoise;
uniform vec3 uSunDir;
uniform float uShade;   // how bright the shade is, 0..1
uniform vec3 uMood;     // its tint, 1 = none
uniform float uAurora;
uniform float uFlash;
uniform float uAir;
uniform float uNight;   // 1 in the streets after dark
uniform vec3 uGloom;    // the colour of that dark
layout(location=0) out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 g0 = texelFetch(uG0, p, 0), g1 = texelFetch(uG1, p, 0), l0 = texelFetch(uL0, p, 0), l1 = texelFetch(uL1, p, 0);
    vec3 glow = texelFetch(uG2, p, 0).rgb, l = l0.rgb, air = l1.rgb;
    vec3 n = normalOf(g1), c = g0.rgb;
    float z = g1.b * 255.;
    // Form in two tones: the side away from the moon is a step darker
    float form = dot(n.xy, uSunDir.xy) < -.26 && n.y < .5 ? .76 : 1.;

    float lum = max3(l);
    vec3 tint = l / max(lum, .001);
    float shade = min(1., uShade + uFlash * .5);
    if (lum >= .3) c = c * mix(vec3(1.), tint, .22) * 1.06 + tint * .045 * uNight;
    else if (lum >= .11 || l1.a > .5) c = mix(c * uMood * shade, c * .92 + vec3(.022, .024, .034), uNight);
    else {
        vec3 night = mix(vec3(dot(c, vec3(.32, .5, .18))), c, .2) * uGloom * (1. + uFlash * 1.6);
        c = mix(c * uMood * shade, night, uNight);
    }
    c *= form;

    if (uAurora > 0.) {
        vec2 w = uOrg + vec2(p) + vec2(0., z);
        float ribbon = texture(uNoise, vec2(w.x / 700. + uTime * .013, w.y / 1500. - uTime * .006)).r;
        c += vec3(.0, .10, .07) * uAurora * (step(.6, ribbon) + step(.7, ribbon));
    }
    // What shines is simply as bright as it was painted
    float g = max3(glow);
    vec3 shine = glow * 1.45;
    c = mix(c, max(g0.rgb * .9, shine / max(1., max3(shine))), smoothstep(.06, .22, g));
    // The beam itself: a flat veil with a hard edge
    float a = max3(air);
    if (l0.a > .5) {
        vec3 eye = air / max(a, .001);
        bool rim = false;
        for (int i = 0; i < 4; i++) if (texelFetch(uL0, clamp(p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0), ivec2(0), ivec2(uRes) - 1), 0).a < .5) rim = true;
        c = mix(c, eye, rim ? .8 : .34);
    } else c += air / max(a, .001) * (step(.16, a) + step(.5, a)) * (l1.a > .5 ? .085 : uAir);
    o = vec4(c, 1.);
}`;

// Shrinks and softens. uKnee > 0 keeps only what is bright
export const DOWN_FS = `${HEAD}
uniform sampler2D uSrc; uniform vec2 uPx; uniform vec2 uMax; uniform vec2 uScale; uniform float uKnee; out vec4 o;
vec3 at(vec2 p) { return texture(uSrc, min(p, uMax) * uPx).rgb; }
void main() {
    vec2 p = gl_FragCoord.xy * uScale;
    vec3 c = (at(p + vec2(-1., -1.)) + at(p + vec2(1., -1.)) + at(p + vec2(-1., 1.)) + at(p + vec2(1., 1.))) * .25;
    if (uKnee > 0.) {
        float m = max(c.r, max(c.g, c.b));
        c *= smoothstep(uKnee, uKnee * 2.6, m) * min(1., 2.6 / max(m, .001));
    }
    o = vec4(c, 1.);
}`;
export const UP_FS = `${HEAD}
uniform sampler2D uSrc; uniform vec2 uPx; uniform vec2 uMax; uniform float uGain; out vec4 o;
vec3 at(vec2 p) { return texture(uSrc, min(p, uMax) * uPx).rgb; }
void main() {
    vec2 p = gl_FragCoord.xy * .5;
    vec3 c = at(p) * .25 + (at(p + vec2(1., 0.)) + at(p - vec2(1., 0.)) + at(p + vec2(0., 1.)) + at(p - vec2(0., 1.))) * .125
        + (at(p + vec2(1., 1.)) + at(p + vec2(-1., 1.)) + at(p + vec2(1., -1.)) + at(p + vec2(-1., -1.))) * .0625;
    o = vec4(c * uGain, 1.);
}`;

export const FINAL_FS = `${COMMON}${SNAP}
uniform sampler2D uScene;
uniform sampler2D uG1;
uniform highp sampler2D uDepth;
uniform sampler2D uBloom;
uniform sampler2D uNoise;
uniform vec2 uTexPx;      // 1 / size of the full-size targets
uniform float uFog;
uniform vec3 uFogCol;
uniform float uDust;
uniform float uSunUp;
uniform vec3 uSunCol;
uniform vec3 uInk;        // the colour of the outlines
uniform vec4 uRing[4];    // x, y, r, strength
out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec2 bend = vec2(0.);
    float ring = 0.;
    vec2 s0 = uOrg + vec2(p) + .5;
    for (int i = 0; i < 4; i++) {
        if (uRing[i].w <= 0.) continue;
        vec2 d = s0 - uRing[i].xy;
        float l = length(d), k = l - uRing[i].z;
        bend -= d / max(l, 1.) * exp(-k * k / 60.) * uRing[i].w * 6. * sign(k);
        ring = max(ring, step(abs(k), 2.5 * uRing[i].w));
    }
    ivec2 most = ivec2(uRes) - 1;
    p = clamp(p + ivec2(floor(bend + .5)), ivec2(0), most);
    vec3 c = texelFetch(uScene, p, 0).rgb;
    float z = texelFetch(uG1, p, 0).b * 255.;
    vec2 P = uOrg + vec2(p) + .5 + vec2(0., z);

    // Outlines: a pixel right behind the edge of something that stands in front of it
    float id = texelFetch(uG1, p, 0).a, far = texelFetch(uDepth, p, 0).r, ink = 0.;
    bool mine = false;
    for (int i = 0; i < 4; i++) {
        ivec2 q = clamp(p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0), ivec2(0), most);
        float other = texelFetch(uG1, q, 0).a;
        if (other > .04 && abs(other - id) > .002 && (id < .04 || texelFetch(uDepth, q, 0).r < far)) { ink = 1.; mine = mine || other > .97; }
    }
    c = mix(c, mine ? vec3(1., .97, .85) : uInk, ink);   // yours is the only one with a bright edge

    if (uFog > 0. || uDust > 0.) {
        // Fog and dust drift by in flat patches, like clouds in a cartoon
        float bank = texture(uNoise, (P * vec2(1., 1.9) + uTime * vec2(9., 2.5)) / 620.).r * .75 + texture(uNoise, (P + uTime * vec2(-6., 4.)) / 210.).g * .25;
        float edge = 1. - (uFog + uDust * .8) * .75;
        float amt = step(edge, bank) * .16 + step(edge + .12, bank) * .12;
        c = mix(c, uFogCol, amt * (1. - .7 * smoothstep(20., 110., z)));
    }
    c += texture(uBloom, (vec2(p) + .5) * uTexPx).rgb * .16;
    c = mix(c, vec3(.75, .95, 1.), ring * .8);
    if (uSunUp > 0.) c = mix(c, c * uSunCol * 1.25, uSunUp * .35);
    o = vec4(snap(c), 1.);
}`;

export const UPSCALE_FS = `${HEAD}
uniform sampler2D uImage;
uniform vec2 uTexPx;
uniform vec2 uOffset;   // art pixels from the target's corner to the canvas corner
uniform float uScale;   // device pixels per art pixel
uniform vec2 uCanvas;
uniform float uBars;
uniform vec4 uFade;
uniform float uWhite;
out vec4 o;
void main() {
    vec2 d = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
    vec2 a = d / uScale + uOffset;
    // Sharp pixels at any scale: blend only across the one device pixel on a seam
    vec2 f = fract(a) - .5;
    vec2 uv = floor(a) + .5 + clamp((abs(f) - .5) * uScale + .5, 0., .5) * sign(f);
    vec3 c = texture(uImage, uv * uTexPx).rgb;
    float bar = floor(uCanvas.y * .115 * uBars / uScale + .5) * uScale;
    if (d.y < bar || d.y > uCanvas.y - bar) c = vec3(.012, .012, .02);
    c = mix(c, vec3(1.), uWhite);
    c = mix(c, uFade.rgb, uFade.a);
    o = vec4(c, 1.);
}`;

// ---------------------------------------------------------------- particles and weather

export const FX_VS = `${COMMON}
layout(location=0) in vec4 aPos;   // x, y, z, size
layout(location=1) in vec4 aColor; // rgb, alpha
layout(location=2) in vec4 aMore;  // shape, own light, dx, dy (streak in px)
out vec2 vP; flat out vec4 vColor; flat out vec4 vMore; flat out float vSize; flat out vec2 vSeed;
void main() {
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    vec2 at = floor(vec2(aPos.x, aPos.y - aPos.z) + .5);
    vec2 r = vec2(aPos.w) + (aMore.x == 1. ? abs(aMore.zw) : vec2(0.)) + 1.;
    vP = c * r; vColor = aColor; vMore = aMore; vSize = aPos.w; vSeed = aPos.xy;
    float depth = 1. - (aPos.y + 1. - uOrg.y + 1024.) / 4096.;
    if (aMore.x == 2.) depth = .999;
    gl_Position = vec4((at + c * r - uOrg) / uRes * 2. - 1., depth * 2. - 1., 1.);
}`;
// Shapes: 0 puff, 1 streak, 2 ring lying on the ground, 3 flame, 4 scrap, 5 heart, 6 glow dot
export const FX_FS = `${COMMON}
in vec2 vP; flat in vec4 vColor; flat in vec4 vMore; flat in float vSize; flat in vec2 vSeed;
uniform sampler2D uL0; uniform sampler2D uL1; uniform sampler2D uNoise; uniform float uShade; uniform float uNight;
out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    float b = bayer(ivec2(uOrg) + p);
    vec2 q = floor(vP) + .5;
    float a = vColor.a, shade = 1.;
    int shape = int(vMore.x);
    if (shape == 0) {
        float eat = texture(uNoise, (q + vSeed * .7) / 40.).g;
        float l = length(q) / vSize + (eat - .5) * .7;
        if (l > 1.) discard;
        shade = .72 + .5 * step(q.y + q.x * .4, -vSize * .15) + .2 * eat;
        if (b > a * 1.25 * (1.35 - l * .7)) discard;
        a = min(1., a + .25);
    } else if (shape == 1) {
        vec2 d = vMore.zw; float len = max(length(d), .01);
        float t = clamp(dot(q, d) / (len * len), -1., 1.);
        if (length(q - d * t) > max(.72, vSize * .5)) discard;
        a *= .45 + .55 * (t * .5 + .5);
    } else if (shape == 2) {
        float l = abs(length(q) - vSize + 1.);
        if (l > .8 || b > a * 1.3) discard;
    } else if (shape == 3) {
        float w = vSize * (q.y > 0. ? sqrt(max(0., 1. - q.y * q.y / (vSize * vSize))) : max(0., 1. + q.y / (vSize * 1.15)));
        if (abs(q.x) > w * .8 || q.y < -vSize) discard;
        shade = abs(q.x) < w * .35 && q.y > -vSize * .3 ? 1.5 : .7;
        if (shade > 1.) a = min(1., a * 1.2);
    } else if (shape == 4) {
        if (abs(q.x) > vSize || abs(q.y) > max(.6, vSize * abs(sin(uTime * 7. + vSeed.x)))) discard;
    } else if (shape == 5) {
        int rows[6] = int[6](0x36, 0x7f, 0x7f, 0x3e, 0x1c, 0x08);
        ivec2 h = ivec2(floor(q / max(1., floor(vSize / 3.5)))) + ivec2(3, 3);
        if (h.x < 0 || h.x > 6 || h.y < 0 || h.y > 5 || ((rows[h.y] >> h.x) & 1) == 0) discard;
    } else {
        float l = length(q) / vSize;
        if (l > 1.) discard;
        a *= l < .34 ? 1. : .35 * step(b, 1. - l);
    }
    float light = max3(texelFetch(uL0, p, 0).rgb) + texelFetch(uL1, p, 0).a < .07 ? uShade * (1. - .5 * uNight) : 1.;
    vec3 c = vColor.rgb * shade * mix(light, 1.15, vMore.y);
    o = vec4(c * a, a);
}`;

// Weather needs no memory: every drop's place follows from its number and the clock
export const WEATHER_VS = `${COMMON}
uniform vec4 uKindW;    // 0 rain 1 splash 2 snow 3 ember 4 dust, amount, wind x, wind y
flat out vec4 vC; flat out vec2 vHalf; out vec2 vP;
vec4 rnd(float i) { return fract(sin(vec4(i * 12.9898, i * 78.233 + 1.3, i * 39.425 + 4.1, i * 93.989 + 2.7)) * vec4(43758.5453, 22578.1459, 19642.349, 31415.927)); }
void main() {
    float i = float(gl_InstanceID);
    vec4 h = rnd(i + 1.);
    vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    vec2 box = uRes + 60.;
    vec2 vel, half2; vec4 col = vec4(1.);
    vec2 wind = uKindW.zw;
    int kind = int(uKindW.x);
    float t = uTime;
    vec2 base = h.xy * box;
    if (kind == 0) {
        vel = vec2(wind.x * 90. + 26., 470. + h.z * 130.);
        half2 = vec2(h.w > .88 ? 1. : .5, 4. + h.w * 4.5);
        col = vec4(.75, .85, 1., .30 + .3 * h.w);
    } else if (kind == 1) {
        float life = t * (2.2 + h.z) + h.w * 9.;
        base = rnd(i + floor(life) * 17.3).xy * box; vel = vec2(0.);
        float k = fract(life);
        // A bright speck, then a ring that opens and is gone
        half2 = k < .25 ? vec2(.5) : vec2(1.5 + k * 2.6, 1. + k * 1.7);
        col = vec4(.8, .9, 1., k < .25 ? .42 : (1. - k) * .26);
    } else if (kind == 2) {
        float near = step(.86, h.z);
        vel = vec2(wind.x * 60. + (h.w - .5) * 10., 26. + h.z * 30. + near * 26.);
        base.x += sin(t * (.6 + h.w) + h.z * 40.) * 9.;
        half2 = vec2(near > .5 ? 1. : .5);
        col = vec4(.92, .96, 1., .85);
    } else if (kind == 3) {
        vel = vec2(wind.x * 40. + 10. * (h.w - .5), -(16. + h.z * 34.));
        base.x += sin(t * (1. + h.w * 2.) + h.z * 40.) * 6.;
        half2 = vec2(h.w > .8 ? 1. : .5);
        float f = .5 + .5 * sin(t * (4. + h.z * 9.) + h.w * 50.);
        col = vec4(mix(vec3(1., .32, .07), vec3(1., .75, .3), h.x), .35 + .65 * f);
    } else {
        vel = vec2(70. + wind.x * 160. + h.z * 90., 6. + wind.y * 30. + sin(t + h.w * 9.) * 4.);
        half2 = vec2(2. + h.w * 6., .5);
        col = vec4(.95, .78, .52, .16 + .2 * h.z);
    }
    // Anchored to the world so it slides past as you drive, wrapped round the screen
    vec2 at = floor(mod(base + vel * t - uOrg, box)) - 30. + .5;
    half2 += kind == 1 ? .5 : 0.;
    vP = c * half2; vHalf = half2; vC = col;
    gl_Position = vec4((at + c * half2) / uRes * 2. - 1., 0., 1.);
}`;
export const WEATHER_FS = `${COMMON}
flat in vec4 vC; flat in vec2 vHalf; in vec2 vP;
uniform vec4 uKindW;
uniform sampler2D uL0; uniform sampler2D uL1; uniform sampler2D uG1; uniform float uShade; uniform float uNight;
out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    int kind = int(uKindW.x);
    float a = vC.a;
    if (kind == 1) {
        if (texelFetch(uG1, p, 0).b * 255. > 4.) discard;
        vec2 e = vP / vHalf;
        float l = length(e);
        if (vHalf.x > 1.5 && (l > 1.12 || l < .62)) discard;
    }
    float light = kind == 3 ? 1.1 : max3(texelFetch(uL0, p, 0).rgb) + texelFetch(uL1, p, 0).a < .07 ? min(1., uShade + .2) * (1. - .55 * uNight) : 1.;
    o = vec4(vC.rgb * light * a, a);
}`;
