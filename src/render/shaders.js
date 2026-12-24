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
uniform float uWet;
uniform float uRain;
uniform float uSnow;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
// Rings where drops land
vec2 drops(vec2 w, float cell, float speed) {
    vec2 c = floor(w / cell);
    float h = hash2(c + 7.);
    float life = uTime * speed + h * 13.;
    vec2 at = (c + .5 + (vec2(hash2(c + floor(life)), hash2(c.yx + floor(life) + 3.)) - .5) * .5) * cell;
    vec2 d = w - at;
    float r = fract(life) * cell * .42, l = length(d);
    return h < .55 && abs(l - r) < .8 ? d / max(l, .01) * (1. - fract(life)) : vec2(0.);
}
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
        // Slow swell, short choppy marks on it, all stepped to whole pixels
        float sw = texture(uNoise, (w * vec2(1., 2.3) + uTime * vec2(5., 2.)) / 256.).r;
        float sx = texture(uNoise, (w * vec2(1., 2.3) + vec2(2., 0.) + uTime * vec2(5., 2.)) / 256.).r;
        float sy = texture(uNoise, (w * vec2(1., 2.3) + vec2(0., 5.) + uTime * vec2(5., 2.)) / 256.).r;
        float ch = texture(uNoise, (w * vec2(1.6, 6.) + uTime * vec2(-9., 5.)) / 256.).g;
        nxy = clamp(vec2(sw - sx, sw - sy) * 7., -.55, .55);
        c.rgb *= .72 + sw * .42;
        if (ch > .66) { c.rgb = c.rgb * 1.35 + .03; nxy.y -= .25; }
    } else {
        // Rain collects where the noise is low: crisp-edged puddles on hard ground
        bool hard = kind == 1u || kind == 2u || kind == 3u || kind == 4u || kind == 5u || kind == 6u || kind == 12u || kind == 15u;
        float hollow = texture(uNoise, w / vec2(300., 210.)).r * .75 + texture(uNoise, w / 90.).g * .25;
        float level = uWet * .44;
        if (hard) {
            gloss = max(gloss, uWet * .34 * (.7 + .6 * texture(uNoise, w / 120.).b));
            c.rgb *= 1. - uWet * .16;
            if (hollow < level) {
                gloss = .88; nxy *= .12;
                c.rgb *= vec3(.62, .66, .76);
                if (hollow > level - .012) c.rgb *= .8;
            }
        } else if (uWet > 0.) { gloss = max(gloss, uWet * .12); c.rgb *= 1. - uWet * .12; }
    }
    if (uRain > .02 && gloss > .6) nxy += (drops(w, 17., 1.7) + drops(w + 9., 23., 1.3)) * .3 * min(1., uRain * 1.6);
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
        k *= step(b * .55, d);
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
    o1 = vec4(nx, n.g, min(1., n.b + vBase.y / 255.), 1.);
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
layout(location=0) out vec4 oL;    // light on the surface, highlight
layout(location=1) out vec4 oA;    // light in the air in front of it
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 g = texelFetch(uG1, p, 0);
    float z = g.b * 255.;
    vec2 s = uOrg + vec2(p) + .5;
    vec3 P = vec3(s.x, s.y + z, z);
    vec3 d = vPos.xyz - P;
    float flat2 = length(d.xy);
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
    float spec = 0., sh = 1.;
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
        float gloss = texelFetch(uG0, p, 0).a;
        if (gloss > .1) {
            vec3 h = normalize(dir + vec3(0., .7, .71));
            spec = pow(max(dot(n, h), 0.), mix(9., 70., gloss)) * gloss * at * shape * sh * min(lum, 1.6) * .75;
        }
    }
    oL = vec4(L, spec);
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
    oA = vec4(vColor.rgb * air, 1.);
}`;

// ---------------------------------------------------------------- putting it together

const DARK = `
uniform vec4 uDark;     // point on the front, direction it moves
uniform vec2 uDarkMore; // ragged edge in px, kind (0 none, 1 dark, 2 snow, 3 water, 4 fire)
// Signed distance to the ragged front of the outrun wave, negative = swallowed
float darkAt(vec2 w) {
    vec2 r = w - uDark.xy;
    float along = dot(r, vec2(-uDark.w, uDark.z));
    float front = dot(r, uDark.zw);
    float a = texture(uNoise, vec2(along / 420., uTime * .05)).r - .5;
    float b = texture(uNoise, vec2(along / 90. + front / 260., uTime * .16)).g - .5;
    return front - (a * 2.2 + b * .9) * uDarkMore.x;
}
`;

export const SCENE_FS = `${COMMON}${POWER}${SHADOW}
uniform sampler2D uG0;
uniform sampler2D uG1;
uniform sampler2D uG2;
uniform sampler2D uL0;
uniform sampler2D uL1;
uniform sampler2D uNoise;
${DARK}
uniform vec3 uAmb;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uKey;
uniform float uSunSteps;
uniform float uAurora;
uniform float uFlash;
uniform float uAir;
uniform float uBands;
layout(location=0) out vec4 o;
vec3 banded(vec3 c, float b) {
    float lum = max3(c);
    if (lum < .0005 || uBands <= 0.) return c;
    float s = sqrt(lum) * uBands;
    float f = clamp((fract(s) - .5) / .4 + .5, 0., 1.);
    float q = (floor(s) + step(b, f)) / uBands;
    return c * q * q / lum;
}
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    ivec2 wp = ivec2(uOrg) + p;
    vec4 g0 = texelFetch(uG0, p, 0), g1 = texelFetch(uG1, p, 0);
    vec3 glow = texelFetch(uG2, p, 0).rgb;
    vec4 l0 = texelFetch(uL0, p, 0);
    vec3 air = texelFetch(uL1, p, 0).rgb;
    vec3 alb = g0.rgb * g0.rgb;
    float z = g1.b * 255.;
    vec3 n = normalOf(g1);
    vec3 P = vec3(vec2(wp) + .5 + vec2(0., z), z);
    float b = bayer(wp);
    int block = blockAt(P.xy);

    // Sky: from above more than from the side, then the moon (or the rising sun) with shadows
    float up = .66 + .34 * n.z;
    vec3 amb = uAmb * up;
    float nl = max(0., dot(n, uSunDir));
    float sh = 1.;
    if (nl > 0. && uSunSteps > 0.) {
        float reach = min(230., 150. / max(uSunDir.z, .2));
        sh = shadow(P + vec3(n.xy * 3.5, 1.), P + uSunDir / length(uSunDir.xy) * reach, b, reach / uSunSteps, int(uSunSteps));
    }
    vec3 sky = uSunCol * nl * sh;
    // Closeness to walls holds back the sky
    float near = max(texture(uOcc, (P.xy + vec2(0., -9.) - uOccOrg) / uOccSize).r, texture(uOcc, (P.xy + vec2(-8., 0.) - uOccOrg) / uOccSize).r) * 255.;
    if (z < 3.) amb *= 1. - .34 * smoothstep(6., 44., near);
    // A rim where something tall stands against what is behind it
    float zu = texelFetch(uG1, p - ivec2(0, 1), 0).b * 255., zl = texelFetch(uG1, p + ivec2(uSunDir.x > 0. ? 1 : -1, 0), 0).b * 255.;
    float rim = smoothstep(4., 14., z - zu - 1.) + .55 * smoothstep(5., 16., z - zl);
    sky += uSunCol * min(rim, 1.2) * .9;

    if (uAurora > 0.) {
        float c1 = texture(uNoise, vec2(P.x / 700. + uTime * .013, P.y / 1500. - uTime * .006)).r;
        float c2 = texture(uNoise, vec2(P.x / 340. - uTime * .02, P.y / 900.)).g;
        float curtain = smoothstep(.5, .74, c1 + (c2 - .5) * .25);
        amb += uAurora * curtain * mix(vec3(.05, .5, .3), vec3(.32, .14, .55), c2) * (.25 + .5 * n.z);
    }
    amb += uFlash * vec3(.62, .72, 1.) * (.35 + .65 * max(0., dot(n, vec3(.45, .3, .84))));

    vec3 L = l0.rgb;
    // The wave of power: a bright front that climbs walls and leaves a warm wake
    float front = 0.;
    for (int i = 0; i < 4; i++) {
        vec4 w = uWave[i];
        if (w.w < 0.) continue;
        float same = int(w.w) == block ? 1. : .12;
        float dd = distance(P.xy, w.xy) + z * .35 + (texture(uNoise, P.xy / 200. + uTime * .2).g - .5) * 26. - w.z;
        float lead = dd > 0. ? exp(-dd * dd / 420.) : exp(dd / 58.);
        float line = exp(-abs(dd) / 2.6);
        float spark = step(.72, texture(uNoise, vec2(P.xy / 37.) + floor(uTime * 24.) * .37).b);
        L += mix(uKey, vec3(1., .93, .8), .3) * lead * same * (1.5 + spark * .8) * (.5 + .5 * n.z + .6 * max(0., n.y));
        front += line * same * (.5 + spark);
    }

    // Light itself is pixel art: a few flat bands with dithered seams
    L = banded(L, b);
    air = banded(air, b);
    // Where pools overlap they saturate instead of burning out
    L /= 1. + .3 * max3(L);
    float dark = 1.;
    float swallowed = 0.;
    if (uDarkMore.y > .5) {
        float d = darkAt(P.xy);
        // Lamps ahead of the front falter before it takes them
        dark = smoothstep(-6., 150., d);
        dark = d < 150. ? dark * (.6 + .4 * step(.35, hash1(floor(uTime * 14.) + floor(P.x / 90.) + floor(P.y / 90.) * 7.))) : 1.;
        if (uDarkMore.y > 1.5) dark = mix(dark, 1., .6);
        swallowed = 1. - smoothstep(-2., 2., d);
        amb *= mix(.35, 1., smoothstep(-20., 120., d));
        sky *= mix(.3, 1., smoothstep(-20., 160., d));
    }
    vec3 hot = l0.rgb / max(max3(l0.rgb), .001) * l0.a;
    // Snow and sand would turn night into day: the sky counts less on pale ground, lamps
    // a little less too, so they still have somewhere to go
    float pale = smoothstep(.16, .75, dot(alb, vec3(.3, .5, .2)));
    float night = 1. - smoothstep(.2, .6, uSunCol.r);
    vec3 c = alb * ((amb + sky) * (1. - (.4 + .34 * night) * pale) + L * dark * (1. - .45 * pale)) + hot * .8 * dark;
    // What shines hides its own surface, so gold stays gold under a white beam
    c *= 1. - .85 * min(1., max3(glow));
    // Open water throws the low sun, or the moon, back in flecks
    if (g0.a > .97) {
        float fleck = texture(uNoise, (P.xy * vec2(1., 3.4) + uTime * vec2(7., -9.)) / 128.).b * .6 + texture(uNoise, (P.xy * vec2(1.3, 4.) - uTime * vec2(11., 4.)) / 90.).a * .4;
        c += (uAmb * .22 + uSunCol * .05) * (1. - night);
        c += uSunCol * smoothstep(.76, .84, fleck) * (.22 + .5 * (1. - night));
    }
    // Gloss picks up a little sky even in the dark, so wet streets never go black
    c += g0.a * g0.a * (uAmb + uSunCol * .35) * .16 * n.z;
    c += glow * glow * 2.7 * dark + mix(uKey, vec3(1.), .5) * front * .55;
    c += air * uAir * dark;
    o = vec4(mix(c, vec3(0.), swallowed * (uDarkMore.y < 1.5 ? 1. : .75)), 1.);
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

export const FINAL_FS = `${COMMON}
uniform sampler2D uScene;
uniform sampler2D uG0;
uniform sampler2D uG1;
uniform sampler2D uBloom;
uniform sampler2D uWide;
uniform sampler2D uNoise;
${DARK}
uniform vec2 uTexPx;      // 1 / size of the full-size targets
uniform float uReflect;   // steps, 0 = off
uniform float uReflectStep; // height each one climbs
uniform float uFog;
uniform vec3 uFogCol;
uniform float uDust;
uniform float uSunUp;
uniform vec3 uSunCol;
uniform vec3 uLift;
uniform vec3 uGain;
uniform float uSat;
uniform float uFlash;
uniform vec4 uRing[4];    // x, y, r, strength
out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec2 bend = vec2(0.);
    float ringGlow = 0.;
    vec2 s0 = uOrg + vec2(p) + .5;
    for (int i = 0; i < 4; i++) {
        if (uRing[i].w <= 0.) continue;
        vec2 d = s0 - uRing[i].xy;
        float l = length(d), k = l - uRing[i].z;
        float w = exp(-k * k / 60.) * uRing[i].w;
        bend -= d / max(l, 1.) * w * 6. * sign(k);
        ringGlow += exp(-abs(k) / 2.) * uRing[i].w + exp(-k * k / 260.) * uRing[i].w * .22 * step(k, 0.);
    }
    p = clamp(p + ivec2(floor(bend + .5)), ivec2(0), ivec2(uRes) - 1);
    ivec2 wp = ivec2(uOrg) + p;
    vec4 g0 = texelFetch(uG0, p, 0), g1 = texelFetch(uG1, p, 0);
    float z = g1.b * 255., b = bayer(wp);
    vec2 P = vec2(wp) + .5 + vec2(0., z);
    vec3 n = normalOf(g1);
    vec3 c = texelFetch(uScene, p, 0).rgb;
    vec2 half2 = (vec2(p) + .5) * uTexPx;
    vec3 wide = texture(uWide, half2).rgb;

    // Bounce: colour from lit surroundings bleeds into the shade
    c += g0.rgb * g0.rgb * wide * .62;

    // Wet ground mirrors what stands behind it: a point at height k above its foot is
    // seen k below the foot. Rough ground smears it into long vertical streaks
    float gl = g0.a * smoothstep(.35, .8, n.z);
    if (uReflect > 0. && gl > .1 && z < 6.) {
        bool water = g0.a > .97;
        float rough = water ? .16 : mix(.62, .2, smoothstep(.3, .9, g0.a));
        float wob = water ? n.x * 26. : n.x * 9. + (texture(uNoise, vec2(wp) / vec2(60., 23.)).b - .5) * mix(3.5, .8, g0.a);
        vec3 acc = vec3(0.);
        for (float i = 0.; i < uReflect; i += 1.) {
            float k = i * uReflectStep + 1. + b * (uReflectStep - 1.);
            ivec2 at = p + ivec2(int(floor(wob * min(1., k / 26.) + .5)), -int(k * 2.));
            if (at.y < 0) break;
            at.x = clamp(at.x, 0, int(uRes.x) - 1);
            float zs = texelFetch(uG1, at, 0).b * 255.;
            float spread = 3. + k * rough;
            float w = zs < 2. ? 0. : max(0., 1. - abs(zs - k) / spread) / spread;
            if (w > 0.) { vec3 r = texture(uScene, (vec2(at) + vec2(.5, 1.)) * uTexPx).rgb; acc += r * w * min(1., 5. / max(max3(r), .001)); }
        }
        float edge = water ? .75 : mix(.75, .95, g0.a);
        c = c * (1. - gl * .28) + acc * uReflectStep * gl * edge;
    }

    if (uFog > 0. || uDust > 0.) {
        float bank = texture(uNoise, (P * vec2(1., 1.7) + uTime * vec2(9., 2.5)) / 620.).r * .7 + texture(uNoise, (P + uTime * vec2(-6., 4.)) / 210.).g * .3;
        float amt = clamp((uFog + uDust * .8) * (.22 + 1.05 * smoothstep(.3, .75, bank)), 0., 1.) * (1. - .55 * smoothstep(20., 150., z));
        amt = floor(amt * 14. + b) / 14.;
        c = mix(c, uFogCol + wide * 1.25, amt * .62);
    }
    c += texture(uBloom, half2).rgb * .6;
    c += ringGlow * vec3(.45, .85, 1.) * 1.1;
    if (uSunUp > 0.) {
        // Low sun: light rakes in from the east through the haze
        float ray = texture(uNoise, vec2((s0.y * .9 + s0.x * .42) / 330., uTime * .008)).r;
        c += uSunCol * uSunUp * (.012 + .06 * smoothstep(.5, .85, ray)) * (.35 + .9 * float(p.x) / uRes.x);
    }

    if (uDarkMore.y > .5) {
        // The front stands up like a wall: look along the ground behind this pixel too
        float d = darkAt(P);
        float tall = darkAt(P + vec2(0., 46. * max(0., uDark.w)));
        d = min(d, tall);
        float kind = uDarkMore.y;
        float puff = texture(uNoise, (s0 + vec2(uTime * 21., -uTime * 34.)) / 130.).r;
        float fine = texture(uNoise, (s0 + vec2(-uTime * 40., uTime * 22.)) / 47.).g;
        float body = smoothstep(4., -10., d);
        body = step(b, body);
        float lick = d + (puff - .5) * 60.;
        if (kind < 1.5) {
            // Dark: ink with something moving in it, a hair of cold light along the edge
            float slow = texture(uNoise, (s0 * vec2(1., .7) + vec2(uTime * 9., -uTime * 14.)) / 240.).r;
            float vein = smoothstep(.05, .0, abs(slow - .5)) * smoothstep(-330., -8., d) * (.45 + .55 * step(.5, fine)) + smoothstep(.045, .0, abs(puff - .5)) * smoothstep(-120., -4., d) * step(.5, fine);
            vein = floor(vein * 4. + b) / 4.;
            vec3 ink = vec3(.004, .003, .010) + vec3(.085, .036, .26) * vein;
            c = mix(c, ink, body);
            c = mix(c, vec3(.003, .002, .008), step(b, smoothstep(26., -4., lick) * .92));
            c += vec3(.22, .16, .75) * exp(-abs(lick - 5.) / 2.2) * (.35 + .9 * step(.55, fine));
            c *= mix(.45, 1., smoothstep(0., 110., d));
        } else if (kind < 2.5) {
            float big = texture(uNoise, (s0 * vec2(1., 1.25) + vec2(-uTime * 60., uTime * 9.)) / 330.).r;
            float shade = floor(clamp((big * .55 + puff * .35 + fine * .2) * 1.3 - .2, 0., 1.) * 6. + b * .8) / 6.;
            c = mix(c, mix(vec3(.035, .06, .15), vec3(.55, .68, .9), shade * shade) + wide * .4, step(b, smoothstep(22., -6., lick)));
        } else if (kind < 3.5) {
            float foam = smoothstep(14., 0., abs(lick - 2.)) + smoothstep(.62, .7, fine) * smoothstep(-90., 0., d) * (1. - smoothstep(0., 10., d)) * .6;
            c = mix(c, vec3(.012, .06, .11) + vec3(.03, .10, .13) * puff, step(b, smoothstep(8., -4., lick)) * .92);
            c = mix(c, vec3(.45, .66, .72), step(b * .9 + .05, foam) * .85);
        } else {
            float h = clamp(1. - abs(lick + 14.) / 44. + (fine - .5) * .8, 0., 1.);
            c = mix(c, vec3(.03, .008, .006), step(b, smoothstep(10., -40., d)));
            h = floor(h * 5. + b) / 5.;
            c += vec3(2.4, .75, .12) * h * h * 1.2 + vec3(1.2, .28, .04) * exp(-abs(d) / 34.) * .3 + vec3(1.6, .3, .03) * step(.8, fine) * smoothstep(-260., -20., d) * step(d, 0.) * .35;
        }
    }
    c += uFlash * vec3(.05, .06, .09);

    // Bright colours keep their hue and only the hottest run to white
    float top = max(max3(c), 1e-4), film = 1. - exp(-top * 1.4);
    c = mix(c / top * film, vec3(film), smoothstep(1.2, 9., top) * .75);
    c = sqrt(max(c, 0.));
    c = mix(c, c * c * (3. - 2. * c), .38);
    c = c * uGain + uLift * (1. - c);
    c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, uSat);
    vec2 v = (vec2(p) + .5) / uRes - .5;
    c *= 1. - .42 * smoothstep(.34, .86, length(v * vec2(.95, 1.02)) * 1.25);
    // The last touch of the pixel look: a limited number of steps a channel, dithered
    c = floor(clamp(c, 0., 1.) * 56. + mix(.5, b, .6)) / 56.;
    o = vec4(c, 1.);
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
uniform sampler2D uL0; uniform sampler2D uL1; uniform sampler2D uNoise; uniform vec3 uAmb;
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
    vec3 light = uAmb * 1.9 + texelFetch(uL0, p, 0).rgb * .8 + texelFetch(uL1, p, 0).rgb * .9;
    vec3 c = vColor.rgb * vColor.rgb * shade;
    c = mix(c * light, c * 2.4, vMore.y);
    o = vec4(c * a, a * (1. - vMore.y * .75));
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
uniform sampler2D uL0; uniform sampler2D uL1; uniform sampler2D uG1; uniform vec3 uAmb; uniform float uFlash;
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
    if (kind == 3) { o = vec4(vC.rgb * vC.rgb * a * 2.6, 0.); return; }
    vec3 l1 = texelFetch(uL1, p, 0).rgb, l0 = texelFetch(uL0, p, 0).rgb;
    vec3 light = uAmb * (kind == 2 ? 2.2 : .8) + uFlash * vec3(.8, .9, 1.) + l1 * 1.6 + min(l0, 1.5) * (kind == 1 ? .9 : .42);
    if (kind == 2) { o = vec4(vC.rgb * light * a, a * .5); return; }
    o = vec4(vC.rgb * light * a, a * (kind == 4 ? .3 : 0.));
}`;
