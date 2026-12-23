// The Foundry. Ida's crew build the Pulse. New here: the pulse. Combined with ramming, smooth driving, towing and a train.

// The freight loop in Night Train Loop, block (4, 1). start = how far along it a wagon begins
const LOOP = [[304, 400], [332, 332], [400, 304], [624, 304], [692, 332], [720, 400], [720, 624], [692, 692], [624, 720], [400, 720], [332, 692], [304, 624]]
    .map(([x, y]) => ({ x: 4096 + x, y: 1024 + y }));
const onRails = (kind, start, speed = 80) => ({ kind, at: LOOP[0], team: 'voss', ai: { type: 'rail', route: LOOP, loop: true, start, speed } });
const drone = (at, ai) => ({ kind: 'drone', at, team: 'voss', ai });

export default [
    {
        id: 'foundry1', block: [3, 1], title: 'Picket line', who: 'ida', lead: 'Find Ida at the mill gate', gates: [[3, 0]],
        call: [['moss', 'The Foundry next. Ask for Ida. If she shouts, that is hello.']],
        intro: [
            ['ida', 'Voss locked the gates with the night shift inside. Sixty people, no light, one kettle.', 'angry'],
            ['ida', 'Five barriers between them and their beds. You have a bumper. I have run out of polite.'],
        ],
        stages: [
            {
                do: 'smash', text: 'Break the five yard barriers', what: 'voss_barrier', min: 95, label: 'barriers', targets: ['road7', 'nw', 'road3', 'road6', 'ne'], watch: false,
                say: [['ida', 'Hit them at speed. The lowest bidder built them.']],
                bark: [['count', 'ida', 'Twelve people out. Keep going.'], ['count', 'voice', 'This barrier was here for your comfort.', 'happy'], ['count', 'ida', 'Thirty out. They brought the kettle.', 'happy']],
            },
            {
                do: 'ram', text: 'Ram the guard who has the gate key', what: 'box', drops: 1, watch: false,
                target: { kind: 'vossuv', at: 'road2', route: ['road8', 'road0', 'road3', 'se', 'ne', 'road7', 'nw', 'road9'], hp: 5, speed: 160, name: 'Head guard' },
                say: [['ida', 'The head guard is running off with the key to the main gate.', 'angry']],
                bark: [['hit', 'ida', 'Again. He docked my cousin a day for sneezing.', 'happy']],
            },
            {
                do: 'escape', text: 'Draw the police off the workers', heat: 1,
                say: [['dispatch', 'All units to the mill. People are leaving work without permission.'], ['ida', 'They are on foot. You are not. Take the police for a walk.']],
                bark: [['half', 'ida', 'It is working. They have forgotten all about us.', 'happy']],
            },
            {
                do: 'smash', text: 'Boost through the main gate', watch: false, what: 'voss_barrier', min: 170, label: 'main gate', targets: [[3, 0, 'road5']], hint: 'boost',
                say: [['ida', 'That key opens his wine cellar. So boost through the gate instead.', 'angry'], ['ida', 'It is up at the furnace, on the long street.']],
            },
            { do: 'pickup', text: 'Pick up Bert from the furnace', watch: false, at: [3, 0, 'plaza'], who: 'worker', say: [['ida', 'I hated that gate for eleven years. Bert is behind it. He has knees.', 'happy']] },
            { do: 'goto', text: 'Take Bert to the breaker', watch: false, at: 'breaker', bark: [['half', 'ida', 'Everybody else walked. Bert will tell you why he could not. For hours.', 'happy']] },
        ],
        outro: [['ida', 'Sixty in, sixty out. Now we have hands. Next we need heat.', 'happy']],
    },
    {
        id: 'foundry2', block: [3, 0], title: 'Hot metal', who: 'ida', lead: 'Drive up to the furnace',
        call: [['ida', 'June sent us a drawing once. We can build it, if the steel moves.']],
        intro: [
            ['ida', 'Your sister drew a machine that knocks Voss\'s toys out cold. We cast it tonight.'],
            ['ida', 'The crane is dead, so the steel rides on your roof. It is liquid. Drive like it.'],
        ],
        stages: [
            { do: 'pickup', text: 'Stop under the furnace', watch: false, at: 'foundry_furnace', what: 'ladle', wait: 1.1 },
            {
                do: 'deliver', text: 'Carry the steel, no sudden moves', at: [3, 1, 'road6'], what: 'ladle', fragile: 4, smoothly: true, stop: true, watch: false,
                fail: { broke: 'You spilled the steel' },
                say: [['ida', 'First pour goes to the mill. Slow, wide corners.']],
                bark: [['hit', 'ida', 'That was a car door. It is a puddle now.', 'worried'], ['half', 'ida', 'If your roof feels warm, that is normal.']],
            },
            {
                do: 'pickup', text: 'Fetch the second ladle', watch: false, at: 'foundry_furnace', what: 'ladle', wait: 1.1,
                say: [['ida', 'Half a machine. Lovely. Now the other half, up in the yard.']],
            },
            {
                do: 'deliver', text: 'Pour it before the mould cools', at: 'job', what: 'ladle', fragile: 4, smoothly: true, stop: true, watch: false, time: 55,
                fail: { broke: 'You spilled the steel', time: 'The mould went cold' },
                bark: [['late', 'ida', 'It is going grey. Move.', 'worried'], ['half', 'ida', 'I have seen priests carry babies worse than that.', 'happy']],
            },
            {
                do: 'outrun', text: 'Outrun the molten steel', what: 'fire', speed: 160,
                route: ['job', 'road6', 'road0', 'road5', 'sw', [3, 1, 'nw'], [3, 1, 'road7'], [3, 1, 'ne'], [3, 1, 'road8'], [3, 1, 'road0'], [3, 1, 'road9'], [2, 1, 'road1']],
                say: [['ida', 'The casting is out. The mould is splitting. Leave. Leave now.', 'angry']],
                bark: [['near', 'ida', 'It is behind you. No, do not check.', 'worried'], ['half', 'voice', 'Your workplace is warmer than usual. Enjoy it.', 'happy'], ['low', 'ida', 'West. Go for the snow. Steel hates snow.', 'worried']],
            },
            { do: 'goto', text: 'Go back up to the breaker', watch: false, at: 'breaker', say: [['ida', 'It has set across the whole street. I will call it a pavement.']] },
        ],
        outro: [['ida', 'The casting is good and the yard is ruined. That is a normal Tuesday here.', 'happy']],
    },
    {
        id: 'foundry3', block: [4, 0], title: 'Pulse', who: 'ida', lead: 'Find the workshop in Spark Yard',
        call: [['ida', 'The shell is cast. Now it needs insides. Come to Spark Yard.']],
        intro: [
            ['ida', 'Four parts missing, and Voss\'s clerks have tagged them all as scrap.', 'angry'],
            ['ida', 'They are lying about the yard. Bring them to me before the clerks come back for them.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Find the four parts', watch: false, what: 'part', label: 'parts', items: ['road6', 'lotC', 'road8', 'se'],
                bark: [['count', 'ida', 'The coil. Good. Do not lick it.'], ['count', 'ida', 'The switch. June drew a little heart on that one.', 'happy'], ['count', 'ida', 'I do not know what that is. Bring it anyway.']],
            },
            { do: 'goto', text: 'Bring the parts to Ida', at: 'plaza', stop: true, heat: 0, watch: false },
            {
                do: 'say', hold: true, lines: [
                    ['ida', 'Done. June calls it the Pulse. Every engine near you dies, except your own.', 'happy'],
                    ['ida', 'It needs twelve seconds to catch its breath. Three drones over there want to meet it.'],
                ],
            },
            { do: 'give', ability: 'pulse' },
            {
                do: 'pulsehit', text: 'Get close and fire the Pulse', hint: 'pulse', heat: 0, cops: 0, targets: [drone({ x: 4640, y: 520 }), drone({ x: 4580, y: 560 }), drone({ x: 4610, y: 470 })],
                bark: [['count', 'ida', 'Ha. Three birds, no stones.', 'happy']],
            },
            {
                do: 'pulsehit', text: 'Knock out six more drones', heat: 0, cops: 0, targets: [
                    drone('road4', { type: 'convoy', route: ['road4', 'road9'], loop: true, speed: 60 }), drone({ x: 4640, y: 870 }, { type: 'convoy', route: ['road9', 'road4'], loop: true, speed: 60 }),
                    drone('nw'), drone({ x: 4330, y: 190 }),
                    drone('ne'), drone({ x: 4920, y: 330 }),
                ],
                say: [['voice', 'Our drones would like a word with you. The word is stop.', 'happy']],
                bark: [['count', 'ida', 'That one cost more than my house. Next.', 'happy'], ['half', 'ida', 'They fly in pairs. One pulse, two drones.']],
            },
            {
                do: 'escape', text: 'Pulse the police and slip away', heat: 1,
                say: [['rook', 'Captain Rook. Every light on my dashboard just blinked. Find out why.'], ['ida', 'Cars have engines too. Let them come close first.']],
                bark: [['half', 'dispatch', 'Unit nine here. Can somebody come and push me?', 'worried']],
            },
            { do: 'goto', text: 'Take the Pulse to the breaker', watch: false, at: 'breaker' },
        ],
        outro: [['ida', 'Keep it. It is June\'s anyway. She would say you hold it upside down.', 'happy']],
    },
    {
        id: 'foundry4', block: [4, 1], title: 'Night train', who: 'ida', lead: 'Meet Ida by the railway',
        call: [['ida', 'You hear that train? Those are our transformers. Leaving.']],
        intro: [
            ['ida', 'Every transformer we ever built is on that train. Voss is shipping them to his tower.', 'angry'],
            ['ida', 'The couplings are magnets. Drive beside it, fire the Pulse, and the wagons let go.'],
        ],
        stages: [
            {
                do: 'pulsehit', text: 'Pulse all six wagons off the train', targets: [606, 522, 438, 354, 270, 186].map((s) => onRails('railcar', s)), spawn: [onRails('loco', 700)],
                say: [['ida', 'It circles until the signal turns. You have a few rounds.']],
                bark: [['count', 'ida', 'One off. That wagon weighs more than the pub.', 'happy'], ['half', 'ida', 'Let the Pulse breathe, then go for the next lot.'], ['hit', 'ida', 'The train is the big one. Go round it.', 'worried']],
            },
            {
                do: 'pulsehit', text: 'Stop the runaway engine', targets: [onRails('loco', 300, 150)], time: 45, fail: 'It ran into the pub',
                say: [['ida', 'The driver has jumped. It is getting faster. Nobody is driving that.', 'worried']],
                bark: [['late', 'ida', 'Wait for it at a crossing. It comes to you.', 'worried']],
            },
            {
                do: 'tow', text: 'Tow a transformer to the breaker', what: 'flatbed', from: [4, 0, 'road4'], to: 'job', r: 70,
                say: [['ida', 'Five for the crew, one for this block. It rolled up to Spark Yard.', 'happy']],
                bark: [['half', 'ida', 'It pulls to the left. It always did. So does the crew.', 'happy']],
            },
        ],
        outro: [['ida', 'I read the waybill. The whole city\'s power, going to one tower. What does he want it for?', 'worried']],
    },
    {
        id: 'foundry5', block: [5, 1], title: 'Lock four', who: 'ida', lead: 'Drive to the furnace yard',
        call: [['ida', 'Substation tonight. It starts slowly and hums loudly. Bring the Pulse.']],
        intro: [
            ['ida', 'It has been cold for a week. I throw the switch, then it needs two minutes to warm up.'],
            ['ida', 'The hum carries. Every policeman in town will come to complain. Be the thing they chase.'],
        ],
        stages: [
            { do: 'goto', text: 'Drop Ida at the substation', watch: false, at: 'foundry_substation', stop: true },
            {
                do: 'survive', text: 'Keep the police busy', time: 30, heat: 1,
                say: [['ida', 'Switch is in. Now it hums. Go and be annoying somewhere else.', 'happy']],
                bark: [['half', 'ida', 'Quarter power. The windows are rattling.', 'happy']],
            },
            {
                do: 'pulsehit', text: 'Pulse the trucks draining the lines', heat: 0, cops: 0, targets: [{ kind: 'vosstruck', at: 'road6' }, { kind: 'vosstruck', at: 'road1' }, { kind: 'vosstruck', at: 'road9' }],
                say: [['ida', 'The needle is dropping. Voss has trucks plugged into our lines.', 'angry']],
                bark: [['count', 'ida', 'That one is off the line.'], ['count', 'voice', 'Your power is being collected. Thank you for giving.', 'happy']],
            },
            { do: 'spawn', cars: [{ kind: 'rook', at: 'road3', as: 'rook', ai: { type: 'chase' } }] },
            {
                do: 'survive', text: 'Hold on until it is warm', time: 40, heat: 1,
                say: [['rook', 'It is only a substation. Why does Voss want it dark so badly?'], ['ida', 'Rook himself. Save the Pulse for him.', 'worried']],
                bark: [['half', 'rook', 'I asked you a question, driver.', 'angry'], ['late', 'ida', 'Nearly. Do not get caught now, I hate doing things twice.']],
            },
            { do: 'escape', text: 'Lose Captain Rook', heat: 1, cops: 0, say: [['ida', 'It is warm. Shake him off and come home.', 'happy']] },
            { do: 'goto', text: 'Switch it on at the breaker', watch: false, at: 'breaker' },
        ],
        outro: [['ida', 'Feel that in your teeth? That is a lock opening. Go, answer your phone.', 'happy']],
        outroScene: 'foundry_done', reward: { car: 'anvil' },
    },
    {
        id: 'foundry_slag', block: [3, 2], title: 'Slag race', who: 'ida',
        intro: [
            ['ida', 'When the slag runs, the crew race it round the canal. Tradition. Also very stupid.', 'happy'],
            ['ida', 'Show them two clean laps. Then the jump. Then they will want to race you.'],
        ],
        stages: [
            {
                do: 'race', text: 'Two clean laps round the canal', laps: 2, route: ['ne', { x: 3584, y: 2240 }, 'road0', 'nw', 'road8', 'road5', 'road7', 'road6'], time: 16, refill: 2.6, fail: 'The slag got there first',
                bark: [['half', 'ida', 'Good line. The record belongs to a man with no eyebrows.', 'happy'], ['late', 'ida', 'Tick tock. Hot, orange tock.']],
            },
            {
                do: 'stunt', text: 'Jump the slag, there and back', watch: false, ramps: [{ x: 3488, y: 2664 }, { x: 3696, y: 2792 }],
                say: [['ida', 'Two ramps, one river of slag. Do not brake halfway.']],
                bark: [['count', 'ida', 'And back again, or you live over there now.', 'happy']],
            },
            {
                do: 'race', text: 'Beat the crew round the canal', laps: 2, route: ['road6', 'job', 'road0', 'nw', 'road8', 'road5', 'road7'],
                rivals: [{ kind: 'bigrig', skill: 0.45, name: 'Big Olga' }, { kind: 'monster', skill: 0.4, name: 'The twins' }, { kind: 'forklift', skill: 0.6, name: 'Bert' }],
                say: [['ida', 'Olga has a truck, the twins have a problem, Bert has a forklift.', 'happy']],
                bark: [['lost', 'ida', 'Beaten by a forklift would be a long winter for you.'], ['half', 'ida', 'Bert says he is saving the engine.', 'happy']],
            },
        ],
        outro: [['ida', 'They want to know what you put in the tank. I told them manners.', 'happy']],
        reward: { paint: 'molten' },
    },
    {
        id: 'foundry_scrap', block: [4, 2], title: 'Scrap', who: 'ida', car: 'monster',
        intro: [
            ['ida', 'The crusher runs on scrap, and the street runs on the crusher. Do not ask, I wired it.'],
            ['ida', 'Take the crane driver\'s truck. She calls it Big Mood. You will see why.', 'happy'],
        ],
        stages: [
            {
                do: 'smash', text: 'Flatten the Voss crates', what: 'vosscrate', label: 'crates', watch: false, targets: ['lotC', 'nw', 'road4', 'ne', 'road7', 'lotB', 'road9', 'sw'],
                bark: [['count', 'ida', 'Over it, not round it.', 'happy'], ['count', 'voice', 'That crate contained other crates.', 'happy'], ['half', 'ida', 'You are smiling. Everybody does.', 'happy']],
            },
            {
                do: 'herd', text: 'Nudge the scrap into the crusher', n: 5, heat: 0, cops: 0, what: 'tyres', label: 'scrap', from: ['plaza', 'road0', 'road3', 'lotA', 'road8'], to: 'foundry_crusher',
                say: [['ida', 'Now the fine work. Push it gently. It is hungry, not picky.']],
                bark: [['count', 'ida', 'Listen to it chew.', 'happy'], ['count', 'ida', 'That was a good tyre once. Goodbye, tyre.']],
            },
            {
                do: 'ram', text: 'Turn the inspector\'s car into scrap', target: { kind: 'vossedan', at: 'ne', route: ['ne', 'road4', 'nw', 'road5', 'sw', 'road9', 'road7'], hp: 10, speed: 160, name: 'Inspector' },
                say: [['voice', 'A Voss inspector has arrived to close this scrapyard.', 'happy'], ['ida', 'Nice car. It is not scrap.'], ['ida', 'Yet.', 'happy']],
                bark: [['low', 'ida', 'Now it is starting to look right.', 'happy']],
            },
            { do: 'goto', text: 'Drive to the breaker', watch: false, at: 'breaker' },
        ],
        outro: [['ida', 'The inspector went home on foot. The crane driver says keep the truck, she bought a bigger one.', 'happy']],
        reward: { car: 'monster' },
    },
    {
        id: 'foundry_coal', block: [5, 2], title: 'Coal run', who: 'ida',
        intro: [
            ['ida', 'Three trailers of coal and a street of cold stoves. Somebody should introduce them.'],
            ['ida', 'Touch a trailer gently and it hooks on. Then remember it is there.'],
        ],
        stages: [
            {
                do: 'tow', text: 'Tow the coal to the canteen', what: 'trailer', from: 'lotA', to: [5, 1, 'road9'], r: 70,
                bark: [['half', 'ida', 'It swings out in the corners. So give it the corner.'], ['lost', 'ida', 'You have lost weight. About two tons.']],
            },
            {
                do: 'tow', text: 'Get the burning trailer to the yard', what: 'trailer', from: 'road4', to: [5, 1, 'job'], r: 70, time: 60, fail: 'It burned right through',
                say: [['ida', 'Second one is by the tanks. It is smoking. Should it be smoking?', 'worried']],
                bark: [['half', 'ida', 'Now it is not smoking. Now it is burning.', 'worried'], ['late', 'ida', 'The crew have buckets. Bring it to the buckets.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose the police', heat: 1,
                say: [['dispatch', 'Reports of a barbecue moving at sixty. Any unit.'], ['ida', 'Just drive. The fire is out and you were never here.']],
            },
            {
                do: 'tow', text: 'Tow the last one to the breaker', what: 'trailer', from: [4, 2, 'road2'], to: 'job', r: 70,
                say: [['ida', 'One left, over at the scrapyard. Does not burn. I checked twice.']],
                bark: [['half', 'ida', 'I can smell breakfast already.', 'happy']],
            },
            { do: 'goto', text: 'Drive to the breaker', watch: false, at: 'breaker', say: [['ida', 'They lit forty stoves with what was left. Come and get warm.', 'happy']] },
        ],
        outro: [['ida', 'The bakers send soot and gratitude. I kept the gratitude.', 'happy']],
        reward: { paint: 'soot' },
    },
    {
        id: 'foundry_whistle', block: [5, 0], title: 'Whistle', who: 'ida', car: 'bus',
        intro: [
            ['ida', 'When the whistle blows there is a curfew, and eight of mine are still out there.', 'worried'],
            ['ida', 'Take the works bus. It has forty seats and one opinion about corners.'],
        ],
        stages: [
            { do: 'pickup', text: 'Pick up the welders', at: [4, 0, 'road8'], who: 'foundry_0', time: 40, watch: false, say: [['ida', 'Two welders at Spark Yard. They will be singing.', 'happy']] },
            { do: 'pickup', text: 'Pick up the railwaymen', at: [4, 1, 'road6'], who: 'foundry_4', time: 40, watch: false, say: [['ida', 'Two by the railway. They will want to tell you about the railway.']] },
            { do: 'pickup', text: 'Pick up the furnace crew', at: [3, 0, 'road9'], who: 'foundry_3', time: 60, watch: false, say: [['ida', 'Three at the furnace. Open a window before they get in.']] },
            {
                do: 'pickup', text: 'Find Bert at the mill', at: [3, 1, 'road8'], who: 'worker', time: 50, watch: false,
                say: [['ida', 'That makes seven. Where is Bert. There is always a Bert.', 'angry']],
                bark: [['half', 'ida', 'He went back for his sandwich. Of course he did.']],
            },
            {
                do: 'goto', text: 'Drive home, do not stop for anybody', at: 'job', heat: 2, time: 75, fail: 'The whistle blew',
                say: [['voice', 'The whistle will blow early today. You are welcome.', 'happy'], ['ida', 'He moved the clock. A bus does not have to stop for a patrol car.', 'angry']],
                bark: [['hit', 'ida', 'The welders have started a new song about you.', 'happy'], ['late', 'ida', 'I can see your lights. Come on.', 'worried']],
            },
        ],
        outro: [['ida', 'Eight out, eight home. Bert would like to know if the bus was all right.', 'happy']],
        reward: { paint: 'chrome' },
    },
];
