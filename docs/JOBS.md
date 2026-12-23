# How to write a job

One job is one object in `src/content/jobs/<region>.js`. No code, only data. The engine is in `src/core/missions`,
the allowed fields are in `schema.js`, and `validateJobs(jobs, world)` tells you in plain words what is wrong.

```js
{
    id: 'old3', block: [2, 7], title: 'Special delivery', who: 'moss',
    lead: 'Find the parcel yard',                       // HUD line while driving to the ring, 40 letters
    call: [['moss', 'There is a truck you should meet.']], // phone, 2.5 s after the job before it, once
    intro: [['moss', 'That truck has our fuses. Hit it until it gives them back.', 'angry']],
    stages: [
        { do: 'goto', text: 'Find the Voss truck', at: 'road4' },
        { do: 'ram', text: 'Ram the truck', target: { kind: 'vosstruck', route: ['road4', 'road2', 'road6'], hp: 5 }, drops: 3, what: 'fuse' },
        { do: 'goto', text: 'Take the fuses to the breaker', at: 'breaker' },
    ],
    outro: [['moss', 'Three fuses. He will never miss them.', 'happy']],
    reward: { paint: 'mint' },                          // see REWARDS.md; leave out for none
}
```

## Job fields

| Field | What it does |
|---|---|
| `id` | `old1`..`old5` for story, `old_paper` for side jobs. Saved games use it, so never rename one |
| `block` | `[bx, by]`. Finishing the job lights this block |
| `ring` | where the start ring is. Default is the block's `job` spot, next to its breaker |
| `intro`, `outro` | `[[who, text, mood], ...]`, at most 4 lines, 100 letters each (aim for 90). Moods: calm, happy, worried, angry |
| `scene`, `outroScene` | film ids. Region films `<region>_intro` play by themselves; do not list them |
| `car` | the vehicle for this job. The player gets their own car back afterwards |
| `gates` | sealed blocks that open for this job: `[[2, 7], [2, 6]]` |
| `weather` | `clear drizzle fog snow embers rain dust fireflies storm aurora dawn blizzard` |
| `start` | teleports the player there at the start. Rarely needed |
| `auto` | starts without a ring. Only `old1` |
| `lead`, `call` | HUD line and phone call on the way to a story job |

## Places

`'job'`, `'plaza'`, `'lotA'`..`'lotC'`, `'alley'`, `'nw' 'ne' 'sw' 'se'`, `'road0'`..`'road9'` in the job's own block. `[2, 7, 'plaza']` in
another block. A landmark id such as `'old_belltower'`. `'breaker'` is the road beside the breaker box. `{x, y}` is a point in
world pixels (a block is 1024 wide, so block `[2, 7]` starts at 2048, 7168).

The `road` spots are always on a street and well spread. `lot` spots are inside yards and can be a dead end.
Print them for your block:

```js
import { buildWorld } from './src/core/world/index.js';
const w = buildWorld(7);
console.log(w.blocks[7 * 9 + 2].name, w.blocks[7 * 9 + 2].spots, Object.keys(w.landmarks));
```

**Sealed blocks.** When a story job starts, the open blocks are everything lit before it plus its own block, and any side
blocks next to those. Everything else is behind barriers. The validator reports a place you cannot reach. Add the block to `gates`.
Police never spawn in a sealed block, so do not count on a chase in one.

## Fields for every stage

| Field | What it does |
|---|---|
| `text` | required. What to do now, imperative, 40 letters, no full stop |
| `say` | radio lines as the stage begins. Aim for 70 letters |
| `bark` | `[[when, who, text, mood], ...]`, each said once per job. See below |
| `hint` | teaches a key: `drive boost lights pulse map`. Gone for good once the player has used it |
| `time` | seconds. Running out fails the stage |
| `heat` | 0 sends the police home, 1 to 3 starts a chase now |
| `cops` | with `heat`: how many extra come at once. 0 = nobody new. Bumping into a patrol starts a chase, being bumped by one does not. Without `heat`, `cops: 0` means that no bump does (the same goes for every stage patrols do not watch) |
| `spawn` | cars that live as long as the stage: `[{ kind: 'patrol', at: 'road3', ai: 'patrol' }]` |
| `failIf` | `'seen'`, `'hit'` or `'lightsOn'` (the last one gives 4 seconds of grace), or a list |
| `fail` | your own reason, five words: `'The soup went cold'` or `{ time: 'The soup went cold' }` |
| `checkpoint: false` | after a fail, go back to the last stage that is a checkpoint. By default every stage is one |
| `watch` | `true`/`false`: do passing patrols react to you? Default on for goto, pickup, drop, collect, smash, ram, deliver, stunt |
| `weather`, `music` | change either from here on. Music: `boss finale` or `null` |

`bark` conditions: `start half low near hit seen late lost count`. `half` is half way, `near` is 280 px from the goal, `low` is a nearly broken car
(or target), `late` is the last quarter of a timer, `count` is one more collected, lit or smashed. Several `count` lines are said in order.
At least five seconds pass between two barks of the same kind, except for `count`.

After two fails at one checkpoint the engine gets kinder by itself: longer timers, slower waves, more hits allowed.

## Stages, one example each

Radii `r` have good defaults. Only change them for a reason.

**goto**. `r` 46. With `stop: true` you must stop in the ring. With `dark: true` it only counts with the lights off (a place to try it, without failing).
```js
{ do: 'goto', text: 'Drive to the garage', at: 'garage', hint: 'drive' }
```
**pickup / drop**. `who` walks to the car and gets in, `what` is loaded. Both need the car to stop. `wait` is the loading time (0.45 / 0.35 s).
```js
{ do: 'pickup', text: 'Pick up Nino', at: 'plaza', who: 'nino' }
{ do: 'drop', text: 'Take Nino home', at: [1, 7, 'job'], who: 'nino' }
```
**deliver**. Loads the thing itself, so no pickup is needed before it. `fragile` is the number of crashes until it breaks. Lit blocks are full of traffic: 4 to 6 is fair inside one block, 8 or 9 for a run across two or three.
`smoothly: true` adds a sway bar that fills on hard turns and brakes. `stop: true` optional.
```js
{ do: 'deliver', text: 'Bring Nino his oven part', at: 'job', what: 'part', fragile: 4 }
```
**collect**. Drive through things. `items` (places) or `n` picked in `within` (default: own block). `ordered` shows them one at a time.
`fast: 120` needs that speed. `throw: true` throws something at a door in passing (nothing is drawn on the road, `r` 60). `refill: 5` adds seconds per item to `time`.
```js
{ do: 'collect', text: 'Find the film reels', what: 'reel', items: ['lotA', 'alley', [1, 6, 'plaza']], label: 'reels' }
```
**relight**. The spark burns for `spark` seconds and every lamp fills it up. In order unless `ordered: false`. Allow about 1 s per 110 px plus 3 s.
```js
{ do: 'relight', text: 'Carry the spark to the next lamp', lamps: ['road0', 'road3', 'plaza'], spark: 10 }
```
**escape**. Starts a chase, or takes over the one that is on. Done when they lose you.
```js
{ do: 'escape', text: 'Lose the police', heat: 1 }
```
**survive**. Stay free for `time` seconds. `at` only marks a place. With `by: 'rook'` (a spawned car, `as`) that car hunts you
instead of the police, and the clock only runs while it is close.
```js
{ do: 'survive', text: 'Stay free until it warms up', time: 40, heat: 2 }
```
**ram**. The target drives its `route` in a loop. Hits count 1, boosted hits 2. `drops` things fall off along the way and have to be collected.
`lose` (1500 px, 6 s) is how far it may get. `speed` in the target slows it down.
```js
{ do: 'ram', text: 'Ram the truck', target: { kind: 'vosstruck', route: ['road1', 'road4', 'road7'], hp: 5, speed: 150, name: 'Truck' }, drops: 3, what: 'fuse' }
```
**smash**. Drive into each target at `min` (60) or faster. Good `what`: `vossbox vosscrate crate snowman snowpile winch barrel`.
```js
{ do: 'smash', text: 'Smash the Voss boxes', targets: ['lotA', 'lotB', 'plaza'], what: 'vossbox', label: 'boxes' }
```
A target may be `{ x, y, what: 'voss_barrier_side', frees: 'pearl', gap: 80 }`: its own picture, and a spawned car (`as: 'pearl'`) that follows the
player from then on, that far behind.
**tail**. Follow without being noticed. `near` and `far` in px; 130 and 480 play well. Touching the target fails at once.
```js
{ do: 'tail', text: 'Follow the truck, stay back', target: { kind: 'vosstruck', route: ['road1', 'road5', 'lotB'], speed: 130 }, near: 130, far: 480 }
```
**sneak**. Guards walk (`kind: 'guard'`) or drive (`kind: 'patrol'`) a `path`. Seen = failed, or `alarm: 'chase'` for a chase instead.
Lights off matters here. In a lit block, darkness does not hide you.
```js
{ do: 'sneak', text: 'Slip past the patrols', at: 'road6', guards: [{ kind: 'patrol', path: ['road2', 'road4'], speed: 70 }], alarm: 'chase' }
```
**outrun**. A wave follows the route. `what`: `dark snow water fire`. `speed` 150 is easy, 185 tense, over 200 needs boost. It breathes with your lead.
```js
{ do: 'outrun', text: 'Outrun the avalanche', route: ['road1', 'road0', 'road5'], speed: 165, what: 'snow' }
```
**escort**. The friend drives `route` and waits for you if you fall behind. `foes` come one after another, `every` 9 s. Two good hits stop a foe.
```js
{ do: 'escort', text: 'Protect the ambulance', target: { kind: 'ambulance', route: ['road1', 'road5'], hp: 120, speed: 130, name: 'Ambulance' }, foes: { kind: 'vossedan', n: 3 } }
```
**race**. Puts everybody on a grid at the first place of the route, facing the second. `rivals` `skill` 0.3 easy, 0.6 fair, 0.9 hard. No rivals
plus `time` makes a time trial; `refill` adds seconds at every gate.
```js
{ do: 'race', text: 'Win the race', route: ['road0', 'road3', 'road5', 'road8'], laps: 2, rivals: [{ kind: 'husky', skill: 0.5, name: 'Olga' }] }
```
**minspeed**. Never below `min` for longer than `grace` (2.4 s). Counts from the first time you are fast. `route`, or `time` for free driving.
```js
{ do: 'minspeed', text: 'Stay fast', min: 110, time: 40 }
```
**tow**. Touch the car gently (under 130) to hook on, drag it into the ring. `what` is a vehicle kind.
```js
{ do: 'tow', text: 'Tow the car to the lodge', what: 'stranded', from: 'road3', to: 'frost_lodge' }
```
**stunt**. Jump the ramps. Only a few blocks have any: look at `world.ramps`. `air` is the time in the air a jump needs.
```js
{ do: 'stunt', text: 'Jump the ramp', ramps: ['plaza'], air: 0.5 }
```
**hose**. Stop near each fire until it is out, `soak` 2.6 s each. Give the job `car: 'firetruck'`.
```js
{ do: 'hose', text: 'Put out the fires', fires: ['lotA', 'road3'] }
```
**drift**. Fill the slide bar. 6 takes a good driver about 25 seconds.
```js
{ do: 'drift', text: 'Slide to fill the bar', amount: 6 }
```
**herd**. Nudge things into a ring. They lean towards home by themselves. `from` is a place or a list of places.
```js
{ do: 'herd', text: 'Push the barrels to the quay', n: 4, what: 'barrel', from: ['lotA', 'road3'], to: 'plaza' }
```
**pulsehit**. Needs the pulse. `targets` are spawn options.
```js
{ do: 'pulsehit', text: 'Knock out the drones', targets: [{ kind: 'drone', at: 'road1', ai: 'patrol' }, { kind: 'drone', at: 'plaza' }] }
```
**boss**. Each phase owns an equal share of `hp`. `do: 'chase'` he comes for you, `do: 'flee'` he runs along `route`. Hits on his nose only count when you boost.
```js
{ do: 'boss', text: 'Stop the champion', who: 'voss', name: 'The Champion', kind: 'vossuv', hp: 12, route: ['road1', 'road4', 'road6'],
  phases: [{ do: 'flee' }, { do: 'chase', heat: 1, say: [['voss', 'How tiresome.']] }] }
```

## Steps that take no time

They run and the job moves on. They have no `text`.

```js
{ do: 'say', lines: [['moss', 'Nice.']] }                    // radio while driving; hold: true stops the game for it
{ do: 'power', at: 'plaza' }                                 // the block lights up now, from there; r: 200 lights only a circle
{ do: 'gate', at: 'road3', open: false }                     // the barrier nearest to that place
{ do: 'swap', car: 'forklift', at: 'lotB' }                  // into another vehicle (car: 'wren' or whatever they need)
{ do: 'spawn', cars: [{ kind: 'rook', at: 'road2', as: 'rook' }] } // stays until the job ends or you clear it
{ do: 'clear', as: 'rook' }                                  // without `as`: everything spawned so
{ do: 'heat', heat: 0 }                                      // calm; 1 to 3 starts a chase
{ do: 'weather', weather: 'storm' }
{ do: 'wait', time: 2 }                                      // the player keeps driving
{ do: 'give', what: 'part' }                                 // cargo on the car; who: a passenger; ability: 'lights'; take: true removes
{ do: 'camera', at: 'plaza', zoom: 0.8, time: 2 }            // look over there; hold: false does not stop the game
```

## Cars you spawn

`{ kind, at, a?, ai, team?, paint1?, as? }`. `ai` is a name or `{ type, ... }`:
`park` (default), `patrol`, `traffic`, `{ type: 'convoy', route: [...], speed }`, `{ type: 'flee', route: [...] }`, `{ type: 'guard', path: [...], cone, speed }`,
`{ type: 'follow', target }`, `{ type: 'chase', keep: true }`. A `rook` in a chase leaves by himself when he is beaten.
All kinds are in `src/content/vehicles.json`, everything you can collect or smash in `props.json`.

## Things to know

- The finished job lights its own block with a wave that starts at the last stage's `at`. End at `'breaker'` whenever you can.
- Two story jobs in a row may not have the same main activity. The validator checks it. The main activity is the first stage that is not goto, pickup, drop or escape; `main: 'minspeed'` on the job says so if it is a later one.
- Say lines (`intro`, `say` with `hold`) stop the game. `say`, `bark` and `{do:'say'}` without `hold` do not.
- A stage that chases you (`heat`) keeps doing so in the next stage. Write `heat: 0` or an `escape` stage to end it.
- Patrols join in by themselves, so a job about soup turns into a chase. Put `watch: false, heat: 0` on every stage that is not about the police (`old.js` spreads a `quiet` constant), above all on the stage after an `escape`.
- Keep the objective under about 22 letters when a chase is on. Longer ones run into the LOSE THEM banner on small screens.
- A `drop` stage while police are on you is a trap: stopping gets you caught. Put `escape` first.
- Cars from `spawn` in a stage drive off when the stage ends. Use the `spawn` step for somebody who stays.
- `time` is not carried over: each stage has its own clock.

## Testing

```js
import { playJob } from '../test/helpers/playJob.js';
const r = playJob('old3', { skill: 0.6, seed: 2 });   // { done, time, fails, reasons: ['2:busted'], stages, log }
```
Skill 1 must always finish. Skill 0.6 on the first or second try, skill 0.3 within a few. `reasons` says `stage:why`, `stages` has the time per stage.
In the browser, `?job=old3` starts that job at once.
