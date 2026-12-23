// Small geometry the missions, the trail and the bot share.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
// The goal the trail leads to belongs at the front of the list
export const goFirst = (goals) => [...goals.filter((g) => g.kind === 'go'), ...goals.filter((g) => g.kind !== 'go')];
export const wrap = (a) => {
    let r = (a + Math.PI) % TAU;
    if (r < 0) r += TAU;
    return r - Math.PI;
};

// Drops points that sit on top of each other; a path with doubles breaks every "which way does it go" question
export function tidy(points, min = 2) {
    const out = [];
    for (const p of points) {
        if (!out.length || Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) >= min) out.push({ x: p.x, y: p.y });
    }
    if (out.length === 1 && points.length > 1) out.push({ x: points[points.length - 1].x, y: points[points.length - 1].y });
    return out;
}

// A polyline that knows its own length
export function makeLine(points) {
    const pts = tidy(points);
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i]));
    const length = at[at.length - 1] || 0;
    const line = {
        pts, at, length,
        // Point and heading at a distance along the line
        point(d) {
            if (pts.length < 2) return { x: pts[0]?.x ?? 0, y: pts[0]?.y ?? 0, a: 0 };
            const s = clamp(d, 0, length);
            let lo = 0;
            let hi = pts.length - 2;
            while (lo < hi) {
                const mid = (lo + hi + 1) >> 1;
                if (at[mid] <= s) lo = mid; else hi = mid - 1;
            }
            const a = pts[lo];
            const b = pts[lo + 1];
            const t = (s - at[lo]) / (at[lo + 1] - at[lo] || 1);
            return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) };
        },
        // Nearest place on the line: how far along (d) and how far off (off). Give from/to to search only a stretch,
        // so a route that crosses itself doesn't jump ahead
        project(p, from = 0, to = length) {
            let best = { d: from, off: Infinity };
            for (let i = 0; i < pts.length - 1; i++) {
                if (at[i + 1] < from || at[i] > to) continue;
                const a = pts[i];
                const b = pts[i + 1];
                const len = at[i + 1] - at[i] || 1;
                const lo = Math.max(0, (from - at[i]) / len);
                const hi = Math.min(1, (to - at[i]) / len);
                const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len), lo, hi);
                const off = Math.hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t);
                if (off < best.off) best = { d: at[i] + t * len, off };
            }
            return best;
        },
        slice(from, to, step = 0) {
            const out = [];
            const a = clamp(from, 0, length);
            const b = clamp(to, 0, length);
            if (step) {
                for (let d = a; d < b; d += step) out.push(line.point(d));
                out.push(line.point(b));
                return out;
            }
            out.push(line.point(a));
            for (let i = 0; i < pts.length; i++) if (at[i] > a && at[i] < b) out.push({ x: pts[i].x, y: pts[i].y });
            out.push(line.point(b));
            return out;
        },
    };
    return line;
}

// The same way on the right-hand side of the road, in hops short enough that nobody "improves" it again
export function rightLane(points, off = 15, hop = 260) {
    const pts = tidy(points, 6);
    if (pts.length < 2) return pts;
    const out = [];
    for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[i];
        const c = pts[Math.min(pts.length - 1, i + 1)];
        const inA = i ? Math.atan2(b.y - a.y, b.x - a.x) : Math.atan2(c.y - b.y, c.x - b.x);
        const outA = i < pts.length - 1 ? Math.atan2(c.y - b.y, c.x - b.x) : inA;
        const bend = wrap(outA - inA);
        // At a corner the two shifted lines meet further out (or in); on a hairpin just step aside
        const mid = inA + bend / 2;
        const k = Math.abs(bend) > 2.4 ? 1 : 1 / Math.max(0.5, Math.cos(bend / 2));
        const p = { x: b.x - Math.sin(mid) * off * k, y: b.y + Math.cos(mid) * off * k };
        const last = out[out.length - 1];
        if (last) {
            const n = Math.ceil(dist(last, p) / hop);
            for (let j = 1; j < n; j++) out.push({ x: last.x + (p.x - last.x) * j / n, y: last.y + (p.y - last.y) * j / n });
        }
        out.push(p);
    }
    return out;
}

// Rounds the corners off a polyline (Chaikin), ends stay put
export function smooth(points, rounds = 2) {
    let pts = points;
    for (let r = 0; r < rounds && pts.length > 2; r++) {
        const next = [pts[0]];
        for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i];
            const b = pts[i + 1];
            // Only round near the corner, so long straights stay straight and in their lane
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const cut = Math.min(0.25, 40 / (len || 1));
            if (i > 0) next.push({ x: a.x + (b.x - a.x) * cut, y: a.y + (b.y - a.y) * cut });
            if (i < pts.length - 2) next.push({ x: b.x - (b.x - a.x) * cut, y: b.y - (b.y - a.y) * cut });
        }
        next.push(pts[pts.length - 1]);
        pts = next;
    }
    return pts;
}
