// Plays the real game by itself: const {autoplay} = await import('/Getaway/dev/autoplay.js'); autoplay(game)
import { createDriver } from '../src/core/city/bot.js';
import { createWalker } from '../src/core/foot/bot.js';

// A step without an address (loose change, a quiet minute): the nearest coin, or any place at all. `n` counts frames.
export function wander(sim, camp, places, n) {
    if (camp.state !== 'play' || camp.target?.goal || camp.target?.chase || (sim.goal && sim.trail.length > 1 && n % 90)) return;
    const p = sim.player, far = (c) => Math.abs(c.cx - p.cx) + Math.abs(c.cy - p.cy);
    const coin = camp.target?.spec?.collect && sim.coins.filter((c) => far(c) && sim.reachable(c.cx, c.cy)).sort((a, b) => far(a) - far(b))[0];
    sim.setGoal(coin ? { x: coin.cx, y: coin.cy } : sim.goal && sim.trail.length > 1 ? sim.goal : places[Math.floor(n / 60) % places.length]);
}

export function autoplay(game, { calm = false, fast = false, knock = true, brave = false } = {}) {
    let city = null, drive = null, foot = null, walk = null, n = 0;
    const bot = () => {
        n++;
        if (game.mode === 'foot') {
            if (game.foot !== foot) { foot = game.foot; walk = createWalker(foot, { fast, knock, brave }); }
            foot.calm = calm;
            return walk();
        }
        if (game.city !== city) { city = game.city; drive = createDriver(city); }
        city.calm = calm;
        const camp = game.campaign;
        wander(city, camp, Object.values(game.world.places).filter((p) => game.me.open.includes(p.region)), n);
        const out = drive();
        if (camp.target?.chase) out.boost = city.nitro > 0.1;
        return out;
    };
    // E, where the story starts
    bot.act = () => game.mode === 'city' && game.campaign.state === 'free' && !!game.campaign.next && city?.parked?.id === game.campaign.next.start && !city.stars;
    game.bot = bot;
}
