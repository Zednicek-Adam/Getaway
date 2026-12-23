// Frosthill. No power means no heat, so everything here is about keeping people warm. Otto drives the plough and talks to it.
// Nobody is after you here: patrols look the other way and a chase from before is over
const quiet = { watch: false, heat: 0 };

export default [
    {
        id: 'frost1', block: [1, 2], title: 'Black ice', who: 'otto', lead: 'Meet Otto at the frozen lake',
        call: [['moss', 'Up the hill now. Look for a beard. Otto is behind it.']],
        intro: [
            ['otto', 'You came in that? On those tyres? Good. I like brave people, they are warm company.', 'happy'],
            ['otto', 'My firewood slid out onto the lake. Before you fetch it, learn to slide on purpose.'],
        ],
        stages: [
            {
                ...quiet, do: 'goto', text: 'Drive out onto the ice', at: { x: 1564, y: 2530 }, r: 90,
                say: [['otto', 'It holds my plough. It will hold you.']],
            },
            {
                ...quiet, do: 'drift', text: 'Slide in circles on the ice', amount: 14,
                say: [['otto', 'Point where you want to go, then wait. Ice is slow, like my brother.']],
                bark: [['half', 'otto', 'Ha! You dance like the plough.', 'happy']],
            },
            {
                ...quiet, do: 'collect', text: 'Fetch the firewood off the ice', what: 'logs', label: 'logs',
                items: [{ x: 1430, y: 2440 }, { x: 1640, y: 2390 }, { x: 1740, y: 2560 }, { x: 1590, y: 2690 }, { x: 1400, y: 2600 }, { x: 1520, y: 2540 }, { x: 1700, y: 2660 }, { x: 1380, y: 2510 }],
                say: [['otto', 'Now the wood. Turn early. Then turn earlier than that.']],
                bark: [['count', 'otto', 'One warm evening.'], ['count', 'otto', 'Two warm evenings.'], ['count', 'otto', 'That one is damp. Take it, I have a cousin.', 'happy']],
            },
            {
                ...quiet, do: 'goto', text: 'The ice is cracking, get off it', at: 'plaza', r: 60, time: 12, fail: 'You fell in',
                say: [['otto', 'Hm. That noise. That is not a good noise. Drive.', 'worried']],
            },
            { ...quiet, do: 'drop', text: 'Bring the wood to the houses', at: 'road6', what: 'logs', say: [['otto', 'It only cracks when it likes you. Six houses need that wood.']] },
            { ...quiet, do: 'goto', text: 'Drive to the breaker', at: 'breaker', say: [['otto', 'Now the lamps, so I can find my gloves.']] },
        ],
        outro: [['otto', 'Heat, light, and nobody drowned. That is a good evening on this hill.', 'happy']],
    },
    {
        id: 'frost2', block: [0, 2], title: 'Plough on', who: 'otto', car: 'plough', lead: 'Drive to the lodge',
        call: [['otto', 'Come to the lodge. I will let you drive her. Wipe your shoes.']],
        intro: [
            ['otto', 'The lodge is a hospital now, forty beds, and the road to it is gone under the snow.', 'worried'],
            ['otto', 'Take the plough. Her name is Hilda. Do not brake for snow, it hurts her feelings.'],
        ],
        stages: [
            {
                ...quiet, do: 'smash', text: 'Clear the snow off the road', what: 'snowpile', label: 'cleared',
                targets: ['road2', 'road6', 'ne', 'road8', 'road3', 'nw', 'road9', 'road0', 'road7', 'road4'],
                say: [['otto', 'Straight through the middle. She likes that.']],
                bark: [['count', 'otto', 'Hilda says thank you.', 'happy'], ['half', 'otto', 'Somebody\'s fence. We will say it was the wind.']],
            },
            {
                ...quiet, do: 'smash', text: 'Clear the way for the ambulance', what: 'snowpile', label: 'cleared', time: 34, fail: 'The ambulance got stuck',
                targets: ['road1', [1, 2, 'road6'], [1, 2, 'road4'], [1, 2, 'road9'], [1, 2, 'road2']],
                say: [['otto', 'The ambulance is coming round the lake. Open the road first.', 'worried']],
                bark: [['late', 'otto', 'I can see its lamps. Faster, Hilda.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose the police', heat: 1, cops: 0, spawn: [{ kind: 'patrol', at: [1, 2, 'road5'], ai: 'patrol' }, { kind: 'patrol', at: [1, 2, 'road0'], ai: 'patrol' }],
                say: [['dispatch', 'We have a stolen snowplough. It is not going very fast.'], ['otto', 'Let them push. Hilda weighs four of them.', 'happy']],
                bark: [['hit', 'otto', 'That was a police car. She did not even notice.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Park Hilda at the lodge breaker', at: 'breaker' },
        ],
        outro: [['otto', 'Forty beds, forty warm feet. Eighty. Eighty warm feet.', 'happy']],
    },
    {
        id: 'frost3', block: [0, 1], title: 'Tow the line', who: 'otto', lead: 'Drive up Tow Rope Hill',
        call: [['otto', 'Three cars stuck in the snow, with people in them. Bring your bumper.', 'worried']],
        intro: [
            ['otto', 'I gave your car a tow hook. Drive up close to somebody and it grabs on by itself.'],
            ['otto', 'Take them to the lodge, one at a time, before their coffee freezes.'],
        ],
        stages: [
            {
                ...quiet, do: 'tow', text: 'Tow the first car to the lodge', what: 'stranded', from: 'road8', to: [0, 2, 'road3'],
                say: [['otto', 'Gently. You are pulling a family, not a tooth.']],
                bark: [['lost', 'otto', 'You lost them. Go back, they are waving.', 'worried'], ['half', 'otto', 'They are singing in there. It is awful.', 'happy']],
            },
            {
                ...quiet, do: 'tow', text: 'Tow the teacher off the lake road', what: 'stranded', from: [1, 2, 'road0'], to: [0, 2, 'road3'], time: 60, fail: 'The teacher walked home',
                say: [['otto', 'Next, the teacher. She has marked homework in there for five hours.']],
            },
            {
                ...quiet, do: 'tow', text: 'Fetch the last one from the top', what: 'scoops', from: 'road1', to: [0, 2, 'road3'], time: 75, fail: 'He sold out and left',
                say: [['otto', 'Last one, top of the hill. It is... that is an ice cream van.', 'worried'], ['otto', 'In December. On a mountain. Pull him out, I have questions.']],
                bark: [['half', 'otto', 'He asks if you want sprinkles.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Drive back up to the breaker', at: 'breaker', say: [['otto', 'He sold eleven ice creams tonight. I do not understand people.']] },
        ],
        outro: [['otto', 'All warm, all inside. I had the pistachio.', 'happy']],
    },
    {
        id: 'frost4', block: [1, 1], title: 'White out', who: 'otto', weather: 'blizzard', gates: [[1, 0]], lead: 'Drive up to Avalanche Pass',
        call: [['otto', 'Voss men are blasting on the pass. Under all that snow.', 'angry']],
        intro: [
            ['otto', 'They blast in five minutes. There are still two up there, a skier and Professor.', 'worried'],
            ['otto', 'Professor is the rescue dog. Yes, I know. Somebody has to rescue him sometimes.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Pick up the skier at the top road', at: [1, 0, 'road1'], who: 'frost_2', time: 40, fail: 'They started blasting' },
            { ...quiet, do: 'pickup', text: 'Now the dog, he is by the pines', at: [1, 0, 'road5'], who: 'dog', time: 34, fail: 'They started blasting', say: [['otto', 'He sits where he last saw a sausage. Look for a dog who is waiting.']] },
            {
                ...quiet, do: 'outrun', text: 'Outrun the avalanche', what: 'snow', speed: 172,
                route: [[1, 0, 'road5'], [1, 0, 'road6'], [1, 0, 'road8'], [1, 0, 'road2'], 'road1', 'road5', 'sw', 'road9', 'road6', [1, 2, 'road9'], [1, 2, 'road2'], [1, 2, 'road5'], [1, 2, 'road8'], [1, 2, 'road3'], [1, 3, 'road4'], [1, 3, 'road0']],
                say: [['voice', 'Voss Power is moving a mountain for you. Please stand clear.', 'happy'], ['otto', 'That is the whole hill. DRIVE.', 'worried']],
                bark: [['near', 'otto', 'Do not look in the mirror.', 'worried'], ['half', 'otto', 'Past the lake. It has to stop at the lake. I think.', 'worried']],
            },
            {
                ...quiet, do: 'smash', text: 'Dig out the road to the station', what: 'snowpile', label: 'dug out',
                targets: [[1, 2, 'road9'], 'road6', 'road9', 'road0', 'se'],
                say: [['otto', 'Quiet. Listen. It stopped. And it buried my pass.']],
                bark: [['half', 'otto', 'Professor is helping. He is barking at the snow.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Drive to the breaker', at: 'breaker' },
        ],
        outro: [['otto', 'He wants to ride with you from now on. I said no. He is thinking about it.', 'happy']],
    },
    {
        id: 'frost5', block: [2, 1], title: 'Lock three', who: 'otto', lead: 'Drive up to Power Hill',
        call: [['otto', 'There is a boy at the lodge. His breathing machine is on a battery.', 'worried']],
        intro: [
            ['otto', 'The clinic is up here beside the substation. No power in either, until you fix that.'],
            ['otto', 'The ambulance leaves the lodge with the boy. Voss men are on the road. Stay beside it.', 'worried'],
        ],
        stages: [
            { ...quiet, do: 'goto', text: 'Meet the ambulance at the lodge', at: [0, 2, 'road8'] },
            { do: 'spawn', cars: [{ kind: 'ambulance', at: [0, 2, 'road3'], a: 0, as: 'ambulance', team: 'friend' }] },
            {
                do: 'escort', text: 'Protect the ambulance', every: 8,
                target: { is: 'ambulance', route: [[0, 2, 'road3'], [0, 2, 'road1'], [1, 2, 'road4'], [1, 2, 'road2'], [1, 2, 'road5'], [1, 2, 'road1'], [2, 2, 'road3'], [2, 2, 'road5'], [2, 2, 'road7'], [2, 2, 'road1'], 'road1'], hp: 150, speed: 150, name: 'Ambulance' },
                foes: [{ kind: 'vossedan', n: 3 }],
                say: [['otto', 'White cars mean Voss. Hit them before they hit her.']],
                bark: [['seen', 'otto', 'There is one. Off the road with him.', 'angry'], ['low', 'otto', 'She cannot take much more. Get between them.', 'worried'], ['half', 'otto', 'The boy is called Emil. He wants to know who is winning.']],
            },
            { do: 'spawn', cars: [{ kind: 'rook', x: 2944, y: 1800, a: Math.PI * 0.75, as: 'rook', team: 'friend', ai: 'park' }, { kind: 'riot', x: 2880, y: 1760, a: 0, as: 'block', ai: 'park' }] },
            {
                do: 'say', hold: true, lines: [
                    ['rook', 'End of the road. Step out, please. You drive very well, and you are under arrest.'],
                    ['otto', 'There is a boy in that ambulance who cannot breathe, you walrus.', 'angry'],
                    ['rook', 'Nobody told me about a boy.', 'worried'],
                    ['rook', 'Move the van. Let them through. All of them.'],
                ],
            },
            { do: 'clear', as: 'block' },
            {
                do: 'escort', text: 'Take the ambulance to the clinic',
                target: { is: 'ambulance', route: ['road1', 'road8', 'ne', 'road0'], hp: 150, speed: 150, name: 'Ambulance' },
                say: [['rook', 'You have until she is inside. Then I remember my job.']],
            },
            { do: 'clear', as: 'rook' },
            { do: 'escape', text: 'Lose Captain Rook', heat: 1, cops: 0, spawn: [{ kind: 'rook', at: 'road4', ai: 'patrol' }, { kind: 'patrol', at: 'road3', ai: 'patrol' }], say: [['rook', 'I remember my job.'], ['otto', 'He gave you a head start. That is not nothing.']] },
            { ...quiet, do: 'goto', text: 'Switch on the substation', at: 'breaker', say: [['otto', 'Emil says you are winning. Go and light his machine.', 'happy']] },
        ],
        outro: [['otto', 'The machine is humming. The boy is asleep. I have snow in my eye.', 'happy']],
        outroScene: 'frost_done', reward: { car: 'husky' },
    },
    {
        id: 'frost_cup', block: [2, 2], title: 'Ice cup', who: 'otto',
        intro: [
            ['otto', 'Every winter we race round the lake for a cup. The cup is a bucket. It is a good bucket.'],
            ['otto', 'First you beat me and Hilda. Then the fast ones.', 'happy'],
        ],
        stages: [
            {
                ...quiet, do: 'race', text: 'Beat Otto and his plough', laps: 2, route: ['road0', 'road5', 'road7', 'road9'], fail: 'Beaten by a snowplough',
                rivals: [{ kind: 'plough', skill: 0.5, name: 'Otto' }, { kind: 'jeep', skill: 0.5, name: 'The postman' }],
                bark: [['near', 'otto', 'Hilda did not like that.'], ['lost', 'otto', 'Hello! We are overtaking you! Hello!', 'happy']],
            },
            {
                ...quiet, do: 'race', text: 'Win the ice cup', laps: 3, route: ['road0', 'road5', 'road7', 'road9'], fail: 'Somebody else has the bucket',
                rivals: [{ kind: 'husky', skill: 0.42, name: 'Olga' }, { kind: 'coyote', skill: 0.36, name: 'Bruno' }, { kind: 'jeep', skill: 0.5, name: 'The postman' }],
                say: [['otto', 'Olga has won it nine times. She keeps fish in the buckets.']],
                bark: [['lost', 'otto', 'Brake before the corner. After it is too late, it is a lake.'], ['near', 'otto', 'Olga is swearing. I have waited nine years for this.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Fetch your bucket at the breaker', at: 'breaker' },
        ],
        outro: [['otto', 'She shook your hand. That is a first. Count your fingers.', 'happy']],
        reward: { paint: 'glacier' },
    },
    {
        id: 'frost_aurora', block: [0, 0], title: 'Aurora', who: 'otto',
        intro: [
            ['otto', 'The observatory lady says we need no power for this one. We need four mirrors.'],
            ['otto', 'They stood on the hill for her measurements. The wind has moved them since.'],
        ],
        stages: [
            {
                ...quiet, do: 'collect', text: 'Find the four mirrors', what: 'box', label: 'mirrors', items: ['road9', 'road7', [0, 1, 'road5'], [0, 1, 'road0']],
                bark: [['count', 'otto', 'One mirror. You look cold in it.', 'happy'], ['count', 'otto', 'Two.'], ['count', 'otto', 'Three. Seven years of bad luck each, remember.']],
            },
            {
                ...quiet, do: 'deliver', text: 'Bring them up, do not break them', at: 'road8', what: 'glass', fragile: 9, fail: 'Seven years of bad luck',
                say: [['otto', 'All four. Now drive as if my mother was in the back. She is glass too.']],
                bark: [['hit', 'otto', 'That was three and a half years at least.', 'worried']],
            },
            { do: 'weather', weather: 'aurora' },
            {
                ...quiet, do: 'relight', text: 'Pass the light from mirror to mirror', spark: 9, lamps: ['road2', 'road1', 'road6', 'road0', 'road5', 'road9', 'road4', 'road7', 'road3', 'job'],
                say: [['otto', 'Look up. LOOK. No, look at the road. But look up.', 'happy'], ['otto', 'Catch that light and carry it down to the dome, mirror by mirror.']],
                bark: [['half', 'otto', 'Green. It is all green. My beard is green.', 'happy']],
            },
        ],
        outro: [['otto', 'She says a star just answered. I said tell it we are busy.', 'happy']],
        reward: { car: 'delta' },
    },
    {
        id: 'frost_soup', block: [1, 0], title: 'Hot soup', who: 'otto',
        intro: [
            ['otto', 'One kettle, one stove, and a whole hill that has not eaten. It is pea soup. It is always pea soup.'],
            ['otto', 'Drive fast, but smoothly. Swing it about and you are wearing it.'],
        ],
        stages: [
            {
                ...quiet, do: 'deliver', text: 'Soup for the railway station', at: [1, 1, 'road0'], what: 'soup', fragile: 5, smoothly: true, time: 30, fail: { time: 'The soup went cold', broke: 'You are wearing the soup' },
                bark: [['half', 'otto', 'No sudden moves. It can smell fear.']],
            },
            {
                ...quiet, do: 'deliver', text: 'Soup for Tow Rope Hill', at: [0, 1, 'road9'], what: 'soup', fragile: 5, smoothly: true, time: 30, fail: { time: 'The soup went cold', broke: 'You are wearing the soup' },
                say: [['otto', 'Next bowl. The ice cream man wants some. He can pay in answers.']],
            },
            {
                // Nothing to spill for once: the one stretch where you may drive like a fool
                ...quiet, do: 'collect', text: 'Find wood for the stove', what: 'logs', label: 'logs', time: 30, refill: 4, fail: 'The stove went cold',
                items: [[0, 1, 'road7'], [0, 1, 'road8'], [0, 1, 'road5'], [0, 1, 'road0'], [0, 1, 'road2'], [0, 0, 'road8']],
                say: [['otto', 'Kettle empty, and the stove in your boot is out. Get wood.', 'worried'], ['otto', 'Nothing to spill now. Drive how you like.', 'happy']],
                bark: [['half', 'otto', 'That one was a fence. Burns the same.']],
            },
            {
                ...quiet, do: 'deliver', text: 'Soup for the observatory', at: [0, 0, 'road0'], what: 'soup', fragile: 5, smoothly: true, time: 30, fail: { time: 'The soup went cold', broke: 'You are wearing the soup' },
                say: [['otto', 'It boils. The star lady has not eaten since Tuesday. Smoothly now.']],
            },
            {
                ...quiet, do: 'deliver', text: 'And one for the police roadblock', at: 'road3', what: 'soup', fragile: 5, smoothly: true, time: 34, fail: { time: 'The soup went cold', broke: 'You are wearing the soup' },
                spawn: [{ kind: 'patrol', at: 'road3', ai: 'park' }],
                say: [['otto', 'One left. Two policemen on the east road. Very young, very blue.']],
                bark: [['near', 'dispatch', 'Unit nine here. It is... it is soup. Over.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Bring the kettle home', at: 'breaker', say: [['dispatch', 'Unit nine, did you see who it was? No? Good. Neither did we.']] },
        ],
        outro: [['otto', 'Empty kettle. That is the best sound on this hill, an empty kettle.', 'happy']],
        reward: { paint: 'pine' },
    },
    {
        id: 'frost_snowmen', block: [2, 0], title: 'Snowmen', who: 'otto',
        intro: [
            ['otto', 'Ten of the snowmen on the green are new. They have cameras for eyes.', 'worried'],
            ['otto', 'Flatten the spies. The children built the others, so mind where you aim.', 'angry'],
        ],
        stages: [
            {
                ...quiet, do: 'smash', text: 'Flatten the ten spies', what: 'snowman', label: 'spies', time: 90, fail: 'They filmed all of it',
                targets: ['road5', 'road8', 'road4', 'ne', 'road0', 'nw', 'road3', 'road9', 'sw', 'road6'],
                bark: [['count', 'voice', 'Smile. You are helping us help you.', 'happy'], ['count', 'otto', 'That one said ow. It has a speaker in it.', 'worried'], ['half', 'otto', 'I am enjoying this more than I should.', 'happy']],
            },
            {
                ...quiet, do: 'stunt', text: 'Jump over Kevin', ramps: [{ x: 2432, y: 608 }],
                say: [['otto', 'STOP. The one behind the ramp is Kevin. The children love Kevin.', 'worried'], ['otto', 'You are not stopping, are you. Then jump.']],
            },
            { ...quiet, do: 'pickup', text: 'Fetch Kevin a new hat', at: [2, 1, 'road5'], what: 'hat', say: [['otto', 'You blew his hat off. The clinic has a box of lost ones.']] },
            { ...quiet, do: 'drop', text: 'Give Kevin his hat', at: 'breaker', what: 'hat' },
        ],
        outro: [['otto', 'It suits him. He looks like my brother. My brother is warmer, but only just.', 'happy']],
    },
];
