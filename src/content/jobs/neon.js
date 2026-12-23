// Neon Strip. Vivi races for everything. New here: rivals. Combined with sparks, a limo, sneaking and one honest burglary.

// Points on the street grid of a block, in its own pixels
const at = (bx, by) => (x, y) => ({ x: bx * 1024 + x, y: by * 1024 + y });
const mile = at(6, 1);
const double = at(6, 0);
const heights = at(7, 0);
const circle = at(7, 1);
const row = at(7, 2);
const park = at(6, 2);
const pink = '#ff5fb8';
// Casino security. They take their golf carts seriously
const cart = (p) => ({ kind: 'golfcart', at: p, team: 'voss', watching: true, ai: 'chase' });
// The big ring over Double Down Drive and Green Light Mile
const RING = [double(192, 760), double(192, 440), double(305, 190), double(512, 160), double(740, 205), double(832, 420), double(832, 860), mile(832, 180), mile(512, 192), mile(192, 190)];

export default [
    {
        id: 'neon1', block: [6, 1], title: 'Green light', who: 'vivi', lead: 'Find Vivi at the car park',
        call: [['ida', 'Neon Strip next. Ask for Vivi. Listen fast.']],
        intro: [
            ['vivi', 'Okay so you want into the casino, I know a way in, I know all the ways in.', 'happy'],
            ['vivi', 'But I only work with people who can drive, so, two laps, my friends Dice and Coco. Go go go.'],
        ],
        stages: [
            {
                do: 'race', text: 'Win two laps round the block', laps: 2, route: [mile(192, 440), mile(192, 190), mile(512, 192), mile(832, 190), mile(832, 560), 'se', mile(512, 832), 'sw'],
                rivals: [{ kind: 'hotrod', skill: 0.4, name: 'Dice' }, { kind: 'kei', skill: 0.35, name: 'Coco' }],
                say: [['vivi', 'Slide the corners, it fills your boost, nobody ever says so.']],
                bark: [['lost', 'vivi', 'Oh no, Coco is waving at you. Do not let her wave.', 'worried'], ['near', 'vivi', 'Yes, that, more of that!', 'happy'], ['half', 'vivi', 'One lap down. Dice says his tyres are cold. They are not.']],
            },
            { do: 'spawn', cars: [{ kind: 'flamingo', at: 'neon_flamingo', as: 'vivi', team: 'friend', paint1: pink }] },
            {
                do: 'goto', text: 'Pull up beside the pink car', watch: false, at: 'neon_flamingo', stop: true, r: 70,
                say: [['vivi', 'Good, you beat the kids. See the pink car? That one is mine.', 'happy']],
            },
            { do: 'say', hold: true, lines: [['vivi', 'Now me. Out to the Foundry, round Spark Yard and home. Loser buys noodles for a year.', 'happy']] },
            { do: 'clear', as: 'vivi' },
            {
                do: 'race', text: 'Beat Vivi to the Foundry and back',
                route: [mile(620, 512), [5, 1, 'road3'], [5, 1, 'road0'], [4, 1, 'road1'], [4, 1, 'road0'], [4, 0, 'road4'], [4, 0, 'road0'], [4, 0, 'road8'], [5, 0, 'road0'], [5, 0, 'road9'], [5, 1, 'road1'], [5, 1, 'road9'], mile(200, 512), 'neon_flamingo'],
                rivals: [{ kind: 'flamingo', skill: 0.42, name: 'Vivi', paint1: pink }],
                bark: [
                    ['lost', 'vivi', 'Bye. Bye bye. Sending you a postcard.', 'happy'], ['near', 'vivi', 'Hey, that is my mirror you are filling up.', 'angry'],
                    ['half', 'vivi', 'Halfway. I like the spicy noodles, by the way.', 'happy'], ['hit', 'vivi', 'That lamp post had a family.', 'happy'],
                ],
            },
            { do: 'goto', text: 'Take your prize to the breaker', watch: false, at: 'breaker', say: [['vivi', 'Okay. Okay! I hate it, I love it, light the street, we are partners.', 'happy']] },
        ],
        outro: [['vivi', 'Look at my mile! Tomorrow the big race, tonight noodles, I am paying, do not be weird about it.', 'happy']],
    },
    {
        id: 'neon2', block: [6, 0], title: 'Double or nothing', who: 'vivi', lead: 'Meet Vivi on Double Down Drive',
        call: [['vivi', 'So the casino boss races. If he loses he pays in invitations.']],
        intro: [
            ['vivi', 'The boss of the Lucky 7 races here at midnight. We win, we are on the guest list.'],
            ['vivi', 'Nobody can see the track though. So first you light it. Borrow a spark, take it round.', 'happy'],
        ],
        stages: [
            {
                do: 'relight', text: 'Light the race track, lamp by lamp', spark: 10, lamps: [double(192, 470), 'road5', double(512, 160), 'road4', 'se', [6, 1, 'ne'], mile(512, 192), [6, 1, 'nw'], 'road2'],
                say: [['vivi', 'Learn the corners while you are at it, that is called multitasking.']],
                bark: [['count', 'vivi', 'Ooh, pretty.', 'happy'], ['half', 'vivi', 'People are bringing chairs. Somebody is selling nuts.', 'happy']],
            },
            {
                do: 'race', text: 'Beat the casino boss, one lap', route: [...RING, double(192, 900)],
                rivals: [{ kind: 'limo', skill: 0.5, name: 'The boss', paint1: '#2a2433' }, { kind: 'hotrod', skill: 0.3, name: 'Dice' }],
                bark: [['near', 'vivi', 'You passed a man with a chandelier in his car!', 'happy'], ['lost', 'vivi', 'He is drinking a cocktail. While driving. Pass him!', 'angry']],
            },
            {
                do: 'say', hold: true, lines: [
                    ['vivi', 'He wants double or nothing. Two laps. And, um, he has called the police to make it fun.', 'worried'],
                ],
            },
            {
                do: 'race', text: 'Win again, police and all', laps: 2, route: RING, heat: 1,
                rivals: [{ kind: 'racer', skill: 0.45, name: 'The boss', paint1: '#2a2433' }],
                say: [['dispatch', 'All units, illegal race on the ring. Please overtake carefully.']],
                bark: [['half', 'vivi', 'One more lap. The nuts man has sold out.', 'happy'], ['lost', 'vivi', 'He is ahead, he is ahead, stop being behind!', 'angry'], ['hit', 'dispatch', 'Unit six is now part of the crash barrier.']],
            },
            { do: 'escape', text: 'Shake off the last police cars', heat: 1, say: [['vivi', 'You won! They do not care! Lose them!', 'happy']] },
            { do: 'goto', text: 'Collect at the breaker', watch: false, at: 'breaker' },
        ],
        outro: [['vivi', 'Guest list! He wrote it on a napkin and he was crying. I am keeping the napkin.', 'happy']],
    },
    {
        id: 'neon3', block: [7, 0], title: 'High roller', who: 'vivi', car: 'limo', lead: 'Pick up the limo from Vivi',
        call: [['vivi', 'Guest list gets us in. The vault needs a code. I have a limo.']],
        intro: [
            ['vivi', 'Three gamblers each know a third of the vault code. They only talk in nice cars.'],
            ['vivi', 'So you are the chauffeur, I am in the back being charming, nobody mentions the vault.', 'happy'],
        ],
        stages: [
            { do: 'pickup', text: 'Pick up the Duchess', watch: false, at: 'road4', who: 'neon_2' },
            {
                do: 'deliver', text: 'Do not spill her champagne', at: [6, 0, 'road0'], what: 'champagne', fragile: 3, smoothly: true, watch: false, fail: { broke: 'She is wearing the champagne' },
                say: [['vivi', 'She says a spilled glass means bad luck. So no luck. Be smooth.']],
                bark: [['half', 'vivi', 'She likes you. First number is seven. Seven!', 'happy'], ['hit', 'vivi', 'She is making a face. It is an expensive face.', 'worried']],
            },
            { do: 'pickup', text: 'Pick up Lucky Pete', at: [6, 1, 'road1'], who: 'neon_4', watch: false, say: [['vivi', 'Next one lost everything on a tortoise. Big fan of speed now.']] },
            {
                do: 'minspeed', text: 'Keep it fast, Pete is bored', min: 120, time: 22, fail: 'Pete fell asleep',
                say: [['vivi', 'He only talks when he is scared. Scare him.', 'happy']],
                bark: [['half', 'vivi', 'He is screaming numbers! It is just seven again. Seven!', 'happy']],
            },
            { do: 'pickup', text: 'Pick up the Accountant', at: 'road3', who: 'neon_0', watch: false, heat: 0, say: [['vivi', 'Last one. She counts cards. Casino security counts her.']] },
            {
                do: 'escape', text: 'Lose casino security', heat: 1, cops: 0, spawn: [cart(heights(512, 700)), cart(double(900, 512)), cart(heights(700, 512))],
                say: [['vivi', 'Casino security! In golf carts! Why are the golf carts so fast?', 'worried']],
                bark: [['half', 'vivi', 'She says take the next left. She says it is statistically nice.']],
            },
            { do: 'goto', text: 'Bring them all to the breaker', watch: false, at: 'breaker' },
        ],
        outro: [
            ['vivi', 'Okay, the third number. You will not believe the third number.'],
            ['vivi', 'It is seven. All that champagne, and the code is seven seven seven.', 'angry'],
        ],
    },
    {
        id: 'neon4', block: [7, 1], title: 'The house always wins', who: 'vivi', lead: 'Meet Vivi behind the casino',
        call: [['vivi', 'Tonight. Dress nicely. No, you stay in the car. The car then.']],
        intro: [
            ['vivi', 'Voss keeps his real plan in this vault. Not the one on the posters, the real one.'],
            ['vivi', 'Lights off, round the back, past the guards. Then we knock, quite loudly.', 'happy'],
        ],
        stages: [
            {
                do: 'sneak', text: 'Sneak round behind the casino', at: 'lotB', r: 60, hint: 'lights',
                guards: [
                    { kind: 'vossuv', speed: 62, pause: 0, path: [circle(832, 640), circle(832, 192), circle(512, 192), circle(272, 192), circle(192, 272), circle(192, 512), circle(288, 512), circle(446, 578), circle(512, 736), circle(512, 832), circle(832, 832)] },
                    { kind: 'guard', speed: 30, path: [circle(420, 232), circle(620, 232)] },
                ],
                say: [['vivi', 'Whisper. I am whispering. This is my whisper.']],
                bark: [['half', 'vivi', 'Stay behind that white car. Nobody looks behind a white car.', 'worried']],
            },
            {
                do: 'smash', text: 'Hit the slots: seven, seven, seven', what: 'slot', min: 70, label: 'sevens', watch: false, targets: [circle(744, 200), 'lotA', 'plaza'],
                say: [['vivi', 'The lock is three slot machines. You hit them. I love this town.', 'happy']],
                bark: [['count', 'vivi', 'Seven!', 'happy'], ['count', 'vivi', 'Seven!', 'happy'], ['count', 'voice', 'Congratulations. You have won an alarm.', 'happy']],
            },
            { do: 'pickup', text: 'Grab the plan from the vault', at: 'neon_casino_a', what: 'plans', wait: 1.4, watch: false },
            { do: 'scene', id: 'blueprint' },
            {
                do: 'goto', text: 'Get out through the whole strip', at: [5, 0, 'road7'], heat: 2,
                say: [['voss', 'You have something of mine. Do keep it. It will not matter by morning.'], ['vivi', 'He was so polite. Why was that worse? Drive!', 'worried']],
                bark: [['half', 'rook', 'Rook here. A burglary, and Voss calls me himself. In person.']],
            },
            {
                do: 'escape', text: 'Lose everybody', heat: 2,
                bark: [['half', 'rook', 'What was in that vault, driver.', 'worried'], ['low', 'vivi', 'Is the car meant to smell like that?', 'worried']],
            },
            { do: 'goto', text: 'Slip back to the breaker', watch: false, at: 'breaker', say: [['vivi', 'I read it twice. At dawn he burns the whole grid. For good.', 'worried']] },
        ],
        outro: [
            ['vivi', 'He calls it the Long Night. No grid, no dawn lights, only what he sells.', 'worried'],
            ['vivi', 'I am not even talking fast any more. We have to stop him.', 'angry'],
        ],
    },
    {
        id: 'neon5', block: [7, 2], title: 'Lock five', who: 'vivi', lead: 'Meet Vivi on Green Light Mile', ring: [6, 1, 'road0'],
        call: [['vivi', 'One thing between us and the substation. It has four wheels.']],
        intro: [
            ['vivi', 'Voss has a champion. It never lost a race and it never blinks, because nobody is in it.'],
            ['vivi', 'First one to the substation gets in. Beat that toaster for me.', 'angry'],
        ],
        stages: [
            {
                do: 'race', text: 'Beat the Champion to the substation',
                route: [[5, 1, 'road3'], mile(512, 512), mile(832, 512), mile(832, 180), double(832, 832), heights(512, 832), circle(512, 192), circle(215, 215), circle(200, 512), circle(370, 528), circle(500, 700), row(512, 180), row(740, 192), row(832, 420), row(804, 804), row(512, 832), row(192, 720), row(192, 300), row(290, 192), row(512, 300), row(512, 700), 'neon_substation'],
                rivals: [{ kind: 'vossedan', skill: 0.4, name: 'The Champion' }],
                say: [['voice', 'Meet the Champion. It has never lost. It is not allowed to.', 'happy']],
                bark: [['lost', 'voice', 'The Champion has calculated your feelings. They are sad.', 'happy'], ['near', 'vivi', 'Ha! Calculate that!', 'happy'], ['half', 'vivi', 'It does not slide. It has no idea what it is missing.', 'happy']],
            },
            {
                do: 'boss', text: 'Knock the Champion off the road', who: 'voice', name: 'The Champion', kind: 'vossedan', hp: 12, route: [row(804, 220), row(832, 512), row(804, 804), row(512, 832), row(220, 804), row(192, 512), row(220, 220), row(512, 192)],
                phases: [
                    { do: 'flee', say: [['voice', 'Result not recognised. The Champion will now win again.', 'happy'], ['vivi', 'It is stealing the keys! Sore loser! Hit it!', 'angry']] },
                    { do: 'chase', say: [['voice', 'The Champion has switched to a different sport.', 'happy'], ['vivi', 'It is coming for you. Pulse it, then ram it.', 'worried']] },
                    { do: 'flee', say: [['voice', 'Please rate your race. One star is not available.', 'happy']] },
                ],
                bark: [['low', 'vivi', 'It is smoking! One more, one more, one more!', 'happy']],
            },
            {
                do: 'smash', text: 'Break the casino chains', what: 'voss_barrier', min: 70, label: 'chains', watch: false, targets: [row(832, 420), row(512, 300), row(192, 420)],
                say: [['voice', 'The Champion has retired to spend time with its charger.', 'happy'], ['vivi', 'We have the keys! They chained the doors anyway! So rude!', 'angry']],
                bark: [['count', 'vivi', 'Who needs keys. We never needed keys.', 'happy']],
            },
            { do: 'goto', text: 'Take the keys to the breaker', watch: false, at: 'breaker', say: [['vivi', 'I would shake its hand but, you know. Nobody in there.', 'happy']] },
        ],
        outro: [
            ['vivi', 'Take my car. No, take it. I want to see that pink thing in his mirror when he falls.', 'happy'],
        ],
        outroScene: 'neon_done', reward: { car: 'flamingo' },
    },
    {
        id: 'neon_signs', block: [8, 0], title: 'Sign language', who: 'vivi',
        intro: [
            ['vivi', 'Every sign in this alley is out and nobody can find the noodles. It is an emergency.'],
            ['vivi', 'The wires run in one long chain, so the order matters. Noodles, karaoke, hotel. Like my evenings.', 'happy'],
        ],
        stages: [
            {
                do: 'relight', text: 'Light the signs in the right order', spark: 8, lamps: ['road2', [7, 0, 'road1'], [7, 0, 'road6'], [7, 0, 'nw'], [7, 0, 'road0'], [7, 0, 'road7'], [7, 0, 'road9'], [7, 0, 'road4'], [6, 0, 'road1'], [6, 0, 'road0']],
                bark: [['count', 'vivi', 'Noodles! We are saved.', 'happy'], ['count', 'vivi', 'Karaoke. Somebody is already singing. Oh no.', 'worried'], ['count', 'vivi', 'Hotel. Good, he can stop and sleep.'], ['count', 'vivi', 'That one just says YES. I love that one.', 'happy']],
            },
            {
                do: 'smash', text: 'Smash the seven Voss adverts', what: 'neon_sign_b', min: 80, label: 'adverts', targets: [[7, 0, 'plaza'], [7, 0, 'road1'], 'road9', 'road3', 'lotB', 'plaza', 'road6'],
                say: [['voice', 'This sign space has been bought. All of it. Forever.', 'happy'], ['vivi', 'He put his adverts in my alley. Drive through his adverts.', 'angry']],
                bark: [['count', 'voice', 'Darkness. Now with a monthly plan.', 'happy'], ['count', 'vivi', 'Bad sign. Get it? Bad sign.', 'happy']],
            },
            {
                do: 'relight', text: 'Light the rest before the show', spark: 6.5, heat: 0, cops: 0, lamps: ['road7', 'road9', 'road3', 'ne', 'road8', 'road5', 'road6', 'sw', 'job'],
                say: [['vivi', 'Now the big ones. Shorter spark, they are thirsty.']],
                bark: [['half', 'vivi', 'The whole alley is looking up. Nobody is looking at the road, careful.', 'happy']],
            },
        ],
        outro: [['vivi', 'The noodle man cried into the noodles. They are better now, honestly.', 'happy']],
        reward: { paint: 'jackpot' },
    },
    {
        id: 'neon_pinball', block: [8, 1], title: 'Pinball', who: 'vivi', car: 'dodgem',
        intro: [
            ['vivi', 'So there is a pinball table here, and it is the whole block, and you are the ball.', 'happy'],
            ['vivi', 'High score is my grandmother\'s. Nobody has touched it in thirty years. Bonk everything.'],
        ],
        stages: [
            {
                do: 'smash', text: 'Bonk ten slot machines', what: 'slot', min: 60, label: 'bonks', time: 50, watch: false, fail: 'Game over',
                targets: ['plaza', 'road8', 'ne', 'road4', 'road6', 'road5', 'lotA', 'road0', 'lotC', 'se'],
                bark: [['count', 'vivi', 'Bonk!', 'happy'], ['count', 'vivi', 'Bonk. Two thousand points.', 'happy'], ['half', 'vivi', 'Grandmother is watching. She is chewing slowly.'], ['late', 'vivi', 'Ball is going down the drain! You are the ball!', 'worried']],
            },
            {
                do: 'herd', text: 'Push the dice into the jackpot ring', heat: 0, n: 3, what: 'dice', label: 'dice', from: ['road8', 'lotA', 'road0'], to: 'job',
                say: [['vivi', 'Bonus round! Dice in the hole! Gently, they are plaster.']],
                bark: [['count', 'vivi', 'Double six! They are all double six, I checked.', 'happy']],
            },
            {
                do: 'pulsehit', text: 'Multiball: pulse all five bumpers', heat: 0, time: 70, fail: 'Game over',
                targets: [['road8', 'road4', 'road6', 'road1'], ['road0', 'road5', 'road9', 'se'], ['road9', 'se', 'road8', 'road0'], ['road6', 'road4', 'ne', 'road8'], ['nw', 'road5', 'sw', 'road9']]
                    .map((route, i) => ({ kind: 'dodgem', at: route[0], team: 'voss', paint1: ['#ff5fb8', '#54e6f2', '#ffcf5c', '#a4ff7a', '#ff7a4d'][i], ai: { type: 'convoy', route, loop: true, speed: 95 } })),
                say: [['vivi', 'Multiball! Five balls and none of them can steer!', 'happy']],
                bark: [['count', 'vivi', 'Tilt!', 'happy'], ['count', 'vivi', 'Tilt, tilt!', 'happy'], ['half', 'vivi', 'Grandmother has put down her tea.']],
            },
            { do: 'goto', text: 'Roll down to the breaker', at: 'breaker', watch: false },
        ],
        outro: [['vivi', 'New high score! Grandmother says you may have grandfather\'s hot rod. He is not using it.', 'happy']],
        reward: { car: 'hotrod' },
    },
    {
        id: 'neon_taxi', block: [8, 2], title: 'Taxi', who: 'vivi', car: 'tuktuk',
        intro: [
            ['vivi', 'My cousin\'s tuk tuk is the last taxi on the strip and my cousin has hiccups. So, you.'],
            ['vivi', 'Three fares, all in a hurry, all a bit much. Be nice, he lives on the tips.', 'happy'],
        ],
        stages: [
            { do: 'pickup', text: 'First fare: a very late Elvis', at: 'road9', who: 'neon_1' },
            {
                do: 'drop', text: 'Get Elvis to his show', watch: false, at: [7, 1, 'plaza'], who: 'neon_1', time: 24, fail: 'Elvis has left the taxi',
                say: [['vivi', 'He is on in twenty seconds. He is the third Elvis tonight.']],
                bark: [['half', 'vivi', 'He is warming up. In my cousin\'s ear.', 'happy']],
            },
            { do: 'pickup', text: 'Second fare: a lady in a hat', at: [7, 1, 'road1'], who: 'neon_2', say: [['vivi', 'Next one says she has waited her whole life for this.']] },
            {
                do: 'tail', text: 'Follow that cab, keep your distance', near: 110, far: 470,
                target: { kind: 'taxi', at: [8, 1, 'road1'], route: [[8, 1, 'nw'], [8, 1, 'road4'], [8, 1, 'ne'], [8, 1, 'road8'], [8, 1, 'road5'], [8, 1, 'road2'], [7, 1, 'road2'], [7, 1, 'road8'], [7, 2, 'road3'], [7, 2, 'road0'], [7, 2, 'road1'], 'road9'], speed: 135 },
                say: [['vivi', 'She said it! She said "follow that cab"! This is the best night!', 'happy']],
                bark: [['half', 'vivi', 'It is her husband. He told her he was at the dentist.'], ['near', 'vivi', 'Not that close, he will see the hat!', 'worried'], ['lost', 'vivi', 'You are losing him, she is hitting my cousin\'s seat!', 'worried']],
            },
            { do: 'say', lines: [['vivi', 'It was a surprise party. For her. I am crying in a tuk tuk.', 'happy']] },
            { do: 'pickup', text: 'Last fare: a man with a big bag', at: 'road4', who: 'neon_5' },
            {
                do: 'escape', text: 'Lose the casino carts', heat: 1, cops: 0, spawn: [cart(at(8, 2)(512, 512)), cart(at(8, 2)(300, 816)), cart(at(8, 2)(192, 600))],
                say: [['vivi', 'That is a very full bag. And those are casino carts. Oh.', 'worried']],
                bark: [['half', 'vivi', 'He says he won it. He is wearing a ski mask, but he says it nicely.']],
            },
            { do: 'drop', text: 'Drop him at the breaker', watch: false, at: 'breaker', who: 'neon_5' },
        ],
        outro: [['vivi', 'He tipped my cousin the whole bag. It is all chocolate coins. The hiccups are gone though.', 'happy']],
        reward: { car: 'tuktuk' },
    },
    {
        id: 'neon_drift', block: [6, 2], title: 'Drift king', who: 'vivi',
        intro: [
            ['vivi', 'Three judges on the car park roof with score cards. Nobody has scored a ten since Rosa.'],
            ['vivi', 'Fast, then throw it sideways, then hold it there. It feels wrong. That is how you know.', 'happy'],
        ],
        stages: [
            { do: 'goto', text: 'Drive into the car park', watch: false, at: park(420, 700), r: 60 },
            {
                do: 'drift', text: 'Slide to fill the bar', amount: 9, watch: false,
                say: [['vivi', 'Go in fast, steer hard the other way, do not brake.']],
                bark: [['half', 'vivi', 'Four. Six. And a three. The three is my ex.', 'angry']],
            },
            {
                do: 'stunt', text: 'Take the ramp for the judges', watch: false, ramps: [park(448, 800)],
                say: [['vivi', 'They want some air. There is a ramp by the tyres. Hello, ramp.', 'happy']],
                bark: [['count', 'vivi', 'Nine! Eight! He had to stand up for that!', 'happy']],
            },
            {
                do: 'race', text: 'Beat Rosa, three laps of the car park', laps: 3, r: 90, route: [park(480, 912), park(780, 912), park(890, 800), park(850, 640), park(600, 624), park(340, 640), park(330, 840)],
                rivals: [{ kind: 'husky', skill: 0.35, name: 'Rosa', paint1: '#8a4fd0', paint2: '#ffcf5c' }],
                say: [['vivi', 'Rosa just walked in. Rosa has brought her car.', 'worried']],
                bark: [['near', 'vivi', 'Past Rosa! Nobody goes past Rosa!', 'happy'], ['half', 'vivi', 'She is smiling. She never smiles. Is that good?', 'worried'], ['lost', 'vivi', 'It is all corners in here. Slide, do not steer.']],
            },
            {
                do: 'drift', text: 'Slide for a perfect ten', amount: 14, time: 90, fail: 'The judges went home', watch: false,
                say: [['vivi', 'Last round, on the clock. Long slides count more. Make smoke.']],
                bark: [['half', 'vivi', 'Rosa is on her feet. She is copying your hands.', 'happy'], ['late', 'vivi', 'Time, time, sideways, now!', 'worried']],
            },
            { do: 'goto', text: 'Take a bow at the breaker', at: 'breaker', watch: false },
        ],
        outro: [['vivi', 'Ten! Ten! And a nine, from my ex, who is dead to me.', 'happy']],
        reward: { paint: 'velvet' },
    },
];
