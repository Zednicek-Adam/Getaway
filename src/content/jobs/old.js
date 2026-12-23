// Old Town. Moss teaches the trade: drive, boost, lose the police, ram, carry a spark.
// Nobody is after you here: patrols look the other way and a chase from before is over
const quiet = { watch: false, heat: 0 };

export default [
    {
        id: 'old1', block: [1, 8], title: 'Lights out', who: 'moss', auto: true,
        // Down the west side of Paper Round, then the longest straight street in Old Town, then home to the garage
        start: { x: 208, y: 8500, a: Math.PI / 2 }, gates: [[0, 8], [2, 8]],
        stages: [
            {
                ...quiet, do: 'goto', text: 'Follow the gold light', at: [0, 8, 'sw'], r: 60, hint: 'drive',
                say: [['moss', 'This is Moss. June said you would call. You did not, so I did.'], ['moss', 'Gold light on the road. Follow it, it ends at my garage.']],
            },
            { ...quiet, do: 'goto', text: 'Follow the gold light', at: [0, 8, 'road3'], r: 60 },
            { ...quiet, do: 'goto', text: 'Follow the gold light', at: [0, 8, 'ne'] },
            {
                ...quiet, do: 'goto', text: 'Boost down the long street', at: [2, 8, 'ne'], hint: 'boost',
                say: [['moss', 'Long street, nobody on it. This is what the boost is for.', 'happy']],
            },
            {
                ...quiet, do: 'collect', text: 'Pick up the three fuses', what: 'fuse', label: 'fuses', items: [[2, 8, 'road7'], [2, 8, 'plaza'], [2, 8, 'road6']],
                say: [['moss', 'My delivery man dropped three fuses by the bell tower. He is shy.'], ['voice', 'Voss Power has switched off your city. Light is now sold separately.', 'happy']],
                bark: [['count', 'moss', 'Just drive through them. No need to get out.']],
            },
            { ...quiet, do: 'goto', text: 'Drive to the garage', at: 'garage', stop: true, say: [['moss', 'Sold separately. We will see about that. Bring them here.', 'angry']] },
            { ...quiet, do: 'goto', text: 'Drive into the breaker ring', at: 'breaker', say: [['moss', 'They fit. Now the grey box on the square. Go and wake it up.']] },
        ],
        outro: [['moss', 'That is the whole job. Light a block, then the next one, all the way to June.', 'happy']],
    },
    {
        id: 'old2', block: [1, 7], title: 'Hot bread', who: 'nino', lead: 'Meet Nino at the bakery',
        call: [['moss', 'Next block up is the bakery. Nino has a cold oven and a warm temper.']],
        intro: [
            ['nino', 'The oven died with the lights. Two hundred loaves, all raw, all looking at me.', 'worried'],
            ['nino', 'The workshop on Clockwork Corner has a spare part. Bring it in one piece, please.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Fetch the oven part', at: [2, 8, 'road2'], what: 'part' },
            {
                ...quiet, do: 'deliver', text: 'Bring Nino his oven part', at: 'job', what: 'part', fragile: 6,
                say: [['moss', 'That thing is older than me and cracks easier. Mind the walls.']],
                bark: [['hit', 'nino', 'What was that? Was that my part?', 'worried'], ['half', 'nino', 'The dough has risen again. It is at the door now.', 'worried'], ['hit', 'moss', 'Use the road. It is the flat bit between the houses.']],
            },
            {
                // One car only: this is the first chase of the game
                do: 'escape', text: 'Lose the police', heat: 1, cops: 0, spawn: [{ kind: 'patrol', at: 'road2', ai: 'patrol' }],
                say: [['dispatch', 'Unit four. Somebody is repairing an oven without a permit.'], ['moss', 'Police. Turn a corner, then another. They chase what they can see.']],
                bark: [['half', 'moss', 'They are guessing now. Keep going.']],
            },
            { ...quiet, do: 'goto', text: 'Drive back to the breaker', at: 'breaker', say: [['nino', 'She burns! Come back, the street should see this.', 'happy']] },
        ],
        outro: [['nino', 'First loaf is yours. Careful, it is hotter than your engine.', 'happy'], ['moss', 'He gave me a bun once. It was 1998.']],
    },
    {
        id: 'old3', block: [2, 7], title: 'Special delivery', who: 'moss', lead: 'Find the parcel yard',
        call: [['moss', 'A Voss truck is emptying the parcel yard. Go and say hello.']],
        intro: [['moss', 'That truck is carrying off every fuse on the street. Hit it until it gives them back.', 'angry']],
        stages: [
            {
                ...quiet, do: 'ram', text: 'Ram the truck, shake the fuses out', what: 'fuse', drops: 4,
                target: { kind: 'vosstruck', at: 'road9', route: ['road9', 'road2', [2, 8, 'road8'], [2, 8, 'road4'], [1, 8, 'ne'], [1, 7, 'road2'], [1, 7, 'road6'], [1, 7, 'road9'], [1, 7, 'road8'], [1, 7, 'road7'], 'road7', 'road5', 'road3', 'road1'], hp: 12, speed: 165, name: 'Truck' },
                bark: [['hit', 'moss', 'He dropped one. Boost into him, it counts double.', 'happy'], ['low', 'moss', 'He is limping. Once more.'], ['half', 'voice', 'Your delivery may arrive in several pieces.', 'happy']],
            },
            {
                ...quiet, do: 'ram', text: 'Stop the foreman, he has one more', what: 'fuse', drops: 1,
                target: { kind: 'vossedan', at: 'road3', route: ['road3', 'road1', 'road4', 'road6', 'road0', 'road5'], hp: 6, speed: 175, name: 'Foreman' },
                say: [['moss', 'One short. The foreman has it in his car, the weasel.', 'angry']],
                bark: [['half', 'moss', 'Company car. Dent it properly.', 'happy']],
            },
            {
                ...quiet, do: 'goto', text: 'Fit the fuses before Rook comes', at: 'breaker', time: 40, fail: 'Rook got there first',
                say: [['rook', 'Captain Rook here. Somebody is playing bumper cars with a Voss truck.'], ['moss', 'Rook. Best driver they have. Be gone before he gets here.', 'worried']],
            },
        ],
        outro: [['moss', 'Five fuses, all home. The truck was his anyway, he can afford the bumper.', 'happy']],
    },
    {
        id: 'old4', block: [2, 6], title: 'Lamplighter', who: 'moss', lead: 'Drive to Lamplighter Lanes',
        call: [['moss', 'No fuses left for this one. We do it the way my grandfather did.']],
        intro: [
            ['moss', 'My grandfather lit these lanes by hand, every night, with a ladder.'],
            ['moss', 'Carry a spark from lamp to lamp before it dies. You may skip the ladder.', 'happy'],
        ],
        stages: [
            { ...quiet, do: 'goto', text: 'Take a spark from the lit street', at: [2, 7, 'road6'], say: [['moss', 'Parcel Yard is lit. Borrow a spark from its lamps.']] },
            { ...quiet, do: 'goto', text: 'Carry it to Lamplighter Lanes', at: 'road3', time: 16, fail: 'The spark went out' },
            {
                ...quiet, do: 'relight', text: 'Carry the spark to the next lamp', spark: 9, lamps: ['road8', 'road1', 'road4', 'road2', 'road5', 'road0', 'road6'],
                say: [['moss', 'It burns down as you drive. Every lamp feeds it again.']],
                bark: [['count', 'moss', 'One. Look at that.', 'happy'], ['count', 'moss', 'Two. The cat on number nine just sat up.'], ['count', 'moss', 'Three.'], ['count', 'moss', 'Four. People are opening their curtains.', 'happy']],
            },
            { do: 'weather', weather: 'storm' },
            {
                ...quiet, do: 'relight', text: 'Quick, before the rain kills it', spark: 8, lamps: ['road7', { x: 2496, y: 6844 }, 'alley', 'road9', 'road4', { x: 2496, y: 6780 }, 'road8', 'job'],
                say: [['moss', 'Rain. Sparks hate rain. Now the back lanes, and quicker.', 'worried']],
                bark: [['count', 'moss', 'Still alive.'], ['half', 'moss', 'Grandfather fell off here once. Lovely corner otherwise.'], ['near', 'moss', 'Last one. Do not sneeze.']],
            },
        ],
        outro: [['moss', 'Fifteen lamps. He took an hour and a flask for that.', 'happy']],
    },
    {
        id: 'old5', block: [1, 6], title: 'Lock one', who: 'moss', lead: 'Drive to the substation',
        call: [['moss', 'Now the big one. The substation, and everything you have learned.']],
        intro: [
            ['moss', 'This is the substation. It runs all of Old Town, and one lock on your sister\'s door.'],
            ['moss', 'Voss bolted three boxes on the lines to choke it. Take them off. With the bumper.'],
        ],
        stages: [
            {
                ...quiet, do: 'smash', text: 'Smash the first Voss box', what: 'vossbox', targets: ['road9'], label: 'boxes',
                say: [['moss', 'White box, cold light. Take a run at it.']],
            },
            { do: 'spawn', cars: [{ kind: 'rook', at: 'road4', as: 'rook', ai: { type: 'patrol' } }] },
            {
                do: 'smash', text: 'Smash the other two', what: 'vossbox', targets: ['road7', 'road1'], label: 'boxes', heat: 1, cops: 0,
                say: [['rook', 'Captain Rook. I have been looking forward to you.'], ['moss', 'Do not race him. Smash and keep moving.', 'worried']],
                bark: [['count', 'rook', 'You drive well. It is a pity about the direction.']],
            },
            {
                do: 'escape', text: 'Lose Captain Rook', heat: 1, cops: 0,
                say: [['moss', 'All three down. Now lose him. Corners, not speed.']],
                bark: [['half', 'rook', 'Where did you go.', 'worried']],
            },
            { ...quiet, do: 'goto', text: 'Fetch a spark from the lit lanes', at: [2, 6, 'road9'], say: [['moss', 'Now it needs a spark to start. Lamplighter Lanes has plenty.']] },
            {
                ...quiet, do: 'relight', text: 'Bring the spark to the substation', spark: 9, lamps: ['road2', 'road8', 'road1', 'road4', 'road0', 'road5', 'road3', 'road7', 'job'],
                say: [['moss', 'Light the way home with it. All the way to the big switch.']],
                bark: [['half', 'moss', 'I can see it from the garage. Do not stop now.', 'happy']],
            },
        ],
        outro: [['moss', 'Listen to that hum. That is a lock opening, up in the tower.', 'happy']],
        outroScene: 'old_done', reward: { paint: 'mint' },
    },
    {
        id: 'old_paper', block: [0, 8], title: 'Paper round', who: 'moss',
        intro: [
            ['moss', 'The Echo printed tonight\'s paper by candle. Headline: "Voss sells us our own light."'],
            ['moss', 'The paper boy has gone to bed. Throw one at every door, and do not slow down for it.'],
        ],
        stages: [
            {
                ...quiet, do: 'collect', text: 'Throw a paper at every door', what: 'paper', throw: true, fast: 100, time: 40, refill: 5, label: 'papers',
                items: ['road5', 'road9', 'ne', 'road6', 'road3', 'road7', 'road4', 'road8'], fail: 'The news got old',
                bark: [['count', 'moss', 'Right through the letterbox. That was a window.', 'happy'], ['count', 'moss', 'In the flowerpot. Still counts.'], ['count', 'moss', 'Good arm.'], ['late', 'moss', 'Old news soon. Faster.']],
            },
            {
                ...quiet, do: 'collect', text: 'Now Lantern Square', what: 'paper', throw: true, fast: 100, time: 45, refill: 4, label: 'papers',
                items: [[1, 8, 'nw'], [1, 8, 'road0'], [1, 8, 'road7'], [1, 8, 'road3'], [1, 8, 'se'], [1, 8, 'road5'], [1, 8, 'ne'], [1, 8, 'road6']], fail: 'The news got old',
                say: [['moss', 'Lantern Square can read again. Give them something to read.']],
                bark: [['half', 'moss', 'A man just waved with his toast.', 'happy']],
            },
            {
                ...quiet, do: 'collect', text: 'Three for the bell tower', what: 'paper', throw: true, fast: 100, time: 45, refill: 4, label: 'papers',
                items: [[2, 8, 'road9'], [2, 8, 'road6'], [2, 8, 'road1']], fail: 'The news got old',
                say: [['moss', 'The bell ringer takes three. He reads very slowly.']],
            },
            {
                ...quiet, do: 'collect', text: 'And one for the Voss office', what: 'paper', throw: true, fast: 100, label: 'papers', items: ['road0'],
                say: [['moss', 'One left. Voss has an office on Paper Round. He made the front page.', 'happy']],
            },
            { ...quiet, do: 'goto', text: 'Drive to the breaker', at: 'breaker', say: [['voice', 'This building does not accept news. Have a bright day.', 'happy']] },
        ],
        outro: [['moss', 'Twenty papers, one broken window. The paper boy never did better.', 'happy']],
        reward: { paint: 'cherry' },
    },
    {
        id: 'old_wedding', block: [0, 7], title: 'Wedding car', who: 'moss', car: 'limo',
        intro: [
            ['moss', 'Wedding at the chapel tonight. Power cut or not, she says, and I would not argue with her.'],
            ['moss', 'I lent them the limo. Bride first, then the cake, and not a scratch on either.'],
        ],
        stages: [
            { ...quiet, do: 'pickup', text: 'Pick up the bride', at: [0, 8, 'road0'], who: 'old_2' },
            { ...quiet, do: 'pickup', text: 'Fetch the cake from Nino', at: [1, 7, 'job'], what: 'cake', say: [['nino', 'Four floors of cake. The top one is only standing there out of pride.']] },
            {
                ...quiet, do: 'deliver', text: 'Bring bride and cake to the chapel', at: 'road8', what: 'cake', fragile: 5, stop: true, time: 60,
                fail: { broke: 'That was the cake', time: 'The organist went home' },
                bark: [['hit', 'nino', 'I felt that. In the marzipan.', 'worried'], ['half', 'moss', 'She is touching up her lipstick. Take the corners like a gentleman.']],
            },
            {
                ...quiet, do: 'pickup', text: 'Find the groom, quick', at: [2, 8, 'road7'], who: 'old_1', time: 50, fail: 'The groom took the bus',
                say: [['moss', 'Small problem. No groom. He is waiting at the wrong tower.', 'worried'], ['moss', 'She said bells. He went to the clock. That is love for you.']],
            },
            {
                ...quiet, do: 'drop', text: 'Get the groom to the chapel', at: 'job', who: 'old_1', time: 50, fail: 'She married the organist',
                bark: [['half', 'moss', 'He is practising "I do". He has it nearly right.', 'happy']],
            },
        ],
        outro: [['moss', 'They said yes. The cake said ouch. They want you to keep the limo.', 'happy']],
        reward: { car: 'limo' },
    },
    {
        id: 'old_film', block: [0, 6], title: 'Cinema paradiso', who: 'moss',
        intro: [
            ['moss', 'The Picture House wants to open tonight. The film is all over town, in six cans.'],
            ['moss', 'Fetch them in order. I have not seen it, and I do not want the end first.'],
        ],
        stages: [
            {
                ...quiet, do: 'collect', text: 'Fetch the reels in order', what: 'reel', ordered: true, label: 'reels',
                items: ['road3', [0, 7, 'road3'], [1, 7, 'road6'], 'road7', [1, 6, 'road8']],
                bark: [
                    ['count', 'moss', 'Reel one. A man, a horse, a misunderstanding.'], ['count', 'moss', 'Reel two. The horse is a count.', 'happy'],
                    ['count', 'moss', 'Reel three. She loves the horse. I see where this goes.'], ['count', 'moss', 'Reel four. A duel. I hope for the horse.'], ['count', 'moss', 'Reel five. The horse has a twin. Of course it has.', 'happy'],
                ],
            },
            {
                ...quiet, do: 'ram', text: 'Get the last reel off the bailiff', what: 'reel', drops: 1,
                target: { kind: 'vossuv', at: [1, 6, 'road0'], route: [[1, 6, 'road0'], [1, 6, 'road5'], 'road1', 'road7', 'road4', [0, 7, 'road1'], [0, 7, 'road6'], [0, 7, 'road3'], [1, 7, 'road3'], [1, 7, 'road8'], [1, 6, 'road4']], hp: 7, speed: 170, name: 'Bailiff' },
                say: [['voice', 'This film is Voss property. All endings are Voss property.', 'happy'], ['moss', 'His bailiff has reel six. Nobody walks off with my ending.', 'angry']],
                bark: [['half', 'moss', 'The boot is open. I can nearly see the credits.', 'happy']],
            },
            {
                ...quiet, do: 'goto', text: 'Bring the film to the cinema', at: 'job', time: 45, fail: 'The audience went home',
                say: [['moss', 'Doors are open and they have started on the popcorn. Hurry.']],
            },
        ],
        outro: [['moss', 'The horse gets the girl. Best film I have seen since the war with my neighbour.', 'happy']],
        reward: { paint: 'custard' },
    },
    {
        id: 'old_clock', block: [2, 8], title: 'Clockwork', who: 'moss', gates: [[0, 7], [1, 7]],
        intro: [
            ['moss', 'Two bell towers, one ringer. He strikes twelve here and must strike it again on Chapel Hill.'],
            ['moss', 'He used to cycle. That is why the hill is always late. Beat his bicycle.', 'happy'],
        ],
        stages: [
            {
                ...quiet, do: 'race', text: 'Race the bell to Chapel Hill', route: ['road6', 'road1', [1, 8, 'road3'], [1, 8, 'road0'], [0, 8, 'road9'], [0, 8, 'road5'], [0, 8, 'road7'], [0, 7, 'road2'], [0, 7, 'road8']], time: 26, refill: 3, fail: 'Twelve has been and gone',
                bark: [['late', 'moss', 'That was eleven. There is only one after eleven.', 'worried']],
            },
            {
                ...quiet, do: 'pickup', text: 'Pick up the bell ringer', at: [0, 7, 'job'], who: 'old_4',
                say: [['moss', 'A minute to spare, so he rang it twice. Get him out of there.']],
            },
            {
                ...quiet, do: 'race', text: 'Race back the other way', route: [[0, 7, 'road3'], [1, 7, 'road3'], [1, 7, 'road8'], [1, 7, 'road7'], [1, 7, 'road5'], [1, 7, 'road6'], [1, 8, 'road5'], [1, 8, 'road1'], 'road5', 'road7'], time: 26, refill: 3, fail: 'One o\'clock came first',
                say: [['moss', 'Now it is one o\'clock nowhere at all. Back to the tower.']],
                bark: [['half', 'moss', 'He says he will miss the bicycle. He is lying.', 'happy']],
            },
            { ...quiet, do: 'drop', text: 'Drop him at the bell tower', at: 'job', who: 'old_4' },
        ],
        outro: [['moss', 'Both towers agree on the time. First time since they were built.', 'happy']],
        reward: { car: 'kei' },
    },
];
