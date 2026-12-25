// Every car you can drive: what it is called, how you come by it, and what it does better.
//   gift     the story hands it over      price   Moss finds you one, once its district is open
//   engine   times the speed    tank   times the nitro    dents   how many more hits it takes    nails   boxes of nails more
export const CARS = {
    estate: { gift: true, name: 'The estate', line: 'Two child seats, and a heater that only works in June.' },
    hatch: { price: 1200, region: 'old', name: 'Hatchback', line: 'Small. It fits where they do not.', tank: 1.2 },
    pickup: { price: 1800, region: 'docks', name: 'Pickup', line: 'It carried steel for ten years. It can carry this.', dents: 1, engine: 0.98, note: 'Takes one more hit' },
    wren: { price: 2400, region: 'docks', name: 'Two-door', line: 'Somebody loved it once.', engine: 1.02, nails: 1, note: 'One more box of nails' },
    offroad: { price: 2900, region: 'frost', name: 'Four by four', line: 'Snow is just another road.', dents: 1, tank: 1.15, note: 'Takes one more hit' },
    van: { price: 3300, region: 'foundry', name: 'Van', line: 'Nobody has ever remembered a white van.', dents: 2, engine: 0.95, note: 'Takes two more hits, but slow' },
    coupe: { price: 4200, region: 'neon', name: 'Coupé', line: 'Quiet, dark, and gone.', engine: 1.05, note: 'Quick' },
    taxi: { price: 4600, region: 'neon', name: 'Taxi', line: 'It has been everywhere, and it says nothing.', tank: 1.4, note: 'Big nitro tank' },
    muscle: { price: 6200, region: 'foundry', name: 'Eight cylinders', line: 'All engine. Some brakes.', engine: 1.07, tank: 1.15, note: 'Quick, bigger nitro tank' },
    sport: { price: 9000, region: 'beach', name: 'Sports car', line: 'The same as Frank had. This one is paid for.', engine: 1.1, note: 'The fastest there is' },
    interceptor: { price: 11000, region: 'downtown', name: 'Unmarked car', line: 'It knows all their tricks.', engine: 1.06, dents: 1, note: 'Quick, takes one more hit' },
    bus: { engine: 0.93, dents: 2, hidden: true, name: 'The bus' },
};
