# The Getaway

A pixel-art arcade getaway game. You drive a car through a procedurally
generated city, grab money off the streets, and bank it at your safehouse
before the police shut you down.

Built with [Phaser 3](https://phaser.io/) and [Vite](https://vite.dev/).

**Play it:** https://zednicek-adam.github.io/Getaway/

| | |
| --- | --- |
| ![Title screen](docs/screenshots/title.png) | ![A five-star chase](docs/screenshots/chase.png) |
| ![The garage](docs/screenshots/garage.png) | ![How to play](docs/screenshots/instructions.png) |
| ![Credits](docs/screenshots/credits.png) | ![Touch controls on a phone](docs/screenshots/touch.png) |
| ![Game over with personal bests](docs/screenshots/gameover.png) | ![The best runs table](docs/screenshots/best-runs.png) |

## The loop

Money you pick up is **carried**, not earned. Carried money is lost when the
police catch you — it only counts once you drive it back to the safehouse (the
gold `$` pad) and deposit it.

Every pickup raises your **heat**, and heat buys the police stars:

| Stars | Response |
| ----- | -------- |
| 0 | Two patrols cruising the city; they leave you alone |
| 1–2 | Two patrols home in on you |
| 3 | Three cars driving straight at you |
| 4 | SWAT van joins; roadblocks start dropping ahead of you |
| 5 | Second SWAT van and a helicopter that slows you from overhead |

Depositing ends the chase immediately. Otherwise the chase runs on a 20-second
countdown that refuses to tick below 25% while a patrol can see you — you have
to actually break line of sight, not just outlast it. Once the chase ends, stars
decay one every five seconds.

Banked money is spent in the garage. It only lasts the run: every run starts
at $0 with a stock car.

### Losing

You have three lives, and you start with no armor. Each armor point soaks one
ram; a ram with no armor left costs a life, and the carried money goes with it.
Armor pickups on the road build it back up (three points by default, more with
the garage upgrade). Every new life starts bare again.

Gas costs $1 a unit at the pumps, paid from carried cash first and then the
bank. Run the tank dry and the car stalls: tap push to roll it along at a crawl
to cash on the road or to a pump. With no money at all, the pump gives nothing.

### Personal bests

The game-over panel sums up the run: money banked, biggest single deposit,
longest chase (unbroken time at one star or more), time at five stars, police
destroyed, diamonds stolen and time survived. Each sits next to your best, and a
record the run beats flashes NEW BEST.

BEST RUNS on the main menu lists your five best whole runs, ranked by money
banked. A run has to bank something to make the list, and on a tie the older
run keeps its place. When a run makes it, the game-over panel says where it
landed, and the main menu shows the best run's takings as the score to beat.

A run that makes the list gets a name, shown in its own column on BEST RUNS so
players sharing a device can tell their runs apart. It starts as RUN 7 for the
seventh run played. The game-over panel has a box to change it, up to 12
characters. On a keyboard the box is ready to type in as soon as the panel
appears, and ENTER saves the name and restarts. On a phone, tap the box to
bring up the keyboard. A gamepad player keeps the default name.

Bests, the list and the count of runs played are the only things saved in
`localStorage`. A run quit from the pause menu ends like a bust: it counts
toward both and keeps its default name, and its money and upgrades are gone.

## Controls

| Key | Gamepad | Touch | Action |
| --- | ------- | ----- | ------ |
| Arrows / WASD | D-pad / left stick | Swipe | Steer (queues up to 2 turns ahead) |
| `F` | A | STOP / GO | Brake — hold position, and refuel when parked on a station pad |
| — | — | PUMP | Stop at the next gas station the car reaches (tap again to cancel) |
| `Q` | LB | PUSH | Push the car (empty tank only; tap fast) |
| `Space` | B / LT | Bomb | Drop a bomb (10s fuse, destroys police) |
| `E` | X / RT | Rocket | Fire a rocket along your facing, up to 8 tiles |
| `R` | RB | Bolt | Fire a stored nitro (4s speed boost) |
| `G` | Y | GARAGE | Open the garage (only while parked on the safehouse pad) |
| `Esc` | Start | Pause (top) | Pause |

Gamepad buttons follow the Xbox layout; on a PlayStation pad A is Cross, B
Circle, X Square and Y Triangle. The pad also drives every menu: D-pad or stick
to move, A to pick, B to back out. Any controller the browser exposes through
the standard Gamepad API works, and the browser only reveals it after a button
press, so press one first if it doesn't respond. On-screen prompts switch to pad
buttons once a controller is connected.

On a phone or tablet the game fills the whole screen, held either way, and
the menus sit on a night sky stretched to the edges. On a phone the map is
zoomed in a little and the HUD and buttons are drawn bigger, so the streets
and text stay readable on the small screen; a tablet is big enough as it is.
Rotating mid-run keeps the run going. Swipe
anywhere to steer. Buttons in the bottom corners
cover the rest: rocket, bomb and nitro on the right, brake, PUMP and push on the
left, and GARAGE above push while you're parked on the safehouse pad. Pause sits
at the top, left of the wanted stars, and the garage closes with the X in its
corner; everything in the menus can be tapped. The swipe and the buttons work at the same time, one thumb each. Phones
show the buttons from the start; a laptop with a touch screen shows them after
its first touch.

An INSTRUCTIONS page shows the keyboard and gamepad controls in-game, reachable from both the main menu and the pause menu; opening it from
pause leaves the run paused and returns you there. The pause menu can also drop
you back to the main menu. CREDITS on the title screen lists who made the game,
and links to this repository (opened in a new tab).

The car drives itself forward; you only choose turns. Because turns are buffered,
you can line up a sequence through an intersection before you reach it. Pressing
back (the way you came) U-turns at once when nothing is queued; with turns queued,
double-tap back to drop them and U-turn.

## Language

The game is in English and Spanish. The LANG / IDIOMA button on the title screen
switches between them. The choice is saved in `localStorage`; on a first visit
the game picks Spanish if the browser's language is Spanish. All on-screen text
lives in `src/i18n.js`. Spanish drops the accent on capital vowels (Á, É, Í, Ó,
Ú), because the pixel font's accented capitals look like lower case. Ñ, ¡ and ¿
are kept.

## Sound

The title screens play a chiptune heist theme. A run plays a 174 BPM
drum-and-bass loop that goes from cruising to a full chase and back. Both
were written in [Strudel](https://strudel.cc) and baked into seamless loops
in `public/audio/`; `tools/music/` holds the sources and the steps to
re-export them. The music turns down under the pause menu and the garage.

Sound effects are synthesised in the browser from `src/audio/sfxRecipes.js`
in the same NES-style square, triangle and noise voices: coins, the bank
register, a siren blip for each new star, rams, crashes, explosions, rockets,
nitro, the pump counter and the game-over jingle.

Every police unit with its light bar on runs its own siren, and each kind of
unit has its own sound: patrol cars wail, SWAT vans have a fast, low yelp,
and the helicopter a chopping rotor. Each
one gets louder as it closes in and pans to the side it's on, so you can
hear a chase coming before it's on screen. Patrols cruising at 0 stars are
silent, just as their lights are dark. Roadblocks clank down, and a SWAT van
that survives a hit rings like armour. All of it goes quiet under the pause
menu and the garage.

The game starts on SFX ONLY: sound effects, no music. The SOUND button on
the title screen and in the pause menu cycles ON -> SFX ONLY -> OFF, and the
choice is saved in `localStorage`. Browsers keep a page silent until its
first click, tap or key press, so with music on the theme starts then.

## Pickups

Money is the bulk of what spawns; the rest is weighted rarer.

| Sprite | Pickup | Effect |
| ------ | ------ | ------ |
| spinning gold `$` coin | Money | +$100 carried, +1 heat |
| green `+` token | Armor | +1 armor point, up to the cap |
| blue lightning token | Nitro | Stored, up to 3; fire one for ~1.5× speed for 4 seconds |
| orange missile token | Rocket | +1 rocket |
| black bomb, lit fuse | Bomb | +1 bomb |
| red heart | Extra life | +1 life, capped at 5 |
| purple ticket token | Rail pass | Ride the train tracks once (only spawns after the garage unlock) |

There is also a **diamond truck** (a silver armoured courier with a cyan gem on
the roof) roaming the map. Ram it to steal a $1,000 diamond — but it costs you
two stars instantly.

## The railway

A railway loops around the city, about nine tiles in from the map edges, and one
train drives it nonstop at twice the base speed of your car. The corners are cut
at 45 degrees, so the loop is an octagon. Downtown and the safehouse sit inside
it and the outskirts outside it.

Roads only cross the track at **level crossings**. Three seconds before the train
reaches a crossing, the lamps flash and the barriers drop. They stay down until
the last wagon has cleared. Anything the moving train runs into is wrecked:

| Hit | Result |
| --- | ------ |
| You | A life and your carried money, whatever your armor |
| Police / SWAT | Destroyed, replaced after the usual respawn delay |
| Diamond truck | Destroyed; the diamond is left on the road for you to grab |

Police never drive through lowered barriers, and while they're held on the other
side of the loop they can't see you. Cross just before the train and the chase
timer keeps running down while the cops wait or look for another way round.

**Rail pass.** A one-time garage unlock ($3,000) adds rail passes to the pickups.
With one in hand, turn off a crossing onto the track: the pass is spent, the car
follows the rails on its own, and no police car can follow you. Turn onto the
road at any crossing to get off. Getting back on takes another pass. The train
is on the same loop, so watch the loop map in the top-right corner. Police wait
for you beside the crossings ahead.

**Bullion heist.** The train stops at the station (the purple pad beside the
track) every lap. Every third lap the vault on its gold car is open for eight
seconds. Park on the platform pad and each second pays $250 carried and adds 1
heat. Staying the whole eight seconds is $2,000 and three stars.

## The garage

Park on the safehouse pad and press `G`. Five upgrade tracks, three levels each,
costing $500 / $1,500 / $4,000 out of banked money:

| Track | Level 0 → 3 |
| ----- | ----------- |
| Engine | 300ms → 225ms per tile |
| Fuel tank | 100 → 200 |
| Armor | 3 → 6 points |
| Bomb bay | 3 → 6 bombs |
| Rockets | 2 → 5 rockets |

Upgrades apply mid-run and last until the run ends. The next run starts with a
stock car, so the bank is there to spend before you get busted.
The $3,000 rail pass licence unlocks ticket drops across runs.

## Running it locally

Requires Node 20+.

```bash
npm install
npm run dev      # dev server
npm run build    # production build into dist/
npm run preview  # serve the built output
npm test         # vitest unit tests
```

Note that `vite.config.js` sets `base: '/Getaway/'` for GitHub Pages, so the dev
server and preview serve the game at `/Getaway/` rather than `/`. Vite prints the
full URL on startup.

## How the map is built

The railway loop is laid out first, with a few crossing points picked on each
straight side. `NetworkGenerator` treats the rest of the track as a wall and
seeds every crossing as a short road stub straight through it. Then it grows a
road network outward from the player's spawn using a growing-tree walk, rather
than stamping a grid. It guarantees full connectivity,
balanced growth across all four quadrants, intersections at least 3 tiles apart,
and no dead ends except the spawn tile — so every road you can turn onto actually
goes somewhere. Crossings the network never connected on both sides are pruned
back to track. `MapManager` then places the safehouse, the station (beside a
straight stretch of track, clear of crossings) and three fuel stations on
reachable, well-spaced pads and auto-tiles the roads.

Generation retries (up to 50 attempts) if a layout fails its reachability check
or keeps fewer than five crossings.

The logic grid only knows *road* and *not road*. `cityLayout.js` decides what
that looks like. Road cells pick one of 47 autotiles from their neighbours, and
the streets carry their own sidewalks (lamps and hydrants included), so the
buildings behind them pack wall to wall. Each block of non-road cells becomes a
district: downtown towers in the middle, shops around them, then houses in
fenced gardens, with an industrial quarter of warehouses and container yards on
one side of town. A few whole blocks, spread across town, are parks. Buildings
need a street, so on the outskirts the town only reaches a lot or two back from
the road and the rest is woods and farmland. Blocks are carved into 1×1 / 2×1 /
1×2 / 2×2 lots and dressed from that district's pieces: houses turn to face
their street, and plots with no street of their own become back gardens. It is
purely cosmetic and never feeds back into gameplay.

## Art

All pixel art is generated by code, so it can be tweaked and reproduced:

```bash
pip install pillow numpy
python tools/generate_art.py
```

This rewrites every PNG in `public/art/`, `public/favicon.png`, and the tile/frame
manifest in `src/generated/art.json`. The output is deterministic. Re-running it
without changes produces byte-identical files, so only real art changes show up
in a diff.

Everything is drawn at 1 art pixel = 1 image pixel from one shared palette, then
scaled with nearest-neighbour: 2× for the world (a 32px art tile is the game's
64px tile) and 4× for the title-screen backdrop. The game runs with Phaser's
`pixelArt` mode on, so nothing is ever smoothed.

| Module | Draws |
| ------ | ----- |
| `pixelkit.py` | canvas helpers: shapes, outlines, bevels, dithering, RotSprite rotation |
| `art_city.py` | the city tileset: streets with sidewalks, and lot pieces for each district |
| `art_sprites.py` | vehicles, helicopter, pickups, props, effects, HUD icons, UI panels |
| `art_menu.py` | title-screen parallax skyline, side-view chase cars, the logo |
| `art_rail.py` | track tiles drawn from the loop's geometry, crossings, the train, the station |

## Layout

```
src/
  config.js         all gameplay tunables in one object
  constants.js      tile size, map dimensions, tile/direction enums
  art.js            asset keys, frame indices and shared animations
  cityLayout.js     cosmetic city dressing: road autotiles, districts, lots
  fx.js             one-shot effects (explosions, smoke, sparks, popups)
  gamepad.js        Gamepad API polling, edge detection and per-scene bindings
  i18n.js           every on-screen string in English and Spanish, language switch
  GameState.js      pure run state — money, lives, fuel, stars, armor
  garage.js         upgrade pricing and derived-stat math
  bests.js          run summary, personal-best records, the top runs and run names
  storage.js        versioned localStorage save with sanitising loader
  pathfinding.js    BFS used by police AI
  railway.js        the loop's geometry and the train's schedule and occupancy
  turnQueue.js      the buffered-turn queue
  generators/       NetworkGenerator — procedural road layout
  managers/         Input, Map, Police, Rail, UI
  objects/          Car, PoliceCar, SwatVan, Helicopter, DiamondCar,
                    Collectible, Bomb, Rocket, Roadblock, Train, LevelCrossing
  scenes/           Boot, Menu, Game, Pause, Garage, Instructions, Credits,
                    BestRuns
  ui/               shared look: pixel text, 9-slice panels, button menus,
                    touch controls, the run-name text box
  generated/        art.json manifest written by tools/generate_art.py
test/               vitest suites for the Phaser-free modules
tools/              the pixel-art generator (Python)
```

The design splits Phaser-dependent rendering from plain-JS game logic. Anything
holding rules — `GameState`, `garage`, `bests`, `storage`, `i18n`, `pathfinding`, `turnQueue`, `railway`, gamepad polling, the
collectible weight table, map reachability, city layout — imports no Phaser and
is unit tested directly.

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which runs the test
suite, builds, and publishes `dist/` to GitHub Pages. A failing test blocks the
deploy.
