// The films, acted out. `s` is described in src/film/index.js; the sets are in src/film/sets.js, the poses in src/film/people.js.
// Three things come back: the plate he pushes away, the lunchbox, and the word overtime.
const away = (s, a, x, o) => { s.walk(a, x, o); };       // off they go, nobody waits for them
const inn = (t) => t * t;                                 // starts slowly, like a train

export const SCENES = {
    // ------------------------------------------------------------ behind the first page: he sits in the car and does not go in
    async title(s) {
        s.set('street', { window: 1, shape: 1, car: 1, carx: -64, dan: 1, rain: 0.8, wet: 1, bins: 1 });
        s.air('old', 0.8);
        s.cam(-22, -86, 1);
        s.fade(0, 1.6);
        await s.cam(34, -88, 1.06, 22);
        await s.wait(5);
        s.with({ window: 0 });                              // she has gone to bed
        await s.wait(5);
        s.with({ carl: 1 });
        await s.wait(2.4);
        await s.glide('carx', 420, 5, inn);
        await s.wait(4);
        await s.fade(1, 1.6);
    },

    // ------------------------------------------------------------ act one
    async gate(s) {
        s.set('gate', {});
        s.air('foundry', 0.35);
        const dan = s.actor('dan_work', { x: -330, hand: 'lunchbox' }), moss = s.actor('moss', { x: 26, face: -1, pose: 'arms' });
        const a = s.actor('man2', { x: -158, face: -1, pose: 'smoke' }), b = s.actor('man3', { x: -226, face: 1, pose: 'stand' }), c = s.actor('man1', { x: 96, face: -1, pose: 'stand' });
        s.cam(-90, -90, 1);
        s.fade(0, 1.8);
        s.note('October, twenty to six in the morning');
        s.cam(-20, -90, 1, 8);
        await s.walk(dan, -30);
        await s.wait(0.7);
        await s.say(moss, 'They chained it at four.');
        dan.pose = 'tired';
        await s.say(dan, 'There is steel in the furnace.');
        await s.say(moss, 'There was.');
        s.cam(-12, -96, 1.8, 2.4);
        await s.wait(0.8);
        await s.say(dan, 'What does the paper say?');
        await s.say(moss, 'That the bank is sorry.');
        await s.wait(0.6);
        away(s, a, -420, { slow: true }); away(s, b, -440, { slow: true }); away(s, c, 420, { slow: true });
        await s.say(moss, 'Twenty-two years. What will you tell Anna?');
        await s.wait(1.4);
        moss.pose = 'stand';
        away(s, moss, 420, { slow: true });
        await s.cam(-20, -90, 1, 3.4);
        dan.pose = 'bowed';
        await s.wait(2);
        await s.fade(1, 1);
        // Where does a man go at noon, when he is supposed to be at work?
        s.set('car', { speed: 0, rain: 0.7 });
        s.air('old', 0.7);
        const he = s.actor('dan_work', { x: 14, pose: 'drive' });
        he.pose = 'table'; he.hand = 'sandwich';
        s.cam(24, -76, 1.7);
        s.fade(0, 0.8);
        s.cam(16, -78, 1.9, 7);
        await s.wait(2.6);
        he.pose = 'drive'; he.hand = null;
        await s.wait(1.4);
        he.shut = true;
        await s.wait(1.8);
        await s.fade(1, 1.2);
    },

    async supper(s) {
        s.set('kitchen', { heater: 1, food: { l: 1, r: 1, m: 1 }, pot: 1, bill: 1 });
        s.music('title');
        s.air('inside');
        const anna = s.actor('anna_belly', { x: 66, face: -1, pose: 'table' }), ellie = s.actor('ellie', { x: 24, face: -1 }), dan = s.actor('dan_work', { x: -214, face: 1, hand: 'lunchbox', pose: 'stand' });
        s.cam(-40, -86, 1);
        s.fade(0, 1.2);
        s.note('December');
        s.sfx('door_in');
        await s.wait(0.6);
        away(s, ellie, -128, { speed: 62 });
        await s.walk(dan, -146, { slow: true });
        ellie.pose = 'hug'; dan.pose = 'hugLow';
        await s.say(ellie, 'You smell of rain.');
        await s.say(anna, 'How was it?');
        dan.pose = 'stand'; ellie.pose = 'stand';
        await s.say(dan, 'Same as always.');
        await s.fade(1, 0.5);

        s.with({ lunch: 'shut', lunchAt: -46, food: { l: 1, r: 1, m: 0 } });
        dan.x = -66; dan.face = 1; dan.pose = 'table'; dan.hand = null;
        ellie.x = 10; ellie.face = 1; anna.pose = 'table';
        s.cam(0, -74, 1.7);
        await s.wait(0.5);
        await s.fade(0, 0.6);
        await s.wait(1);
        await s.say(ellie, 'Is there any more?');
        anna.pose = 'reach';
        await s.wait(0.9);
        anna.pose = 'table';
        await s.wait(0.6);
        // He pushes his plate across
        ellie.face = -1;
        dan.pose = 'glass';
        await s.wait(0.5);
        s.with({ food: { r: 1, m: 1 } });
        await s.wait(0.5);
        dan.pose = 'table';
        await s.say(ellie, 'Aren\'t you hungry?');
        await s.say(dan, 'I ate at work.');
        await s.cam(38, -78, 2.3, 1.6);
        await s.wait(1.6);
        await s.fade(1, 0.6);

        s.remove(ellie);
        s.with({ food: {}, pot: 0, letter: 1 });
        s.cam(0, -80, 1.45);
        await s.fade(0, 0.6);
        await s.say(anna, 'The bank wrote again. Three hundred by Friday, or they start with the furniture.');
        await s.wait(0.6);
        s.sfx('click');
        s.with({ heater: 0 });
        await s.cam(-84, -60, 1.5, 1.1);
        await s.wait(1);
        await s.say(anna, 'That was the last coin.');
        await s.cam(-20, -82, 1.3, 1.1);
        dan.pose = 'stand';
        await s.wait(0.5);
        await s.say(dan, 'They need people on the night shift.');
        await s.say(anna, 'Tonight?');
        await s.say(dan, 'It pays better.');
        s.with({ lunch: null });
        dan.hand = 'lunchbox';
        s.cam(-90, -86, 1.2, 3);
        await s.walk(dan, -190, { slow: true });
        await s.say(anna, 'Dan. Eat something.');
        dan.face = 1;
        await s.say(dan, 'I will.');
        s.sfx('door');
        await s.fade(1, 0.9);
    },

    async hinge(s) {
        s.set('garage', { hood: 1 });
        s.music('garage');
        s.air('inside');
        const moss = s.actor('moss', { x: 40, face: 1, pose: 'work' }), dan = s.actor('dan', { x: -250 });
        s.cam(-10, -88, 1);
        s.fade(0, 0.8);
        await s.walk(dan, -26);
        await s.say(moss, 'What did Anna say?');
        await s.wait(0.5);
        await s.say(dan, 'I have not told her.');
        moss.pose = 'stand'; moss.face = -1;
        await s.wait(0.5);
        await s.say(moss, 'It has been eight weeks, Dan. Where does she think you go?');
        await s.say(dan, 'To work.');
        await s.wait(0.7);
        await s.say(moss, 'I can\'t lend you money. I sold the good tools on Monday.');
        s.cam(6, -96, 1.9, 2.2);
        await s.say(dan, 'The savings bank on Mill Street. Whose door is that?');
        moss.pose = 'arms';
        await s.wait(0.9);
        await s.say(moss, 'Ours. Ninety-four. You did the hinges.');
        await s.say(dan, 'One of them was bad. I told the foreman.');
        await s.say(moss, 'He said nobody would ever know.');
        await s.wait(0.9);
        await s.say(dan, 'Nobody but me.');
        await s.wait(0.8);
        moss.face = 1;
        await s.say(moss, 'Go home, Dan.');
        await s.say(dan, 'It is cold at home.');
        await s.wait(0.6);
        s.cam(-30, -90, 1.4, 2);
        await s.walk(moss, -70);
        moss.pose = 'reach'; s.sfx('rustle');
        await s.wait(0.7);
        moss.hand = 'mask'; moss.pose = 'hold'; moss.face = 1;
        await s.wait(0.5);
        moss.pose = 'give'; dan.face = -1;
        await s.say(moss, 'One guard. He walks the same round since his wife died. I never said that.');
        moss.hand = null; dan.hand = 'mask';
        await s.fade(1, 0.9);
    },

    async shop(s) {
        s.set('shop', { bank: 1, goods: { milk: 64, bread: 82, eggs: 100, med: 112 } });
        s.air('inside');
        const dan = s.actor('dan', { x: 26, pose: 'tired' }), clerk = s.actor('clerk', { x: 196, face: -1, pose: 'reach' });
        s.cam(70, -88, 1.1);
        await s.fade(0, 0.9);
        s.sfx('beep');
        await s.say(clerk, 'Eleven forty.');
        clerk.pose = 'stand';
        dan.pose = 'reach'; dan.hand = 'coin';
        for (let i = 0; i < 4; i++) { s.sfx('coin'); await s.wait(0.34); }
        dan.hand = null; dan.pose = 'tired';
        await s.wait(0.9);
        dan.pose = 'reach'; await s.wait(0.5);
        s.with({ goods: { milk: 64, bread: 82, med: 112 } }); s.sfx('rustle');
        await s.say(dan, 'Not the eggs.');
        s.sfx('beep');
        await s.say(clerk, 'Nine ten.');
        await s.wait(0.8);
        s.with({ goods: { bread: 82, med: 112 } }); s.sfx('rustle');
        await s.say(dan, 'Not the milk.');
        dan.pose = 'bowed';
        s.cam(96, -84, 1.9, 1.6);
        await s.wait(1.2);
        clerk.pose = 'reach';
        await s.wait(0.5);
        s.with({ goods: { milk: 70, bread: 82, med: 112 } });
        await s.say(clerk, 'That one is out of date tomorrow. I would only throw it away.');
        clerk.pose = 'stand';
        await s.wait(1);
        // Behind the clerk there is a window, and across the street a light is on
        dan.pose = 'stand';
        await s.cam(120, -100, 2.2, 2.6);
        await s.say(dan, 'How late are they open?', { after: 0.4 });
        await s.say(clerk, 'The bank? They shut an hour ago. Why?');
        await s.wait(0.8);
        await s.say(dan, 'No reason.');
        await s.fade(1, 0.9);
    },

    async overtime(s) {
        s.set('kitchen', { heater: 0, food: {}, cups: 0, bill: 1 });
        s.music('title');
        s.air('inside');
        const anna = s.actor('anna_belly', { x: 66, face: -1, pose: 'tableBowed' }), dan = s.actor('dan', { x: -216, hand: 'groceries', arms: 'both', pose: 'carry' });
        s.cam(-30, -86, 1);
        s.fade(0, 1);
        s.note('Five in the morning');
        await s.walk(dan, -128, { slow: true });
        // Coins into the meter first
        dan.pose = 'reach'; dan.face = 1;
        await s.wait(0.5);
        s.sfx('coin'); await s.wait(0.3); s.sfx('coin'); await s.wait(0.3); s.sfx('click');
        s.with({ heater: 1 });
        await s.wait(1);
        dan.pose = 'carry';
        anna.pose = 'table';
        await s.walk(dan, -70, { slow: true });
        dan.pose = 'give';
        await s.wait(0.5);
        await s.say(anna, 'You were gone all night.');
        anna.pose = 'stand'; await s.wait(0.6);
        await s.walk(anna, 36, { slow: true });
        dan.hand = null; anna.hand = 'milk'; anna.pose = 'hold';
        s.cam(-10, -92, 1.9, 2);
        await s.say(anna, 'Milk. Oranges. Dan, there is butter in here.');
        await s.say(anna, 'Overtime?');
        await s.wait(1.1);
        await s.say(dan, 'Overtime.');
        anna.hand = null;
        s.walk(dan, -14, { slow: true });
        await s.walk(anna, 8, { slow: true });
        dan.pose = 'hug'; anna.pose = 'hug';
        await s.cam(-12, -98, 2.6, 2.4);
        await s.say(anna, 'You are shaking.');
        await s.say(dan, 'It is cold out.');
        await s.wait(1.4);
        await s.fade(1, 0.8);
        // The lunchbox goes where nobody can reach
        anna.hidden = true;
        s.with({ lunch: null });
        dan.x = 126; dan.face = 1; dan.pose = 'surrender'; dan.hand = 'lunchbox';
        s.cam(120, -100, 1.5);
        await s.fade(0, 0.6);
        await s.wait(1.6);
        await s.fade(1, 0.8);
    },

    // ------------------------------------------------------------ two
    async schoolrun(s) {
        s.set('car', { pass: 1, speed: 0.9, rain: 0.3 });
        s.air('old', 0.3);
        const dan = s.actor('dan', { x: 14, pose: 'drive' }), ellie = s.actor('ellie', { x: -70, y: -14, pose: 'sit' });
        s.cam(-20, -78, 1.55);
        s.fade(0, 0.8);
        s.note('Half past seven. It is still dark');
        await s.wait(1.2);
        await s.say(ellie, 'What do you make at work?');
        await s.say(dan, 'Doors.');
        await s.say(ellie, 'What kind of doors?');
        await s.say(dan, 'The kind nobody can open.');
        await s.wait(0.7);
        s.cam(-52, -80, 2, 2);
        await s.say(ellie, 'Then how do people get in?');
        await s.wait(1.2);
        s.cam(16, -86, 2, 1.6);
        await s.say(dan, 'They have to ask somebody who made it.');
        await s.wait(0.5);
        await s.say(ellie, 'We are going to be late again.');
        await s.fade(1, 0.7);
    },

    async anchor(s) {
        s.set('bar', {});
        s.music('garage');
        s.air('inside');
        const frank = s.actor('frank', { x: -70, face: 1, pose: 'table' }), dan = s.actor('dan', { x: 250, face: -1 });
        s.cam(0, -90, 1.1);
        s.fade(0, 0.9);
        await s.walk(dan, 92);
        await s.say(dan, 'Moss said you were asking about me.');
        frank.pose = 'glass';
        await s.wait(0.6);
        frank.pose = 'table'; dan.x = 70; dan.pose = 'table';
        await s.wait(0.4);
        s.cam(0, -82, 1.7, 2.4);
        await s.say(frank, 'I read about Mill Street. No drill, no powder. The paper says the door was simply open.');
        await s.say(frank, 'Doors like that are never simply open. Somebody asked it nicely.');
        await s.say(dan, 'I am a welder. I don\'t know anything about it.');
        await s.wait(0.5);
        s.with({ plan: 1 }); s.sfx('rustle');
        await s.say(frank, 'The harbour branch. A Meridian door, nineteen ninety-eight.');
        await s.cam(48, -88, 2.6, 1.6);
        await s.say(dan, 'Ninety-seven.');
        await s.wait(1.2);
        await s.cam(-40, -88, 2.4, 1);
        frank.pose = 'tableSmoke';
        await s.say(frank, 'Ninety-seven.');
        await s.wait(0.6);
        s.cam(0, -84, 1.5, 2);
        await s.say(frank, 'How much do you owe, Dan?');
        dan.pose = 'tableBowed';
        await s.wait(1.4);
        await s.fade(1, 0.9);
    },

    // ------------------------------------------------------------ three
    async joe(s) {
        s.set('ward', { chair: 1 });
        s.air('inside');
        s.music('prison');
        const joe = s.actor('joe', { x: -44, y: -45, face: 1, pose: 'lie', shadow: false, noRim: true }), dan = s.actor('dan', { x: 250, face: -1, pose: 'tired' });
        s.cam(20, -88, 1.1);
        s.fade(0, 1.2);
        s.note('St. Anne\'s, two days later');
        await s.walk(dan, 76, { slow: true });
        dan.pose = 'sitBowed';
        s.cam(-4, -80, 1.7, 2.6);
        await s.wait(1);
        await s.say(joe, 'Dan Marsh. Did you find work?');
        await s.say(dan, 'Nights.');
        await s.say(joe, 'Me too. I was a guard for nineteen days. Then the alarm went, and so did my heart.');
        await s.wait(0.7);
        await s.say(dan, 'I read about it.');
        await s.say(joe, 'They went straight through the bolt side. I looked at the cut before I fell over.');
        s.cam(36, -84, 2.3, 2);
        await s.say(joe, 'Beautiful cut. I only ever knew one man who cut like that.');
        await s.wait(1.8);
        s.cam(0, -80, 1.7, 1.6);
        await s.say(joe, 'How far along is Anna?');
        await s.say(dan, 'Seven months.');
        await s.wait(0.6);
        await s.say(joe, 'Then go home, Dan.');
        dan.pose = 'stand';
        await s.wait(0.7);
        dan.hand = 'letter'; dan.pose = 'give';
        await s.wait(0.9);
        dan.hand = null; dan.pose = 'tired';
        s.sfx('rustle');
        await s.wait(0.6);
        dan.face = 1;
        await s.walk(dan, 280, { slow: true });
        await s.fade(1, 0.9);
    },

    // ------------------------------------------------------------ four
    async gun(s) {
        s.set('bar', { plan: 1 });
        s.music('garage');
        s.air('inside');
        const frank = s.actor('frank', { x: -70, face: 1, pose: 'table' }), dan = s.actor('dan', { x: 70, face: -1, pose: 'table' });
        s.cam(0, -84, 1.35);
        await s.fade(0, 0.8);
        await s.say(frank, 'Frosthill. They leave the vault open until five. No cutting, no noise.');
        await s.say(dan, 'At five there are people in there.');
        await s.wait(0.5);
        frank.pose = 'glass'; await s.wait(0.4);
        s.with({ gun: 1 }); s.sfx('click');
        s.cam(0, -62, 2.5, 1.2);
        await s.wait(1.6);
        s.cam(0, -84, 1.6, 1.6);
        await s.say(frank, 'It is so that you won\'t need it.');
        await s.say(dan, 'It is Ellie\'s birthday. I said I would be home at six.');
        await s.say(frank, 'You will be home at half past five. With a present.');
        await s.wait(1);
        dan.pose = 'glass'; await s.wait(0.6);
        s.with({ gun: 0 }); dan.hand = 'gun'; dan.pose = 'table';
        await s.wait(0.8);
        await s.fade(1, 0.9);
    },

    async purse(s) {
        s.set('bank', {});
        s.air('inside');
        const dan = s.actor('dan_mask', { x: 30, face: -1, pose: 'point', hand: 'gun', handF: 'bag' }), kid = s.actor('girl', { x: -66, face: 1 });
        s.actor('woman1', { x: -112, face: 1, pose: 'hands' }); s.actor('man1', { x: -190, face: 1, pose: 'hands' }); s.actor('boss', { x: 150, face: -1, pose: 'surrender' });
        s.cam(0, -84, 1.1);
        await s.fade(0, 0.5);
        await s.wait(0.8);
        await s.say(dan, 'Nobody gets up. We are nearly done.');
        s.cam(-22, -76, 1.8, 2);
        await s.walk(kid, -24, { slow: true });
        await s.wait(0.4);
        kid.hand = 'purse'; kid.pose = 'give';
        await s.say(kid, 'You can have mine too.');
        await s.wait(0.5);
        dan.pose = 'stand';
        await s.cam(0, -84, 2.4, 1.6);
        await s.wait(1.4);
        await s.say(kid, 'It is two sixty. Is it for your children?');
        await s.wait(1.8);
        dan.pose = 'bowed';
        await s.wait(0.6);
        s.cam(20, -88, 1.2, 1);
        dan.face = 1;
        s.sfx('alarm');
        await s.walk(dan, 300, { speed: 80 });
        await s.fade(1, 0.6);
    },

    async birthday(s) {
        s.set('kitchen', { heater: 1, lamp: 0, food: {}, cake: 1, candles: 1, balloons: 1, marks: 4 });
        s.air('inside');
        const ellie = s.actor('ellie', { x: 16, face: -1 }), anna = s.actor('anna_belly', { x: 66, face: -1, pose: 'table' });
        s.cam(0, -80, 1.3);
        s.fade(0, 0.9);
        s.note('Six o\'clock');
        await s.wait(1.8);
        await s.say(ellie, 'We can wait a bit.');
        await s.fade(1, 0.5);
        s.with({ cake: 0.5 });
        s.note('Eight o\'clock');
        await s.fade(0, 0.5);
        await s.wait(1.6);
        await s.say(anna, 'Blow them out, love. I will light them again when he comes.');
        await s.wait(0.5);
        await s.fade(1, 0.5);
        s.with({ cake: 0.12, candles: 0, hall: 1 });
        ellie.x = -66; ellie.face = 1; ellie.y = -10; ellie.pose = 'tableBowed'; ellie.shut = true; anna.hidden = true;
        const dan = s.actor('dan', { x: -222, hand: 'gift', pose: 'carry' }), she = s.actor('anna_belly', { x: 120, face: -1, pose: 'wall' });
        s.music('title');
        s.note('Twenty past eleven');
        s.cam(-60, -84, 1.2);
        await s.fade(0, 0.7);
        await s.walk(dan, -118, { slow: true });
        await s.wait(1.6);
        dan.pose = 'bowed';
        s.cam(0, -86, 1.3, 3);
        await s.say(she, 'She stayed up until ten.');
        await s.say(dan, 'I was—', { time: 1.1 });
        await s.say(she, 'Overtime. I know.');
        await s.wait(1.2);
        s.cam(-84, -72, 2, 2.4);
        dan.hand = null; dan.pose = 'crouch';
        await s.wait(1.2);
        await s.say(dan, 'Two sixty.', { after: 1.2 });
        await s.fade(1, 1);
    },

    // ------------------------------------------------------------ five
    async vans(s) {
        s.set('garage', { carx: 150 });
        s.music('garage');
        s.air('inside');
        const moss = s.actor('moss', { x: -70, face: 1, pose: 'work' }), dan = s.actor('dan', { x: 30, face: -1, pose: 'arms' });
        s.cam(-14, -90, 1.3);
        await s.fade(0, 0.7);
        await s.say(moss, 'They are scared of their own doors now. They move the money at night, in vans.');
        await s.say(dan, 'How strong is a van?');
        moss.face = 1; moss.pose = 'stand';
        await s.say(moss, 'We never built those. Hit it from behind. Three times, four.');
        await s.wait(0.8);
        s.cam(-18, -96, 2, 2);
        await s.say(moss, 'How much is enough, Dan?');
        await s.wait(1.4);
        await s.say(dan, 'I keep getting there and it keeps moving.');
        await s.fade(1, 0.8);
    },

    async lunchbox(s) {
        s.set('kitchen', { heater: 1, food: {}, lunch: 'open', lunchAt: 0, bill: 1 });
        s.air('inside');
        const anna = s.actor('anna_belly', { x: 66, face: -1, pose: 'table' }), dan = s.actor('dan', { x: -216, pose: 'tired' });
        s.cam(-20, -86, 1.05);
        await s.fade(0, 1);
        s.walk(dan, -120, { slow: true });
        await s.wait(2.2);
        // She does not look up
        await s.wait(1.2);
        await s.say(anna, 'You forgot your scarf. I took it to the foundry.');
        await s.wait(1);
        s.cam(20, -80, 1.8, 3);
        await s.say(anna, 'There is grass growing in the gate.');
        await s.wait(1.6);
        await s.say(anna, 'Since October, Dan.');
        dan.pose = 'bowed';
        s.cam(-40, -86, 1.5, 1.8);
        await s.say(dan, 'I was going to tell you when I had found something.');
        await s.say(anna, 'You found something.');
        await s.wait(1.3);
        await s.walk(dan, -66, { slow: true }); dan.pose = 'tableBowed';
        s.music('title');
        s.cam(0, -80, 1.8, 2);
        await s.say(anna, 'Was anybody hurt?');
        await s.wait(0.7);
        await s.say(dan, 'Joe Kessler. His heart.');
        await s.wait(0.8);
        await s.say(dan, 'One more. Then we are clear, and I never go out at night again.');
        await s.say(anna, 'I don\'t want clear. I want you at this table.');
        await s.wait(1);
        anna.pose = 'glass';
        await s.wait(0.8);
        await s.say(anna, 'He is kicking. Give me your hand.');
        dan.pose = 'glass';
        await s.cam(0, -76, 2.6, 2);
        await s.wait(1.6);
        await s.say(anna, 'Promise me.');
        await s.wait(1.8);
        await s.say(dan, 'After this one.');
        anna.pose = 'table';
        await s.wait(1.4);
        await s.fade(1, 1.2);
    },

    // ------------------------------------------------------------ six
    async sunday(s) {
        s.set('bar', { plan: 1 });
        s.music('garage');
        s.air('inside');
        const frank = s.actor('frank', { x: -70, face: 1, pose: 'table' }), dan = s.actor('dan', { x: 70, face: -1, pose: 'table' });
        s.cam(0, -84, 1.4);
        await s.fade(0, 0.8);
        await s.say(frank, 'The casino counts on Sundays. Everything in one room, behind one door.');
        await s.say(dan, 'Two thousand and three. I remember that one.');
        await s.say(frank, 'I thought you might.');
        await s.wait(0.6);
        s.cam(-34, -88, 2.3, 1.6);
        await s.say(dan, 'You haven\'t touched your drink.');
        frank.face = -1;
        await s.wait(1.3);
        frank.face = 1;
        await s.say(frank, 'I am driving.');
        await s.wait(0.6);
        s.cam(0, -84, 1.5, 1.6);
        await s.say(dan, 'After this I am out.');
        await s.say(frank, 'After this everybody is out.');
        await s.wait(0.8);
        await s.fade(1, 0.9);
    },

    async arrest(s) {
        s.set('street', { window: 1, shape: 1, car: 1, carx: -300, dan: 1, carl: 1, snow: 0.5, bins: 1, police: [] });
        s.air('old', 0, 0.3);
        s.cam(-60, -88, 1);
        s.fade(0, 0.8);
        await s.glide('carx', -78, 2.6, (t) => 1 - (1 - t) ** 2);
        s.with({ brake: 1 });
        await s.wait(1.2);
        s.sfx('notice');
        s.with({ police: [[-250, 1]] });
        await s.wait(0.9);
        s.with({ police: [[-250, 1], [216, -1]] });
        await s.wait(1);
        // He could still go
        await s.cam(-60, -66, 2, 2);
        await s.wait(1);
        s.with({ shape: 0, hall: 1 });
        s.sfx('door_in');
        const ellie = s.actor('ellie_night', { x: 30, face: -1 }), anna = s.actor('anna_night', { x: 34, face: -1, z: -1 });
        await s.cam(0, -80, 1.6, 1.4);
        await s.walk(ellie, 8, { slow: true });
        await s.say(ellie, 'Dad?');
        s.with({ carl: 0, dan: 0 });
        s.sfx('click');
        await s.wait(0.6);
        const dan = s.actor('dan', { x: -58, pose: 'stand', over: true });
        await s.wait(0.7);
        const hale = s.actor('hale', { x: 214, face: -1, over: true });
        await s.walk(hale, 96, { slow: true });
        dan.pose = 'surrender';
        s.cam(20, -86, 1.4, 2);
        await s.wait(0.8);
        await s.say(hale, 'Mr Marsh. My name is Hale.');
        await s.say(dan, 'Give me a minute.');
        await s.wait(0.9);
        await s.say(hale, 'Take two.');
        dan.pose = 'stand';
        s.music('title');
        await s.walk(dan, -18, { slow: true });
        dan.pose = 'kneelHug'; ellie.pose = 'hug';
        await s.cam(-6, -60, 2.7, 2.6);
        await s.wait(0.8);
        await s.say(ellie, 'Are you going to work?');
        await s.wait(0.8);
        await s.say(dan, 'Yes.');
        await s.say(ellie, 'Is it overtime?');
        await s.wait(1.2);
        await s.say(dan, 'Yes. A lot of it.');
        await s.wait(2);
        await s.cam(24, -88, 1.2, 3.4);
        anna.pose = 'bowed';
        await s.wait(1.4);
        await s.fade(1, 1.8);
    },

    // ------------------------------------------------------------ seven
    async sentence(s) {
        s.set('court', { benches: 1 });
        s.music('prison');
        s.air('inside');
        const dan = s.actor('dan_suit', { x: -50, pose: 'stand' });
        s.actor('judge', { x: 156, y: -66, face: -1, pose: 'table', shadow: false }); const anna = s.actor('anna_belly', { x: -168, pose: 'sit' });
        s.actor('guard', { x: -100, pose: 'stand' });
        s.cam(-10, -92, 1);
        await s.fade(0, 1);
        await s.say('judge', 'Three banks and a casino. The court has read your wife\'s letter.');
        await s.wait(0.6);
        await s.say('judge', 'Twelve years.');
        s.sfx('thud');
        await s.cam(-120, -86, 1.8, 2.2);
        anna.pose = 'hands';
        dan.face = -1;
        await s.wait(1.8);
        await s.fade(1, 0.8);

        // The same pane of glass, again and again
        s.set('visit', {});
        s.air('prison');
        const he = s.actor('dan_prison', { x: -40, pose: 'glass' }), kid = s.actor('ellie', { x: 40, face: -1, pose: 'glass' }), she = s.actor('anna_belly', { x: 92, face: -1 });
        s.actor('guard', { x: -160, pose: 'arms' });
        s.cam(6, -82, 1.4);
        s.note('February');
        await s.fade(0, 0.7);
        await s.wait(0.6);
        await s.say(kid, 'Can you open this one?');
        await s.wait(0.9);
        await s.say(he, 'No. I didn\'t make this one.');
        await s.wait(0.8);
        await s.fade(1, 0.6);

        s.remove(kid); s.remove(she);
        const mum = s.actor('anna', { x: 42, face: -1, pose: 'carry', hand: 'bundle' });
        s.note('April');
        await s.fade(0, 0.6);
        await s.say(mum, 'He is called Sam. After your father.');
        he.pose = 'glass';
        s.cam(4, -84, 2.2, 2);
        await s.say(he, 'He is so small.');
        await s.wait(1.2);
        await s.fade(1, 0.6);

        s.remove(mum);
        const big = s.actor('ellie_ten', { x: 42, face: -1, pose: 'sit' });
        he.pose = 'table';
        s.note('A year later');
        s.cam(6, -82, 1.4);
        await s.fade(0, 0.6);
        await s.wait(0.8);
        await s.say(he, 'How is school?');
        await s.wait(1);
        await s.say(big, 'Fine.');
        await s.wait(1.8);
        await s.fade(1, 0.6);

        s.remove(big);
        he.pose = 'tableBowed';
        s.with({ dim: 0.3 });
        s.note('Another year');
        await s.fade(0, 0.6);
        await s.wait(2.6);
        await s.fade(1, 0.8);

        s.set('cell', { marks: 128, photo: 1, drawing: 1, stool: -60 });
        const me = s.actor('dan_prison', { x: -168, pose: 'sitBowed', hand: 'paper' }), otto = s.actor('otto', { x: -60, face: -1, pose: 'sit' });
        s.cam(-90, -84, 1.2);
        await s.fade(0, 0.8);
        await s.say('anna', '"The bank takes the flat on the first. We will find something. Sam can walk now."');
        await s.wait(0.5);
        await s.say('anna', '"Don\'t do anything stupid. You have done enough."');
        await s.wait(1);
        s.cam(-110, -78, 1.8, 2);
        me.pose = 'sit'; me.hand = null;
        await s.say(otto, 'What does she write?');
        await s.wait(0.9);
        await s.say(me, 'How did you get out, the last time?');
        await s.wait(1);
        await s.fade(1, 1);
    },

    // ------------------------------------------------------------ eight
    async empty(s) {
        s.set('kitchen', { empty: 1, lamp: 0, marks: 5 });
        s.air('old', 0.3);
        const dan = s.actor('dan', { x: -256, pose: 'tired', hand: 'torch' });
        s.cam(-60, -90, 1);
        s.fade(0, 1.4);
        s.sfx('door');
        await s.walk(dan, -60, { slow: true });
        await s.wait(1);
        dan.face = 1;
        await s.wait(1);
        dan.face = -1;
        await s.wait(0.8);
        // On the frame of the door somebody has kept count
        s.cam(-160, -72, 1.6, 3);
        await s.walk(dan, -158, { slow: true });
        s.glide('torch', 1, 0.5);
        s.music('title');
        dan.hand = null; dan.pose = 'give';
        await s.cam(-178, -62, 3, 2.6);
        await s.wait(0.8);
        await s.say(dan, 'Eight. Nine.');
        await s.wait(0.7);
        s.with({ marks: 6 });
        dan.pose = 'crouch';
        await s.say(dan, 'Ten.', { after: 0.9 });
        s.with({ low: 1 });
        await s.wait(0.4);
        await s.say(dan, 'And that one is you.');
        await s.wait(2);
        await s.fade(1, 1.2);
    },

    async motel(s) {
        s.set('motel', { inside: 1 });
        s.air('desert', 0, 0.4);
        const dan = s.actor('dan', { x: -250, pose: 'tired' });
        s.cam(-40, -86, 1);
        s.fade(0, 1);
        await s.walk(dan, -40, { slow: true });
        await s.cam(56, -76, 1.8, 3.2);
        await s.wait(1.8);
        s.sfx('door_in');
        const anna = s.actor('anna_coat', { x: 38, face: -1 });
        await s.cam(0, -88, 1.7, 1.2);
        await s.wait(1.2);
        await s.say(anna, 'You can\'t be here.');
        await s.say(dan, 'I know.');
        await s.wait(0.6);
        await s.say(anna, 'There is a car every night. The same man. He sits over there and drinks his coffee.');
        await s.wait(0.5);
        await s.say(dan, 'Does he talk yet? Sam?');
        await s.say(anna, 'All day. He asks where you are.');
        await s.say(dan, 'What do you tell him?');
        await s.wait(1);
        await s.say(anna, 'That you are at work.');
        s.music('title');
        await s.wait(1.2);
        await s.say(anna, 'My sister has room for us. Up north, by the lake. The last train is on Friday.');
        await s.say(anna, 'I have enough for two and a half tickets, and then I have nothing.');
        await s.wait(0.6);
        s.walk(dan, -16, { slow: true });
        await s.walk(anna, 6, { slow: true });
        s.cam(-4, -94, 2.6, 2);
        await s.say(anna, 'Did you eat?');
        await s.wait(0.8);
        await s.say(dan, 'Yes.');
        await s.say(anna, 'Liar.');
        anna.pose = 'hug'; dan.pose = 'hug';
        await s.wait(2.4);
        await s.fade(1, 1.2);
    },

    // ------------------------------------------------------------ nine
    async frank(s) {
        s.set('road', {});
        s.air('beach', 0, 0.5);
        const frank = s.actor('frank', { x: 34, face: -1, pose: 'crouch' }), dan = s.actor('dan', { x: -112, hand: 'gun', pose: 'stand' });
        s.cam(-20, -86, 1.1);
        await s.fade(0, 0.8);
        await s.walk(dan, -38);
        dan.pose = 'point'; frank.pose = 'surrender';
        await s.say(frank, 'They had me, Dan. It was you or me. You would have done the same.');
        await s.wait(0.9);
        await s.say(dan, 'Where is my share?');
        await s.say(frank, 'What share? The house is rented. The car is rented. I owe more than you ever did.');
        s.cam(-6, -96, 2.2, 2.6);
        await s.wait(1.4);
        frank.pose = 'bowed';
        await s.say(frank, 'Does it ever stop, do you think? Owing?');
        await s.wait(1.8);
        dan.pose = 'stand';
        await s.wait(0.8);
        s.cam(-10, -88, 1.5, 2);
        await s.say(frank, 'The night mail. Friday. It carries every pay packet in the north. I was going to do it myself.');
        await s.say(dan, 'Why don\'t you?');
        await s.say(frank, 'It has a Meridian door.');
        await s.wait(1);
        dan.hand = null;
        dan.face = -1;
        s.walk(dan, -160, { slow: true });
        await s.say(frank, 'You are just going to leave me here?');
        await s.say(dan, 'My daughter once asked me what I do at work.');
        await s.wait(1.2);
        await s.fade(1, 1);
    },

    // ------------------------------------------------------------ ten
    async platform(s) {
        s.set('platform', { train: 0, door: 1, steam: 1, bench: -128, clock: 0.6, snow: 0.35 });
        s.air('downtown', 0, 0.3);
        const anna = s.actor('anna_coat', { x: 58, face: -1, hand: 'suitcase' }), ellie = s.actor('ellie_ten', { x: 34, face: -1 }), sam = s.actor('sam', { x: 80, face: -1 }), dan = s.actor('dan', { x: -300, hand: 'lunchbox' });
        s.cam(0, -88, 1);
        s.fade(0, 0.8);
        s.note('Friday, 23:36');
        await s.wait(0.8);
        await s.walk(dan, -20, { speed: 74 });
        await s.wait(0.5);
        ellie.pose = 'arms';
        await s.say(ellie, 'You are late.');
        await s.say(dan, 'I know. Ten years old, and I am late.');
        await s.wait(0.9);
        s.cam(6, -78, 1.8, 2);
        dan.pose = 'give'; ellie.pose = 'stand';
        await s.say(dan, 'Here. For the journey.');
        dan.hand = null; ellie.hand = 'lunchbox'; dan.pose = 'stand';
        await s.say(ellie, 'It is heavy.');
        await s.say(dan, 'It is a long journey.');
        await s.wait(0.8);
        s.music('dawn');
        ellie.z = -1;
        s.cam(20, -70, 2.1, 2.4);
        await s.walk(sam, 8, { slow: true });
        dan.pose = 'kneel';
        await s.say(sam, 'Who is that?');
        await s.wait(0.6);
        await s.say(anna, 'That is Dad. He was at work.');
        await s.wait(1);
        s.remove(sam);
        dan.pose = 'carry'; dan.hand = 'boy'; dan.quick = 3;
        await s.cam(0, -96, 2.4, 2);
        await s.wait(2.4);
        await s.say(dan, 'He is heavy too.');
        await s.wait(0.8);
        s.sfx('train');
        await s.wait(0.9);
        await s.walk(anna, 26, { slow: true });
        s.cam(10, -92, 1.9, 1.6);
        await s.say(anna, 'There is a fourth seat, Dan.');
        await s.wait(1.6);
        await s.say(dan, 'If I sit in it, they stop the train.');
        await s.wait(1.2);
        await s.say(ellie, 'Did you eat?');
        await s.wait(1.4);
        await s.say(dan, 'No.');
        await s.wait(0.7);
        ellie.hand = 'sandwich'; ellie.pose = 'give'; ellie.z = 1;
        await s.say(ellie, 'I can eat at home.');
        dan.hand = 'sandwich'; dan.pose = 'hugLow'; ellie.pose = 'hug'; ellie.hand = null;
        s.walk(ellie, 6);
        const boy = s.actor('sam', { x: 44, face: -1 });
        await s.wait(2.6);
        dan.pose = 'stand'; ellie.pose = 'stand';
        ellie.hand = 'lunchbox';
        s.cam(0, -88, 1.05, 3);
        away(s, boy, 24); away(s, ellie, 22);
        await s.walk(anna, 22, { slow: true });
        s.remove(boy); s.remove(ellie); s.remove(anna);
        s.with({ door: 0, kid: 1 });
        s.sfx('door_in');
        await s.wait(1.4);
        s.sfx('train');
        dan.pose = 'wave'; dan.face = 1; dan.hand = null; dan.handF = 'sandwich';
        s.glide('train', 1040, 13, inn);
        await s.wait(2.4);
        await s.walk(dan, 52, { slow: true });
        await s.wait(4);
        dan.pose = 'stand';
        await s.wait(3.6);
        s.with({ train: undefined, steam: 0 });
        dan.hand = 'sandwich'; dan.handF = null;
        s.cam(-60, -86, 1.2, 4);
        await s.walk(dan, -108, { slow: true });
        dan.face = 1; dan.pose = 'sit'; dan.over = true;
        await s.wait(1.6);
        const hale = s.actor('hale', { x: -330, over: true });
        await s.walk(hale, -152, { slow: true });
        await s.wait(0.8);
        hale.pose = 'sit';
        s.cam(-128, -72, 1.9, 2.6);
        await s.wait(1.6);
        await s.say(hale, 'Was that the 23:40?');
        await s.say(dan, 'Yes.');
        await s.wait(0.8);
        await s.say(hale, 'I was supposed to stop it.');
        await s.wait(1.6);
        await s.say(hale, 'My watch is slow.');
        await s.wait(2);
        dan.pose = 'give';
        await s.wait(1.2);
        await s.say(hale, 'Finish your sandwich.');
        dan.pose = 'table';
        await s.wait(3);
        await s.cam(-60, -92, 0.95, 5);
        await s.fade(1, 2.4);
    },

    // ------------------------------------------------------------ years later
    async release(s) {
        await s.card('Eight years later', null, 3.4);
        s.set('release', { carx: 118 });
        s.air('desert', 0, 0.5);
        const dan = s.actor('dan_old', { x: -190, hand: 'bag' }), ellie = s.actor('ellie_teen', { x: 40, face: -1, pose: 'arms' });
        s.cam(-60, -90, 1);
        s.sfx('gate');
        await s.fade(0, 2);
        await s.walk(dan, -140, { slow: true });
        // He has to get used to so much of it
        dan.look = -16;
        await s.wait(2.4);
        dan.look = 0;
        await s.walk(dan, -64, { slow: true });
        s.cam(-10, -92, 1.6, 2.4);
        await s.wait(1);
        await s.say(ellie, 'You are late.');
        await s.wait(0.9);
        await s.say(dan, 'Overtime.');
        await s.wait(1);
        s.music('dawn');
        ellie.pose = 'stand';
        s.walk(dan, -14); await s.walk(ellie, 8);
        dan.pose = 'hug'; ellie.pose = 'hug';
        await s.cam(-2, -94, 2.3, 2);
        await s.wait(2.6);
        await s.say(dan, 'Is that my car?');
        await s.say(ellie, 'Moss kept it running. He says it does not like me.');
        await s.wait(0.5);
        dan.pose = 'stand'; ellie.pose = 'give'; ellie.hand = 'keys';
        await s.say(ellie, 'Mum has cooked. Go slowly. There is no hurry.');
        await s.fade(1, 1.4);
    },

    async home(s) {
        s.set('kitchen', { day: 1, food: { l: 1, r: 1, m: 1 }, pot: 1, marks: 9, chairs: [[-66, 1], [66, -1]] });
        s.music('dawn');
        s.air('inside');
        const anna = s.actor('anna_old', { x: 66, face: -1, pose: 'stand' }), sam = s.actor('sam_kid', { x: 26, face: -1 }), ellie = s.actor('ellie_teen', { x: -30, face: -1, z: -1 }), dan = s.actor('dan_old', { x: -216, pose: 'stand' });
        s.cam(-50, -88, 1.05);
        await s.fade(0, 1.6);
        await s.walk(dan, -128, { slow: true });
        await s.wait(1.4);
        await s.say(anna, 'Your chair is still broken.');
        await s.wait(0.6);
        s.cam(0, -80, 1.6, 3.4);
        await s.walk(dan, -66, { slow: true });
        dan.pose = 'table'; dan.face = 1;
        ellie.x = -10; ellie.face = 1;
        await s.wait(0.8);
        anna.pose = 'table';
        await s.wait(1.6);
        // The boy looks at his plate, and at his father's hands
        s.cam(-10, -76, 2.2, 2);
        sam.pose = 'give';
        await s.say(sam, 'Did you eat at work?');
        await s.wait(2);
        await s.say(dan, 'No.');
        await s.wait(0.9);
        await s.say(dan, 'I am starving.');
        sam.pose = 'stand';
        await s.wait(1.6);
        await s.cam(0, -88, 1, 6);
        await s.wait(2.4);
        await s.fade(1, 2.6);
        await s.card('Dead Broke', 'The city is still out there, any night you like.', 5);
    },
};
