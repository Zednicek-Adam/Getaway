# How it should look

Night. A dark, saturated, slightly cartoonish city where every pool of light matters. Think of a hand-made pixel
adventure game, seen from above at an angle, with real lights in it. Not grey realism, not neon soup: large quiet dark
shapes, and small rich warm places that you want to reach.

## The rules every sprite follows

1. **View.** One world pixel is one art pixel. The ground is seen flat from above (a square on the ground is a square on
   screen). Height goes straight up the screen: a point at height z is drawn z pixels higher. So a building shows its
   roof (width x depth) and, under it, its south wall (width x height). A box is never drawn in perspective, and there are
   no visible east, west or north walls.
2. **No baked light.** The engine lights everything per pixel using the sprite's normals. Draw surfaces as they are under
   soft white light. Allowed: a little ambient occlusion (one ramp step darker under eaves, in corners, at the foot of
   walls), edge highlights one step lighter on top edges, and colour variation. Not allowed: a sunny side and a shady side,
   cast shadows, glow painted into the colour layer.
3. **Palette.** Only `tools/art/palette.py`. Shade by moving along a ramp, and pick from a neighbouring ramp for accents.
   No opacity blending, no gradients, no colours made up on the spot.
4. **Mid-bright.** Most of a surface sits in the middle of its ramp (indices 2 to 5). The two darkest steps are for
   outlines, gaps and glass.
5. **Clusters, not noise.** Shapes are made of deliberate groups of pixels. No random single-pixel speckle, no
   dithering inside sprites (the engine dithers light), no blurry scaling. Texture comes from a few well placed marks:
   five bricks on a wall say brick, four hundred bricks say static.
6. **Outlines.** Selective: the silhouette gets the darkest step of the local ramp (never pure black), inner edges get one
   step darker than their surface. Things on the ground do not need an outline.
7. **Readable at a glance.** The game runs at about 640 x 360. A player at speed sees each thing for a second. Silhouette
   first, then two or three details, then stop.
8. **Rounded and chunky** over thin and exact. Fences have fat posts, signs are big, windows are few and large.
9. **Normals.** Flat ground and roofs (0, 0, 1), south walls (0, 1, 0), sloped roofs in between, round things rounded.
   Give bricks, tiles, planks and panel edges a small bump in the normals so that moving headlights rake across them. This
   is where the look comes from; do it everywhere, gently (tilt of 0.15 to 0.35).
10. **z.** Every pixel knows its height: wall pixels count up from the wall's foot, a flat roof has the building's height.
11. **Glow.** Windows, signs, bulbs. `mains=True` for anything the city powers (nearly everything), `mains=False` for
    fire, molten metal, headlights, glowing plants, Voss's equipment. Lit windows are warm (region key colour or
    `gold`), some of them dark, a few with a silhouette or curtain. Signs are the region's `key` and `glow2`.
12. **Gloss.** Glass 0.8, wet cobbles 0.3, metal 0.4, puddles 0.9, car paint 0.5, ice 0.7, water 2.

Voss's things (trucks, boxes, barriers, drones, tower) share one language: clean white and `ink` panels with a thin
cold cyan-white line of light and a round eye logo. Wherever you see white and cold light in the wild, it is his.

## Regions

`REGIONS` in the palette file says which ramps each region uses. A screenshot of any region with the UI off must be
recognisable. Aim for one surprising thing in each: laundry lines between Old Town houses, a whale skeleton at the Docks
museum, an ice sculpture in Frosthill, a giant moving hammer in the Foundry, a neon flamingo as tall as a hotel, a
sandcastle at the beach, a dinosaur gas station in Dustbowl, a hedge shaped like a car in the Gardens.

Sizes for scale: a car is about 34 x 17 px and 13 high, a person 9 wide and 17 high, a door 12 x 20, a storey 20 to 24 high,
a tree 40 to 60 high, a street lamp 44 high, a tile 16, a two-lane street 64 wide, a main road 96.
