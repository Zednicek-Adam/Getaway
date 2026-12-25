// Where a sound sits: left or right, how loud and how dull, from the distance to the listener
export const REACH = 700;

export function placeAt(listener, x, y, reach = REACH) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { pan: 0, gain: 1, cut: 20000, d: 0 };
    const dx = x - listener.x, d = Math.hypot(dx, y - listener.y), near = reach * 0.17;
    const k = Math.min(1, Math.max(0, (d - near) / (reach - near)));
    return {
        d,
        pan: Math.max(-0.8, Math.min(0.8, dx / 460)),
        gain: (1 - k) ** 1.7,
        cut: 20000 * (1200 / 20000) ** Math.min(1, k * 1.15),
    };
}

// Sliders are linear, ears are not. The defaults (music 0.7, effects 0.9) come out as 1.
export const sliderGain = (v, normal) => (v > 0 ? Math.min(2, (v / normal) ** 1.6) : 0);
