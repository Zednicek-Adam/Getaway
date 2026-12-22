# How the parts fit together

Read `docs/DESIGN.md` first, `docs/ART.md` if you draw anything. This file says who owns what and the exact shapes
that cross between parts. If you must change a shape, change this file in the same go and keep the old name working.

Plain JavaScript modules, 4 spaces, single quotes, semicolons, no TypeScript, no game framework. Runtime dependencies: only
the fonts. Comments say why, not what. `src/core` and `src/content` never touch the DOM, WebGL or audio: they run in Node.

```
src/core/constants.js rng.js   shared sizes and random numbers
src/core/world/   builds the city                         buildWorld()
src/core/sim/     cars, collisions, traffic, police, people    createSim()
src/core/missions/  runs jobs written as data               createMissions()
src/content/      regions, catalogues (vehicles/buildings/props .json), characters, jobs, story text
src/render/       WebGL2 renderer, light, weather, particles   createRenderer()
src/cinema/       cutscene director, illustrated scenes      createDirector()
src/ui/           DOM: HUD, dialogue, menus, map, touch      createUI()
src/audio/        engine, effects, music player              createAudio()
src/app/          main loop, camera, input, save, glue
tools/art/        Python that draws public/art               tools/music/  Python that renders public/audio
dev/              small pages to look at one part on its own (vite dev only)
```

## Space

One unit = one art pixel. `x` east, `y` south, `z` up. A point is drawn at `(x - cam.x, y - z - cam.y)`.
Angles are radians, 0 = east, PI/2 = south. Tile 16, block 64 tiles = 1024, world 9 x 9 blocks = 9216.
Time is seconds. The simulation ticks at 60 Hz.

## Art files (`public/art`)

Atlases are written by `tools/art/atlas.py`; its docstring defines the four files. Frame JSON:
`{size:[w,h], frames:{name:[x,y,w,h,ax,ay]}}`, `ax, ay` = the pixel standing on the ground at the sprite's position.
All sampling is nearest. Paint keys: pixels with `r==b, g==0` take instance colour 1, `g==b, r==0` colour 2, shaded by value.

| atlas | frames |
|---|---|
| `ground` | 16 x 16 tiles, names chosen by the ground artist, picked by `src/render/groundTiles.js` |
| `buildings_0..n` | building ids from `buildings.json`, optional variants `id~1`, `id~2`. Frame is exactly `w*16` wide (plus overhang) and stands with its **south-west footprint corner** at `ax, ay` |
| `props` | prop ids from `props.json`; animated ones end in `_0.._n`; optional variants `id~1` |
| `vehicles_0..n` | `<kind>_<i>`: 48 headings, `i = round(angle / (2 PI) * 48) mod 48`, stored only for `i` = 36..47 and 0..12 (north, through east, to south). The west half is the mirror: heading `i` draws frame `(24 - i) mod 48` flipped in x |
| `people` | `<who>_<dir><frame>`, dir `s n e` (west = e flipped), frame 0 stand, 1..4 walk; `who` = `<region>_0..5` for passers-by, `cop`, `guard`, `worker`, `diver` and every character id |
| `portraits/<id>.png` | see Cinema |

`src/render/groundTiles.js` exports `buildGroundIndices(world, frames) -> {base: Uint16Array, over: Uint16Array}` (one entry per
tile, 0 = nothing, otherwise index into the frame list + 1) and `ANIMATED` if a tile cycles.

## World: `buildWorld(seed = 7) -> world`

```
ground   Uint8Array 576*576   G.* per tile (types.js)
mark     Uint8Array 576*576   paint on the road, M.* in types.js (add them there): dashes, edge lines, crossings, stop lines, bays, arrows
solid    Uint8Array 1152*1152 S.* per 8 px cell
height   Uint8Array 576*576   height in px of what stands on the tile, for light shadows (buildings; hedges and walls low)
blocks   [81] {i, bx, by, region, x, y (top-left px), cx, cy, name, role:'story'|'side', order,
               spots:{name:{x,y,a}}, neighbours:[blockIndex], gates:[gateId], lamps:[lampId], nodes:[nodeId]}
buildings [{id, v (variant), x, y (south-west corner px), w, d, h, block, landmark?}]
props    [{id (index), kind, x, y, block, v, broken:false}]
lamps    [{id, x, y, z, color:[r,g,b] 0..1, radius, intensity, block, mains:true|false, prop?:index}]
gates    [{id, a, b (blocks), x, y, vertical (barrier runs north-south), width px, cells:[solid cell indices]}]
graph    {nodes:[{id,x,y,block,edges:[edgeId]}], edges:[{id,a,b,len,width,main,block,surface}]}
ramps    [{x, y, a, w, l, dz, block}]   drive onto it along a: you fly
landmarks {garage, voss_tower, <building id>: {x, y, block, building}}   x, y = the road point in front of it
bounds   {x0,y0,x1,y1}
```
Queries in `src/core/world/query.js`: `groundAt(world,x,y)`, `solidAt`, `heightAt`, `blockOf`, `nearestNode`,
`nearestRoadPoint(world,x,y) -> {x,y,a,edge,t}`, `lineOfSight(world, ax,ay,bx,by)` (blocked by buildings only), `spot(world, bx, by, name)`.
Promises, all tested: every spot in `SPOTS` exists in every block, is not solid, is at least 40 px from anything solid, and is reachable by
road; with all gates of a block shut nothing 12 px wide can leave it; the graph is connected; each block has one `job` spot, one
`breaker` prop near it, 30 to 70 lamps, and reads as its region. No building taller than 48 px has a road within 40 px north
of its footprint unless it is a tower (then the engine cuts it away).

## Sim: `createSim(world, {seed, open}) -> sim`

```
sim.time  sim.player (Car)  sim.cars (all but the player)  sim.peds  sim.items  sim.blocks Uint8Array(81) SEALED/OPEN/LIT
sim.police {state:'calm'|'alert'|'chase', heat:0..3, seen:bool, lose:0..1 (1 = lost them), max}
sim.abilities {lights:false, pulse:false}   sim.pulse {ready:0..1}   sim.waves [{x,y,r}]
sim.step(input)                 one 1/60 s tick. input {mx,my (-1..1), boost, lights (edge), pulse (edge)}
sim.events                      array, drained by the app each frame
sim.setBlock(i, state, {x,y}?)  open or light a block; LIT starts a wave from x,y
sim.setGate(id, open)           sim.gateOpen(id)
sim.setPlayer(kind, {paint1, paint2, x, y, a, keepSpeed})
sim.spawn({kind, x, y, a, ai, team, paint1, route, speed, hp, ...}) -> Car     sim.remove(car)
sim.setHeat(n)  sim.callPolice(n)  sim.calmPolice()  sim.hold(bool) (freeze input: cutscenes)
sim.addItem({kind, x, y, r, own}) -> item   sim.removeItem(item)
sim.path(ax, ay, bx, by, {gates:true}) -> [{x,y}] along the road graph, closed gates respected
```
`Car {id, kind, spec, team:'player'|'civil'|'police'|'voss'|'friend'|'prop', x, y, z, vx, vy, vz, a, speed, boost 0..1, boosting, drift 0..1, braking,
health, maxHealth, dead, lights, siren, disabled (s), ai:{type,...}, paint1, paint2, glow, tow, cargo, stuck}`.
Specs come from `src/content/vehicles.json`.
AI types: `traffic, patrol, chase, flee {route, loop}, follow {target, gap}, race {route, skill}, guard {path, cone}, convoy {route}, park, rail, script {to, speed}`.
Events: `{type:'crash', x,y,power,a,b} 'smash' {prop,kind,x,y} 'skid' 'boost' 'boostEmpty' 'land' {power} 'jump' 'nearmiss' 'splash' 'pulse' {x,y} 'disabled' {car}
'wreck' {car} 'spotted' {by} 'lost' 'busted' 'wrecked' 'siren' 'horn' 'item' {item} 'gate' {id,open} 'power' {block,x,y} 'lights' {on} 'enterBlock' {block, from}`.

How the car must feel (see DESIGN): push a direction and it goes there. Heading turns toward the stick at a speed-dependent
rate; more than about 70 degrees off at speed starts a slide with loose rear grip, tyre smoke and a turn that ends pointing where you
asked; opposite direction brakes hard and then flicks round; from standstill it pivots quickly. Glancing hits slide along walls
and keep most speed, head-on hits stop you. Corners forgive: a car clipping a building corner is nudged round it. Boost +45 % speed.

## Jobs: `createMissions({sim, world, jobs, save}) -> missions`

A job file exports an array of jobs. Everything is data so it can be tested with a bot.

```js
{
  id: 'old1', block: [1, 8], title: 'Lights out', who: 'moss',
  ring: 'job',                      // where it starts; omit = this block's job spot
  intro: [['moss', 'You drive. I talk. That is how this works.', 'calm'], ...],   // [who, text, mood?]
  scene: 'old_intro',               // optional cinema id played before the intro
  car: 'plough',                    // optional: vehicle you drive during the job
  gates: [[bx,by], ...],            // sealed blocks this job may enter while it runs
  weather: 'storm',                 // optional override
  stages: [ {do:'goto', text:'Drive to the garage', at:'garage', ...}, ... ],
  outro: [['moss', '...']],
  reward: {car:'barge'} | {paint:'mint'} | null,
}
```
A place (`at`) is: a spot name in the job's block (`'plaza'`), `[bx, by, 'spot']` in another, a landmark id (`'old_cinema'`), or `{x, y}`.
A route is a list of places. Every stage can also have: `text` (what the HUD says, imperative, under 40 letters), `say` (lines when it starts), `hint` (key to
teach: `'drive' 'boost' 'lights' 'pulse' 'map'`), `time` (s, fail when it runs out), `heat` (0..3), `spawn` (list of sim.spawn options with places),
`failIf` (`'seen' 'hit' 'lightsOn'`), `bark` (`[[condition, who, text], ...]` conditions `half, low, near, hit, seen, late`), `checkpoint:false` to restart from an earlier stage.

| do | needs | the player |
|---|---|---|
| `goto` | `at, r?, stop?` | drives there |
| `pickup` / `drop` | `at, who? what?, wait?` | stops in the ring; a person walks to the car or a thing is loaded |
| `escape` | `heat` | loses the police |
| `survive` | `time, heat` | stays free that long |
| `collect` | `items:[places] or n + within:[bx,by], what, ordered?` | drives through each |
| `relight` | `lamps:[places] or n, spark: s` | carries a spark lamp to lamp; each refills the timer |
| `race` | `route, laps, rivals:[{kind, skill, paint1, name}]` | finishes first |
| `ram` | `target:{kind, route, hp, paint1}, drops?` | hits it until it stops; may drop items to collect |
| `tail` | `target, near, far` | keeps between two distances with the target unaware |
| `sneak` | `at, guards:[{path, kind}]` | gets there unseen |
| `smash` | `targets:[places], what` | drives into each |
| `deliver` | `at, what, fragile (hits allowed 1..n)` | arrives before it breaks |
| `outrun` | `route, speed, what:'dark'|'snow'|'water'|'fire'` | stays ahead of a wave that follows the route |
| `escort` | `target:{kind, route, hp}, foes` | keeps it alive |
| `minspeed` | `min, route or time` | never drops below |
| `tow` | `what (vehicle kind), from, to` | hooks up by touching, drags it there |
| `stunt` | `ramps:[places] or n, air?` | jumps |
| `hose` | `fires:[places]` | parks near each until it is out |
| `pulsehit` | `targets:[spawn], n` | knocks out with the pulse |
| `drift` | `amount` | fills a slide bar |
| `herd` | `n, what, to` | nudges things into a ring |
| `boss` | `who, kind, hp, phases` | rams, pulses, survives; see engine |
| instant: `say, scene, power, gate, swap, heat, weather, spawn, clear, wait, give, camera` | | nothing; runs and moves on |

`missions`: `.available() -> [{job, block, x, y, story:bool}]`, `.active`, `.stage`, `.update(dt)`, `.start(jobId)`, `.abort()`, `.retry()`,
`.out` (queue for the app: `{type:'say'|'objective'|'hint'|'marker'|'progress'|'timer'|'scene'|'title'|'fail'|'done'|'reward'|'weather'|'light'|'bark', ...}`),
`.goals -> [{x, y, r, kind:'go'|'smash'|'pick'|'lamp'|'avoid'|'side', car?}]` (what to mark now), `.trail -> [{x,y}]` (path for the gold light),
`.save() / load(data)`. `src/core/missions/bot.js`: `createBot(sim, missions, {skill 0..1}) -> input` plays any job; tests finish every job with it.

## Renderer: `createRenderer(canvas, {quality}) -> r`

```
await r.load(base)                 atlases from public/art; missing files become plain placeholder boxes, never a crash
r.setWorld(world)
r.resize()                         picks an integer scale so about 340..400 art px fit the height; r.view {w, h, scale}
r.draw(view)
r.fx.emit(kind, x, y, opts)        'smoke' 'spark' 'dust' 'snow' 'splash' 'flame' 'debris' 'glass' 'leaf' 'ember' 'mote' 'paper' 'ring' 'heart'
r.fx.skid(x, y, a, strength, wheelId)   r.fx.update(dt)   r.fx.clear()
r.toScreen(x, y, z) -> [cssX, cssY]     r.toWorld(cssX, cssY)
```
`view`:
```
time, cam:{x, y (centre), zoom = 1, shake}
region:{ambient, key, weather blend already mixed by the app}  -> ambient:[r,g,b], key:[r,g,b], grade?:{lift, gain, sat}
weather:{rain, snow, fog, dust, embers, fireflies: 0..1, wind:[x,y], wet:0..1, lightning:0..1, aurora:0..1, sun:0..1 (dawn)}
power: Float32Array(81) 0..1    waves:[{block, x, y, r}]    a lamp or window is on where power is 1, or inside a wave of its block
focus:{x, y}                    buildings hiding this point are cut away; the focus car shows through as an outline
sprites:[{atlas, frame, x, y, z, flip, p1:[r,g,b], p2, glow (multiplier for own-power light), mains (0..1), tint:[r,g,b,a], sort (extra y), shadow:{w,h}}]
lights:[{x, y, z, color:[r,g,b], radius, intensity, a?, cone? (half angle), soft?, shadow?:bool}]
trail:[{x,y}], goals:[{x,y,r,kind,t}]     drawn on the ground as light: gold for 'go', blue-white 'side', red-white 'smash'
bars 0..1 (letterbox)  fade:{color, amount}  flash 0..1  dark:{x,y,a,edge}? (outrun wave)
```
The renderer draws the world itself (ground, buildings, props with `broken` honoured, lamps, gates by state via `view.gates: Uint8Array`), so `sprites` only
holds things that move. It culls. Target: 60 fps at 1080p on integrated graphics, 60 on a mid phone at `quality:'low'`.

## Audio: `createAudio({base}) -> a`

`a.unlock()` on the first key or tap; `a.setVolumes({music, sfx})`; `a.play(name, {vol, rate, x, y})` (panned and faded from `a.listener = {x,y}`);
`a.engine.set({speed 0..1, load 0..1, boost, skid 0..1, surface, kind, on})`; `a.siren(level 0..1, x, y)`; `a.ambient(regionId, {rain, wind, lit})`; `a.talk(who)` (short
wordless voice blips while a line types out); `a.duck(0..1)`.
Music: `a.music.region(id)`, `a.music.mix({bed, lit, chase} 0..1)`, `a.music.track('title'|'boss'|'finale'|'dawn'|'garage'|null)`, `a.music.sting('job'|'lit'|'region'|'fail')`.
Files `public/audio/music/<region>_<bed|lit|chase>.{ogg,m4a}` and `<track>.{ogg,m4a}`; `public/audio/music/index.json`: `{name:{length, pre, bpm}}`. Every file is
`pre` seconds of the loop's end, the loop, then its start again, so looping `pre .. pre+length` is seamless whatever the codec adds. The three stems of a
region have equal length and play together from one clock.

## UI: `createUI(root, {t, icons}) -> ui`

`ui.hud.show(bool)`, `ui.hud.set({objective, sub, boost, health (0..1), police:{state, lose}, pulse, timer, progress:{n, of, label}, speed})` (called every frame, only touches the DOM on change);
`ui.say({who, name, color, text, mood, auto}) -> Promise` (types out, SPACE/tap skips), `ui.bark(...)` (small, never blocks); `ui.hint({keys:['Space'], text}) / ui.hint(null)`; `ui.title({big, small, color})` (region
or job title card); `ui.toast(text)`; `ui.done({title, car?, paint?, lit})`; `ui.fail({reason}) -> 'retry'|'leave'`;
`ui.screen(name, data) -> Promise<action>` for `'title' 'welcome' 'pause' 'settings' 'map' 'garage' 'credits' 'newgame'`; `ui.minimap(ctx => ...)`; `ui.touch` -> `{mx,my,boost,lights,pulse}`; `ui.device = 'keys'|'pad'|'touch'`
(prompts show the right keycaps). Works with keyboard, mouse, touch and gamepad. All text goes through `t()`.

## Cinema: `createDirector({root, ui, audio, sim, world, base}) -> d`

`d.play(id or script) -> Promise`, `d.update(dt)`, `d.active`, `d.view` (`{cam, bars, fade}` overrides for the renderer), `d.skip()`. Scripts are arrays:
`{bars:1} {cam:{at, zoom, time, ease}} {follow:'player'} {say:[who, text, mood]} {drive:{car, to, speed}} {spawn:{...,as:'name'}} {remove:'name'} {wait:1} {title:{big,small}} {scene:'skyline', time, params} {power:[bx,by]} {flash:1} {shake:1} {fade:{color,amount,time}} {sfx:'name'} {music:{...}} {call:fn}`,
wrapped in `{all:[...]}` to run together. Illustrated scenes live in `src/cinema/scenes/*.js`: `{enter(params), draw(ctx, t, w, h), exit()}` on a 2D canvas of about
640 x 360 art pixels, using layers from `public/art/scenes/`. Portraits: `public/art/portraits/<id>.png`, 4 moods side by side, each 96 x 96, mouth closed on the top row and open on
the bottom row.

## Working together

- Only write inside the paths you were given. Need something elsewhere? Say so in your report.
- Do not run git commands that change anything. The lead commits.
- The folder path has spaces and Czech letters: quote it. Scratch files go in the scratch folder, not the repo.
- Python writes text with `encoding='utf-8'`.
