# The Getaway: Last Train Out

![The Getaway: Last Train Out](public/cover.jpg)

An arcade getaway game for the browser. Commissioner Vane runs the police and
owns the only railway out. Rob your way down his line, put your old crew back
together, and leave on his train.

**Play it:** https://zednicek-adam.github.io/Getaway/

![A few seconds from each stop](docs/play.webp)

Your car never stops driving. You choose the turns, grab the money and get it
home before the police get you.

| | |
| --- | --- |
| ![The departures board](docs/screenshots/title.jpg) | ![Magpie City, five stars](docs/screenshots/city.jpg) |
| ![Saltwater Docks](docs/screenshots/docks.jpg) | ![Dustbowl Flats](docs/screenshots/desert.jpg) |
| ![Coldwater Pass](docs/screenshots/snow.jpg) | ![Chasing Vane's train](docs/screenshots/boss.jpg) |
| ![Hot Bag, split screen](docs/screenshots/hotbag.jpg) | ![The garage](docs/screenshots/garage.jpg) |
| ![The end of a run](docs/screenshots/ticket.jpg) | ![Ticket stamps](docs/screenshots/stamps.jpg) |

## Ways to play

| On the board | What it is |
| --- | --- |
| **Story** | Five chapters, one per stop. Each has its own job and brings back a member of the crew, who helps from then on. Money and upgrades carry over. Alone or two on one screen. Lose, and you pick the chapter up at the job that went wrong. |
| **Free run** | Start from $0, bank the fare, catch the train, go further. Every stop pays better and costs more. The crew ring with odd jobs on the way, such as getting a police car hit by the train, and pay straight into the bank. Runs go in the records. |
| **Today's train** | A free run that is the same for everyone that day: same start, same maps, same car. The ticket at the end has a button to copy your result. |
| **Two players** | Split screen: the story or a free run together, Cops and Robbers, or Hot Bag (hold the bag to earn, everybody else wants it). |
| **Online** | The same two-player modes with somebody elsewhere. |

### Playing online

There is no server and no account. One player makes an invite code and sends it
to the other however they like. The other pastes it, gets a reply code and
sends that back. The two browsers then talk directly over WebRTC. The host's
game runs the world and the guest sees it.

The codes contain your network address, because that is how the browsers find
each other, so send them only to people you know. The game asks a public STUN
server (`stun.l.google.com`) for that address. Some strict networks don't allow
direct connections, and there is no relay to fall back on.

## How it works

- **Carried money isn't yours yet.** Coins sit in the car until you reach the
  safehouse (the gold `$`). Get busted and they're gone.
- **Combos.** Pickups, takedowns and close calls chain. A chain multiplies what
  you earn, up to X4.
- **Stars.** Stealing brings heat, and heat brings patrols, SWAT vans,
  roadblocks and a helicopter. Stay out of sight until the chase bar empties,
  or bank to end it at once.
- **Nitro** wrecks police, smashes roadblocks and jumps open drawbridges. Close
  calls charge it.
- **Fuel.** Drive through a pump for a splash, or stop on it to fill up.
- **The safehouse garage** sells five upgrades with three levels each.

### The train

It keeps to a timetable and stops for nobody except at the station.

- Beat it over a crossing for a bonus, or lure the police in front of it.
- With a rail pass, turn onto the track at a crossing. Nobody can follow you
  there, and the car is faster on rails.
- Come up behind the guard's van and shunt it. Gold falls off.
- It's also the way out: with the fare banked, be on the platform when it stops.
- The last one is Vane's. It fights back.

### The five stops

| Stop | What's different |
| --- | --- |
| Magpie City | Neon, rain, traffic, and a prison van to break open |
| Saltwater Docks | Drawbridges that open for ships. Nitro jumps them |
| Dustbowl Flats | Dust devils throw the car. Storms hide it |
| Coldwater Pass | No turning on ice, for you or the police |
| Vane Terminus | Searchlights sweep the streets, and the fastest police on the line |

Eight cars each do something the others can't, and there are twelve paints.
Finishing stops, earning stamps and finding secrets opens them. There is
something hidden at every stop. Your horn is a good way to ask.

The people, gulls, chickens and penguins on the pavement always get out of the
way. You can't hit them, but you can honk at them.

## Controls

| | Keyboard | Player 2, same keyboard | Gamepad | Touch |
| --- | --- | --- | --- | --- |
| Steer | `WASD` or arrows | arrows | stick or D-pad | swipe |
| Brake / go | `F` | `.` | A | square |
| Bomb | `Space` | `Enter` | B | bomb |
| Rocket | `E` | `/` | X | rocket |
| Nitro | `R` or `Shift` | right `Shift` | RB | bolt |
| Horn | `H` | `-` | LT | `!` |
| Push (empty tank) | `Q` | `,` | LB | PUSH |
| Garage (at the safehouse) | `G` | `Backspace` | Y | spanner |
| Pause | `Esc` or `P` | | Start | pause |

Turns are queued, up to two ahead, so you can line up a corner before you reach
it. Pressing back turns the car round. With two gamepads connected, each player
gets one.

The game is in English and Spanish. Settings has the language, sound (all,
effects only, off), pixel size, screen shake and flashes.

## Running it

Needs Node 20 or newer.

```bash
npm install
npm run dev      # dev server, at /Getaway/
npm test         # unit tests, including bots that play every region
npm run build    # production build into dist/
npm run preview  # serve the build
```

Pushing to `main` runs the tests, builds and publishes to GitHub Pages
(`.github/workflows/deploy.yml`).

## How it's put together

```
src/
  core/      the game itself: no DOM, no drawing, runs in Node
    world.js     one map being played: step(dt, inputs) and a list of events
    mapgen.js    streets, railway and places from a seed
    regions.js   the five stops: street plan, rules and look
    config.js    every number worth tuning
    police.js train.js mission.js bot.js story.js cars.js ...
  render/    three.js at a low resolution: ground, props, vehicles, effects, post
  app/       sessions, input, and turning events into sound and messages
  ui/        the departures board, tickets, HUD: plain DOM and CSS
  audio/     every sound effect is synthesised; the two music tracks are files
  net/       WebRTC link, invite codes, snapshots
  strings/   English and Spanish
test/        vitest
tools/       icon generators (Python + Pillow) and the music sources
```

`core/` knows nothing about the rest. The same `World` runs under the menus with
a bot driving, in the tests without a browser, and on the host of an online
game. A seed gives the same map on every machine, so an online guest only needs
the seed and then 20 small snapshots a second.

There are no model or texture files. Buildings, cars and landscape are built
from boxes and other simple shapes in code, then drawn at low resolution with
outlines and a limited palette. The game watches its frame rate and lowers the
detail on slower machines.

The music was written in [Strudel](https://strudel.cc); see
[tools/music](tools/music/README.md). It is off until you turn it on in
Settings.

Saves live in `localStorage`: records, stamps, what you've unlocked and the
story's last stop. Free runs always start from $0.
