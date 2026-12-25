// What the places in the plan are called and what you can do there.
//   kind    'garage' upgrades and cars    'spray' lose the police for money    'spot' part of the story
//   safe    the money you carry is counted here      hidden   not on the map until the story has been there
const spray = { name: 'Respray', text: 'A new colour, and nobody is looking for you.', kind: 'spray' };
export const PLACE_INFO = {
    home: { name: 'Home', text: 'Second floor. The light is on.', kind: 'spot', safe: true },
    garage: { name: "Moss's garage", text: 'Cars, paint, upgrades. Your money is safe here.', kind: 'garage', safe: true },
    bakery: { name: 'Corner shop', text: 'Open until ten.', kind: 'spot' },
    bank_old: { name: 'Savings Bank, Mill Street' },
    bank_docks: { name: 'Savings Bank, Harbour' },
    pier: { name: 'The Anchor', text: 'A bar where nobody asks.', kind: 'spot' },
    spray_docks: spray,
    bank_frost: { name: 'Savings Bank, Frosthill' },
    lodge: { name: "Ellie's school", text: 'The bell goes at eight.', kind: 'spot' },
    bank_foundry: { name: 'Savings Bank, Foundry' },
    hideout: { name: 'The lock-up', text: 'The key is where he always leaves it.', kind: 'garage', safe: true, hidden: true },
    spray_foundry: spray,
    casino: { name: 'The Golden Mile', text: 'They count on Sundays.', kind: 'spot' },
    bank_neon: { name: 'Savings Bank, Neon Strip' },
    bank_beach: { name: 'Savings Bank, Sunset Beach' },
    villa: { name: 'The white house', text: 'Rented, like everything he has.', kind: 'spot', hidden: true },
    spray_beach: spray,
    prison: { name: 'Stonegate Prison', text: 'Not again.', kind: 'spot', hidden: true },
    motel: { name: 'Motel', text: 'Room nine.', kind: 'spot' },
    bank_desert: { name: 'Savings Bank, Dustbowl' },
    mansion: { name: "The chairman's house" },
    bank_garden: { name: 'Savings Bank, The Gardens' },
    spray_garden: spray,
    tower: { name: 'Meridian House' },
    station: { name: 'Central Station', text: 'The mail goes at ten.', kind: 'spot' },
    bank_downtown: { name: 'Savings Bank, Head Office' },
};

// Jobs you can do for yourself between chapters
//   rooms    one after the other, if there are more      after    the chapter that has to be over first
export const SIDE = {
    bank_old: { rooms: ['bank_old'], after: 'night' },
    bank_docks: { rooms: ['bank_docks'], after: 'harbour' },
    bank_frost: { rooms: ['bank_frost'], after: 'closing' },
    bank_foundry: { rooms: ['bank_foundry'] },
    bank_neon: { rooms: ['bank_neon'] },
    bank_beach: { rooms: ['bank_beach'] },
    bank_desert: { rooms: ['bank_desert'] },
    bank_garden: { rooms: ['bank_garden'] },
    bank_downtown: { rooms: ['bank_downtown'] },
    mansion: { rooms: ['mansion'], after: 'frank', text: 'Go in' },
    tower: { rooms: ['tower_1', 'tower_2', 'tower_3'], after: 'after', text: 'Go in' },
};
