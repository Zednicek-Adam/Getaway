// Colours a car can have. Nothing you would remember.
export const PAINTS = [
    { id: 'factory', name: 'As it came' },                      // the car's own colours
    { id: 'slate', name: 'Slate', color1: '#4c5a66', color2: '#b9bcbd' },
    { id: 'bottle', name: 'Bottle green', color1: '#2f4a3c', color2: '#c9b98f' },
    { id: 'oxblood', name: 'Oxblood', color1: '#6d2a28', color2: '#c9b98f' },
    { id: 'cream', name: 'Cream', color1: '#b5a988', color2: '#5a4636' },
    { id: 'midnight', name: 'Midnight', color1: '#26324a', color2: '#8a97a8' },
    { id: 'mustard', name: 'Mustard', color1: '#a07c30', color2: '#2b2a28' },
    { id: 'primer', name: 'Primer', color1: '#74605a', color2: '#3b3f46' },
    { id: 'petrol', name: 'Petrol', color1: '#2c5a5f', color2: '#c2c4ba' },
    { id: 'rust', name: 'Honest rust', color1: '#8f4f2c', color2: '#5f6f6c' },
    { id: 'chalk', name: 'Chalk', color1: '#b4b5ae', color2: '#4c5a66' },
    { id: 'soot', name: 'Soot', color1: '#26272b', color2: '#7a7c7c' },
];
export const PAINT = Object.fromEntries(PAINTS.map((p) => [p.id, p]));
