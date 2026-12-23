// Small maths shared by the simulation. Angles: 0 = east, PI/2 = south.
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = (a) => {
    a = (a + Math.PI) % TAU;
    return (a < 0 ? a + TAU : a) - Math.PI;
};
export const hyp = (x, y) => Math.sqrt(x * x + y * y);
// Move `v` toward `to` by at most `step`
export const toward = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
