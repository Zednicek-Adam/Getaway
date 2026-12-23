# Getaway: Blackout

A 2D pixel driving game that runs in the browser. Victor Voss has switched the
city off and locked your sister June at the top of his tower. Bring the light
back, block by block, and get her out.

**Play it:** https://zednicek-adam.github.io/Getaway/

![A block of the Neon Strip coming back on](docs/screenshots/lights-on.webp)

| | |
| --- | --- |
| ![Title](docs/screenshots/title.webp) | ![Old Town with its lights back on](docs/screenshots/old-town.webp) |
| ![Sneaking past patrols at the Docks](docs/screenshots/docks.webp) | ![A race on the Neon Strip](docs/screenshots/neon.webp) |
| ![An ambulance to protect in Frosthill](docs/screenshots/frosthill.webp) | ![The map: one window for every block](docs/screenshots/map.webp) |

## How it plays

The city is a 9 × 9 grid of blocks in nine regions. Every block has one job. Do
it and the block's lamps, windows and signs come back on, and the blocks next
to it open. Forty-six blocks tell the story. The other 35 are side jobs, and
many of them pay in cars and paint.

There is always one gold line on the road, and it leads to the next thing to do.

The game teaches one thing at a time, while you drive:

| Region | What is new there |
| --- | --- |
| Old Town | driving, boost, shaking off the police |
| The Docks | lights off to hide |
| Frosthill | sliding on ice, towing |
| The Foundry | the pulse, which stops every engine near you |
| Neon Strip | racing |
| Sunset Beach | jumps |
| Dustbowl | convoys and ramming |
| The Gardens | sneaking through mazes |
| Downtown | everything at once |

There is no money, no fuel and no lives. If a job goes wrong you start again
from its last checkpoint.

## Controls

| | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Drive | WASD or arrows | left stick | left thumb, anywhere |
| Boost | Space | A or right trigger | the big button |
| Lights | E | X | lamp button |
| Pulse | Q or F | B | ring button |
| Map | M or Tab | Y | tap the small map |
| Pause | Esc or P | Menu | pause button |

The car goes where you point. If you would rather steer it like a car, choose
*Classic* steering in the settings, where you will also find text size, reduced
flashing, screen shake, light quality and the language (English or Spanish).
Progress is saved in the browser.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173/Getaway/
npm test         # about two minutes: a bot drives every job
npm run build
```

`http://localhost:5173/Getaway/?job=neon3` starts one job at its ring. The ids
are in `src/content/jobs/`. The pages in `dev/` show the renderer, the
interface, the films and the sound on their own (`/Getaway/dev/render.html` and
so on); they are not part of the build.

## How it is built

There is no engine and no framework, only JavaScript modules, WebGL 2 and
Vite.

```text
src/
├── core/       # the game without a picture: city, cars, police, job engine, a bot that can play it
├── content/    # the 81 jobs, the films, regions, characters, cars, paints
├── render/     # WebGL 2: every sprite has normals, heights and glow, so lamps and headlights light it
├── cinema/     # plays the films, in the city or in painted scenes
├── ui/         # HUD, dialogue, menus, map, garage, touch controls
├── audio/      # engine, sirens, effects and ambience made in the browser; music in layers
├── i18n/       # Spanish
└── app/        # puts it all together, one frame at a time
tools/
├── art/        # Python that draws every sprite, portrait and scene into public/art
├── music/      # Python that writes and renders the soundtrack into public/audio/music
└── strings.mjs # lists lines that have no Spanish yet
```

`core` never touches the page, so the tests run whole jobs, and the whole
story, without a browser.

- [docs/DESIGN.md](docs/DESIGN.md): what the game is, and what was left out on purpose
- [docs/JOBS.md](docs/JOBS.md): how to write a job
- [docs/ART.md](docs/ART.md): palette, sizes and rules for the art
- [docs/CONTRACTS.md](docs/CONTRACTS.md): what the parts expect from each other
- [tools/music/README.md](tools/music/README.md): the soundtrack

### Drawing the art again

```bash
pip install numpy pillow
python tools/art/buildings.py    # also ground, props, vehicles, people, portraits, scenes, ui
```

## Deployment

A push to `main` runs the tests, builds the game and publishes it to GitHub
Pages (`.github/workflows/deploy.yml`). The site lives under `/Getaway/`, which
is the `base` in `vite.config.js`.
