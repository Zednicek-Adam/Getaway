# Getaway: Dead Broke

A top-down pixel game that runs in the browser. Ray drives the number nine bus
and cannot pay the rent. So he robs the bank that sent the letter.

**Play it:** https://zednicek-adam.github.io/Getaway/

![In the camera room of the first bank, behind the operator's back](docs/screenshots/bank.webp)

| | |
| --- | --- |
| ![Title](docs/screenshots/title.webp) | ![Old Town](docs/screenshots/old-town.webp) |
| ![Picking the lock of the safe room](docs/screenshots/lock.webp) | ![The alarm is on](docs/screenshots/alarm.webp) |
| ![After Vince past the City Bank](docs/screenshots/chase.webp) | ![Beating the clock round the Neon Strip](docs/screenshots/neon.webp) |
| ![Roll call in Stonegate Prison](docs/screenshots/prison.webp) | ![Voss Tower](docs/screenshots/tower.webp) |
| ![The map](docs/screenshots/map.webp) | |

The whole city by day, which you never see in the game:

![All nine districts from above](docs/screenshots/city.webp)

## How it plays

**In the car** you steer like in Pac-Man. The car keeps to the middle of the
street and turns at the next corner you ask for. Stop money trucks, and shake off
the police by turning corners until they lose sight of you. Up to five stars.

**Money, bombs and repairs lie all over the city**, one here and one there, in a
different place every time. Take one and another turns up later in some other
street, out of your sight.

**Each district has its own plan.** Old Town has a market square and a canal, the
Docks have basins and a container yard, Frosthill has a frozen lake with chalets
round it, and Downtown has the tower at the end of its park. Houses stand wall to
wall along the streets, with back yards behind them, and you will not see the same
front twice in one street.

**The city is dark, and your headlights bring the colours back.** You can always
make out the streets and the houses, but what colour they are you find out by
driving past. Street lamps are small and far apart.

**Stop in front of a bank and you go in on foot.** Now you can walk anywhere.
Guards have ears and a yellow cone of sight, and what you see of it is exactly
what they see. Walk round them, knock them out from behind, hide in a locker, or
shoot, which everybody hears. When the alarm goes off you have until the police
arrive.

**Doors and safes have locks, and you pick them.** Hold up to push a pin, press E
when its gap stands on the line. Three pins for a door, four for a safe, one more
in the rich banks. Miss and the pin falls back with a click that guards can hear.
Pins you have set stay set, so you can leave and come back. A keycard opens a door
at once, and better lock picks give you more room.

**Cameras have blue cones** and call the police by themselves. Some banks
have a camera room where somebody watches the screens. Get in, knock them out and
switch the cameras off, or cut the power at the fuse box for half a minute.

**Half way through, it goes wrong**, and Ray wakes up in Stonegate. There is a
timetable, there are searches, and there are three ways out. You need to find
and swap for the things each of them takes.

The story has 13 chapters. Each of the nine districts has a bank you can rob
again and again, and the money buys cars, paint and upgrades for the car and for
Ray. The districts open as the story goes on.

The game explains one key at a time, when you first need it.

## Controls

| | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Drive, walk | arrows or WASD | left stick or D-pad | left thumb, anywhere |
| Nitro, run | Space | A or right trigger | the big button |
| Do it: stop, open, take, knock out | E | X | the hand button |
| Pick a lock | hold W or up, then E | stick up, then X | push up, then the hand button |
| Bomb in the car, gun on foot | Q or F | B | the bomb or gun button |
| Map, or the ways out in prison | M or Tab | Y | tap the small map |
| Pause | Esc or P | Menu | pause button |

The settings have text size, reduced flashing, screen shake, light quality and
the language (English or Spanish). The browser saves your progress at every
checkpoint.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173/Getaway/
npm test         # a few seconds: a robot plays the whole story without a browser
npm run build
```

Two addresses save time while you work on something:

- `/Getaway/?chapter=docks&step=2` starts a chapter, at a step if you like. The
  ids are in `src/content/story/`.
- `/Getaway/?room=bank_old&gun=1` starts inside a room. The ids are in
  `src/content/rooms/`.

The pages in `dev/` show the renderer, the interface, the films and the sound on
their own (`/Getaway/dev/render.html` and so on). The build leaves them out.

## How it is built

There is no engine and no framework, only JavaScript modules, WebGL 2 and Vite.

```text
src/
├── core/city/   # streets, grid steering, traffic, police. No pictures
├── core/foot/   # rooms, guards, doors, bags, prison. No pictures
├── content/     # chapters, films, rooms, places, cars, upgrades
├── story/       # walks through the chapters one step at a time
├── render/      # WebGL 2: flat colour, hard steps of light, black outlines, and every pixel snapped to the palette
├── cinema/      # plays the films
├── ui/          # HUD, dialogue, menus, map, garage, touch controls
├── audio/       # engine, sirens and effects made in the browser; music in layers
├── i18n/        # Spanish
└── app/         # puts it all together, one frame at a time
tools/
├── art/         # Python that draws every sprite, portrait and scene into public/art
├── music/       # Python that writes and renders the soundtrack
└── check_rooms.mjs   # is every room whole, and can a robot get through it?
```

Neither half of `core` touches the page, so the tests can play every room and the whole
story without a browser.

### Adding a room

A room is two pictures made of letters, one for walls and floors and one for
what stands on them. Copy `src/content/rooms/bank_old.js`, draw your own, add it
to `rooms/index.js` and run:

```bash
node tools/check_rooms.mjs bank_old
```

It tells you which row is too short, what stands in a wall and what nobody can
reach. Then it sends in a robot ten times. The letters are listed at the top of
`src/core/foot/map.js`.

### Changing the streets

The districts are pictures made of letters too, in `src/core/city/districts.js`.
One letter is a square of four by four tiles, a piece of street or a piece of a
block. What stands on it (a terrace, a market, a container yard) is in `zones.js`
next to it, and `build.js` sets out the lamps, benches and parked cars. `npm test`
tells you when a street leads nowhere, a house stands in the road, two equal fronts
stand close together or a junction has no lamp.

### Adding a house

The ordinary houses are one line each in `tools/art/rows_a.py` and `rows_b.py`: how
wide, how many floors, which wall, which roof, what is on the ground floor. Add a
line, run `python tools/art/buildings.py`, and the house turns up in its district.

### Adding a chapter

A chapter is a list of steps such as `{ drive: 'bakery' }`, `{ say: [...] }` or
`{ heist: 'bank_old' }`. All of them are listed at the top of
`src/story/campaign.js`.

### Drawing the art again

```bash
pip install numpy pillow
python tools/art/inside.py    # also ground, buildings, props, vehicles, people, portraits, scenes, ui
```

The soundtrack has [its own page](tools/music/README.md).

## Deployment

A push to `main` runs the tests, builds the game and publishes it to GitHub
Pages (`.github/workflows/deploy.yml`). The site lives under `/Getaway/`, which
is the `base` in `vite.config.js`.
