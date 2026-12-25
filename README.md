# Getaway: Dead Broke

A top-down pixel game that runs in the browser. Dan Marsh spent twenty-two years
welding vault doors. The foundry closed in October, he has not told his wife, and
he remembers which hinge was bad.

**Play it:** https://zednicek-adam.github.io/Getaway/

![Title](docs/screenshots/title.webp)

| | |
| --- | --- |
| ![Supper, and not enough of it](docs/screenshots/supper.webp) | ![Losing the police at the Docks](docs/screenshots/chase.webp) |
| ![Beams in the Foundry bank](docs/screenshots/foundry.webp) | ![Picking a lock](docs/screenshots/lock.webp) |
| ![Roll call in Stonegate Prison](docs/screenshots/prison.webp) | ![The casino floor](docs/screenshots/casino.webp) |
| ![The last train north](docs/screenshots/platform.webp) | ![Moss's garage](docs/screenshots/garage.webp) |
| ![Classic mode](docs/screenshots/classic.webp) | ![The map](docs/screenshots/map.webp) |

On a phone, upright or on its side:

![Four phone screens](docs/screenshots/phone.webp)

## Two ways to play

**Story.** Eleven chapters about what Dan does to keep his family fed, and what it
costs them. Between the driving and the robberies there are short films. People
eat, wait, lie and leave in them, with the words as subtitles below the picture. A
tap goes to the next line, holding Esc leaves the scene.

**Classic.** The first version of Getaway, on these streets. One car, one tank of
petrol, three lives. Pick up money, and every note makes the police angrier. Only
what you bring home counts. There are pumps, armour, dynamite, rockets, nitro, a
diamond courier, upgrades that last for one run, and a table of your five best
runs.

## How it plays

**In the car** you steer like in Pac-Man. The car keeps to the middle of the
street and turns at the next corner you ask for. Shake off the police by turning
corners until they lose sight of you. Up to five stars.

**The city is dark, and your headlights bring the colours back.** You can always
make out the streets and the houses, but what colour they are you find out by
driving past. Street lamps are small. They stand at every junction and at equal
steps along the longer streets.

**Nine districts, drawn by hand.** Old Town has a market square and a canal, the
Docks have basins and a container yard, Frosthill has a frozen lake, Downtown has
the tower at the end of its park. Money and tools lie all over them, in a
different place every time.

**Stop in front of a bank and you go in on foot.** Now you can walk anywhere.
Guards have ears and a yellow cone of sight, and what you see of it is exactly
what they see. Walk round them, knock them out from behind, hide in a locker, or
shoot, which everybody hears. When the alarm goes off you have until the police
arrive.

**Doors and safes have locks, and you pick them.** Hold up to push a pin, press E
when its gap stands on the line. Miss and the pin falls back with a click that
guards can hear. Pins you have set stay set. A keycard opens a door at once.

**Cameras have blue cones** and call the police by themselves. Some banks have a
room where somebody watches the screens. Get in, knock them out and switch the
cameras off, or cut the power at the fuse box for half a minute.

**Half way through, it goes wrong**, and Dan wakes up in Stonegate. There is a
timetable, there are searches, and there are three ways out.

Each district has a bank you can rob again and again. The money buys cars, paint
and upgrades. The game explains one key at a time, when you first need it.

## Controls

| | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Drive, walk | arrows or WASD | left stick or D-pad | left thumb, anywhere |
| Nitro, run | Space | A or right trigger | the big button |
| Do it: stop, open, take, knock out | E | X | the hand button |
| Pick a lock | hold W or up, then E | stick up, then X | push up, then the hand button |
| Nails in the car, mask and gun on foot | Q | B | the button above |
| Map, or the ways out in prison | M or Tab | Y | tap the small map |
| Pause | Esc or P | Menu | pause button |

Classic has a few keys of its own. "How to play" in the menu lists them.

The settings have text size, reduced flashing, screen shake, light quality and
the language (English or Spanish). The browser saves the story at every
checkpoint.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173/Getaway/
npm test         # a few seconds: a robot plays the whole story without a browser
npm run build
```

Three addresses save time while you work on something:

- `/Getaway/?chapter=harbour&step=2` starts a chapter, at a step if you like. The
  ids are in `src/content/story/`.
- `/Getaway/?room=bank_old&gun` starts inside a room. The ids are in
  `src/content/rooms/`.
- `/Getaway/?classic` starts a classic run.

The pages in `dev/` show one part at a time: the city (`night.html`), a room
(`inside.html`), the films (`film.html`) and the sound (`audio.html`). The build
leaves them out.

## How it is built

There is no engine and no framework, only JavaScript modules, WebGL 2 and Vite.
There are no picture files either. Code draws every house, car and person when the
game starts.

```text
src/
├── core/city/     # streets, grid steering, traffic, police. No pictures
├── core/foot/     # rooms, guards, doors, bags, prison. No pictures
├── core/classic/  # the rules of a classic run
├── content/       # chapters, films, rooms, places, cars, upgrades
├── story/         # walks through the chapters one step at a time
├── gfx/           # draws the sprites, builds the town, lights it in WebGL 2
├── film/          # sets, actors and a small software painter for the films
├── ui/            # HUD, subtitles, menus, map, garage, touch controls
├── audio/         # engine, sirens and effects made in the browser; music in layers
├── i18n/          # Spanish
└── app/           # puts it all together, one frame at a time
tools/
├── music/         # Python that writes and renders the soundtrack
└── check_rooms.mjs   # is every room whole, and can a robot get through it?
```

Nothing in `core` touches the page, so the tests can play every room and the whole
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

### Changing the streets and houses

The districts are pictures made of letters too, in `src/core/city/districts.js`.
One letter is a piece of street or a piece of a block. What stands on it, a
terrace, a market or a container yard, is in `src/gfx/model.js`, together with the
walls, roofs and lamps of each district. `npm test` tells you when a street leads
nowhere, a house stands in the road or a junction has no lamp.

### Adding a chapter or a film

A chapter is a list of steps such as `{ drive: 'bakery' }`, `{ film: 'supper' }`
or `{ heist: 'bank_old' }`. All of them are listed at the top of
`src/story/campaign.js`. A film is a short script in
`src/content/story/scenes.js`: who walks where, who says what, where the camera
is.

The soundtrack has [its own page](tools/music/README.md).

## Deployment

A push to `main` runs the tests, builds the game and publishes it to GitHub
Pages (`.github/workflows/deploy.yml`). The site lives under `/Getaway/`, which
is the `base` in `vite.config.js`.
