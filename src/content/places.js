// What the places in the plan are called and what you can do there.
//   kind    'garage' upgrades and cars    'spray' lose the police for money    'spot' part of the story
//   safe    the money you carry is counted here      hidden   not on the map until the story has been there
export const PLACE_INFO = {
    home: { name: 'Home', text: 'June, soup, and a letter from the bank.', kind: 'spot', safe: true },
    garage: { name: "Moss's garage", text: 'Cars, paint, upgrades. Your money is safe here.', kind: 'garage', safe: true },
    bakery: { name: "Nino's bakery", text: 'Open since 1962. For now.', kind: 'spot' },
    bank_old: { name: 'Voss Bank, Old Town' },
    bank_docks: { name: 'Voss Bank, Harbour' },
    pier: { name: "Pearl's bar", text: 'Good fish. Bad company.', kind: 'spot' },
    spray_docks: { name: 'Respray', text: 'A new colour, and nobody is looking for you.', kind: 'spray' },
    bank_frost: { name: 'Voss Bank, Frosthill' },
    lodge: { name: 'The Lodge', text: 'Hot chocolate and quiet corners.', kind: 'spot' },
    bank_foundry: { name: 'Voss Bank, Foundry' },
    hideout: { name: 'The Shed', text: "Ida's old workshop. Nobody looks here.", kind: 'garage', safe: true, hidden: true },
    power_foundry: { name: 'Foundry substation', text: 'It hums.', kind: 'spot', hidden: true },
    spray_foundry: { name: 'Respray', text: 'A new colour, and nobody is looking for you.', kind: 'spray' },
    casino: { name: 'The Golden Voss', text: 'The house always wins.', kind: 'spot' },
    bank_neon: { name: 'Voss Bank, Neon Strip' },
    power_neon: { name: 'Neon substation', text: 'It hums.', kind: 'spot', hidden: true },
    bank_beach: { name: 'Voss Bank, Sunset Beach' },
    villa: { name: 'Villa Vince', text: 'Somebody came into money.', kind: 'spot', hidden: true },
    spray_beach: { name: 'Respray', text: 'A new colour, and nobody is looking for you.', kind: 'spray' },
    power_beach: { name: 'Beach substation', text: 'It hums.', kind: 'spot', hidden: true },
    prison: { name: 'Stonegate Prison', text: 'You have been. It was enough.', kind: 'spot', hidden: true },
    motel: { name: "Hank's motel", text: 'Rooms by the hour. No questions.', kind: 'spot' },
    bank_desert: { name: 'Voss Bank, Dustbowl' },
    mansion: { name: 'Voss Manor', text: 'Eleven bathrooms.', kind: 'spot', hidden: true },
    bank_garden: { name: 'Voss Bank, The Gardens' },
    spray_garden: { name: 'Respray', text: 'A new colour, and nobody is looking for you.', kind: 'spray' },
    tower: { name: 'Voss Tower', text: 'All the way up.', kind: 'spot' },
    station: { name: 'Central Station', text: 'The mail train leaves at night.', kind: 'spot' },
    bank_downtown: { name: 'Voss Bank, Head Office' },
};

// Banks you can rob for yourself between chapters
//   after    the chapter that has to be over first
export const SIDE = {
    bank_old: { room: 'bank_old', after: 'rent' },
    bank_docks: { room: 'bank_docks', after: 'docks' },
    bank_frost: { room: 'bank_frost', after: 'noon' },
    bank_foundry: { room: 'bank_foundry' },
    bank_neon: { room: 'bank_neon' },
    bank_beach: { room: 'bank_beach' },
    bank_desert: { room: 'bank_desert' },
    bank_garden: { room: 'bank_garden' },
    bank_downtown: { room: 'bank_downtown' },
};
