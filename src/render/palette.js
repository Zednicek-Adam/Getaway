// The colours the screen may show. The last pass moves every pixel to the nearest one, so light and shade step along the
// same ramps the art was drawn with. The ramps are those of tools/art/palette.py, plus the deep tones that only night makes.
const RAMPS = {
    ink: '0d0f1e 171a30 232845 343b5e 4a5379 667195 8893b3 b0b9d0 d9dfeb f7f8fb',
    asphalt: '20222f 292c3b 333748 3e4356 4a5065 5a6076',
    stone: '2e2c3a 45424f 5f5a66 7d7680 9d959a bdb5b3 dcd5cc',
    concrete: '2f3444 454b5c 5f6675 7c838f 9ba1a9 bcc1c4 dcdfdd',
    brick: '331a27 52252f 743538 964a43 b56352 d18469 ecb18f',
    rust: '331d20 592c25 82402a a95a32 c97a43 e2a163 f4cb93',
    wood: '2c1d22 47302c 664735 876141 a98052 c9a26d e6c996',
    sand: '59433f 7d6150 a18463 c2a57a dcc495 efdeb6 faf1d6',
    gold: '5b3220 8d5020 c27d27 e9a936 ffcd5c ffe79c fff7da',
    red: '3a1226 64192f 932637 c23a3f e65a4d f98a6c ffc0a0',
    coral: '5a2440 8b3650 bd5060 e27370 f79a86 ffc3a8 ffe4d0',
    pink: '43163f 6e2059 a32e74 d5478e f573ab ffa6c9 ffd9e6',
    purple: '201634 35234f 4f3570 6e4e95 9170b6 b79ad3 dccbec',
    navy: '131a36 1d2a50 2a3f70 3b5992 547ab4 7ba1d1 afcbe8',
    cyan: '0d2c42 124a61 1a6f83 2a9aa6 52c5c4 92e3d8 d0f6ec',
    teal: '0f2a33 174347 22615c 33836f 52a785 85c9a3 c2e7c8',
    ice: '33507c 4a719f 6b95bf 94b8d8 bdd7ea ddecf5 f6fbfd',
    leaf: '12262b 1b3b35 28563d 3d7544 5f974c 8cb85c c2d880',
    olive: '2a2a24 41412c 5d5c35 7d7a42 a09a56 c4bb77 e3d9a4',
    skin: '4a2a2d 6e4038 965d47 bd8059 dba377 f0c69c fde3c6',
    night: '05060d 0a0c18 10101f 181029 0b1526 0c1c20 1f0f18 12201a 2a1420 241a33 0f1f3a 3a2320',
};
export const COLORS = Object.values(RAMPS).flatMap((r) => r.split(' ')).map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));

// Distance as the eye has it (Oklab), so a dark blue does not turn brown
function lab([r, g, b]) {
    const l = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const R = l(r), G = l(g), B = l(b);
    const x = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), y = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), z = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z, 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z];
}

// A cube of 32 x 32 x 32 answers, laid out as one 1024 x 32 picture: red across, blue in slices, green down
export function lookup() {
    const N = 32, out = new Uint8Array(N ** 3 * 4), labs = COLORS.map(lab);
    for (let g = 0, o = 0; g < N; g++) for (let b = 0; b < N; b++) for (let r = 0; r < N; r++, o += 4) {
        const q = lab([r, g, b].map((v) => v * 255 / (N - 1)));
        let best = 0, least = 1e9;
        for (let i = 0; i < labs.length; i++) {
            const c = labs[i], d = (q[0] - c[0]) ** 2 + 1.6 * ((q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2);
            if (d < least) { least = d; best = i; }
        }
        out.set(COLORS[best], o); out[o + 3] = 255;
    }
    return out;
}
