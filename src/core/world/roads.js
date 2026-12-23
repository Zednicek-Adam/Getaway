// Reads the road strings of plan.js and turns them into straight pieces and a graph.
// Everything here is in tiles; build.js turns it into pixels.
import { LINES } from './plan.js';

export const KIND = {
    M: { w: 6, pave: 2, main: true, traffic: true },
    S: { w: 4, pave: 2, traffic: true },
    A: { w: 3.2, pave: 0, alley: true },
    P: { w: 4, pave: 1, dirt: true, traffic: true },
    W: { w: 4, pave: 1, wood: true },
    I: { w: 4, pave: 0, open: true },
};
const ROUND = { M: 8, S: 5, A: 0, P: 6, W: 5, I: 6 };

function point(token) {
    const side = 'NESW'.indexOf(token[0]);
    if (side >= 0) {
        const line = LINES[+token[1] - 1];
        return [[line, 0], [64, line], [line, 64], [0, line]][side];
    }
    return token.split(',').map(Number);
}

export function parseRoads(text) {
    return text.split(';').map((part) => {
        const [head, ...rest] = part.trim().split(/\s+/);
        const m = /^([MSAPWI])(o?)(?:\/(\d+))?$/.exec(head);
        if (!m) throw new Error(`Bad road "${part}"`);
        return { kind: m[1], loop: !!m[2], r: m[3] ? +m[3] : ROUND[m[1]], pts: rest.map(point) };
    });
}

const near = (a, b, e = 0.05) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Where p falls on the piece a-b: 0..1, or -1 if it is not on it
function along(a, b, p, tol = 0.1) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    if (!l2) return -1;
    const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
    if (t < -1e-6 || t > 1 + 1e-6) return -1;
    return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) <= tol ? Math.max(0, Math.min(1, t)) : -1;
}

function cross(a, b, c, d) {
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
    const k = rx * sy - ry * sx;
    if (Math.abs(k) < 1e-9) return null;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
    return t > -1e-6 && t < 1 + 1e-6 && u > -1e-6 && u < 1 + 1e-6 ? [a[0] + rx * t, a[1] + ry * t] : null;
}

const pieces = (road) => {
    const out = [];
    const n = road.pts.length;
    for (let i = 0; i < n - (road.loop ? 0 : 1); i++) out.push([road.pts[i], road.pts[(i + 1) % n]]);
    return out;
};

// Rounds the bends, except where another road joins: there a square corner makes a proper crossing
function rounded(roads) {
    const joints = [];
    roads.forEach((a, i) => roads.forEach((b, j) => {
        if (i === j) return;
        for (const [p, q] of pieces(a)) for (const [r, s] of pieces(b)) {
            const x = cross(p, q, r, s);
            if (x) joints.push([i, x]);
            for (const e of [r, s]) if (along(p, q, e) >= 0) joints.push([i, e]);
        }
    }));
    return roads.map((road, i) => {
        const mine = joints.filter((j) => j[0] === i).map((j) => j[1]);
        const n = road.pts.length, pts = [];
        for (let k = 0; k < n; k++) {
            const p = road.pts[k];
            const end = !road.loop && (k === 0 || k === n - 1);
            const a = road.pts[(k + n - 1) % n], b = road.pts[(k + 1) % n];
            if (end || road.r <= 0 || mine.some((j) => near(j, p, 0.3))) { pts.push(p); continue; }
            const room = (q, far) => {
                const isEnd = !road.loop && (far === 0 || far === n - 1);
                let most = dist(p, q) * (isEnd ? 0.95 : 0.5);
                for (const j of mine) if (along(p, q, j) >= 0) most = Math.min(most, dist(p, j));
                return most;
            };
            const r = Math.min(road.r, room(a, (k + n - 1) % n), room(b, (k + 1) % n));
            const da = dist(p, a), db = dist(p, b);
            const u = [(a[0] - p[0]) / da, (a[1] - p[1]) / da], v = [(b[0] - p[0]) / db, (b[1] - p[1]) / db];
            const cos = u[0] * v[0] + u[1] * v[1];
            if (r < 1.5 || cos < -0.98) { pts.push(p); continue; }
            // A circle's arc as a weighted curve through the corner
            const w = Math.sin(Math.acos(Math.max(-1, Math.min(1, cos))) / 2);
            const steps = Math.max(2, Math.round(r / 3.2));
            const A = [p[0] + u[0] * r, p[1] + u[1] * r], B = [p[0] + v[0] * r, p[1] + v[1] * r];
            for (let s = 0; s <= steps; s++) {
                const t = s / steps, c0 = (1 - t) * (1 - t), c1 = 2 * w * t * (1 - t), c2 = t * t, k2 = c0 + c1 + c2;
                pts.push([(c0 * A[0] + c1 * p[0] + c2 * B[0]) / k2, (c0 * A[1] + c1 * p[1] + c2 * B[1]) / k2]);
            }
        }
        return { ...road, pts };
    });
}

// roads -> {roads (rounded), segs:[{a:[x,y], b, kind}] cut at every crossing}
export function layRoads(text) {
    const roads = rounded(parseRoads(text));
    const raw = [];
    for (const road of roads) for (const [a, b] of pieces(road)) if (dist(a, b) > 0.05) raw.push({ a, b, kind: road.kind, cuts: [0, 1] });
    for (let i = 0; i < raw.length; i++) {
        for (let j = i + 1; j < raw.length; j++) {
            const p = raw[i], q = raw[j];
            const x = cross(p.a, p.b, q.a, q.b);
            if (x) { p.cuts.push(along(p.a, p.b, x, 1)); q.cuts.push(along(q.a, q.b, x, 1)); }
            for (const e of [q.a, q.b]) { const t = along(p.a, p.b, e, 0.3); if (t >= 0) p.cuts.push(t); }
            for (const e of [p.a, p.b]) { const t = along(q.a, q.b, e, 0.3); if (t >= 0) q.cuts.push(t); }
        }
    }
    // One set of points: those closer than a tile are the same crossing
    const nodes = [];
    const nodeAt = (p) => {
        let i = nodes.findIndex((n) => dist(n, p) < 0.9);
        if (i < 0) i = nodes.push([p[0], p[1]]) - 1;
        return i;
    };
    // Ports first, so that they keep their exact place
    for (const road of roads) for (const p of road.pts) if (p[0] === 0 || p[1] === 0 || p[0] === 64 || p[1] === 64) nodeAt(p);
    const segs = [], seen = new Map();
    const order = 'MSPWAI';
    for (const s of [...raw].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) {
        const at = [...new Set(s.cuts.filter((t) => t >= 0))].sort((a, b) => a - b)
            .map((t) => nodeAt([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]));
        for (let i = 1; i < at.length; i++) {
            const a = at[i - 1], b = at[i], key = a < b ? a * 999 + b : b * 999 + a;
            if (a === b || seen.has(key)) continue;
            seen.set(key, true);
            segs.push({ a, b, kind: s.kind });
        }
    }
    return { roads, nodes, segs };
}
