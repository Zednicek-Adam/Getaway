// The Gardens. Dr. Fern, plants that glow, and everybody who must not wake up.
export default [
    {
        id: 'garden1', block: [5, 7], title: 'Quiet please', who: 'fern',
        lead: 'Find Dr. Fern in the hedges',
        call: [['fern', 'Hello. Is this on? I am the one with the plants. Please come quietly.', 'worried']],
        gates: [[5, 8]],
        intro: [
            ['fern', 'Could you whisper? The car too, if it can.', 'worried'],
            ['fern', 'I am in the north hedge. The guards walked past on Tuesday and I have been here since.'],
        ],
        stages: [
            {
                do: 'sneak', text: 'Slip past the torches, lights off', at: 'road3', hint: 'lights', r: 60,
                guards: [
                    { kind: 'golfcart', path: ['road8', 'road2'], speed: 80 },
                    { kind: 'guard', path: [{ x: 5376, y: 7608 }, { x: 5560, y: 7608 }], speed: 38 },
                ],
                say: [['fern', 'They only see what is in their light. So, um. Stay out of it.']],
                bark: [['half', 'fern', 'You are doing it. I am holding my breath for you.']],
            },
            {
                do: 'sneak', text: 'Reach Dr. Fern\'s hedge', at: { x: 5626, y: 7450 }, r: 46,
                guards: [
                    { kind: 'guard', path: [{ x: 5440, y: 7404 }, { x: 5800, y: 7404 }], speed: 38 },
                    { kind: 'golfcart', path: ['road1', 'road6', 'road1'], speed: 70 },
                ],
                bark: [['half', 'fern', 'I can see you. Well. I can see less of the hedge.', 'happy']],
            },
            { do: 'pickup', text: 'Stop and let Dr. Fern in', at: 'lotB', who: 'fern', watch: false },
            {
                do: 'sneak', text: 'Take Dr. Fern to his greenhouse', at: [5, 8, 'road4'], r: 60,
                guards: [
                    { kind: 'golfcart', path: ['road2', 'road8'], speed: 80 },
                    { kind: 'guard', path: [{ x: 5900, y: 8110 }, { x: 5700, y: 8110 }], speed: 38 },
                ],
                say: [['fern', 'Thank you. I should say one thing. I get hay fever.', 'worried']],
                bark: [['half', 'fern', 'It is fine. It is going away. It is... no.', 'worried']],
            },
            {
                do: 'escape', text: 'He sneezed! Lose them', heat: 1,
                say: [['fern', 'ACHOO.', 'worried'], ['dispatch', 'All units. Somebody sneezed in the Gardens.']],
                bark: [['half', 'fern', 'I am so sorry. It is the lilies. It is always the lilies.', 'worried']],
            },
            { do: 'drop', text: 'Bring Dr. Fern to the breaker', at: 'breaker', who: 'fern', watch: false },
        ],
        outro: [
            ['fern', 'My name is on the gate, you know. Voss only bought the gate.'],
            ['fern', 'Come to the glasshouse. There is somebody I would like you to wake.', 'happy'],
        ],
        reward: null,
    },
    {
        id: 'garden2', block: [5, 8], title: 'Night bloom', who: 'fern', patrols: false,
        lead: 'Drive to Night Bloom House',
        call: [['fern', 'They have been asleep for three weeks. I read to them, but still.', 'worried']],
        gates: [[4, 7]],
        intro: [
            ['fern', 'These glow at night. If one wakes, the next one wants to. They are very social.'],
            ['fern', 'Carry the glow from plant to plant before it fades. In order, please, or Gerald sulks.'],
        ],
        stages: [
            {
                do: 'pickup', text: 'Get a glowing seed from the greenhouse', at: 'road8', what: 'seed',
                bark: [['near', 'fern', 'The bright one. Not the other bright one.']],
            },
            {
                do: 'relight', text: 'Wake the plants before the glow fades', label: 'Glow', spark: 9.5,
                lamps: ['road6', 'road4', 'ne', 'road7', 'road3', 'road9', 'road5', 'sw'],
                bark: [
                    ['count', 'fern', 'That is Gerald. Good evening, Gerald.', 'happy'],
                    ['count', 'fern', 'Oh, look at her. She has not opened since March.', 'happy'],
                    ['count', 'fern', 'They are talking. You cannot hear it. I can.'],
                    ['count', 'fern', 'Keep going. The shy ones are at the back.'],
                    ['count', 'fern', 'Half the garden. I am not crying, it is pollen.', 'happy'],
                ],
                fail: { spark: 'They went back to sleep' },
            },
            {
                do: 'relight', text: 'Headlights off: wake the shy ones', label: 'Glow', spark: 11, failIf: 'lightsOn', hint: 'lights',
                // West along the avenue, into the villa maze, and out again through the gap in the hedge at the last one
                lamps: [[5, 7, 'road4'], [5, 7, 'road5'], [5, 7, 'road8'], [4, 7, 'road9'], { x: 4900, y: 7810 }, { x: 4990, y: 7960 }, { x: 5030, y: 8130 }, { x: 5072, y: 7980 }, { x: 5072, y: 7800 }],
                say: [['fern', 'The shy ones close if your headlights are on. So. Lights off, please.'], ['fern', 'You will see by the others. That is the nice part.']],
                bark: [
                    ['count', 'fern', 'One. She looked at you.', 'happy'],
                    ['count', 'fern', 'The next ones live in the maze. They like corners.'],
                    ['count', 'fern', 'Oh, that one is new. I will call it after your car.', 'happy'],
                    ['near', 'fern', 'Nearly all of them. Do not tell them I have favourites.'],
                ],
                fail: { spark: 'They went back to sleep', lightsOn: 'Your lights scared them' },
            },
            {
                do: 'relight', text: 'Bring the glow back to the big one', label: 'Glow', spark: 15, lamps: [[5, 7, 'road8'], [5, 7, 'road4'], 'road4', 'job'],
                say: [['fern', 'Now all of it, quickly, to the old lady by the glasshouse.', 'worried']],
                bark: [['half', 'fern', 'She heard you. Her petals moved. Both of them.', 'happy']],
                fail: { spark: 'They went back to sleep' },
            },
        ],
        outro: [
            ['fern', 'She is ninety. She opens once a year. She opened for you.', 'happy'],
            ['fern', 'Voss gives a party tonight. He talks at parties. You should go. I should not.'],
        ],
        reward: null,
    },
    {
        id: 'garden3', block: [4, 8], title: 'Dinner guest', who: 'fern', patrols: false,
        lead: 'Drive up to the Voss mansion',
        call: [['fern', 'There will be small food on sticks. I am told you just take it.']],
        gates: [[4, 7], [4, 6], [3, 8], [3, 7]],
        intro: [
            ['fern', 'His car is by the front door, keys in. He thinks nobody would dare.'],
            ['fern', 'He keeps his papers in it. So. Take the whole car. Slowly. He never hurries.'],
        ],
        stages: [
            { do: 'power', at: 'garden_mansion', r: 330 },
            { do: 'spawn', cars: [
                { kind: 'vosslimo', at: 'garden_mansion', a: Math.PI, as: 'limo' },
                { kind: 'limo', at: { x: 4400, y: 9040 }, a: 0 }, { kind: 'oldtimer', at: { x: 4810, y: 9040 }, a: 0 },
            ] },
            { do: 'goto', text: 'Stop at the white car', at: 'garden_mansion', stop: true, r: 74 },
            { do: 'swap', car: 'vosslimo', as: 'limo' },
            {
                do: 'deliver', text: 'Drive slowly, do not spill', at: 'road4', what: 'champagne', fragile: 3, smoothly: true, max: 150, r: 60,
                say: [['voice', 'Good evening, Mr. Voss. The champagne is poured.', 'happy'], ['moss', 'There is a full glass back there. Drive like you own the road.']],
                bark: [['hit', 'voice', 'Mr. Voss, you have touched something. Was it staff?', 'worried']],
                fail: { broke: 'You spilled the champagne' },
            },
            {
                do: 'deliver', text: 'Stop politely at Rook\'s barrier', at: [4, 7, 'road2'], what: 'champagne', fragile: 3, smoothly: true, max: 150, stop: true, r: 60,
                spawn: [{ kind: 'rook', at: { x: 4660, y: 8080 }, a: Math.PI, as: 'rook' }, { kind: 'patrol', at: { x: 4540, y: 8060 }, a: 0 }],
                say: [['moss', 'Rook is on the gate. Do not wave. Voss would not wave.', 'worried']],
                fail: { broke: 'You spilled the champagne' },
            },
            { do: 'say', hold: true, lines: [
                ['rook', 'Good evening, Mr. Voss. Driving yourself tonight.'],
                ['rook', 'You braked for a hedgehog back there. You have never done that, sir.'],
                ['rook', 'Drive safely.'],
            ] },
            {
                do: 'deliver', text: 'Roll on through the Gardens', at: [4, 6, 'road4'], what: 'champagne', fragile: 3, smoothly: true, max: 150, r: 60,
                bark: [['near', 'voss', 'Captain Rook. I am standing on my drive. Where is my car?', 'angry']],
                fail: { broke: 'You spilled the champagne' },
            },
            {
                do: 'escape', text: 'Forget the champagne: lose them', heat: 2,
                say: [['rook', 'All units. White limousine. Try not to scratch it, he counts.'], ['moss', 'Now you may spill.', 'happy']],
                bark: [['hit', 'voss', 'That was the door. That door is walnut.', 'angry']],
            },
            {
                do: 'goto', text: 'Go back, everybody left to look for you', at: 'breaker',
                say: [['fern', 'They all drove off after you. The front door is open. The breaker too.', 'happy']],
            },
        ],
        outro: [
            ['moss', 'His diary was in the glovebox. One word on the last page. Dawn.', 'worried'],
            ['fern', 'He keeps the drawings at the villa. First floor, the room with the open window.'],
        ],
        reward: null,
    },
    {
        id: 'garden4', block: [4, 7], title: 'Paper trail', who: 'fern',
        lead: 'Drive to the villa on the circus',
        call: [['fern', 'The window at the villa is open. I mention it because it is windy.', 'worried']],
        gates: [[3, 7], [3, 8], [4, 6]],
        intro: [
            ['fern', 'The plans for the Long Night are in the villa. On paper. He does not trust computers.'],
            ['fern', 'There are two guards and they are bored, so please do not be interesting.'],
        ],
        stages: [
            {
                do: 'sneak', text: 'Sneak up to the villa, lights off', at: { x: 4206, y: 7614 }, r: 46, alarm: 'chase', heat: 1,
                guards: [
                    { kind: 'golfcart', path: ['road0', 'road8', 'road6', 'road4', 'road7'], speed: 74 },
                    { kind: 'guard', path: [{ x: 4300, y: 7610 }, { x: 4140, y: 7620 }], speed: 32 },
                ],
            },
            { do: 'pickup', text: 'Stop under the window', at: { x: 4206, y: 7614 }, what: 'plans', wait: 1.1, watch: false },
            {
                do: 'collect', text: 'The wind took them: catch the plans', what: 'plans', label: 'pages', ordered: true, heat: 1, weather: 'storm',
                items: [{ x: 4320, y: 7730 }, { x: 4320, y: 7980 }, { x: 4230, y: 8130 }, { x: 4232, y: 7960 }, { x: 4180, y: 7800 }, { x: 4144, y: 7980 }, [3, 7, 'road7'], [3, 7, 'road4'], [3, 8, 'road4']],
                say: [['fern', 'Oh no. Oh no, the window. They are blowing into the maze.', 'worried']],
                bark: [
                    ['count', 'fern', 'That is page one. It says "Page one".'],
                    ['count', 'dispatch', 'Unit nine is in the maze. Unit nine is still in the maze.'],
                    ['count', 'fern', 'Left. No. The other hedge. They are all hedges.', 'worried'],
                    ['count', 'fern', 'Page four. It is mostly dates. It is only one date.', 'worried'],
                    ['count', 'fern', 'They are over the wall. Follow them.'],
                ],
            },
            {
                do: 'escape', text: 'Lose the police', heat: 2,
                say: [['voss', 'Whoever is out there. Those are my notes. They are private.'], ['fern', 'You have all nine. Please drive away now.', 'worried']],
            },
            { do: 'goto', text: 'Bring the pages to the breaker', at: 'breaker' },
        ],
        outro: [
            ['fern', 'At dawn he burns every public line. For good. After that there is only his light.', 'worried'],
            ['moss', 'There is one honest policeman in this town. He just does not know it yet.'],
        ],
        reward: null,
    },
    {
        id: 'garden5', block: [4, 6], title: 'Lock eight', who: 'moss', patrols: false,
        lead: 'Drive to Verdict Green',
        call: [['moss', 'We have the proof. Now somebody has to read it. Somebody with a badge.']],
        gates: [[3, 6], [3, 7]],
        intro: [
            ['moss', 'Rook will not take it from us. He would take it off a windscreen, though. His own.'],
            ['moss', 'You cannot outrun him tonight. You have to let him win.', 'worried'],
        ],
        stages: [
            { do: 'spawn', cars: [{ kind: 'rook', at: [5, 6, 'road1'], a: Math.PI, as: 'rook' }] },
            {
                do: 'goto', text: 'Find Captain Rook', at: [5, 6, 'road1'], r: 110,
                bark: [['near', 'moss', 'There. Parked, eating a sandwich. Go past him. Close.']],
            },
            {
                do: 'survive', text: 'Keep Rook on your tail', time: 30, heat: 0, by: 'rook',
                say: [['rook', 'There goes my sandwich.'], ['moss', 'Good. Lead him away from the others. Not too fast.']],
                bark: [
                    ['half', 'rook', 'You are slower than usual. Are you ill?'],
                    ['lost', 'rook', 'Where did you go? You always do this.'],
                    ['late', 'rook', 'You want me to catch you. Why would you want that.', 'worried'],
                ],
            },
            {
                do: 'goto', text: 'Stop here and let him catch you', at: 'lotB', stop: true, r: 54,
                say: [['moss', 'The quiet end by the museum. Stop there. Hands on the wheel.']],
                bark: [['near', 'moss', 'This is the worst plan I have ever had. Stop the car.', 'worried']],
            },
            { do: 'heat', heat: 0 },
            { do: 'scene', id: 'rook_turns' },
            { do: 'clear', as: 'rook' },
            { do: 'spawn', cars: [{ kind: 'rook', at: 'road5', team: 'friend', ai: { type: 'follow', target: 'player', gap: 90 }, as: 'ally' }] },
            {
                do: 'smash', text: 'Smash the boxes with Rook beside you', what: 'vossbox', label: 'boxes', r: 34,
                targets: ['road5', 'road0', [3, 6, 'road2'], [3, 6, 'road7'], [3, 6, 'road5'], 'road6'],
                spawn: [{ kind: 'vossedan', at: 'road3', ai: { type: 'chase', keep: true } }, { kind: 'vossuv', at: 'road1', ai: { type: 'chase', keep: true } }],
                say: [['voss', 'Captain. Arrest that car, please.'], ['rook', 'I am off duty, sir. As of a minute ago.', 'happy']],
                bark: [
                    ['count', 'rook', 'So that is what it feels like. Hm.'],
                    ['count', 'rook', 'Twenty-six years I have wanted to hit one of those.', 'happy'],
                    ['count', 'voss', 'You are a disappointment, Captain.', 'angry'],
                    ['count', 'rook', 'My mother said the same. She was also wrong.'],
                ],
            },
            {
                do: 'goto', text: 'Switch on the last substation', at: 'garden_substation', r: 60,
                say: [['rook', 'That was the lot. Go on. I will hold the road.']],
            },
        ],
        outro: [
            ['rook', 'I chased you across eight districts. I read eleven pages. I had it backwards.', 'worried'],
            ['rook', 'Downtown is still his. When you come, I will open the road.'],
        ],
        outroScene: 'garden_done',
        reward: { car: 'orchid' },
    },

    // --- round the back ---------------------------------------------------------------------
    {
        id: 'garden_bees', block: [3, 8], title: 'Bees', who: 'fern', patrols: false, main: 'minspeed',
        gates: [[3, 7], [4, 8], [4, 7]],
        intro: [
            ['fern', 'My bees are out. All of them. They like warm engines and they will like yours.', 'worried'],
            ['fern', 'Drive through the flowers, they follow. Then bring them home. Do not stop. They hate that.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Drive through the glowing flowers', what: 'glowflower_a', label: 'swarms', r: 36,
                items: ['plaza', 'lotB', 'road9', 'road6', 'lotA', 'road2', 'road8'],
                bark: [
                    ['count', 'fern', 'About two hundred. They seem to like you.', 'happy'],
                    ['count', 'fern', 'Two thousand. Windows shut?'],
                    ['count', 'fern', 'Nine thousand. Do not hum. They join in.', 'worried'],
                    ['count', 'fern', 'That is the queen on your mirror. Be polite.'],
                    ['count', 'fern', 'Twenty thousand. I would not open the door now.'],
                ],
            },
            {
                do: 'minspeed', text: 'Keep moving or they sting', min: 105, grace: 2.6,
                route: ['road8', 'road3', [4, 8, 'road2'], [4, 8, 'road5'], [4, 8, 'road0'], [4, 8, 'road7'], [4, 8, 'road3'], [4, 8, 'road4'], [4, 7, 'road2'], [4, 7, 'road7'], [4, 7, 'road5'], [3, 7, 'road2'], [3, 7, 'road7'], [3, 7, 'road4'], 'road4', 'road0'],
                say: [['fern', 'Now they are awake. Do not slow down. Please. For everybody.', 'worried']],
                bark: [['half', 'fern', 'Once round the mansion. Give Mr. Voss a look at them.', 'happy']],
                fail: { slow: 'The bees caught up' },
            },
            {
                do: 'ram', text: 'Chase the spray van off the fields', watch: false,
                target: { kind: 'vosstruck', name: 'Spray van', at: 'road9', hp: 5, speed: 150, route: ['road9', 'road6', 'road2', 'road5', 'road8', 'road7'] },
                say: [['fern', 'That van sprays my flowers. I think the girls would like to meet him.', 'angry']],
                bark: [['hit', 'fern', 'They went in through the window. All of them.', 'happy'], ['low', 'fern', 'He is steering with his elbows now.', 'happy']],
            },
            { do: 'goto', text: 'Park at the hives and sit very still', at: 'job', stop: true },
            { do: 'goto', text: 'Switch the block on', at: 'breaker' },
        ],
        outro: [['fern', 'All home. One is still in your car. She is called Dora. She does not take up much room.', 'happy']],
        reward: { paint: 'moss' },
    },
    {
        id: 'garden_hide', block: [3, 7], title: 'Hide and seek', who: 'fern', patrols: false,
        gates: [[3, 8]],
        intro: [
            ['fern', 'The guards hide their spare torch batteries in the maze. I have watched them do it.'],
            ['fern', 'Round one, you seek. Round two, I am afraid, you hide.', 'worried'],
        ],
        stages: [
            {
                do: 'collect', text: 'Seek: find the hidden batteries', what: 'battery', label: 'batteries', time: 24, refill: 7,
                items: [{ x: 3400, y: 7490 }, { x: 3710, y: 7490 }, 'alley', 'plaza', { x: 3560, y: 7880 }, 'lotC', { x: 3150, y: 8090 }],
                bark: [
                    ['count', 'fern', 'Warm.'],
                    ['count', 'fern', 'Warmer. That is one torch less.', 'happy'],
                    ['count', 'fern', 'Cold. Sorry. Very cold.'],
                    ['count', 'dispatch', 'Has anybody seen my torch? I cannot see my torch.', 'worried'],
                ],
                fail: { time: 'The guards came back first' },
            },
            {
                do: 'survive', text: 'Hide: lights off, stay out of sight', time: 45, heat: 1, hint: 'lights',
                say: [['dispatch', 'Ready or not, all units.'], ['fern', 'They are counting. They are actually counting.', 'worried']],
                bark: [['half', 'fern', 'I once stayed in a hedge for five days. You only need a minute.'], ['lost', 'fern', 'They are looking in the pond. Nobody is ever in the pond.', 'happy']],
            },
            { do: 'heat', heat: 0 },
            { do: 'goto', text: 'You won: touch the breaker', at: 'breaker', say: [['dispatch', 'All right. We give up. Come out.', 'worried'], ['fern', 'Do not come out. Go to the breaker.']] },
        ],
        outro: [['fern', 'You are very good at this. I usually lose. I sneeze.', 'happy']],
        reward: { paint: 'orchidea' },
    },
    {
        id: 'garden_tour', block: [3, 6], title: 'Tour bus', who: 'moss',
        car: 'tourbus',
        intro: [
            ['moss', 'Voss runs a night tour for visitors. The driver quit. There are eleven people on that bus.'],
            ['moss', 'The tape does the talking. You just drive somewhere better.', 'happy'],
        ],
        stages: [
            {
                do: 'deliver', text: 'Show them the glasshouse', at: 'garden_glass_b', what: 'tourists', fragile: 5, stop: true, r: 70,
                say: [['voice', 'Welcome to the Voss Power Night Tour! On your left, nothing.', 'happy']],
                bark: [['hit', 'voice', 'That was a historic bump.', 'happy']],
                fail: { broke: 'The tourists got off' },
            },
            {
                do: 'deliver', text: 'Show them the old lamps', at: [2, 6, 'road4'], what: 'tourists', fragile: 5, stop: true, r: 70,
                say: [['voice', 'On your right, a private garden. Please do not enjoy it.', 'happy'], ['moss', 'Take them over to Old Town. The one we lit.']],
                bark: [['hit', 'voice', 'Tourists are reminded to hold on to each other.', 'happy']],
                fail: { broke: 'The tourists got off' },
            },
            {
                do: 'deliver', text: 'Let them smell the bakery', at: { x: 1764, y: 6334 }, what: 'tourists', fragile: 5, stop: true, r: 70,
                say: [['voice', 'Lamps. These lamps are not part of the tour.', 'worried'], ['moss', 'They are clapping. Keep going.', 'happy']],
                bark: [['hit', 'voice', 'Please keep your arms, legs and opinions inside.', 'happy']],
                fail: { broke: 'The tourists got off' },
            },
            {
                do: 'deliver', text: 'Show them the cinema', at: 'old_cinema', what: 'tourists', fragile: 5, stop: true, r: 80,
                say: [['voice', 'That smell is unauthorised.', 'worried'], ['moss', 'One of them is crying. The good sort. Cinema next.', 'happy']],
                fail: { broke: 'The tourists got off' },
            },
            {
                do: 'escape', text: 'Lose the police, in a bus', heat: 1,
                say: [['voice', 'This tour has been cancelled. Please remain in the dark.', 'worried'], ['dispatch', 'All units. Double decker. They are waving at us.']],
                bark: [['half', 'moss', 'Best tour in the city and it only has one star.', 'happy']],
            },
            { do: 'drop', text: 'Bring them back to the park', at: 'breaker', what: 'tourists', r: 70, say: [['voice', 'Thank you for travelling. Voss Power regrets the view.']] },
        ],
        outro: [['moss', 'They want to know when you go again. I said Thursdays.', 'happy']],
        reward: null,
    },
    {
        id: 'garden_mower', block: [5, 6], title: 'Midnight mower', who: 'fern', patrols: false,
        car: 'mower',
        intro: [
            ['fern', 'This is Voss\'s favourite lawn. You can see it from the top of the tower.'],
            ['fern', 'I have marked a small drawing with seeds. For June. You mow, I will keep watch.', 'happy'],
        ],
        stages: [
            {
                do: 'collect', text: 'Mow from seed to seed', what: 'seed', label: 'drawing', ordered: true, r: 26, watch: false,
                // A light bulb: round the glass, then the screw at the bottom
                items: [
                    { x: 5610, y: 6720 }, { x: 5530, y: 6650 }, { x: 5490, y: 6550 }, { x: 5530, y: 6450 }, { x: 5640, y: 6400 }, { x: 5750, y: 6450 },
                    { x: 5790, y: 6550 }, { x: 5750, y: 6650 }, { x: 5670, y: 6720 }, { x: 5670, y: 6780 }, { x: 5610, y: 6800 }, { x: 5610, y: 6850 }, { x: 5670, y: 6870 },
                ],
                bark: [
                    ['count', 'fern', 'Lovely. A little more lawn off the side.'],
                    ['count', 'fern', 'You missed a bit. No. That was a hedgehog. Carry on.', 'worried'],
                    ['count', 'fern', 'It is a potato so far. That is normal.'],
                    ['count', 'fern', 'Now it is a pear.'],
                    ['half', 'fern', 'Oh, I see it. I see it now.', 'happy'],
                ],
            },
            {
                do: 'collect', text: 'The groundsmen are awake: draw the rays', what: 'seed', label: 'rays', r: 28, time: 45, watch: false,
                items: [{ x: 5430, y: 6400 }, { x: 5400, y: 6550 }, { x: 5640, y: 6310 }, { x: 5870, y: 6400 }, { x: 5890, y: 6560 }, { x: 5400, y: 6760 }, { x: 5880, y: 6800 }],
                spawn: [
                    { kind: 'golfcart', at: 'road6', ai: { type: 'chase', keep: true } },
                    { kind: 'golfcart', at: 'road8', ai: { type: 'chase', keep: true } },
                ],
                say: [['fern', 'Two golf carts. They are very angry about the grass.', 'worried']],
                bark: [['count', 'fern', 'One ray. It is already a better lamp than his.', 'happy'], ['hit', 'fern', 'Rude.', 'angry']],
                fail: { time: 'The groundsmen raked it over' },
            },
            {
                do: 'collect', text: 'Sign it for her, quickly', what: 'seed', label: 'J', ordered: true, r: 28, watch: false,
                items: [{ x: 5760, y: 6930 }, { x: 5840, y: 6930 }, { x: 5840, y: 7010 }, { x: 5800, y: 7050 }, { x: 5740, y: 7030 }],
                spawn: [
                    { kind: 'golfcart', at: 'road9', ai: { type: 'chase', keep: true } },
                    { kind: 'golfcart', at: 'road3', ai: { type: 'chase', keep: true } },
                ],
                say: [['fern', 'Every drawing needs a name. Hers will do. A big J, by the path.']],
            },
            { do: 'goto', text: 'Switch the block on', at: 'breaker', watch: false },
        ],
        outro: [
            ['fern', 'It is a light bulb. The size of a football pitch.', 'happy'],
            ['moss', 'Top window of the tower just blinked. Twice. She has seen it.', 'happy'],
        ],
        reward: null,
    },
];
