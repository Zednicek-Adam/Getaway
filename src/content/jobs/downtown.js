// Downtown. Everybody you helped, everything you learned, and June.
export default [
    {
        id: 'downtown1', block: [4, 5], title: 'Rush hour', who: 'june',
        lead: 'Cross into Downtown',
        call: [['june', 'It is me. The line stays up now. You are stuck with me.', 'happy']],
        gates: [[3, 5], [5, 5]],
        intro: [
            ['june', 'All eight locks are open. I would walk out, but it is sixty floors and they took my shoes.', 'happy'],
            ['june', 'The traffic lights here still know my voice. Touch the control posts and they are ours.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Drive through the control posts', what: 'fuse', label: 'posts', heat: 1,
                items: ['road7', 'road1', [5, 5, 'road2'], 'road2'],
                say: [['dispatch', 'All units, all units. Yes, all of them.', 'worried']],
                bark: [
                    ['count', 'june', 'One. Hello, crossing. Did you miss me?', 'happy'],
                    ['count', 'june', 'Two. They have sent the ordinary ones.'],
                    ['count', 'june', 'Three. Now the fast ones.', 'worried'],
                ],
            },
            {
                do: 'collect', text: 'Reach the last posts', what: 'fuse', label: 'posts', heat: 2,
                items: ['road4', [3, 5, 'road0'], [3, 5, 'road3']],
                say: [['rook', 'All units, suspect is heading north. No. The other north.']],
                bark: [
                    ['count', 'june', 'I have half of Downtown. Hold on, I am typing with one hand.'],
                    ['count', 'rook', 'I am sending them round the block. Some of them are not stupid.'],
                ],
            },
            {
                do: 'survive', text: 'Hold out while June takes over', time: 26, heat: 3,
                say: [['june', 'Thirty seconds. They have a helicopter. I do not like the helicopter.', 'worried']],
                bark: [['half', 'june', 'Use the Pulse if they get close. Ida would want you to.'], ['late', 'june', 'Nearly. Nearly. Password was "password". Unbelievable.']],
            },
            {
                do: 'escape', text: 'Shake them all off', heat: 2,
                say: [['june', 'Got it. Red for everybody. Green for you.', 'happy'], ['dispatch', 'We are at a red light, Captain. All of us.', 'worried']],
                bark: [['half', 'rook', 'Then wait for green, son. That is the law.', 'happy']],
            },
            { do: 'goto', text: 'Switch on Rush Hour Avenue', at: 'breaker', watch: false },
        ],
        outro: [
            ['june', 'I can see that street from here. First light on my side of the glass.', 'happy'],
            ['june', 'There are people at the barriers. Your people. Go and let them in.'],
        ],
        reward: null,
    },
    {
        id: 'downtown2', block: [3, 5], title: 'Friends in low places', who: 'june', patrols: false,
        lead: 'Drive to Friends Corner',
        call: [['june', 'A tugboat captain is shouting at a barrier. I like her already.', 'happy']],
        gates: [[5, 5]],
        intro: [
            ['june', 'Everybody you helped came to help back. Voss has them stuck behind five barriers.'],
            ['june', 'Break a barrier, get a friend. Best deal in town.', 'happy'],
        ],
        stages: [
            { do: 'spawn', cars: [
                { kind: 'barge', at: { x: 3096, y: 5296 }, a: 0, team: 'friend', as: 'pearl' },
                { kind: 'plough', at: { x: 3584, y: 6120 }, a: -Math.PI / 2, team: 'friend', as: 'otto' },
                { kind: 'bigrig', at: { x: 4608, y: 6120 }, a: -Math.PI / 2, team: 'friend', as: 'hank' },
                { kind: 'taxi', at: { x: 6120, y: 5950 }, a: Math.PI, team: 'friend', as: 'sol' },
                { kind: 'flamingo', at: { x: 5296, y: 5148 }, a: Math.PI / 2, team: 'friend', as: 'vivi' },
            ] },
            {
                do: 'smash', text: 'Break Pearl\'s barrier in the west', what: 'voss_barrier_side', label: 'barrier', r: 40, targets: [{ x: 3176, y: 5296 }],
                bark: [['near', 'pearl', 'Any time today, love. The tide is going out.']],
            },
            { do: 'clear', as: 'pearl' },
            { do: 'spawn', cars: [{ kind: 'barge', at: { x: 3110, y: 5296 }, a: 0, team: 'friend', ai: { type: 'follow', target: 'player', gap: 80 }, as: 'c1' }] },
            {
                do: 'smash', text: 'Break Otto\'s barrier in the south', what: 'voss_barrier', label: 'barrier', r: 40, targets: [{ x: 3584, y: 6050 }],
                say: [['pearl', 'Right behind you. I have not driven on land since May.', 'happy']],
                bark: [['near', 'otto', 'I could plough it. But they asked nicely, so I waited.']],
            },
            {
                do: 'goto', text: 'Pull up next to the plough', at: { x: 3600, y: 6010 }, r: 70, stop: true, watch: false,
                say: [['otto', 'The next ones are thicker. Take my plough. I will sit on the soup.', 'happy']],
            },
            { do: 'swap', car: 'plough', as: 'otto' },
            {
                do: 'smash', text: 'Plough through to Hank', what: 'voss_barrier', label: 'barrier', r: 40, targets: [{ x: 4608, y: 6050 }],
                bark: [['near', 'hank', 'I hear you. Stand clear. No. You stand clear.']],
            },
            { do: 'clear', as: 'hank' },
            { do: 'spawn', cars: [{ kind: 'bigrig', at: { x: 4608, y: 6110 }, a: -Math.PI / 2, team: 'friend', ai: { type: 'follow', target: 'player', gap: 180 }, as: 'c3' }] },
            {
                do: 'smash', text: 'Plough through to Sol in the east', what: 'voss_barrier_side', label: 'barrier', r: 40, targets: [{ x: 6040, y: 5950 }],
                spawn: [{ kind: 'vossedan', at: [4, 5, 'road3'], ai: { type: 'chase', keep: true } }, { kind: 'vossuv', at: [5, 5, 'road4'], ai: { type: 'chase', keep: true } }],
                say: [['voss', 'What a touching little parade. Stop it, please.'], ['hank', 'White cars. My turn.', 'happy']],
                bark: [['near', 'sol', 'No rush. I turned the meter off.', 'happy']],
            },
            { do: 'clear', as: 'sol' },
            { do: 'spawn', cars: [{ kind: 'taxi', at: { x: 6100, y: 5950 }, a: Math.PI, team: 'friend', ai: { type: 'follow', target: 'player', gap: 230 }, as: 'c4' }] },
            {
                do: 'smash', text: 'Plough through to Vivi in the north', what: 'voss_barrier', label: 'barrier', r: 40, targets: [{ x: 5296, y: 5220 }],
                spawn: [{ kind: 'vossuv', at: [5, 5, 'road3'], ai: { type: 'chase', keep: true } }, { kind: 'vossuv', at: [5, 5, 'road5'], ai: { type: 'chase', keep: true } }],
                bark: [['near', 'vivi', 'I got in first! I also got locked in first! Do not tell anyone!', 'happy']],
            },
            { do: 'clear', as: 'vivi' },
            { do: 'spawn', cars: [{ kind: 'flamingo', at: { x: 5296, y: 5170 }, a: Math.PI / 2, team: 'friend', ai: { type: 'follow', target: 'player', gap: 280 }, as: 'c5' }] },
            {
                do: 'ram', text: 'Ram the truck that blocks the convoy', target: { kind: 'vosstruck', at: [4, 5, 'road4'], route: [[4, 5, 'road4'], [4, 5, 'road8'], [3, 5, 'road7'], [3, 5, 'road5'], [3, 5, 'road6']], hp: 4, speed: 150 }, watch: false,
                say: [['voss', 'Then I shall park something larger in your way.'], ['otto', 'You are in a snow plough. He is snow.', 'happy']],
                bark: [['hit', 'hank', 'Again. He still has a bumper.', 'happy'], ['low', 'sol', 'My passenger is me and I am having a lovely time.', 'happy']],
            },
            {
                do: 'goto', text: 'Lead the convoy to Friends Corner', at: 'breaker', watch: false,
                say: [['vivi', 'Why are we going slowly? Is it a parade? I love parades.', 'happy'], ['june', 'I can see your headlights. All six of you. In a row.', 'happy']],
                bark: [['half', 'pearl', 'Keep the line tidy, children.', 'happy']],
            },
        ],
        outro: [
            ['moss', 'I leave you alone for one evening and you come back with a lorry.', 'happy'],
            ['june', 'Rook is at Guard Parade. He is about to do something brave. Go and stand next to him.', 'worried'],
        ],
        reward: null,
    },
    {
        id: 'downtown3', block: [3, 4], title: 'Change of guard', who: 'rook', patrols: false,
        lead: 'Meet Rook at Guard Parade',
        call: [['rook', 'I have written a speech. It is short. I would like to live through it.']],
        gates: [[4, 4], [3, 3]],
        intro: [
            ['rook', 'My officers still think you are the problem. I will tell them at two posts, in person.'],
            ['rook', 'Voss would rather I did not. Keep his cars off me and I will do the talking.'],
        ],
        stages: [
            { do: 'spawn', cars: [{ kind: 'rook', at: 'road8', a: Math.PI, team: 'friend', as: 'ally' }] },
            { do: 'goto', text: 'Pull up beside Captain Rook', at: 'road8', r: 90 },
            {
                do: 'escort', text: 'Protect Rook on the way to the avenue', every: 6,
                target: { is: 'ally', kind: 'rook', name: 'Rook', hp: 300, speed: 175, route: ['road8', 'road4', [3, 5, 'road1'], [3, 5, 'road8'], [4, 5, 'road3'], [4, 5, 'road9'], [4, 5, 'road0']] },
                foes: [{ kind: 'vossedan', n: 3 }],
                say: [['rook', 'Side by side. I have only ever seen the back of you.'], ['voss', 'Captain, you are throwing away a pension.']],
                bark: [
                    ['seen', 'rook', 'White car. I have always wanted to say "hit it".', 'happy'],
                    ['half', 'rook', 'You brake late. I always told them you brake late.'],
                    ['low', 'rook', 'I am losing pieces. Some of them were mine.', 'worried'],
                ],
                fail: { dead: 'They stopped Captain Rook' },
            },
            { do: 'say', lines: [
                ['rook', 'This is Rook. I chased the wrong car for eight districts. Stand down.'],
                ['dispatch', 'Say again, Captain?', 'worried'],
                ['rook', 'The one in white is the thief. He stole the light.'],
            ] },
            { do: 'spawn', cars: [
                { kind: 'patrol', at: [4, 5, 'road9'], a: -Math.PI / 2, team: 'friend', ai: { type: 'follow', target: 'player', gap: 110 }, as: 'p1' },
                { kind: 'patrol', at: [4, 5, 'road1'], a: Math.PI, team: 'friend', ai: { type: 'follow', target: 'player', gap: 170 }, as: 'p2' },
            ] },
            {
                do: 'escort', text: 'Bring Rook back to Guard Parade', every: 6,
                target: { is: 'ally', kind: 'rook', name: 'Rook', hp: 320, speed: 180, route: [[4, 5, 'road0'], [4, 5, 'road4'], [3, 5, 'road6'], [3, 5, 'road2'], 'road3', 'road7', { x: 3920, y: 4700 }, 'road8'] },
                foes: [{ kind: 'vossedan', n: 2 }, { kind: 'vossuv', n: 2 }],
                say: [['dispatch', 'Two and seven are with you, Captain. And with, um. The other one.', 'happy']],
                bark: [['seen', 'voss', 'Then I shall use my own police. They are better dressed.'], ['half', 'rook', 'Nine cars behind us and I am not chasing anybody. Peaceful.', 'happy']],
                fail: { dead: 'They stopped Captain Rook' },
            },
            { do: 'heat', heat: 0 },
            {
                do: 'pulsehit', text: 'Pulse the cars on the parade ground', watch: false,
                targets: [
                    { kind: 'vossuv', at: { x: 3330, y: 4760 }, ai: { type: 'chase', keep: true } }, { kind: 'vossuv', at: { x: 3560, y: 4790 }, a: Math.PI },
                    { kind: 'vossuv', at: { x: 3760, y: 4720 }, a: Math.PI }, { kind: 'vossuv', at: 'road2', ai: { type: 'chase', keep: true } },
                ],
                say: [['rook', 'Four left, on my own parade ground. That is just rude.', 'angry']],
                bark: [['count', 'rook', 'One.'], ['count', 'rook', 'I should have bought one of those.', 'happy']],
            },
            { do: 'goto', text: 'Switch on Guard Parade', at: 'breaker', watch: false },
        ],
        outro: [
            ['dispatch', 'All units to all units. We have changed sides. It feels nice.', 'happy'],
            ['rook', 'Keep one of the cars. You have earned a siren.'],
        ],
        reward: { car: 'interceptor' },
    },
    {
        id: 'downtown4', block: [3, 3], title: 'Glass ceiling', who: 'june', patrols: false,
        lead: 'Drive to the parking house',
        call: [['june', 'There is a storm on top of the tower. And me. Mostly the storm.', 'worried']],
        gates: [[4, 3], [4, 4]], weather: 'storm',
        intro: [
            ['june', 'The lift is dead. Its cable box is in the car park below, out in the storm.', 'worried'],
            ['june', 'There are two ramps down there. Sol told me what you do with ramps.', 'happy'],
        ],
        stages: [
            {
                do: 'stunt', text: 'Jump off both car park ramps', ramps: [{ x: 3424, y: 3752 }, { x: 3728, y: 3752 }], air: 0.45,
                say: [['june', 'The box is on top of the pole. Hit it in the air. Full speed.']],
                bark: [['count', 'june', 'I saw that! I can see you from up here! Again!', 'happy']],
            },
            {
                do: 'pulsehit', text: 'Knock out the drones with the Pulse',
                targets: [
                    { kind: 'drone', at: { x: 3330, y: 3690 }, ai: { type: 'chase', keep: true } }, { kind: 'drone', at: { x: 3576, y: 3840 }, ai: { type: 'chase', keep: true } },
                    { kind: 'drone', at: { x: 3820, y: 3690 }, ai: { type: 'chase', keep: true } },
                ],
                say: [['voice', 'You are parked illegally. In the air.', 'worried'], ['june', 'Drones. Oh, I designed those. They hate the Pulse. I made sure.', 'happy']],
            },
            { do: 'power', at: { x: 3576, y: 3736 }, r: 240 },
            { do: 'camera', at: { x: 3576, y: 3736 }, zoom: 1.2, time: 1.2 },
            {
                do: 'relight', text: 'Carry the lightning to the tower', spark: 9,
                lamps: ['road8', { x: 3904, y: 3264 }, [4, 3, 'road9'], [4, 3, 'road5'], [4, 3, 'road0'], [4, 3, 'road8'], [4, 3, 'road4'], [4, 4, 'nw']],
                say: [['june', 'It hit the box! It is in your car! Bring it here, before it goes out!', 'worried']],
                bark: [['count', 'june', 'You are driving a lightning bolt. Moss will be so angry.', 'happy'], ['half', 'voss', 'Lightning. Well. You can hardly send a bill for lightning.']],
                fail: { spark: 'The lightning faded' },
            },
            {
                do: 'stunt', text: 'Last jump: the ramp by the tower', ramps: [{ x: 4448, y: 4416 }], air: 0.5,
                say: [['june', 'The socket is on the tower. Up the ramp. Aim for the big ugly eye.']],
            },
            {
                do: 'goto', text: 'Get out and light the parking house', at: 'breaker',
                spawn: [{ kind: 'vossuv', at: [4, 4, 'road3'], ai: { type: 'chase', keep: true } }, { kind: 'vossedan', at: [4, 4, 'road0'], ai: { type: 'chase', keep: true } }],
                say: [['june', 'The lift moved! Down! That is the right direction!', 'happy'], ['voss', 'Miss June. Please get out of my lift.', 'angry']],
                bark: [['half', 'june', 'Fifty-two. Fifty-one. It is a very slow lift.']],
            },
        ],
        outro: [
            ['june', 'Floor forty. There is music in here. It is his music. It is him, singing.', 'worried'],
            ['june', 'Be at the front door when I get there. Please be at the front door.'],
        ],
        reward: null,
    },
    {
        id: 'downtown5', block: [4, 3], title: 'Shotgun', who: 'june', patrols: false,
        lead: 'Go and get your sister',
        call: [['june', 'Floor nineteen. I have not sat in a car for four months. Is it clean?', 'happy']],
        gates: [[4, 4]], weather: 'storm',
        intro: [
            ['june', 'Floor nine. There are two white cars by the door. I can see their little lights.', 'worried'],
            ['moss', 'Then go and switch their little lights off.', 'angry'],
        ],
        stages: [
            {
                do: 'pulsehit', text: 'Clear the cars from the tower door',
                targets: [{ kind: 'vossuv', at: { x: 4540, y: 4960 }, a: 0 }, { kind: 'vossuv', at: { x: 4690, y: 4960 }, a: Math.PI }, { kind: 'vossedan', at: [4, 4, 'road1'], ai: { type: 'chase', keep: true } }],
                bark: [['near', 'june', 'Floor three. I can hear your engine.', 'happy'], ['count', 'june', 'Floor two.']],
            },
            { do: 'heat', heat: 0 },
            { do: 'pickup', text: 'Stop at the door for June', at: 'voss_tower', who: 'june', r: 60, watch: false },
            { do: 'scene', id: 'june_free' },
            {
                do: 'goto', text: 'Take June home', at: [4, 5, 'road0'], watch: false, r: 70,
                say: [['june', 'You kept the air freshener. It was awful then, too.', 'happy']],
                bark: [['near', 'june', 'Wait. Why did the tower just go quiet?', 'worried']],
            },
            { do: 'scene', id: 'long_night' },
            {
                do: 'outrun', text: 'Outrun the dark', what: 'dark', speed: 234, lead: 380, music: 'finale',
                route: [[4, 5, 'road0'], [4, 6, 'road0'], [3, 6, 'road0'], [2, 6, 'road0'], [2, 5, 'road0'], [3, 5, 'road0']],
                say: [['june', 'It is burning every line behind us. Drive. Drive drive drive.', 'worried']],
                bark: [
                    ['near', 'june', 'Do not look in the mirror. I am looking. Do not look.', 'worried'],
                    ['half', 'june', 'That was Old Town. That was home. Keep going.', 'worried'],
                ],
            },
            {
                do: 'outrun', text: 'Beat the dark to the breaker', what: 'dark', speed: 216, lead: 400,
                route: [[3, 5, 'road0'], [3, 5, 'road5'], [3, 4, 'road3'], [2, 4, 'road4'], [2, 4, 'road3'], [2, 3, 'road3'], [2, 3, 'road2'], [3, 3, 'road6'], [3, 3, 'road8'], 'road9', 'road8', 'job'],
                say: [['june', 'It runs along the wires. If I pull one breaker, it stops there.'], ['june', 'Shotgun Mile. North. I built that one. I know where it hurts.']],
                bark: [
                    ['near', 'june', 'Closer than I would like! Much closer!', 'worried'],
                    ['half', 'june', 'You drive better than you used to. I was going to wait to say it.', 'happy'],
                ],
            },
        ],
        outro: [
            ['june', 'It stopped. It stopped right at our bumper. Breathe. You too.', 'worried'],
            ['june', 'He has one switch left, on the plaza. So do we.', 'angry'],
        ],
        reward: null,
    },
    {
        id: 'downtown6', block: [4, 4], title: 'The last switch', who: 'june',
        lead: 'Finish it on Voss Plaza',
        call: [['june', 'I am staying in the car. Do not even start.']],
        weather: 'storm', patrols: false, start: 'job', // the plaza is closed off, so be inside
        intro: [
            ['voss', 'You brought her back. How thoughtful. I was just turning off the last of it.'],
            ['june', 'His car is the switch. The whole Long Night runs from its battery. Stop the car.', 'angry'],
        ],
        stages: [
            { do: 'give', who: 'june' },
            { do: 'gate', at: 'road0', open: false }, { do: 'gate', at: 'road1', open: false },
            { do: 'gate', at: 'road2', open: false }, { do: 'gate', at: 'road3', open: false },
            { do: 'spawn', cars: [
                { kind: 'barge', at: { x: 4130, y: 4608 }, a: 0, team: 'friend' }, { kind: 'plough', at: { x: 4608, y: 4136 }, a: Math.PI / 2, team: 'friend' },
                { kind: 'bigrig', at: { x: 4608, y: 5090 }, a: -Math.PI / 2, team: 'friend' }, { kind: 'flamingo', at: { x: 5080, y: 4580 }, a: Math.PI, team: 'friend' },
                { kind: 'taxi', at: { x: 5080, y: 4640 }, a: Math.PI, team: 'friend' }, { kind: 'rook', at: { x: 4570, y: 5090 }, a: -Math.PI / 2, team: 'friend' },
            ] },
            {
                do: 'smash', text: 'Smash the four cable boxes', what: 'vossbox', label: 'boxes', targets: ['road7', 'road4', 'road6', 'road5'], heat: 0, watch: false,
                spawn: [{ kind: 'vossedan', at: 'road1', ai: { type: 'chase', keep: true } }, { kind: 'vossedan', at: 'road0', ai: { type: 'chase', keep: true } }],
                say: [['june', 'Four boxes round the plaza feed him. Take them off first.'], ['rook', 'All roads out are closed. Friends of yours are parked in them.']],
                bark: [['count', 'pearl', 'He is not getting past me, love.'], ['count', 'otto', 'Nor me. I have soup.', 'happy'], ['count', 'hank', 'Road is shut. I am the road.']],
            },
            {
                do: 'boss', text: 'Stop Voss: ram him, pulse him', who: 'voss', name: 'Victor Voss', kind: 'vosslimo', hp: 21, music: 'boss', hint: 'pulse',
                route: ['road7', 'road4', 'road6', 'road5'],
                phases: [
                    { do: 'flee', speed: 205, say: [['voss', 'I will not be long. Then it will be very quiet.'], ['june', 'He is running. Hit him from behind.', 'angry']] },
                    { do: 'chase', time: 45, say: [['voss', 'You have dented my car. Nobody dents my car.', 'angry'], ['june', 'Now he is coming for us. Side, not nose. Or pulse him first!', 'worried']] },
                    { do: 'flee', speed: 195, spawn: [{ kind: 'vossuv', ai: { type: 'chase', keep: true } }, { kind: 'vossuv', ai: { type: 'chase', keep: true } }], say: [['voss', 'Do you know what light is worth?', 'angry'], ['june', 'Nothing. It was always free, you walnut.', 'angry']] },
                ],
                bark: [['hit', 'june', 'Again! Sorry. That was fun. Again!', 'happy'], ['low', 'june', 'His lights are flickering. One more like that.']],
            },
            { do: 'heat', heat: 0 },
            { do: 'weather', weather: 'clear' },
            {
                do: 'goto', text: 'Switch on the last lamp by hand', at: 'breaker', stop: true, r: 50, music: 'dawn', watch: false,
                say: [['june', 'One lamp left. The old one. Mum used to meet us under it.'], ['june', 'You do it. I will hold the torch.', 'happy']],
                bark: [['near', 'moss', 'Whole city is watching, you two. No pressure.', 'happy']],
            },
        ],
        outro: [['june', 'Go on, then. Light it.', 'happy']],
        outroScene: 'ending',
        reward: { car: 'blackout' },
    },

    // --- while you are here ------------------------------------------------------------------
    {
        id: 'downtown_courier', block: [5, 3], title: 'Courier', who: 'nino', patrols: false,
        gates: [[5, 4], [6, 3]],
        intro: [
            ['nino', 'My cousin the courier has a cold. So: three parcels, three rules. Please.', 'worried'],
            ['nino', 'The first must not break. The second must not be late. The third must not be seen.'],
        ],
        stages: [
            {
                do: 'deliver', text: 'Parcel one: do not break it', at: [4, 5, 'road8'], what: 'cake', fragile: 4, stop: true,
                say: [['nino', 'Wedding cake. Five floors. The groom is sugar. So is his knee.']],
                bark: [['hit', 'nino', 'Which floor was that? Not the third. Say not the third.', 'worried'], ['near', 'nino', 'I can hear the band. They are stalling.']],
                fail: { broke: 'It is a pudding now' },
            },
            { do: 'pickup', text: 'Parcel two: get the hot bread', at: [4, 5, 'road6'], what: 'bread', wait: 0.5 },
            {
                do: 'goto', text: 'Parcel two: do not be late', at: [7, 3, 'road4'], time: 26, stop: true, r: 56,
                say: [['nino', 'To the ferry! The captain eats at two and he is a baby about it.', 'worried']],
                bark: [['late', 'nino', 'They are untying the rope!', 'worried'], ['half', 'nino', 'Hot bread waits for nobody.']],
                fail: { time: 'The ferry left hungry' },
            },
            {
                do: 'sneak', text: 'Parcel three: do not be seen', at: 'road1', r: 54, hint: 'lights',
                guards: [
                    { kind: 'patrol', path: [[6, 3, 'road1'], 'road4'], speed: 70 },
                    { kind: 'patrol', path: ['road0', 'road6'], speed: 64 }, { kind: 'cop', path: [{ x: 5640, y: 4060 }, { x: 5640, y: 3950 }, { x: 5668, y: 3950 }, { x: 5668, y: 4060 }], speed: 36 },
                ],
                say: [['nino', 'A love letter to the police radio lady. She must not know who from.', 'worried']],
                bark: [['half', 'nino', 'I rhymed "dispatch" with "patch". Do you think it is too much?', 'worried']],
            },
            { do: 'goto', text: 'All delivered: light the block', at: 'breaker', watch: false },
        ],
        outro: [
            ['dispatch', 'All units. Has anybody here been compared to a warm bun?', 'happy'],
            ['nino', 'I need to sit down.', 'happy'],
        ],
        reward: null,
    },
    {
        id: 'downtown_metro', block: [5, 4], title: 'Metro', who: 'vivi', patrols: false,
        gates: [[5, 3], [5, 5]],
        intro: [
            ['vivi', 'So I beat everybody in this city, right? Everybody. Except one. The number four metro.'],
            ['vivi', 'It does five laps, you do three of the big one. It crosses your road. It does not brake. Go go go!', 'happy'],
        ],
        stages: [
            { do: 'goto', text: 'Line up with the metro', at: { x: 5304, y: 4660 }, r: 60, watch: false },
            {
                do: 'race', text: 'Three laps before the metro does five', time: 66, laps: 3, r: 100, watch: false,
                route: [
                    { x: 5304, y: 4600 }, { x: 5304, y: 4300 }, { x: 5632, y: 4280 }, { x: 5952, y: 4300 }, { x: 5952, y: 4580 }, { x: 5632, y: 4600 },
                    { x: 5304, y: 4640 }, { x: 5304, y: 4910 }, { x: 5632, y: 4928 }, { x: 5952, y: 4910 }, { x: 5952, y: 4640 }, { x: 5632, y: 4600 },
                ],
                spawn: [{ kind: 'metro', x: 5424, y: 4496, a: -Math.PI / 2, ai: { type: 'rail', loop: true, speed: 121, route: [
                    { x: 5424, y: 4496 }, { x: 5452, y: 4428 }, { x: 5520, y: 4400 }, { x: 5744, y: 4400 }, { x: 5812, y: 4428 }, { x: 5840, y: 4496 },
                    { x: 5840, y: 4720 }, { x: 5812, y: 4788 }, { x: 5744, y: 4816 }, { x: 5520, y: 4816 }, { x: 5452, y: 4788 }, { x: 5424, y: 4720 }] } }],
                bark: [
                    ['half', 'vivi', 'One lap! It is on time! It is always on time, I hate it!', 'angry'],
                    ['late', 'voice', 'The train to victory is departing. Mind the gap.', 'happy'],
                    ['hit', 'vivi', 'That was the train! You do not hit the train! The train hits you!', 'worried'],
                ],
                fail: { time: 'The metro was on time' },
            },
            { do: 'goto', text: 'Take the win to the breaker', at: 'breaker', watch: false, say: [['voice', 'We apologise. The number four was beaten by a car.', 'worried']] },
        ],
        outro: [['vivi', 'You beat a TRAIN. I am telling everyone. I am telling the train.', 'happy']],
        reward: null,
    },
    {
        id: 'downtown_bank', block: [5, 5], title: 'Bank holiday', who: 'moss',
        car: 'limo', gates: [[5, 4]],
        intro: [
            ['moss', 'City Bank keeps a paper bill for every light Voss ever sold. A whole city, in debt for lamps.'],
            ['moss', 'Pearl, Otto and Vivi are inside. You are the getaway. One last classic, for old times.', 'happy'],
        ],
        stages: [
            {
                do: 'pickup', text: 'Pull up at the bank for Pearl', at: 'dt_bank', who: 'pearl', watch: false, r: 56,
                say: [['moss', 'Engine running, eyes forward. Like we have done this before.']],
            },
            {
                do: 'pickup', text: 'Otto took the wrong door: get him', at: 'alley', who: 'otto', r: 56, time: 24,
                say: [['pearl', 'Two bags. Otto has the third. Otto went left. It was right.'], ['voice', 'The bank is being robbed. Please form a queue.', 'worried']],
                fail: { time: 'Otto was caught' },
            },
            {
                do: 'pickup', text: 'Get Vivi on the corner', at: 'road5', who: 'vivi', r: 56, time: 24, heat: 1,
                say: [['otto', 'I said sorry to the guard. He held the door for me.', 'happy']],
                bark: [['near', 'vivi', 'I am the one running! With the bag! In heels!', 'happy']],
                fail: { time: 'Vivi was caught' },
            },
            {
                do: 'stunt', text: 'Jump the square to lose the pack', ramps: [{ x: 5488, y: 5856 }], air: 0.45, heat: 2,
                say: [['vivi', 'There is a ramp on the square! I am only saying! A ramp!', 'happy'], ['otto', 'This is a limousine.', 'worried']],
                bark: [['count', 'pearl', 'My stomach is still up there.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose the police, classic style', heat: 2,
                say: [['moss', 'Now lose them. Corners. You know the song.', 'happy']],
                bark: [['half', 'otto', 'I found a bill for my own porch lamp. From 1987.', 'angry']],
            },
            { do: 'goto', text: 'Bring the bills to the breaker', at: 'breaker', watch: false, say: [['moss', 'Bring them to the square. I have matches.']] },
        ],
        outro: [
            ['pearl', 'Forty thousand bills. They burn lovely, considering who wrote them.', 'happy'],
            ['moss', 'And that, everybody, is the last time I rob a bank. Probably.', 'happy'],
        ],
        reward: { paint: 'gold' },
    },
];
