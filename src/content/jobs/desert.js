// Dustbowl. Hank, heavy trucks, and a transformer June left under the sand.
export default [
    {
        id: 'desert1', block: [7, 6], title: 'One horse town', who: 'hank', patrols: false,
        lead: 'Find Hank at the truck stop',
        call: [['hank', 'Truck stop. South of the beach. I am not going anywhere.']],
        gates: [[7, 7], [7, 8], [8, 8], [8, 7], [8, 6]],
        intro: [
            ['hank', 'Rig is dry. Every pump in town is dry.'],
            ['hank', 'There is a full tanker at Oil Field Nine. Bring it here. Do not bump it.'],
        ],
        stages: [
            { do: 'spawn', cars: [
                { kind: 'bigrig', at: { x: 7908, y: 6858 }, a: Math.PI, as: 'rig' },
                { kind: 'tanker', at: [7, 8, 'plaza'], a: -Math.PI / 2, as: 'tanker' },
            ] },
            {
                do: 'goto', text: 'Drive to Oil Field Nine', at: [7, 8, 'plaza'], r: 70,
                bark: [['near', 'hank', 'Big thing. Says FLAMMABLE on it. Believe the sign.']],
            },
            { do: 'swap', car: 'tanker', as: 'tanker' },
            {
                do: 'deliver', text: 'Bring the tanker up the highway', at: { x: 7680, y: 7380 }, r: 80, what: 'fuel', fragile: 3,
                say: [['hank', 'Forty tonnes. She turns like a church.']],
                bark: [['hit', 'hank', 'That was the sound of my moustache nearly going.', 'worried']],
                fail: { broke: 'The tanker sprang a leak' },
            },
            { do: 'gate', at: { x: 7680, y: 7168 }, open: false },
            { do: 'camera', at: { x: 7680, y: 7190 }, zoom: 1, time: 1.4 },
            { do: 'say', lines: [
                ['voice', 'This highway is closed for your comfort. Voss Power.', 'happy'],
                ['hank', 'Then we go round. Folks out there need fuel too.'],
            ] },
            {
                do: 'deliver', text: 'Fill the pump at the motel', at: [8, 7, 'road4'], stop: true, r: 60, what: 'fuel', fragile: 3,
                bark: [['near', 'hank', 'Stop by the pump. Ease her in.'], ['hit', 'hank', 'Gently.', 'worried']],
                fail: { broke: 'The tanker sprang a leak' },
            },
            { do: 'power', at: [8, 7, 'road4'], r: 260 },
            {
                do: 'deliver', text: 'Fill the pump at the bay', at: [8, 5, 'road0'], stop: true, r: 60, what: 'fuel', fragile: 3,
                say: [['hank', 'Look at that. A motel sign. Almost forgot the colour.', 'happy'], ['sol', 'Is that fuel? On a truck? I love a Thursday.', 'happy']],
                bark: [['hit', 'hank', 'She has corners. Mind them.', 'worried'], ['near', 'sol', 'I am the one waving. No rush. Never a rush.', 'happy']],
                fail: { broke: 'The tanker sprang a leak' },
            },
            { do: 'power', at: [8, 5, 'road0'], r: 260 },
            {
                do: 'deliver', text: 'Bring the rest to Hank', at: 'breaker', stop: true, r: 60, what: 'fuel', fragile: 3,
                say: [['hank', 'She is half empty. Half empty slides. Careful now.']],
                bark: [['half', 'hank', 'I can hear you. The whole county can hear you.'], ['hit', 'hank', 'So close. Do not get exciting now.', 'worried']],
                fail: { broke: 'The tanker sprang a leak' },
            },
        ],
        outro: [
            ['hank', 'She runs. Good.'],
            ['hank', 'Your sister hid something out here. We will need a rig to move it.'],
        ],
        reward: null,
    },
    {
        id: 'desert2', block: [8, 6], title: 'Needle\'s eye', who: 'hank', patrols: false,
        lead: 'Meet Hank at Needle Eye Loop',
        call: [['hank', 'Got a parcel coming. Need a quick pair of hands.']],
        gates: [[8, 7], [8, 8], [7, 8], [7, 7], [6, 8], [6, 7]],
        intro: [
            ['hank', 'June posted a map of where she buried it. The parcel is across the loop.'],
            ['hank', 'Go get it. I will put coffee on.'],
        ],
        stages: [
            { do: 'pickup', text: 'Pick up the parcel', at: 'road6', what: 'box', wait: 0.8 },
            { do: 'say', lines: [
                ['voice', 'Smart Meter connected. Slow driving will be billed as theft.', 'happy'],
                ['hank', 'That is no parcel. It is wired to your engine.', 'worried'],
            ] },
            {
                do: 'minspeed', text: 'Do not slow down', min: 100, grace: 3,
                route: ['road6', [8, 7, 'road4'], [8, 8, 'road3'], [8, 8, 'road9'], [8, 8, 'road8'], [7, 8, 'road3'], [6, 8, 'road3'], [6, 7, 'road2'], [6, 7, 'road5'], [7, 7, 'road8']],
                bark: [
                    ['half', 'hank', 'If it bills you, the engine dies. Keep her moving.'],
                    ['near', 'hank', 'I see your dust. Getting in the rig.'],
                ],
                fail: { slow: 'The meter killed the engine' },
            },
            { do: 'spawn', cars: [{ kind: 'bigrig', at: [7, 7, 'road4'], ai: { type: 'follow', target: 'player', gap: 90 }, as: 'hank' }] },
            {
                do: 'minspeed', text: 'Stay fast while Hank cuts it off', min: 115, grace: 3,
                route: [[7, 7, 'road8'], [7, 7, 'road0'], [7, 5, 'road0'], [7, 4, 'road0'], [7, 4, 'road1'], [8, 5, 'road0'], 'road2', 'road5'],
                say: [['hank', 'Coming up behind. Take the long highway. Straight and fast.'], ['hank', 'Red wire. Or brown. It is dark back here.', 'worried']],
                bark: [['half', 'hank', 'Got one. Not that one.', 'worried']],
                fail: { slow: 'The meter killed the engine' },
            },
            {
                do: 'minspeed', text: 'Rates went up: drive even faster', min: 140, grace: 3, time: 22,
                say: [['voice', 'Tampering detected. Your rate has gone up.', 'happy'], ['hank', 'It was not brown. Go round the loop. Faster.', 'worried']],
                bark: [['half', 'hank', 'Nearly. Hold her steady.']],
                fail: { slow: 'The meter killed the engine' },
            },
            { do: 'clear', as: 'hank' },
            {
                do: 'goto', text: 'Clip the meter to the breaker', at: 'breaker', stop: true,
                say: [['hank', 'It is off. Clip it to the breaker, backwards.', 'happy'], ['hank', 'Let Voss pay us for once.']],
            },
        ],
        outro: [
            ['hank', 'Running backwards. Prettiest thing I ever saw.', 'happy'],
            ['hank', 'And the map was in the box after all. She drew a little spade on it.'],
        ],
        reward: null,
    },
    {
        id: 'desert3', block: [8, 7], title: 'Buried', who: 'hank',
        lead: 'Follow June\'s map to the dunes',
        call: [['hank', 'Four crosses on the map. All of them sand.']],
        gates: [[8, 8], [7, 7], [7, 8]],
        intro: [
            ['hank', 'June cut a transformer in four. Buried it. Wrote "sorry about the walk".'],
            ['hank', 'Copper glows when it is hers. Drive over the glow and dig.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Dig where the sand glows', what: 'part', label: 'parts',
                items: [{ x: 8590, y: 7400 }, { x: 8720, y: 7800 }, [8, 6, 'plaza']],
                bark: [
                    ['count', 'hank', 'One. Heavy. Good.'],
                    ['count', 'hank', 'There is a note on this one. "Lift with your knees."', 'happy'],
                ],
            },
            {
                do: 'collect', text: 'Reach the last part before Voss', what: 'part', label: 'parts', weather: 'fog', time: 45,
                items: [[7, 8, 'alley']],
                spawn: [
                    { kind: 'vossuv', at: [8, 7, 'road4'], ai: { type: 'convoy', route: [[8, 7, 'road4'], [8, 8, 'road8'], [7, 8, 'road1'], [7, 8, 'road9']], speed: 105 } },
                    { kind: 'vossuv', at: [8, 7, 'road0'], ai: { type: 'chase', keep: true } },
                ],
                say: [['hank', 'White cars on the ridge. They have a map too.', 'worried']],
                bark: [['seen', 'voss', 'Do let my men help you with that. It looks heavy.']],
                fail: { time: 'Voss dug it up first' },
            },
            {
                do: 'escape', text: 'Lose Voss in the dust', heat: 1,
                say: [['voss', 'That copper is stolen property. Mine, I mean. Officers?']],
            },
            {
                do: 'tow', text: 'Tow the trailer with the parts', what: 'trailer', from: [7, 6, 'road8'], to: 'road4', r: 70, weather: 'dust',
                say: [['hank', 'Got a trailer at the truck stop. Parts go in. Hook on.']],
                bark: [['lost', 'hank', 'You left the trailer behind. It happens.'], ['half', 'hank', 'Easy. That is somebody\'s whole city back there.']],
            },
            { do: 'goto', text: 'Switch the block on', at: 'breaker' },
        ],
        outro: [
            ['hank', 'All four parts. Your sister packs well.'],
            ['hank', 'Now it has to cross the highway. Voss will want a word.'],
        ],
        reward: null,
    },
    {
        id: 'desert4', block: [7, 7], title: 'Convoy', who: 'hank', patrols: false,
        lead: 'Meet Hank on the highway',
        call: [['hank', 'Loaded. Strapped. Slow. I could use company.']],
        gates: [[8, 8], [7, 8], [6, 8], [6, 7], [8, 7]],
        intro: [
            ['hank', 'Truck is loaded, up at the loop. I drive. You keep the white cars off me.'],
            ['hank', 'If they touch the load, touch them back.'],
        ],
        stages: [
            { do: 'spawn', cars: [{ kind: 'flatbed', at: [8, 6, 'road5'], a: Math.PI / 2, team: 'friend', as: 'hank' }] },
            { do: 'goto', text: 'Drive to Hank\'s truck', at: [8, 6, 'road5'], r: 90 },
            {
                do: 'escort', text: 'Ram the white cars off Hank\'s truck', every: 7,
                target: { is: 'hank', kind: 'flatbed', name: 'Hank', hp: 320, speed: 140, route: [[8, 6, 'road5'], [8, 7, 'road4'], [8, 8, 'road3'], [8, 8, 'road8'], [7, 8, 'road1'], [7, 8, 'road0']] },
                foes: { kind: 'vossedan', n: 4 },
                say: [['voss', 'Good evening, Hank. You are carrying something of mine.'], ['hank', 'It has June\'s name on it.'], ['voss', 'So does my top floor.']],
                bark: [['lost', 'hank', 'I will wait. I am good at it.'], ['low', 'hank', 'They are chewing on the load. Hit them.', 'worried'], ['seen', 'hank', 'White car. Behind.']],
                fail: { dead: 'They stopped Hank\'s truck' },
            },
            {
                do: 'escort', text: 'Get Hank to the highway', every: 8, weather: 'fog',
                target: { is: 'hank', kind: 'flatbed', name: 'Hank', hp: 340, speed: 145, route: [[7, 8, 'road0'], [7, 8, 'road3'], [6, 8, 'road3'], [6, 8, 'road1'], [6, 7, 'road2'], [6, 7, 'road5'], 'road8', 'road0', 'road1'] },
                foes: [{ kind: 'vossuv', n: 2 }, { kind: 'vosstruck', n: 1 }, { kind: 'vossuv', n: 1 }],
                say: [['hank', 'Storm. Good. They hate dirt on the white.', 'happy']],
                bark: [
                    ['half', 'voss', 'I have more cars, Hank. I have so many cars.'],
                    ['low', 'hank', 'Straps are going. Now would be good.', 'worried'],
                    ['lost', 'hank', 'Where did you go.'],
                ],
                fail: { dead: 'They stopped Hank\'s truck' },
            },
            { do: 'goto', text: 'Switch the block on', at: 'breaker', heat: 0, weather: 'dust' },
        ],
        outro: [
            ['hank', 'Not a scratch on the copper. Plenty on you.', 'happy'],
            ['hank', 'Last mile tomorrow. My back is done. You drive the rig.'],
        ],
        reward: null,
    },
    {
        id: 'desert5', block: [6, 7], title: 'Lock seven', who: 'hank',
        lead: 'Get in the big rig',
        call: [['hank', 'Keys are in the rig. So is my lunch. Do not touch the lunch.']],
        car: 'bigrig', gates: [[6, 6], [6, 8], [7, 8], [6, 5]],
        intro: [
            ['hank', 'Voss put a barrier on every road to the substation.'],
            ['hank', 'She weighs forty tonnes and the brakes are a rumour. So do not stop.'],
        ],
        stages: [
            {
                do: 'pickup', text: 'Load the transformer', at: [7, 7, 'road8'], what: 'coil', wait: 1.2, r: 64,
                bark: [['near', 'hank', 'Back wall of the motel. Stop. Last time you do.']],
            },
            {
                do: 'smash', text: 'Drive through the Voss barriers', what: 'voss_barrier', label: 'barriers', ordered: true, r: 40, heat: 1, min: 50,
                targets: [[7, 7, 'road0'], [7, 6, 'road2'], [7, 6, 'road5'], [7, 5, 'road0'], [6, 5, 'road0'], [6, 5, 'road4'], [6, 6, 'road4'], [6, 6, 'road6']],
                spawn: [
                    { kind: 'patrol', at: { x: 7712, y: 7010 }, a: 0 }, { kind: 'patrol', at: { x: 7650, y: 6200 }, a: 0 },
                    { kind: 'patrol', at: { x: 6700, y: 6180 }, a: 0 },
                ],
                say: [['voice', 'Dear driver. The barrier ahead is stronger than you.', 'happy']],
                bark: [
                    ['count', 'voice', 'Dear driver. The next barrier is stronger than you.', 'happy'],
                    ['count', 'rook', 'All units. That lorry does not stop. Move your cars.'],
                    ['count', 'dispatch', 'Captain, orders are to block it.', 'worried'],
                    ['count', 'rook', 'With what, son?'],
                    ['count', 'hank', 'Somebody\'s gate. Somebody\'s flowerbed. Never mind.', 'happy'],
                    ['count', 'voice', 'Dear driver. Please stop. The barriers have families.', 'worried'],
                ],
            },
            { do: 'say', lines: [['hank', 'Voss parked a truck across my road.'], ['hank', 'That was a mistake.', 'happy']] },
            {
                do: 'ram', text: 'Push the Voss truck off the road', heat: 2,
                target: { kind: 'vosstruck', name: 'Voss truck', hp: 12, speed: 150, route: ['road9', 'road7', { x: 6976, y: 7500 }, 'road8', 'road6'] },
                bark: [['hit', 'hank', 'Again. He is leaning.', 'happy'], ['low', 'voss', 'Those trucks cost more than your town, Hank.']],
            },
            {
                do: 'goto', text: 'Bring the transformer home', at: 'desert_substation', r: 70,
                bark: [['near', 'rook', 'Whose transformer is that, driver?'], ['half', 'rook', 'All units, fall back. That is an order.']],
            },
            { do: 'heat', heat: 0 },
            { do: 'drop', text: 'Stop and plug it in', at: 'desert_substation', what: 'coil', wait: 1.4, r: 70 },
        ],
        outro: [
            ['rook', 'It says "property of June" on the side. Voss told me there was no June.', 'worried'],
            ['hank', 'He asked a question. That is new.'],
        ],
        outroScene: 'desert_done',
        reward: { car: 'coyote' },
    },

    // --- off the highway -------------------------------------------------------------------
    {
        id: 'desert_tumbleweed', block: [6, 6], title: 'Tumbleweed', who: 'hank', patrols: false,
        car: 'coyote', gates: [[6, 7], [7, 7]],
        intro: [
            ['hank', 'Built a buggy. Never timed it. There is a tumbleweed that does this loop.'],
            ['hank', 'It has the record. I would like that to change.'],
        ],
        stages: [
            {
                do: 'race', text: 'Beat the tumbleweed\'s time', time: 15, refill: 2, r: 110, laps: 3,
                route: ['road9', 'road3', [7, 6, 'road0'], [7, 7, 'road5'], [7, 7, 'road0'], [6, 7, 'road5'], [6, 7, 'road9'], [6, 7, 'road1'], 'road1', 'road6'],
                bark: [
                    ['half', 'hank', 'It is ahead of you. It is not even trying.'],
                    ['late', 'hank', 'You are losing to a bush.', 'worried'],
                ],
                fail: { time: 'The tumbleweed won' },
            },
            {
                do: 'stunt', text: 'Finish with a jump off the dune', ramps: [{ x: 6496, y: 6832 }], air: 0.6,
                say: [['hank', 'Last bit it jumps. Showing off. Take the ramp fast.']],
            },
            { do: 'goto', text: 'Switch the block on', at: 'breaker' },
        ],
        outro: [['hank', 'New record. I will tell it when it comes round.', 'happy']],
        reward: null,
    },
    {
        id: 'desert_derby', block: [8, 8], title: 'Rust', who: 'hank', patrols: false,
        car: 'hearse',
        intro: [
            ['hank', 'Demolition derby. Three cars. Last one moving wins the light.'],
            ['hank', 'You get the hearse. It came with the ground.'],
        ],
        stages: [
            {
                do: 'ram', text: 'Knock out the Accountant',
                target: { kind: 'wagon', name: 'The Accountant', hp: 8, speed: 160, paint1: '#8d8f94', route: [{ x: 8560, y: 8590 }, { x: 8810, y: 8610 }, { x: 8830, y: 8780 }, { x: 8640, y: 8850 }, { x: 8540, y: 8740 }] },
                say: [['hank', 'Grey one first. Does my taxes. Hit from the side.']],
                bark: [['hit', 'hank', 'That is for the late fee.', 'happy']],
            },
            {
                do: 'ram', text: 'Knock out the Sheriff\'s Mum',
                target: { kind: 'jeep', name: 'The Sheriff\'s Mum', hp: 10, speed: 195, paint1: '#c94f7c', route: [{ x: 8820, y: 8600 }, { x: 8560, y: 8600 }, { x: 8540, y: 8780 }, { x: 8700, y: 8860 }, { x: 8850, y: 8740 }] },
                say: [['hank', 'Now the pink one. Eighty-one years old. Do not go easy.']],
                bark: [['hit', 'hank', 'She is laughing. That is bad.', 'worried']],
            },
            {
                do: 'boss', text: 'Hit Big Rusty from the side', who: 'hank', name: 'Big Rusty', kind: 'monster', hp: 12, paint1: '#b4552d',
                route: [{ x: 8560, y: 8590 }, { x: 8810, y: 8610 }, { x: 8850, y: 8740 }, { x: 8640, y: 8850 }, { x: 8540, y: 8740 }],
                phases: [
                    { do: 'chase', time: 28, say: [['hank', 'Big Rusty. All front. Hit the side, or let him miss.']] },
                    { do: 'flee', speed: 165, say: [['hank', 'He is limping. Go get him.', 'happy']] },
                ],
            },
            { do: 'goto', text: 'Take your bow at the breaker', at: 'breaker' },
        ],
        outro: [
            ['hank', 'Keep the hearse. Nobody else wants to sit in it.'],
        ],
        reward: { car: 'hearse' },
    },
    {
        id: 'desert_oil', block: [7, 8], title: 'Oil', who: 'hank', patrols: false,
        car: 'firetruck', gates: [[8, 8], [8, 7], [7, 7]],
        intro: [
            ['hank', 'Pumps are on fire. Somebody in a white suit dropped a cigar.', 'worried'],
            ['hank', 'Fire engine is yours. Park close. The water does the rest.'],
        ],
        stages: [
            {
                do: 'hose', text: 'Stop beside each fire', fires: ['road9', { x: 7600, y: 8880 }, { x: 7840, y: 8880 }, 'road3'], soak: 2.4, heat: 0,
                bark: [['count', 'hank', 'One out. Smells like my cooking.'], ['count', 'hank', 'Good.'], ['count', 'hank', 'Last one. You are a natural. Moustache next.', 'happy']],
            },
            {
                do: 'outrun', text: 'The pipe is burning: outrun it', what: 'fire', speed: 190, lead: 360,
                route: ['road3', 'road5', 'road4', 'road1', [8, 8, 'road3'], [8, 7, 'road4'], [8, 7, 'road3'], [7, 7, 'road1'], [7, 7, 'road3'], [7, 7, 'road6'], [7, 7, 'road2']],
                say: [['hank', 'Pipe under the road has caught. Go. Go now.', 'angry']],
                bark: [['near', 'hank', 'I would not look back.', 'worried']],
            },
            {
                do: 'hose', text: 'Put the last fires out', fires: [[7, 7, 'road2'], 'road7', 'road8'], soak: 2.6, heat: 0,
                say: [['hank', 'It has burned itself tired. Three small ones on the way back.']],
            },
            { do: 'goto', text: 'Switch the block on', at: 'breaker' },
        ],
        outro: [['hank', 'You put out a lake of oil with a hose. I will tell people. They will not believe it.', 'happy']],
        reward: { paint: 'rust' },
    },
    {
        id: 'desert_mirage', block: [6, 8], title: 'Mirage', who: 'hank', patrols: false,
        gates: [[7, 8], [8, 8], [6, 7], [7, 7]],
        intro: [
            ['hank', 'There was a drive-in here. Nobody can find it any more.'],
            ['hank', 'They say at night you see its light. Drive at the light.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Drive to the light', what: 'skidlight', label: 'lights', ordered: true, r: 44, weather: 'fog',
                items: ['road8', 'road6', 'road3', [7, 8, 'road5'], [7, 8, 'road4'], [7, 8, 'road2'], [7, 7, 'road4'], [6, 7, 'road9'], [6, 7, 'road8'], 'road3', 'road9'],
                bark: [
                    ['count', 'hank', 'Just an old lamp. Keep looking.'],
                    ['count', 'hank', 'There. No. Over there.'],
                    ['count', 'hank', 'It does that.'],
                    ['count', 'hank', 'I chased it for a week once. Good week.', 'happy'],
                    ['count', 'hank', 'Wait. That one is not moving.'],
                ],
            },
            {
                do: 'goto', text: 'Look behind the dust', at: 'desert_drivein', r: 60, weather: 'clear',
                bark: [['near', 'hank', 'That is a screen. That is a real screen.', 'happy']],
            },
            {
                do: 'tow', text: 'Fetch the popcorn trailer', what: 'trailer', from: [8, 8, 'road8'], to: 'plaza', r: 74,
                say: [['hank', 'You cannot open without popcorn. The trailer is east of here.']],
                bark: [['half', 'hank', 'People are coming. They saw the light.'], ['lost', 'hank', 'The popcorn is getting away.']],
            },
            { do: 'goto', text: 'Start the film', at: 'breaker', stop: true },
        ],
        outro: [
            ['hank', 'Met my wife here. Third row. She hated the film.', 'happy'],
            ['hank', 'Go on. I will stay for the ending.'],
        ],
        reward: { paint: 'mirage' },
    },
];
