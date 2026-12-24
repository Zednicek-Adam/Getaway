import { imageTexture, texture } from './gl.js';
import { drawPlaceholders } from './placeholders.js';

export const HEADINGS = 48;

// Which frame shows a vehicle heading along angle a (0 = east, PI/2 = south).
// Only the east half is drawn; the west half is its mirror.
export function vehicleFrame(kind, a) {
    const i = ((Math.round(a / (Math.PI * 2) * HEADINGS) % HEADINGS) + HEADINGS) % HEADINGS;
    const west = i > 12 && i < 36;
    return { frame: `${kind}_${west ? (24 - i + HEADINGS) % HEADINGS : i}`, flip: west };
}

// The angle a vehicle frame was drawn at, or null when it isn't one
export function headingOf(frame, flip) {
    const m = /^(.+)_(\d+)$/.exec(frame);
    if (!m) return null;
    const i = flip ? (24 - Number(m[2]) + HEADINGS) % HEADINGS : Number(m[2]);
    return { kind: m[1], a: i / HEADINGS * Math.PI * 2 };
}

async function json(url) {
    try {
        const r = await fetch(url);
        // Dev servers answer a missing file with the index page
        if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
        return await r.json();
    } catch { return null; }
}

async function bitmap(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

// How much light each building's front throws on the street, read off its glow layer.
// The page is shrunk eight times first, so this stays cheap.
function readSpill(image, frames) {
    const k = 8, w = Math.ceil(image.width / k), h = Math.ceil(image.height / k);
    const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(image, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const out = {};
    for (const name in frames) {
        const [x, y, fw, fh, , ay] = frames[name];
        // Only the lowest two storeys light the ground
        const y0 = Math.floor((y + Math.max(0, ay - 48)) / k), y1 = Math.min(h, Math.ceil((y + fh) / k));
        const x0 = Math.floor(x / k), x1 = Math.min(w, Math.ceil((x + fw) / k));
        let r = 0, g = 0, b = 0, n = 0;
        for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
            const o = (j * w + i) * 4;
            r += d[o]; g += d[o + 1]; b += d[o + 2]; n++;
        }
        const top = Math.max(r, g, b);
        if (n && top / n > 2) out[name] = { color: [r / top, g / top, b / top], power: Math.min(1, top / n / 48) };
    }
    return out;
}

const FAMILIES = ['buildings', 'props', 'vehicles', 'people', 'inside'];

export async function loadAtlases(gl, base) {
    const pages = [];
    const families = Object.fromEntries(FAMILIES.map((f) => [f, new Map()]));
    let ground = null;
    const spill = {};

    const load = async (name) => {
        const meta = await json(`${base}${name}.json`);
        if (!meta) return false;
        try {
            const [c, n, e] = await Promise.all(['', '_n', '_e'].map((s) => bitmap(`${base}${name}${s}.webp`)));
            const page = { name, c: imageTexture(gl, c), n: imageTexture(gl, n), e: imageTexture(gl, e), w: c.width, h: c.height };
            if (name === 'ground') ground = { page, frames: meta.frames };
            else {
                const family = name.replace(/_\d+$/, '');
                for (const key in meta.frames) families[family].set(key, { page, r: meta.frames[key] });
                if (family === 'buildings') Object.assign(spill, readSpill(e, meta.frames));
            }
            pages.push(page);
            for (const im of [c, n, e]) im.close();
            return true;
        } catch (err) {
            console.warn(`art: ${name} did not load`, err);
            return false;
        }
    };
    // index.json may list the atlases; without it, numbered pages are tried until one is missing
    const list = await json(`${base}index.json`);
    const names = Array.isArray(list) ? list : list?.atlases;
    if (names) await Promise.all(names.filter((n) => n === 'ground' || FAMILIES.includes(n.replace(/_\d+$/, ''))).map(load));
    else {
        const numbered = async (family) => { for (let i = 0; i < 16 && await load(`${family}_${i}`); i++); };
        await Promise.all([load('ground'), load('props'), load('people'), load('inside'), numbered('buildings'), numbered('vehicles')]);
    }

    const missing = drawPlaceholders(families, ground);
    if (missing) {
        const tex = (data) => texture(gl, { w: missing.w, h: missing.h, internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, data });
        const page = { name: 'placeholders', c: tex(missing.c), n: tex(missing.n), e: tex(missing.e), w: missing.w, h: missing.h };
        pages.push(page);
        for (const [family, key, r] of missing.frames) families[family].set(key, { page, r });
        if (missing.ground) ground = { page, frames: missing.ground, placeholder: true };
        for (const [family, key] of missing.frames) if (family === 'buildings') spill[key] = { color: [1, 0.72, 0.4], power: 0.5 };
    }

    const cache = new Map();
    return {
        pages, ground, families, spill,
        // atlas may be a family ('vehicles') or one page of it ('vehicles_1')
        find(atlas, frame) {
            const key = `${atlas}/${frame}`;
            let hit = cache.get(key);
            if (hit !== undefined) return hit;
            const family = families[atlas] || families[atlas.replace(/_\d+$/, '')];
            hit = family?.get(frame) ?? family?.get(`${frame}_0`) ?? null;
            if (!hit && family === families.vehicles) hit = family.get(`_box_${headingOf(frame, false)?.a !== undefined ? /_(\d+)$/.exec(frame)[1] : 0}`) ?? null;
            if (!hit && family === families.people) hit = family.get('_someone') ?? null;
            cache.set(key, hit);
            return hit;
        },
        // How many frames an animated sprite has (0 = it doesn't move)
        count(atlas, id) {
            let n = 0;
            while (families[atlas].has(`${id}_${n}`)) n++;
            return n;
        },
    };
}
