# Getaway: Blackout

A 2D pixel driving game about one idea: **the city is dark, you bring back the light.**

The previous version was cluttered and confusing. Every decision here is judged by one question:
*does a player who has never read anything know what to do next and why?* If a feature needs
explaining on a screen, it gets cut or taught on the road.

## Story in three sentences

Victor Voss owns the power company and has switched the city off, so that people must buy light from him.
Your sister June, the engineer who built the grid, tried to stop him and he locked her at the top of Voss Tower.
You are the best getaway driver in town: switch the lights back on, block by block, and get her out.

Eight outer regions each have a substation. Each substation holds one of the eight locks on June's door shut.
Every time a substation comes back June gets enough power for one short radio call. Eight calls, eight locks,
then the tower.

### Cast

| id | who | role |
|---|---|---|
| (you) | the Driver | never speaks, never seen; the car is the character |
| moss | Moss, 60s, she | mechanic, gruff, warm, dry jokes. Your voice on the phone, runs the garage. Teaches everything |
| june | June, 30, she | your sister, engineer, quick and funny even when scared |
| voss | Victor Voss, 50s, he | owns the light. Polite, white suit, never raises his voice |
| rook | Captain Rook, 50s, he | police chief, the best driver on the force, hunts you. Slowly sees who he works for, and turns |
| pearl | Pearl, 50s, she | tugboat captain and smuggler, the Docks |
| otto | Otto, 60s, he | snowplough driver with a huge beard, Frosthill |
| ida | Ida, 40s, she | welder, leads the locked-out steelworkers, the Foundry |
| vivi | Vivi, 20s, she | street racer, pink hair, talks fast, Neon Strip |
| sol | Sol, 30s, he | surfer who drives a cab, never in a hurry, Sunset Beach |
| hank | Hank, 50s, he | trucker, speaks in short sentences, Dustbowl |
| fern | Dr. Fern, 40s, he | shy botanist whose plants glow, the Gardens |

Minor voices: nino (baker, Old Town), dispatch (police radio), voice (Voss Power's cheerful recorded announcements).

### Beats

1. **Old Town.** The night it happens. June calls: "He's turning it all off. Find Moss." The line dies, the city goes
   dark in front of you, one window keeps blinking at the top of the tower. Moss teaches you the job. First substation,
   Rook's first chase. June: "Eight locks on this door. You just opened one."
2. **The Docks.** Ships unload crates of Voss batteries. He makes the dark and sells the light. Pearl teaches you to
   drive with your lights off.
3. **Frosthill.** No power means no heat. You and Otto keep people warm. Rook has you cornered and lets an ambulance
   through instead of taking you.
4. **The Foundry.** Ida's crew build the Pulse from June's old drawings. All the city's stolen power is going to one
   place, the tower.
5. **Neon Strip.** Win Vivi's races, get into the casino, steal Voss's plan: at dawn he will burn out the public grid
   for good. He calls it the Long Night.
6. **Sunset Beach.** People are leaving. Get them out with Sol, jump the broken pier, stop the ship that is cutting the
   sea cable.
7. **Dustbowl.** June hid a spare transformer in the desert. Haul it home with Hank while Voss's trucks try to take it.
8. **The Gardens.** Voss's private park, the only place still lit. Sneak in, find proof of the Long Night. You leave it
   on Rook's windscreen. Eighth lock.
9. **Downtown.** Everyone you helped shows up. Rook opens the road. You get June, Voss pulls the switch, the darkness
   comes in a wave behind you and you outrun it, June in the passenger seat, switching the last block on by hand.
   The whole city is lit. Sunrise. The two of you drive out of town with nowhere to be.

Tone: warm, dry, short. Nobody explains lore. Max two sentences per line of dialogue, max ~90 characters per line,
max 4 lines before the player is driving again. Lines during driving are even shorter.

## The city

One map, 9 x 9 blocks, in nine regions of 3 x 3 (`src/content/regions.js`). The map screen is a grid of 81 windows
that light up like a tower block at dusk. A block is in one of three states:

- **Sealed**: police barriers on every road in. Its window on the map is black with a lock.
- **Open**: you can drive in. Dark: few people, police patrols, your headlights are the light.
- **Lit**: its job is done. Lamps, windows and neon come on in a wave from where you stand, people come out, traffic
  returns, patrols leave, the music gains its melody. This moment is the reward of the whole game and must feel great.

**Every block has exactly one job.** 46 carry the story, 35 are side jobs. Finish the job, the block lights up and its
neighbours in the same region open. Finish a region's substation and the next region opens.

So the player always has the same simple goal (light the next block) while what they do to get there keeps changing.

## What the player can do

Two keys at the start. Everything else arrives with the region that needs it, shown as one key prompt at the moment
it is useful, and never earlier.

| Key | Gamepad | Does | Arrives |
|---|---|---|---|
| WASD / arrows | left stick | drive in that direction | start |
| SPACE | A / RT | boost | start |
| E | X | headlights off / on: hide | the Docks |
| Q | B | pulse: knocks out nearby cars | the Foundry |
| M or Tab | Y | map | after the first block is lit |
| Esc | Start | pause | always |

- **Drive.** You push where you want to go and the car goes there. It turns, slides and catches itself. Push the opposite
  way and it brakes, then flicks round. Let go and it rolls to a stop. No reverse key, no handbrake key.
- **Boost.** A bar. Refills by itself, faster when you slide or skim past traffic.
- **Hide.** In the dark, with your lights off, police only see you when you are inside their headlights. That is the whole
  stealth system and you can see it on screen.
- **Pulse.** A ring of electricity. Cars near you go dead for a few seconds, Voss's machines break. Recharges in 12 s.

The car has health that comes back by itself after a few seconds without a crash. If it runs out, or the police pin you for
two seconds, the job restarts from its last checkpoint. No lives, no money, no fuel, no upgrades, no weapons, no stars.

**Rewards** are cars and paint. Each region's story gives one car with a personality; side jobs give the rest. You pick
one at any garage.

## Police

They exist to make you drive well. Calm: patrols cruise dark blocks. If one sees you while you are on a job, or you hit a
police car, the chase is on. **Lose them** by getting out of sight: a bar shows how long until they give up. Heat (1 to 3,
set by the mission, never shown as a number) decides how many come. Rook is a named rival with his own car.

## On screen

Top left: one line that says what to do now. Under it a smaller line if needed (distance, time, count).
Bottom left: boost bar, and health only when damaged. Bottom right: round minimap.
Bottom centre: who is talking, with a portrait. Everything else is hidden until it matters.
A gold trail of light on the road leads to the next goal. **Gold always means: go here.**
A side job's ring is blue-white. Nothing else on the ground is gold.

## Cinema

Black bars slide in, the camera moves, engines rumble. Each region opens with a named title shot (camera sweeps its
landmark), and closes with its substation switching on seen from above. June's calls play over an illustrated scene.
Never longer than 25 s without driving, always skippable by holding SPACE.

## Regions and what each adds

| # | Region | Look | Light | Adds | Car you win |
|---|---|---|---|---|---|
| 1 | Old Town | brick, cobbles, steep roofs, laundry lines, drizzle | amber lanterns | drive, boost, lose the police | the Wren (start) |
| 2 | The Docks | containers, cranes, canals, fog | teal sodium and ship lamps | lights off | the Barge (pickup) |
| 3 | Frosthill | chalets, pines, frozen lake, snow, aurora | ice blue, warm windows | ice, towing | the Husky (rally car) |
| 4 | The Foundry | mills, chimneys, rail yards, molten steel | red and orange | pulse, ramming | the Anvil (muscle car) |
| 5 | Neon Strip | casinos, hotels, signs, rain on black asphalt | pink and cyan | racing | the Flamingo (supercar) |
| 6 | Sunset Beach | pastel art deco, palms, boardwalk, piers | coral dusk | jumps | the Sundae (convertible) |
| 7 | Dustbowl | motels, wrecks, red rock, one long highway | gold and dust | heavy trucks, convoys | the Coyote (dune buggy) |
| 8 | The Gardens | hedges, greenhouses, villas, glowing plants | leaf green | sneaking | the Orchid (silent electric) |
| 9 | Downtown | glass towers, plazas, ramps, lightning | cold white | all of it | the Blackout |

## Jobs

Story (S) and side (·). Block coordinates are (bx, by). No two neighbours in this list use the same main activity.

**Old Town** (Moss)
- S1 (1,8) *Lights out*: June's call, the city goes dark. Learn to drive, then boost, on the way to Moss's garage. She hands you
  a fuse; drive into the breaker ring; the first block lights up.
- S2 (1,7) *Hot bread*: carry Nino's oven part across town without smashing it; a patrol spots you; lose the police.
- S3 (2,7) *Special delivery*: a Voss truck is carrying off the block's fuses. Ram it until they fall off, pick them up.
- S4 (2,6) *Lamplighter*: carry a spark from lamp to lamp before it dies. Each lamp you reach stays on.
- S5 (1,6) *Lock one*: three Voss boxes guard the substation; smash them while Captain Rook hunts you; then lose Rook.
- · (0,8) *Paper round* throw papers at doors at speed · (0,7) *Wedding car* on time, not a scratch · (0,6) *Cinema
  paradiso* collect the scattered film reels in order of the film · (2,8) *Clockwork* time trial from bell tower to bell tower

**The Docks** (Pearl)
- S1 (1,5) *Low tide*: meet Pearl. Lights off, drift past three patrols without being seen.
- S2 (0,5) *Batteries not included*: tail a Voss truck, not too close, not too far, to its hidden warehouse.
- S3 (0,4) *Crate expectations*: smash the battery crates across the container maze before the ship is loaded.
- S4 (1,4) *Man overboard*: Pearl's crew were rounded up; pick up three of them, each in the open for only a moment, bring them to the tug.
- S5 (1,3) *Lock two*: the drawbridge is going up. Race the closing gates to the substation, lights off through the last yard.
- · (2,5) *Fish market* fragile ice, full speed · (2,4) *Forklift ballet* move crates with a forklift · (2,3) *Lighthouse*
  spark chain in fog · (0,3) *Smuggler's run* survive a search with cargo

**Frosthill** (Otto)
- S1 (1,2) *Black ice*: cross the frozen lake to Otto. Learn to slide.
- S2 (0,2) *Plough on*: drive the snowplough and clear the road to the hospital lodge.
- S3 (0,1) *Tow the line*: tow three stranded cars home to the lodge before they freeze.
- S4 (1,1) *White out*: an avalanche comes down the mountain. Outrun it.
- S5 (2,1) *Lock three*: escort the ambulance up to the substation; Rook blocks the road, then lets it through.
- · (2,2) *Ice cup* race round the lake · (0,0) *Aurora* reach the observatory with four mirrors · (1,0) *Hot soup*
  deliver before it goes cold · (2,0) *Snowmen* hit every snowman, spare the kids' one

**The Foundry** (Ida)
- S1 (3,1) *Picket line*: Voss guards have locked the gates. Break five barriers, free the workers.
- S2 (3,0) *Hot metal*: carry a ladle of molten steel across the works without tipping it (keep it smooth).
- S3 (4,0) *Pulse*: get the parts to Ida, get the Pulse, knock out six Voss drones with it.
- S4 (4,1) *Night train*: a train is carrying the transformers away. Drive beside it and pulse the couplings.
- S5 (5,1) *Lock four*: survive the furnace yard while the substation warms up, wave after wave.
- · (3,2) *Slag race* time trial beside the molten channel · (4,2) *Scrap* ram old wrecks into the crusher · (5,2) *Coal run*
  tow · (5,0) *Whistle* get eight workers home before the shift whistle

**Neon Strip** (Vivi)
- S1 (6,1) *Green light*: first street race.
- S2 (6,0) *Double or nothing*: race again, with the police in it.
- S3 (7,0) *High roller*: drive the limo, pick up three gamblers who each know a third of the vault code.
- S4 (7,1) *The house always wins*: the vault job. In, grab the plan, out through the whole strip with everyone after you.
- S5 (7,2) *Lock five*: Voss's champion guards the substation. Beat him to it.
- · (8,0) *Sign language* relight neon signs in the right order · (8,1) *Pinball* smash the bumpers for points · (8,2) *Taxi* three fares
  against the clock · (6,2) *Drift king* fill the slide bar

**Sunset Beach** (Sol)
- S1 (7,3) *Off the meter*: get in Sol's cab and take four people to the last ferry.
- S2 (8,3) *Pier pressure*: jump the gaps in the broken pier.
- S3 (8,4) *Ice cream, you scream*: an ice cream van is Voss's rolling control post. Chase it down.
- S4 (7,4) *High tide*: the sea wall gate is open; outrun the water and close three valves.
- S5 (7,5) *Lock six*: jump onto the cable ship, smash its winches, jump off before it sails.
- · (6,3) *Big air* one huge jump · (6,4) *Lost dogs* pick up five dogs · (6,5) *Wave rider* race on the sand · (8,5) *Fireworks*
  light five barges in one run

**Dustbowl** (Hank)
- S1 (7,6) *One horse town*: Hank's rig is out of fuel. Fetch the tanker, do not hit anything.
- S2 (8,6) *Needle's eye*: something is wired to your engine. Stay above the speed until Hank gets it off.
- S3 (8,7) *Buried*: follow the signal in the dust, dig up June's transformer in four parts.
- S4 (7,7) *Convoy*: protect Hank's truck down the long highway.
- S5 (6,7) *Lock seven*: you drive the big rig. Nothing stops it, so do not stop.
- · (6,6) *Tumbleweed* time trial · (8,8) *Rust* demolition derby · (7,8) *Oil* put out the pump fires with a fire engine · (6,8) *Mirage* find the
  hidden drive-in by its light

**The Gardens** (Dr. Fern)
- S1 (5,7) *Quiet please*: sneak through the hedges past guards.
- S2 (5,8) *Night bloom*: carry glowing seeds in order; each plant you wake lights your way.
- S3 (4,8) *Dinner guest*: take Voss's own car from his party, drive it like you own it, slowly, past everybody.
- S4 (4,7) *Paper trail*: grab the plans from the villa, leave through the maze with every guard awake.
- S5 (4,6) *Lock eight*: put the proof on Rook's windscreen. He has to catch you to get it. Then the last substation.
- · (3,8) *Bees* · (3,7) *Hide and seek* · (3,6) *Tour bus* · (5,6) *Midnight mower*

**Downtown** (June)
- S1 (4,5) *Rush hour*: into the centre. Every kind of police at once.
- S2 (3,5) *Friends in low places*: everybody you helped is stuck at a barrier. Open five, gather the convoy.
- S3 (3,4) *Change of guard*: Rook against Voss's private army. This time you are on the same side.
- S4 (3,3) *Glass ceiling*: up the parking ramps, jump roof to roof to the tower.
- S5 (4,3) *Shotgun*: June gets in. Voss pulls the switch. Outrun the dark.
- S6 (4,4) *The last switch*: Voss's armoured car, the plaza, one lamp. Sunrise.
- · (5,3) *Courier* · (5,4) *Metro* race the train · (5,5) *Bank holiday* one last classic heist getaway
