// The railway's geometry: a closed loop with rounded corners, measured by
// arc length `s` (tiles, clockwise, 0..length). Tile (x, y) has its centre at
// (x + 0.5, y + 0.5).

const R = 1.5; // corner radius, in tiles

export class RailLoop {
    constructor({ x0, x1, y0, y1 }) {
        Object.assign(this, { x0, x1, y0, y1 });
        const l = x0 + 0.5, r = x1 + 0.5, t = y0 + 0.5, b = y1 + 0.5;
        const w = r - l - 2 * R, h = b - t - 2 * R;
        const q = (Math.PI / 2) * R;
        // Clockwise from the top-left: top side, corner, right side, ...
        this.parts = [
            { len: w, line: [l + R, t, 1, 0] },
            { len: q, arc: [r - R, t + R, -Math.PI / 2] },
            { len: h, line: [r, t + R, 0, 1] },
            { len: q, arc: [r - R, b - R, 0] },
            { len: w, line: [r - R, b, -1, 0] },
            { len: q, arc: [l + R, b - R, Math.PI / 2] },
            { len: h, line: [l, b - R, 0, -1] },
            { len: q, arc: [l + R, t + R, Math.PI] },
        ];
        let at = 0;
        for (const p of this.parts) { p.at = at; at += p.len; }
        this.length = at;
    }

    wrap(s) {
        return ((s % this.length) + this.length) % this.length;
    }

    // Point and heading (radians, 0 = east, clockwise positive) at s
    at(s) {
        s = this.wrap(s);
        const p = this.parts.find((part) => s < part.at + part.len) ?? this.parts[this.parts.length - 1];
        const d = s - p.at;
        if (p.line) {
            const [x, y, dx, dy] = p.line;
            return { x: x + dx * d, y: y + dy * d, angle: Math.atan2(dy, dx) };
        }
        const [cx, cy, a0] = p.arc;
        const a = a0 + d / R;
        return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, angle: a + Math.PI / 2 };
    }

    // Closest point on the loop to (x, y)
    nearest(x, y) {
        let best = { s: 0, dist: Infinity };
        for (const p of this.parts) {
            let d;
            if (p.line) {
                const [px, py, dx, dy] = p.line;
                d = Math.max(0, Math.min(p.len, (x - px) * dx + (y - py) * dy));
            } else {
                const [cx, cy, a0] = p.arc;
                let a = Math.atan2(y - cy, x - cx) - a0;
                a = Math.atan2(Math.sin(a), Math.cos(a));
                d = Math.max(0, Math.min(p.len, a * R));
            }
            const q = this.at(p.at + d);
            const dist = Math.hypot(q.x - x, q.y - y);
            if (dist < best.dist) best = { s: this.wrap(p.at + d), dist };
        }
        return best;
    }

    // Straight track on either side of s
    straightRun(s) {
        const p = this.parts.find((part) => part.line && s >= part.at && s < part.at + part.len);
        if (!p) return { before: 0, after: 0 };
        return { before: s - p.at, after: p.at + p.len - s };
    }

    // Distance going forwards from a to b
    ahead(a, b) {
        return this.wrap(b - a);
    }
}
