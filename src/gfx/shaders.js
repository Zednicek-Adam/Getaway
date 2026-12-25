// All the GLSL. The city is drawn from straight above by a camera with a real height, so roofs lean away from the middle
// of the picture. First everything goes into a small G-buffer (colour; height, facing, own light, kind), then light is
// added up, then the two are put together in hard steps.
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const COMMON = `
uniform vec2 uOrg;      // world pixel in the top left corner of the picture
uniform vec2 uRes;
uniform vec2 uEye;      // the point of the ground the camera is above
uniform float uHigh;    // and how high above it
uniform float uTime;
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float max3(vec3 c) { return max(c.r, max(c.g, c.b)); }
`;
// Where a point of the world lands. w keeps what is painted on a wall in the right proportion
const PLACE = `
vec4 place(vec2 p, float z) {
    float w = (uHigh - z) / uHigh;
    vec2 s = (uEye - uOrg) * w + (p - uEye);
    return vec4(s / uRes * 2. - w, (.5 - z / 256.) * 2. * w - w, w);
}
`;
const WORLD = `
uniform sampler2D uInfo;
uniform sampler2D uHeight;
uniform vec2 uSize;     // of the world
struct Spot { vec2 p; float z; int face; float own; int kind; };
Spot spot(ivec2 at) {
    vec4 i = texelFetch(uInfo, at, 0);
    float z = i.r * 128.;
    vec2 s = uOrg + vec2(at) + .5;
    return Spot(uEye + (s - uEye) * (uHigh - z) / uHigh, z, int(i.g * 255. + .5), i.b, int(i.a * 255. + .5));
}
vec2 facing(int f) { return f == 1 ? vec2(0, -1) : f == 2 ? vec2(1, 0) : f == 3 ? vec2(0, 1) : f == 4 ? vec2(-1, 0) : vec2(0); }
float tall(vec2 p) { return texture(uHeight, p / uSize).r * 255.; }
// Nothing between the two points that is higher than the line from one to the other?
float clearLine(vec2 a, float za, vec2 b, float zb, int steps) {
    for (int i = 1; i < steps; i++) {
        float t = (float(i) - .5) / float(steps);
        if (tall(mix(a, b, t)) > mix(za, zb, t) + 1.5) return 0.;
    }
    return 1.;
}
`;

export const GROUND = {
    vs: `${HEAD}${COMMON}
void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(q * 2. - 1., .999, 1); }`,
    fs: `${HEAD}${COMMON}
uniform sampler2D uGround;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
    ivec2 p = ivec2(uOrg) + ivec2(gl_FragCoord.xy), n = textureSize(uGround, 0);
    if (any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, n))) { oColor = vec4(.03, .035, .045, 1); oInfo = vec4(0, 0, 0, 0); return; }
    vec4 c = texelFetch(uGround, p, 0);
    int k = int(c.a * 255. + .5);
    float own = 0., kind = 0.;
    if (k == 254) {
        // Water: rows of it slide past each other
        ivec2 q = p + ivec2(int(sin(uTime * .7 + float(p.y / 3) * .8) * 2.5), int(uTime * 1.5) % 2);
        vec4 d = texelFetch(uGround, clamp(q, ivec2(0), n - 1), 0);
        if (d.a < .9985) c = d;
        kind = 2.;
        if (h2(floor(vec2(p) / vec2(5, 2)) + floor(uTime * 1.3)) > .985) c.rgb *= 1.7;
    } else if (k == 253) own = .9;
    oColor = vec4(c.rgb, 1);
    oInfo = vec4(0, 0, own, kind / 255.);
}`,
};

export const SOLID = {
    vs: `${HEAD}${COMMON}${PLACE}
layout(location = 0) in vec4 aPos;      // x y z, and how far along the wall
layout(location = 1) in vec4 aLook;     // kind, seed, height of the whole wall, how much of it is lit
layout(location = 2) in vec4 aColor;    // and which way it faces: 0 up 1 n 2 e 3 s 4 w
layout(location = 3) in vec4 aSign;     // neon or shop light, and which: 1 neon 2 shop 3 both
out vec4 vPos; flat out vec4 vLook; flat out vec4 vColor; flat out vec4 vSign;
void main() { vPos = aPos; vLook = aLook; vColor = aColor; vSign = aSign; gl_Position = place(aPos.xy, aPos.z); }`,
    fs: `${HEAD}${COMMON}
uniform sampler2D uRoofs;
uniform float uNight;
in vec4 vPos; flat in vec4 vLook; flat in vec4 vColor; flat in vec4 vSign;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
const vec3 GLASS = vec3(.075, .1, .13);
vec3 lamp(float r) { return r < .45 ? vec3(1., .72, .38) : r < .7 ? vec3(1., .82, .55) : r < .88 ? vec3(.82, .9, .86) : vec3(.5, .68, 1.); }
void main() {
    int face = int(vColor.a + .5);
    float z = vPos.z;
    if (face == 0) {
        vec4 c = texelFetch(uRoofs, ivec2(floor(vPos.xy + .001)), 0);
        if (c.a < .5) discard;
        int k = int(c.a * 255. + .5);
        oColor = vec4(c.rgb, 1);
        oInfo = vec4(z / 128., 0, k == 253 ? .75 : 0., 0);
        return;
    }
    int kind = int(vLook.x + .5);
    float seed = vLook.y, hi = vLook.z, lit = vLook.w, u = floor(vPos.w), v = floor(z);
    vec3 c = vColor.rgb;
    float own = 0.;
    float fl = floor(v / 9.), fv = mod(v, 9.), below = hi - v;
    if (kind == 1 || (kind == 5 && v >= 10.)) {
        float col = floor(u / 7.), fu = mod(u, 7.);
        if (fv < 1.) c *= .72;
        if (fu >= 2. && fu < 5. && fv >= 3. && fv < 8. && below > 2.) {
            float r = h2(vec2(col + seed, fl * 7. + seed * 3.));
            c = GLASS;
            if (r < lit * uNight) { c = lamp(h2(vec2(col, seed + fl))); own = .85; if (h2(vec2(seed, col * 3. + fl)) < .3 && fv > 5.) { c *= .45; } }
        } else if (fu >= 1. && fu < 6. && fv == 2.) c *= 1.25;
    } else if (kind == 2) {
        if (fv >= 3. && fv < 8. && below > 3.) {
            c = GLASS * 1.1;
            if (mod(u, 6.) < 1.) c = vColor.rgb * .6;
            else if (h2(vec2(floor(u / 18.) + seed, fl + seed)) < lit * uNight) { c = vec3(.86, .92, .84) * (h2(vec2(floor(u / 6.), fl + seed)) < .25 ? .35 : 1.); own = .75; }
        } else c *= fv < 1. ? .7 : 1.;
    } else if (kind == 3) {
        c = mix(GLASS, vColor.rgb, .35);
        if (mod(u, 5.) < 1.) c = vColor.rgb * .75;
        if (fv < 1.) c = vColor.rgb * .9;
        else if (mod(u, 5.) >= 1. && h2(vec2(floor(u / 10.) + seed, fl * 3. + seed)) < lit * uNight) { c = vec3(.78, .88, .92); own = .7; }
    } else if (kind == 4) {
        c *= mod(u, 3.) < 1. ? .74 : 1.;
        if (below < 2.) c *= .7;
        if (hi > 14. && below > 3. && below < 7. && mod(u, 12.) < 7.) { c = GLASS; if (h2(vec2(floor(u / 12.), seed)) < lit * uNight) { c = vec3(1., .74, .42); own = .7; } }
    } else if (kind == 5) {
        if (v >= 8.) c = vSign.rgb * .42;
        else if (v > 0. && mod(u, 9.) >= 1.) { c = vSign.rgb * (.55 + .45 * h2(vec2(floor(u / 3.), floor(v / 3.) + seed))); own = .95 * uNight; if (uNight < .5) c = GLASS; }
        else c *= .55;
    } else if (kind == 6) {
        float fu = mod(u, 10.);
        c *= fu < 3. ? 1.18 : .82;
        if (below < 4.) c = vColor.rgb * 1.25;
        else if (fu >= 5. && fu < 8. && v > 4. && below > 6.) { c = GLASS; if (h2(vec2(floor(u / 10.), seed)) < lit * uNight * 1.6) { c = vec3(1., .8, .5); own = .8; } }
    } else if (kind == 7) {
        c *= mod(v, 11.) < 1. ? .7 : 1.;
        c *= mod(u, 7.) < 1. ? .84 : 1.;
    } else if (kind == 8) { // a wall indoors: a rail along the bottom, light at the top
        if (v < 3.) c *= .62; else if (v < 4.) c *= 1.15; else if (below < 2.) c *= 1.2;
    } else { if (below < 2.) c *= 1.2; }
    if (vSign.a > .5 && vSign.a != 2. && below <= 2.) { float f = h1(floor(uTime * 9.) + seed) < .012 ? .3 : 1.; c = mix(vColor.rgb * .4, vSign.rgb, uNight * f); own = uNight * f; }
    if (v < 1.) c *= .6;
    oColor = vec4(c, 1);
    oInfo = vec4(z / 128., float(face) / 255., own, 0);
}`,
};

export const SPRITES = {
    vs: `${HEAD}${COMMON}${PLACE}
layout(location = 0) in vec4 aPos;      // x y z, and what it sorts as
layout(location = 1) in vec4 aFrame;    // x y w h on the sheet
layout(location = 2) in vec4 aBase;     // the point of the picture that stands on the spot; how much of its own light; kind
layout(location = 3) in vec4 aPaint1;   // colour, and how see-through (a dither)
layout(location = 4) in vec4 aPaint2;
layout(location = 5) in vec4 aTint;
out vec2 vUv; flat out vec4 vPaint1; flat out vec4 vPaint2; flat out vec4 vTint; flat out vec4 vMore;
void main() {
    vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    float w = (uHigh - aPos.z) / uHigh;
    vec2 s = floor(uEye - uOrg + (aPos.xy - uEye) / w - aBase.xy + .5) + q * aFrame.zw;
    vUv = aFrame.xy + q * aFrame.zw;
    vPaint1 = aPaint1; vPaint2 = aPaint2; vTint = aTint; vMore = vec4(aBase.z, aBase.w, aPos.z, 0);
    gl_Position = vec4(s / uRes * 2. - 1., (.5 - (aPos.z + aPos.w) / 256.) * 2. - 1., 1);
}`,
    fs: `${HEAD}${COMMON}
uniform sampler2D uSheet;
in vec2 vUv; flat in vec4 vPaint1; flat in vec4 vPaint2; flat in vec4 vTint; flat in vec4 vMore;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;
void main() {
    vec4 c = texelFetch(uSheet, ivec2(vUv), 0);
    int k = int(c.a * 255. + .5);
    if (k < 200) discard;
    if (vPaint1.a < 1. && h2(gl_FragCoord.xy) > vPaint1.a) discard;
    float own = 0., g = vMore.x;
    if (k == 252) c.rgb = min(vec3(1), vPaint1.rgb * c.r * 2.55);
    else if (k == 251) c.rgb = min(vec3(1), vPaint2.rgb * c.r * 2.55);
    else if (k == 253) { own = g; c.rgb *= mix(.45, 1., min(1., g)); }                 // lamps
    else if (k == 250) { own = g > 1.2 ? 1. : g * .55; c.rgb *= g > 1.2 ? 1.25 : .7; }  // tail lights: brighter when braking
    else if (k == 249 || k == 248) {                                                    // beacons take turns
        float on = vMore.y > .5 && vMore.y < 1.5 && (fract(uTime * 2.6) < .5) == (k == 249) ? 1. : 0.;
        own = on; c.rgb *= mix(.4, 1.1, on);
    }
    c.rgb = mix(c.rgb, vTint.rgb, vTint.a);
    oColor = vec4(c.rgb, 1);
    oInfo = vec4(vMore.z / 128., 0, min(1., own), (vMore.y > 1.5 ? vMore.y : 0.) / 255.);
}`,
};

export const LIGHTS = {
    vs: `${HEAD}${COMMON}${PLACE}
layout(location = 0) in vec4 aPos;      // x y z radius
layout(location = 1) in vec4 aColor;    // and strength
layout(location = 2) in vec4 aBeam;     // angle, half width of the cone (0 = all round), shadow, how much of the middle is full
out vec2 vP; flat out vec4 vPos; flat out vec4 vColor; flat out vec4 vBeam;
void main() {
    vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
    vPos = aPos; vColor = aColor; vBeam = aBeam;
    vec2 s = aPos.xy + q * (aPos.w * 1.12 + 26.) - uOrg;    // roofs that lean out of the circle still get their light
    gl_Position = vec4(s / uRes * 2. - 1., 0, 1);
}`,
    fs: `${HEAD}${COMMON}${WORLD}
uniform float uBake;    // 1: painting the light that never changes onto a map of the ground, which is at half size
uniform int uSteps;
flat in vec4 vPos; flat in vec4 vColor; flat in vec4 vBeam;
layout(location = 0) out vec4 o;
void main() {
    Spot s;
    if (uBake > .5) s = Spot(uOrg + gl_FragCoord.xy * uBake, 0., 0, 0., 0);
    else s = spot(ivec2(gl_FragCoord.xy));
    vec2 d = vPos.xy - s.p;
    float far = length(d), r = vPos.w;
    if (far > r) discard;
    vec2 f = facing(s.face);
    float k = 1. - far / r;
    k = min(1., k * k * .55 + k * .75);
    if (s.face > 0) { float n = dot(f, d / max(far, .01)); if (n <= .02) discard; k *= .55 + .45 * n; if (s.z > vPos.z * 2.2 + 22.) discard; }
    else if (s.z > vPos.z + 7.) discard;
    if (vBeam.y > 0.) {
        float a = atan(-d.y, -d.x) - vBeam.x;
        a = abs(atan(sin(a), cos(a)));
        float e = 1. - smoothstep(vBeam.y * vBeam.w, vBeam.y, a);
        if (e <= 0.) discard;
        k *= e;
    }
    if (vBeam.z > .5 && k > .02) { if (uSteps > 0) k *= clearLine(s.p + f * 2.5, max(s.z, .5), vPos.xy, vPos.z, uSteps); }
    o = vec4(vColor.rgb * vColor.a * k, 1);
}`,
};

export const MERGE = {
    vs: `${HEAD}void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(q * 2. - 1., 0, 1); }`,
    fs: `${HEAD}${COMMON}${WORLD}
uniform sampler2D uColor;
uniform sampler2D uLight;
uniform sampler2D uBaked;
uniform float uScale;       // the light buffer may only hold half of what it is told
uniform vec3 uNightTint[9];
uniform float uAmbient;     // rooms are lit from the ceiling, streets are not
uniform vec3 uRoom;
uniform float uSun;
uniform vec4 uWeather;      // rain, snow, fog, lightning
uniform vec2 uWind;
uniform vec3 uFocus;        // where you are, and how much the edges close in
uniform float uRoofLight;
uniform float uLamps;       // lamps that hang there: 0 when somebody has cut the power
out vec4 o;
vec3 tintAt(vec2 p) {
    vec2 g = p / uSize * 3. - .5, i = clamp(floor(g), vec2(0), vec2(1)), t = smoothstep(.42, .58, clamp(g - i, 0., 1.));
    int a = int(i.y) * 3 + int(i.x);
    return mix(mix(uNightTint[a], uNightTint[a + 1], t.x), mix(uNightTint[a + 3], uNightTint[a + 4], t.x), t.y);
}
void main() {
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec3 c = texelFetch(uColor, at, 0).rgb;
    Spot s = spot(at);
    vec2 f = facing(s.face);
    vec3 l = texelFetch(uLight, at, 0).rgb * uScale;
    bool sprite = s.kind >= 10;
    if (s.face > 0) l += texture(uBaked, (s.p + f * 5.) / uSize).rgb * uScale * uLamps * clamp(1.25 - s.z / 34., 0., 1.);
    else if (s.z < 15.) l += texture(uBaked, s.p / uSize).rgb * uScale * uLamps * (s.z > 6. ? .85 : 1.);
    else l += texture(uBaked, s.p / uSize).rgb * uScale * uLamps * uRoofLight;
    // Light comes in steps, with nothing in between
    float m = max3(l);
    float e = m + (h2(gl_FragCoord.xy + floor(uOrg)) - .5) * .035;
    float band = e < .1 ? 0. : e < .26 ? .26 : e < .54 ? .56 : e < .95 ? .86 : 1.1;
    vec3 hue = m > 0. ? l / m : vec3(0);
    float grey = dot(c, vec3(.3, .55, .15));
    vec3 tint = uAmbient > .5 ? uRoom : tintAt(s.p);
    float moon = s.face == 0 ? (s.z > 12. ? 1.2 : .92) : s.face == 3 ? .74 : s.face == 1 ? .5 : s.face == 2 ? .66 : .85;
    vec3 night = mix(vec3(grey), c, uAmbient > .5 ? .92 : .42) * tint * moon;
    if (s.kind == 2) night *= 1.05;
    vec3 col = night + c * hue * band * 1.5;
    if (uSun > 0.) {
        vec2 sd = normalize(vec2(-.75, -.62));
        float sh = 1.;
        for (int i = 1; i < 26; i++) { float t = float(i) * 2.4; if (tall(s.p + f * 2. + sd * t) > s.z + t * .8 + 1.) { sh = 0.; break; } }
        float n = s.face == 0 ? 1. : max(0., dot(f, sd)) * .9;
        vec3 day = c * (vec3(.62, .7, .86) * .95 + vec3(1.2, 1.02, .76) * .9 * n * sh);
        col = mix(col, day, uSun);
    }
    // Its own light: windows, lamps, signs
    if (s.own > 0.) col = mix(col, max(col, c * (1. + .25 * s.own)), clamp(s.own * 1.3, 0., 1.) * (1. - uSun * .6));
    if (uWeather.w > 0.) col += c * vec3(.7, .8, 1.) * uWeather.w * (s.face == 0 ? .9 : .4);
    // Rain: short bright strokes, and rings where it lands
    vec2 q = gl_FragCoord.xy + floor(uOrg * .85);
    if (uWeather.x > 0.) {
        float sl = q.x + q.y * uWind.x * .35, lane = floor(sl / 3.), sp = 260. + 90. * h1(lane), y = q.y - uTime * sp;
        float seg = floor(y / 46.);
        if (h2(vec2(lane, seg)) < uWeather.x * .085 && mod(y, 46.) < 9. && mod(sl, 3.) < 1.) col += vec3(.105, .125, .155) * (1. - uSun);
        if (s.face == 0 && s.kind < 10) {
            vec2 cell = floor(s.p / 9.); float ph = fract(uTime * 1.9 + h2(cell)), r = ph * 3.4;
            vec2 o2 = s.p - (cell + .5) * 9. - (vec2(h2(cell + floor(uTime * 1.9 + h2(cell))), h2(cell.yx + 7. + floor(uTime * 1.9 + h2(cell)))) - .5) * 6.;
            if (h2(cell + 3. + floor(uTime * 1.9 + h2(cell))) < uWeather.x * .3 && abs(length(o2) - r) < .55 && ph < .75) col *= 1.32;
        }
    }
    if (uWeather.y > 0.) for (int i = 0; i < 2; i++) {
        float k = 1. + float(i) * .6; vec2 p2 = gl_FragCoord.xy / k + uOrg * (.8 + .15 * float(i)) + vec2(uTime * (9. + uWind.x * 60.) + sin(uTime + float(i)) * 5., -uTime * (24. + 14. * float(i)));
        vec2 cell = floor(p2 / 17.);
        if (h2(cell + float(i) * 31.) < uWeather.y * .34 && all(lessThan(abs(p2 - (cell + vec2(h2(cell + 5.), h2(cell + 9.))) * 17.), vec2(.75)))) col += vec3(.3, .34, .4) * (1. - .6 * uSun);
    }
    col = mix(col, tint * .55 + .02, uWeather.z * .5);
    // The corners fall away
    vec2 v = (gl_FragCoord.xy / uRes - .5) * vec2(1.08, 1.12);
    col *= 1. - dot(v, v) * uFocus.z;
    o = vec4(col, 1);
}`,
};

// What somebody sees, laid over the floor: flat, hard edged, stopped by walls
export const SIGHTS = {
    vs: LIGHTS.vs,
    fs: `${HEAD}${COMMON}${WORLD}
flat in vec4 vPos; flat in vec4 vColor; flat in vec4 vBeam;
out vec4 o;
void main() {
    Spot s = spot(ivec2(gl_FragCoord.xy));
    if (s.face > 0 || s.z > 9.) discard;
    vec2 d = s.p - vPos.xy;
    float far = length(d), r = vPos.w;
    if (far > r || far < 3.) discard;
    float a = 9.;
    if (vBeam.y > 0.) { a = atan(d.y, d.x) - vBeam.x; a = vBeam.y - abs(atan(sin(a), cos(a))); if (a < 0.) discard; }
    if (clearLine(s.p, 9., vPos.xy, 11., 40) < .5) discard;
    float rim = min(a * far, r - far) < 1.1 ? 1. : 0.;
    float hatch = mod(gl_FragCoord.x + floor(uOrg.x) + gl_FragCoord.y + floor(uOrg.y), 4.) < 1. ? .1 : 0.;
    o = vec4(vColor.rgb, vColor.a * (rim > .5 ? .8 : .2 + hatch + .14 * (1. - far / r)));
}`,
};

export const DOTS = {
    vs: `${HEAD}${COMMON}${PLACE}
layout(location = 0) in vec4 aPos;      // x y z size
layout(location = 1) in vec4 aColor;
flat out vec4 vColor;
void main() {
    vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    float w = (uHigh - aPos.z) / uHigh;
    vec2 s = floor(uEye - uOrg + (aPos.xy - uEye) / w - aPos.w * .5 + .5) + q * aPos.w;
    vColor = aColor;
    gl_Position = vec4(s / uRes * 2. - 1., (.5 - aPos.z / 256.) * 2. - 1., 1);
}`,
    fs: `${HEAD}flat in vec4 vColor; out vec4 o; void main() { o = vColor; }`,
};

// Onto the screen: whole pixels, sliding by less than one of them
export const SCREEN = {
    vs: `${HEAD}out vec2 vUv; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vUv = vec2(q.x, 1. - q.y); gl_Position = vec4(q * 2. - 1., 0, 1); }`,
    fs: `${HEAD}
uniform sampler2D uPicture;
uniform vec4 uCrop;     // origin and size of what is shown, in art pixels
uniform vec4 uFade;
uniform float uBars;
uniform float uFlash;
in vec2 vUv;
out vec4 o;
void main() {
    vec3 c = texelFetch(uPicture, ivec2(uCrop.xy + vUv * uCrop.zw), 0).rgb;
    c = mix(c, vec3(1, .97, .92), uFlash);
    c = mix(c, uFade.rgb, uFade.a);
    if (vUv.y < uBars || vUv.y > 1. - uBars) c = vec3(.012, .012, .016);
    o = vec4(c, 1);
}`,
};
