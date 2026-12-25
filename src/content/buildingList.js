// Every building in the city: the landmarks, and the ordinary houses that tools/art/bld_rows.py puts together.
//   w, d  the ground it stands on, in tiles     h  how tall it is, in pixels
//   t     how far up the screen it reaches from its foot, in pixels
//   use, tags, door  where an ordinary house belongs: see zones.js
import LANDMARKS from './buildings.json' with { type: 'json' };
import HOUSES from './houses.json' with { type: 'json' };

const all = { ...LANDMARKS, ...HOUSES };
for (const b of Object.values(all)) b.t ??= b.d * 16 + b.h;
export default all;
