// Sunset Beach. Sol gets people out while there is still time. New here: jumps. Combined with a cab, water, dogs and fireworks.

// Points in a block, in its own pixels
const at = (bx, by) => (x, y) => ({ x: bx * 1024 + x, y: by * 1024 + y });
const pier = at(8, 3);
const ocean = at(8, 4);
const plaza = at(7, 3);
const gate = at(7, 4);
const dogs = at(6, 4);
const quay = at(7, 5);
const sands = at(6, 5);
const avenue = at(6, 3);
const bay = at(8, 5);
const RIGHT = 0;
const DOWN = Math.PI / 2;
const drone = (p, ai) => ({ kind: 'drone', at: p, team: 'voss', ai });

export default [
    {
        id: 'beach1', block: [7, 3], title: 'Off the meter', who: 'sol', car: 'taxi', lead: 'Find Sol by the aquarium', gates: [[8, 3]],
        call: [['vivi', 'There is a guy at the beach, Sol, he has a cab and no watch.']],
        intro: [
            ['sol', 'Last ferry goes tonight. After that there are no lights at sea, so no more ferries.'],
            ['sol', 'Four people still need a ride. You take my cab. I would only stop to look at things.', 'happy'],
        ],
        stages: [
            { do: 'spawn', cars: [{ kind: 'ferry', at: { ...pier(806, 762), a: RIGHT }, team: 'friend', as: 'ferry' }] },
            { do: 'pickup', text: 'Pick up Mrs. Abel and her parrot', at: 'road6', who: 'beach_3', watch: false, say: [['sol', 'Mrs. Abel first. The parrot rides in front, it gets sick.']] },
            {
                do: 'pickup', text: 'Pick up the lifeguard', at: [8, 3, 'road1'], who: 'beach_1', watch: false,
                say: [['sol', 'Then the lifeguard. He cannot swim. We do not talk about it.', 'happy']],
                bark: [['half', 'sol', 'The parrot says left. It always says left.']],
            },
            {
                do: 'drop', text: 'Drop them at the ferry', at: pier(690, 672), who: 'beach_1', r: 56, time: 24, watch: false, fail: 'The ferry left',
                say: [['sol', 'Ferry is at the south pier. We have ages.']],
                bark: [['late', 'sol', 'Maybe not ages.', 'worried']],
            },
            {
                do: 'pickup', text: 'Fetch the boy from the hotel', at: [7, 2, 'road2'], who: 'beach_4', time: 30, watch: false, fail: 'The ferry left',
                say: [['sol', 'Two more. The boy is packing his rock collection. All of it.']],
                bark: [['half', 'sol', 'He has named the rocks. There is a Kevin.', 'happy']],
            },
            {
                do: 'pickup', text: 'Find the captain. Yes, the captain', at: [7, 2, 'road4'], who: 'beach_5', time: 26, watch: false, fail: 'The ferry left captainless',
                say: [['sol', 'Funny thing. The last one is the ferry captain. He overslept.', 'happy']],
            },
            {
                do: 'goto', text: 'Get the captain to his ferry', at: pier(690, 672), r: 56, time: 36, heat: 1, fail: 'The passengers are driving',
                say: [['voice', 'All departures are cancelled for your safety.', 'happy'], ['sol', 'He is not cancelled. He is in my back seat. Boost, maybe.']],
                bark: [['half', 'sol', 'He asks if you can go faster. He is in his pyjamas.', 'happy'], ['late', 'sol', 'I can hear the horn. It is a nice horn.', 'worried']],
            },
            { do: 'goto', text: 'Drive to the breaker', watch: false, at: 'breaker', say: [['sol', 'He jumped out while you were moving. Sailors.', 'happy']] },
        ],
        outro: [['sol', 'All aboard. The parrot said thank you, which is new. Mostly it swears.', 'happy']],
    },
    {
        id: 'beach2', block: [8, 3], title: 'Pier pressure', who: 'sol', lead: 'Drive down to the broken pier',
        call: [['sol', 'One more for the ferry. He lives on the pier. The bad half.']],
        intro: [
            ['sol', 'Mr. Finn lives out on the pier. The planks in the middle are rotten. They hold a seagull.'],
            ['sol', 'You are heavier than a seagull. So do not drive over that bit. Fly over it.', 'happy'],
        ],
        stages: [
            {
                do: 'stunt', text: 'Jump over the rotten planks', ramps: [pier(664, 360)], watch: false,
                say: [['sol', 'Take it straight and fast. Then think about something nice.']],
                bark: [['count', 'sol', 'Smooth. The seagull is impressed.', 'happy']],
            },
            { do: 'pickup', text: 'Pick up Mr. Finn', at: pier(830, 500), who: 'beach_2', watch: false, say: [['sol', 'Fine, he says. He wants to finish his cast first. There, finished.']] },
            {
                do: 'goto', text: "Jump back, drive to his sister's", at: [7, 2, 'road2'], watch: false,
                say: [['sol', 'South ramp this time. His sister has a sofa by the hotel.']],
                bark: [['half', 'sol', 'They fell out over a crab. He is telling me all of it.']],
            },
            { do: 'say', lines: [['sol', 'Ah. He forgot his fish.', 'worried'], ['sol', 'And his hat. And his teeth. She wants to see the teeth first.']] },
            {
                do: 'collect', text: 'Grab the fish, the hat and the teeth', what: 'box', label: 'things', items: [pier(850, 420), pier(810, 540), pier(850, 640)], time: 60, fail: 'The pier went under', watch: false,
                say: [['voice', 'Tonight the pier is closed. Tomorrow it will be sea.', 'happy']],
                bark: [['count', 'sol', 'That is the fish. His name is Gerald.', 'happy'], ['count', 'sol', 'Hat.'], ['count', 'sol', 'Teeth. Do not look in the box.']],
            },
            {
                do: 'outrun', text: 'Outrun the sea to his sister', what: 'water', speed: 175, heat: 0, cops: 0,
                route: [pier(848, 352), pier(848, 672), pier(384, 672), [8, 3, 'road8'], plaza(832, 832), plaza(512, 832), plaza(512, 192), plaza(512, 20), [7, 2, 'road2']],
                say: [['sol', 'The pier is going under. Behind you. Quite close behind you.', 'worried']],
                bark: [['near', 'sol', 'Gerald can swim. You cannot. Go.', 'worried'], ['half', 'sol', 'It took the ice cream stand. That one hurts.', 'worried']],
            },
            { do: 'goto', text: 'Drive back to the breaker', at: 'breaker', watch: false, say: [['sol', 'She let him in. She is laughing at the hat.', 'happy']] },
        ],
        outro: [['sol', 'He says thank you for the teeth. He said it twice, the second time I understood it.', 'happy']],
    },
    {
        id: 'beach3', block: [8, 4], title: 'Ice cream, you scream', who: 'sol', lead: 'Follow the jingle to Ocean Drive',
        call: [['sol', 'You hear that ice cream van? It has not sold one ice cream.']],
        intro: [
            ['sol', 'I waited an hour for a cone. There is no ice cream in that van. There are screens in it.', 'worried'],
            ['sol', 'It is how Voss watches the whole coast. Also, I really wanted that cone.', 'angry'],
        ],
        stages: [
            {
                do: 'ram', text: 'Ram the ice cream van', what: 'battery', drops: 3,
                target: { kind: 'scoops', at: 'road4', route: ['road4', 'sw', 'road7', 'road3', 'road6', 'nw', 'road5', 'ne', 'road0', 'road9'], hp: 8, speed: 160, team: 'voss', name: 'Ice cream' },
                say: [['voice', 'Hello, children. Would you like a subscription?', 'happy']],
                bark: [['hit', 'sol', 'The jingle went up a key. Hit it again.', 'happy'], ['low', 'sol', 'The big cone is coming loose. Careful, that is fibreglass.'], ['half', 'voice', 'Please do not lick the vehicle.', 'happy']],
            },
            {
                do: 'pulsehit', text: 'Pulse the drones it called', heat: 0, cops: 0, targets: [drone('road6'), drone(ocean(290, 340)), drone('lotC'), drone(ocean(88, 640)), drone('road9'), drone(ocean(560, 620))],
                say: [['sol', 'It called its friends. They hover. They look thirsty.', 'worried']],
                bark: [['count', 'sol', 'Plop. Into the sand.', 'happy']],
            },
            { do: 'swap', car: 'scoops' },
            {
                do: 'collect', text: 'Throw everybody an ice cream', what: 'icecream', throw: true, fast: 90, time: 40, refill: 5, label: 'cones', watch: false, fail: 'It all melted',
                items: ['road9', 'road0', 'ne', 'road5', 'nw', 'road6', 'road3', 'road8', 'road7', 'sw'],
                say: [['sol', 'Now it has real ice cream. You drive fast, I throw. It is melting.', 'happy']],
                bark: [['count', 'sol', 'Vanilla. Right in the hand.', 'happy'], ['count', 'sol', 'Pistachio. Right in the hat.'], ['half', 'sol', 'I had one. I had two. We are low on pistachio.', 'happy'], ['late', 'sol', 'It is becoming soup.', 'worried']],
            },
            { do: 'goto', text: 'Park it at the breaker', at: 'breaker', watch: false },
        ],
        outro: [['sol', 'Best shift I ever worked. Keep the van. I took out the screens and put in sprinkles.', 'happy']],
        reward: { car: 'scoops' },
    },
    {
        id: 'beach4', block: [7, 4], title: 'High tide', who: 'sol', weather: 'storm', lead: 'Meet Sol at the tide gate', gates: [[6, 4]],
        call: [['sol', 'My feet are wet. I am on the second floor. Can you come?']],
        intro: [
            ['sol', 'Voss switched off the sea wall. The gates are open and the tide is coming up the road.', 'worried'],
            ['sol', 'Three valves close them by hand. The water is a bit quicker than I would like.'],
        ],
        stages: [
            {
                do: 'outrun', text: 'Outrun the water to the first valve', what: 'water', cops: 0, heat: 0, speed: 172, route: ['job', 'road0', 'road3', plaza(512, 832), plaza(832, 832), plaza(832, 192), plaza(512, 192), plaza(512, 832), 'road3', gate(512, 192), 'road5', gate(192, 512), gate(420, 512)],
                say: [['sol', 'Here it comes. Do not swim. Drive.']],
                bark: [['near', 'sol', 'It is licking your bumper.', 'worried'], ['half', 'sol', 'I surfed one like this once. I would not recommend the road part.', 'happy']],
            },
            { do: 'drop', text: 'Hold still and close the valve', at: gate(392, 566), what: 'valve', wait: 1.6, r: 62, heat: 0, cops: 0, watch: false },
            {
                do: 'outrun', text: 'Outrun it to the second valve', what: 'water', cops: 0, heat: 0, speed: 190, route: [gate(420, 512), gate(500, 512), 'road9', gate(520, 832), 'road7', gate(832, 520), [8, 4, 'road3'], [8, 4, 'road6'], [8, 4, 'nw'], [8, 3, 'sw'], [8, 3, 'road8'], [7, 3, 'road1'], [7, 3, 'road3'], 'road3', gate(700, 192)],
                say: [['sol', 'One shut. It found another way round. Water is clever like that.']],
                bark: [['half', 'sol', 'It took my favourite bench. The bench floats. Good for it.']],
            },
            { do: 'drop', text: 'Close the second valve', at: gate(736, 340), what: 'valve', wait: 1.6, r: 62, heat: 0, cops: 0, watch: false },
            {
                do: 'outrun', text: 'Last one. Stay ahead of it', what: 'water', cops: 0, heat: 0, speed: 205, route: [gate(704, 192), gate(512, 192), 'road5', gate(192, 512), dogs(832, 512), dogs(832, 320), dogs(767, 208), dogs(512, 192), dogs(384, 160), dogs(226, 226), dogs(160, 384), dogs(160, 640), dogs(226, 798), dogs(384, 864), dogs(832, 864), dogs(832, 512), gate(192, 512), gate(480, 512)],
                say: [['sol', 'Two shut. The third one lets the big wave in. Sorry.', 'worried']],
                bark: [['near', 'sol', 'There is a fish on your roof.', 'worried'], ['half', 'sol', 'It is in the dog park now. The ducks are thrilled.', 'happy']],
            },
            {
                do: 'smash', text: 'The valve is stuck. Hit it', what: 'valve', min: 80, label: 'valve', targets: [gate(690, 530)], watch: false,
                say: [['sol', 'Rusted solid. I am usually against hitting things.']],
            },
            { do: 'goto', text: 'Splash back to the breaker', at: 'breaker', watch: false },
        ],
        outro: [['sol', 'Gates are shut. The road smells of crab, but it is a road again.', 'happy']],
    },
    {
        id: 'beach5', block: [7, 5], title: 'Lock six', who: 'sol', lead: 'Drive to the cable ship',
        call: [['sol', 'There is a ship at the quay with its engine on. I do not like it.']],
        intro: [
            ['sol', 'One cable brings power in from the sea. That ship is winding it up like spaghetti.', 'worried'],
            ['sol', 'The gangway is up, so they think nobody can get on. They have not met you.', 'happy'],
        ],
        stages: [
            {
                do: 'stunt', text: 'Jump onto the cable ship', ramps: [quay(752, 406)], air: 0.45, cops: 0, watch: false,
                bark: [['count', 'voice', 'Welcome aboard. Visitors are not welcome aboard.', 'happy']],
            },
            {
                do: 'smash', text: 'Smash the three winches', what: 'winch', min: 50, r: 36, label: 'winches', heat: 0, cops: 0, time: 60, fail: 'The ship sailed with you', targets: [quay(716, 160), quay(832, 130), quay(712, 236)], watch: false,
                say: [['sol', 'Three winches hold the cable. Small deck. Big sea. You will be fine.']],
                bark: [['count', 'sol', 'That one is singing. It is letting go.', 'happy'], ['count', 'voice', 'We are now departing. Please wave.', 'happy']],
            },
            {
                do: 'stunt', text: 'Jump off before it sails', ramps: [quay(880, 248)], air: 0.45, time: 40, fail: 'You live at sea now', watch: false,
                say: [['sol', 'It is moving. Ramp at the back. Do it before the gap gets proud.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose Captain Rook', heat: 1, cops: 1, spawn: [{ kind: 'rook', at: 'road4', ai: 'chase' }],
                say: [['rook', 'That was the sea cable. He told me it was a harbour patrol.', 'worried'], ['sol', 'He sounds sad. He is still chasing you, though.']],
                bark: [['half', 'rook', 'Go on, then. I did not see which way you went.']],
            },
            { do: 'goto', text: 'Pick up a spark at the quay', at: 'lotC', heat: 0, watch: false, say: [['sol', 'The sea cable is on the quay. Touch the end that sparks.']] },
            {
                do: 'relight', text: 'Take the spark up to the substation', spark: 9, lamps: ['lotC', 'road0', 'road9', 'ne', 'road8', 'nw', 'road7', 'road5', 'sw', 'job'],
                say: [['sol', 'It hums. That is a good hum. Now keep it lit, lamp by lamp.']],
                bark: [['half', 'sol', 'People are standing on their balconies. Somebody is clapping.', 'happy']],
            },
        ],
        outro: [['sol', 'I have looked at this coast every night of my life. It never looked back before.', 'happy']],
        outroScene: 'beach_done', reward: { car: 'sundae' },
    },
    {
        id: 'beach_air', block: [6, 3], title: 'Big air', who: 'sol',
        intro: [
            ['sol', 'My aunt Dolores jumped this ramp over one taxi in 1974. Nobody has beaten her.'],
            ['sol', 'She still sits by the road every evening. She brought a chair and a flag.', 'happy'],
        ],
        stages: [
            { do: 'stunt', text: 'Jump the big ramp once, for free', ramps: [avenue(736, 512)], watch: false, bark: [['count', 'sol', 'She did not wave the flag. That was a warm-up, she says.']] },
            {
                do: 'stunt', text: 'Now over two taxis', ramps: [avenue(736, 512)], watch: false,
                spawn: [{ kind: 'taxi', at: { ...avenue(806, 512), a: DOWN }, fixed: true }, { kind: 'taxi', at: { ...avenue(836, 512), a: DOWN }, fixed: true }],
                say: [['sol', 'Two taxis. One of them is mine. No pressure.', 'worried']],
                bark: [['count', 'sol', 'My taxi is alive! The flag went up a little.', 'happy']],
            },
            {
                do: 'race', text: 'Beat Dolores twice round the block', route: [avenue(512, 512), avenue(512, 860), avenue(200, 864), avenue(192, 512), avenue(200, 192), avenue(512, 192), avenue(820, 192), avenue(832, 400)],
                laps: 2, rivals: [{ kind: 'taxi', skill: 0.28, name: 'Aunt Dolores' }],
                say: [['sol', 'She says that was luck. She has taken my taxi. She is eighty-one.', 'worried']],
                bark: [['near', 'sol', 'She is steering with the flag. Watch your mirrors.', 'worried'], ['lost', 'sol', 'She honked. She never honks. She is having fun.', 'happy']],
            },
            {
                do: 'stunt', text: 'Boost over the tour bus', ramps: [avenue(736, 512)], hint: 'boost', air: 0.75, watch: false,
                spawn: [{ kind: 'taxi', at: { ...avenue(800, 512), a: DOWN }, fixed: true }, { kind: 'tourbus', at: { ...avenue(838, 512), a: DOWN }, fixed: true }],
                say: [['sol', 'A tour bus. The tourists stayed on it. They paid extra.', 'happy']],
                bark: [['count', 'sol', 'Flag! That is the whole flag! She is standing up!', 'happy']],
            },
            {
                do: 'pickup', text: 'Pick up Aunt Dolores', at: avenue(440, 512), who: 'old_1', watch: false,
                say: [['sol', 'She wants to see it from the inside. She is bringing the chair.', 'worried']],
            },
            {
                do: 'stunt', text: 'Jump over all of it with Dolores', ramps: [avenue(736, 512)], air: 0.75, watch: false,
                spawn: [
                    { kind: 'taxi', at: { ...avenue(790, 512), a: DOWN }, fixed: true }, { kind: 'tourbus', at: { ...avenue(820, 512), a: DOWN }, fixed: true },
                    { kind: 'tourbus', at: { ...avenue(852, 512), a: DOWN }, fixed: true }, { kind: 'taxi', at: { ...avenue(882, 512), a: DOWN }, fixed: true },
                ],
                bark: [['count', 'sol', 'She screamed all the way over. She says that was the car.', 'happy']],
            },
            { do: 'drop', text: 'Drive Dolores back to her flag', at: 'breaker', who: 'old_1', watch: false },
        ],
        outro: [['sol', 'She says it was fine. That is the nicest thing she has said since 1974.', 'happy']],
        reward: { paint: 'sherbet' },
    },
    {
        id: 'beach_dogs', block: [6, 4], title: 'Lost dogs', who: 'sol',
        intro: [
            ['sol', 'The lights went out and the dog hotel opened all its doors. Six dogs. One me.', 'worried'],
            ['sol', 'They like cars and sausages. I have no sausages left. They were here earlier.'],
        ],
        stages: [
            {
                do: 'collect', text: 'Pick up the first three dogs', what: 'dog', label: 'dogs', watch: false, items: [[6, 4, 'road3'], [7, 4, 'road4'], [6, 4, 'road1']],
                bark: [['count', 'sol', 'That is Biscuit. He steers from the back.', 'happy'], ['count', 'sol', 'Princess. She will need the whole seat.'], ['count', 'sol', 'That is just called Dog. He is fine with it.', 'happy']],
            },
            {
                do: 'herd', text: 'Nudge the two shy ones home', n: 2, what: 'dog', label: 'dogs', from: ['road9', 'road2'], to: 'job', watch: false,
                say: [['sol', 'Two are too shy to get in. Roll up behind them. Gently. Hum something.']],
                bark: [['count', 'sol', 'Home. She is asleep already.', 'happy']],
            },
            {
                do: 'pickup', text: 'Get the last dog from the police', at: 'road5', what: 'dog', wait: 1, watch: false,
                say: [['sol', 'Number six is at the police station. He is not in trouble. They are.', 'worried']],
            },
            {
                do: 'escape', text: 'Lose the police, he bit a siren', heat: 1,
                say: [['dispatch', 'Suspect is brown, fluffy and has my sandwich.', 'angry']],
                bark: [['half', 'sol', 'He has his head out of the window. Best day of his life.', 'happy']],
            },
            { do: 'goto', text: 'Bring him home to the breaker', at: 'breaker', watch: false },
        ],
        outro: [['sol', 'Six dogs, no sausages. I counted seven just now, but I will not ask.', 'happy']],
        reward: { paint: 'lagoon' },
    },
    {
        id: 'beach_wave', block: [6, 5], title: 'Wave rider', who: 'sol',
        intro: [
            ['sol', 'We race on the sand, round the pond, over the bump. No rules. There is a barbecue after.'],
            ['sol', 'Sand slides. Let it. Fighting sand is how people get old.', 'happy'],
        ],
        stages: [
            {
                do: 'race', text: 'Win two laps on the sand', laps: 2, route: [sands(600, 720), sands(420, 716), sands(310, 600), sands(304, 430), sands(430, 304), sands(600, 304), sands(720, 430), sands(716, 610)],
                rivals: [{ kind: 'scoops', skill: 0.4, name: 'The ice cream man' }, { kind: 'jeep', skill: 0.5, name: 'Lifeguards' }],
                bark: [['half', 'sol', 'The ice cream man is serving while he drives. Respect.', 'happy'], ['lost', 'sol', 'It is okay to be behind. It is nicer in front.']],
            },
            {
                do: 'race', text: 'Now beat Number Nine, three laps', laps: 3, route: [sands(600, 720), sands(420, 716), sands(310, 600), sands(304, 430), sands(430, 304), sands(600, 304), sands(720, 430), sands(716, 610)],
                rivals: [{ kind: 'racer', skill: 0.18, name: 'Nina' }],
                say: [['sol', 'That is Nina. Thirty years on this sand. She wants to lose, once.']],
                bark: [['near', 'sol', 'She is smiling. Keep going.', 'happy'], ['lost', 'sol', 'She waved. Do not wave back, drive.']],
            },
            {
                do: 'outrun', text: 'The tide is coming, get off the beach', what: 'water', cops: 0, heat: 0, speed: 165,
                route: [sands(600, 720), sands(512, 740), sands(512, 832), sands(820, 832), 'road0', sands(832, 200), [6, 4, 'road1'], [6, 4, 'ne'], [6, 4, 'road4']],
                say: [['sol', 'Ah. That is the tide. I knew I had forgotten to tell you something.', 'worried']],
                bark: [['near', 'sol', 'The barbecue has gone. Save yourself.', 'worried'], ['half', 'sol', 'The sausages are swimming.']],
            },
            { do: 'goto', text: 'Drive back to the breaker', at: 'breaker', watch: false },
        ],
        outro: [['sol', 'Nina says Number Nine is yours. She is going to buy a boat, she says, and go slowly.', 'happy']],
        reward: { car: 'racer' },
    },
    {
        id: 'beach_fireworks', block: [8, 5], title: 'Fireworks', who: 'sol',
        intro: [
            ['sol', 'Boats full of fireworks out there, and the button to light them is a Voss button.'],
            ['sol', 'So we throw flares. You drive along the water, fast, I have a good arm.', 'happy'],
        ],
        stages: [
            { do: 'spawn', cars: [180, 320, 660, 810].map((y) => ({ kind: 'tugboat', at: { ...bay(770, y), a: DOWN }, team: 'friend' })) },
            {
                do: 'collect', text: 'Fetch the flares from the beach huts', what: 'box', label: 'flares', watch: false, items: [[8, 4, 'road4'], [8, 4, 'road9'], 'road5', 'alley'],
                bark: [['count', 'sol', 'Those are flares. Or candles. We will know soon.', 'happy']],
            },
            {
                do: 'collect', text: 'Drive the beach, light the boats', what: 'flare', throw: true, fast: 110, r: 80, time: 26, label: 'boats', watch: false, fail: 'The fuses burned out',
                items: [bay(640, 180), bay(640, 330), bay(640, 480), bay(630, 640), bay(620, 800)],
                bark: [['count', 'sol', 'One. Ooh.', 'happy'], ['count', 'sol', 'Two. Aah.', 'happy'], ['count', 'sol', 'That was a seagull. Sorry, seagull.', 'worried']],
            },
            {
                do: 'pulsehit', text: 'Pulse the drones putting them out', heat: 0, cops: 0, targets: [drone(bay(620, 200)), drone(bay(600, 260)), drone(bay(610, 520)), drone(bay(560, 560)), drone(bay(560, 800)), drone(bay(500, 760))],
                say: [['voice', 'Unlicensed joy detected. Please remain dim.', 'happy'], ['sol', 'They have little buckets. That is just mean.', 'angry']],
                bark: [['half', 'sol', 'They sparkle a bit when they fall. Nice touch.', 'happy']],
            },
            {
                do: 'smash', text: 'Ram the firework crates on the pier', what: 'firework', min: 60, label: 'crates', watch: false,
                targets: [bay(660, 480), bay(700, 512), bay(745, 480), bay(790, 512), bay(835, 480)],
                say: [['sol', 'The fuses are wet. The spare crates are on the pier. Give them a bump.']],
                bark: [['count', 'sol', 'It is fizzing. Is it meant to fizz?', 'worried'], ['count', 'sol', 'That one winked at me.', 'happy']],
            },
            {
                do: 'outrun', text: 'Get away from the fireworks', what: 'fire', speed: 190, lead: 360, heat: 0, cops: 0,
                route: [bay(850, 496), bay(640, 500), bay(416, 512), bay(416, 208), bay(336, 128), bay(192, 128), bay(192, 752), bay(272, 832), bay(432, 832), bay(500, 900)],
                say: [['sol', 'Okay. All of them at once. That is one way to do it. Drive.', 'worried']],
                bark: [['near', 'sol', 'Your number plate is purple now.', 'worried'], ['half', 'sol', 'Do not look up yet. I know. Do not look.', 'happy']],
            },
            { do: 'goto', text: 'Watch the show from the breaker', at: 'breaker', watch: false, say: [['sol', 'Okay. Now look up.', 'happy']] },
        ],
        outro: [['sol', 'My mother said fireworks are just the sky trying things on. She was right about most things.', 'happy']],
    },
];
