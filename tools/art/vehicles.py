"""Draws every vehicle: python tools/art/vehicles.py [kind ...]

With no names all of them are drawn and the atlas pages written, and the garage
pictures too (`garage` draws only those). With names only
those are redrawn, the rest come from the cache in the temp folder.
Models live in veh_cars.py and veh_big.py, the camera in veh_core.py.
"""
import json
import os
import pickle
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import veh_big  # noqa: E402,F401  registers its models
from atlas import OUT, ROOT, save_atlas  # noqa: E402
from veh_big import rotor_frames  # noqa: E402
from veh_cars import CARS  # noqa: E402
from veh_core import turntable  # noqa: E402

BEACON = ('patrol', 'pursuit', 'riot', 'ambulance', 'firetruck', 'rook')
CACHE = os.path.join(tempfile.gettempdir(), 'getaway_vehicle_cache')
# default paints for whoever needs a sensible first look: [main, second]
PAINT = {
    'wren': ['#e04a34', '#f7e4c0'], 'barge': ['#3aa39a', '#f2dfbf'], 'husky': ['#f2f3f7', '#2f62d0'], 'anvil': ['#3a3c50', '#ff8420'],
    'flamingo': ['#ff5ea6', '#fbf2f6'], 'sundae': ['#7bdccb', '#fbecd4'], 'coyote': ['#fbb428', '#3e4254'], 'orchid': ['#b498f2', '#f2ecff'],
    'blackout': ['#34364a', '#ffc85a'], 'hotrod': ['#b81f2b', '#ffa21f'], 'kei': ['#98cd7a', '#fbf5e6'], 'scoops': ['#fbf2ec', '#ff98b6'],
    'limo': ['#f6f6fb', '#c8cbd6'], 'hearse': ['#3a3450', '#9678c0'], 'monster': ['#5c3fcc', '#78f05a'], 'racer': ['#1f7048', '#fbf2dc'],
    'delta': ['#b4becd', '#788296'], 'bathtub': ['#fbfbfd', '#f0be3c'], 'tuktuk': ['#28965a', '#ffc828'], 'interceptor': ['#46826e', '#e6e1d2'],
    'taxi': ['#fbbe28', '#2a2c38'], 'patrol': ['#2c3046', '#f0f2f8'], 'pursuit': ['#343c66', '#f0f2f8'], 'riot': ['#3c466c', '#e6ebf5'],
    'rook': ['#2e2e3e', '#e6e6eb'], 'bigrig': ['#c23434', '#fbebd2'], 'bus': ['#d8483c', '#f7ecdc'], 'tourbus': ['#d8383c', '#fbf0e0'],
    'tractor': ['#d6342d', '#fbf0dc'], 'forklift': ['#fbbe28', '#32343e'], 'mower': ['#e03c32', '#fbf0dc'], 'golfcart': ['#f6f6f0', '#3ca06e'],
    'garbage': ['#46965a', '#e6e6dc'], 'boxtruck': ['#466eaa', '#ececf0'], 'trailer': ['#c8cdd7', '#c8463c'], 'tanker': ['#c8cdd7', '#d23c32'],
    'flatbed': ['#3c6e96', '#e6e6e6'], 'dodgem': ['#e63c50', '#ffd23c'], 'tugboat': ['#c83c32', '#fbf0dc'], 'ferry': ['#f2f2f6', '#285aa0'],
    'heli': ['#283464', '#f0f0f5'], 'minibus': ['#ec7850', '#fbf0e0'], 'jeep': ['#6e7d46', '#3c3c3c'], 'oldtimer': ['#5a826e', '#f0e6cd'],
}


def draw(kind):
    m = CARS[kind]().finish()
    frames = turntable(m, kind in BEACON)
    lights = {k: v for k, v in m.lights.items() if v}
    os.makedirs(CACHE, exist_ok=True)
    with open(os.path.join(CACHE, kind + '.pkl'), 'wb') as f:
        pickle.dump((frames, lights, m.wheel), f)
    return kind


def garage():
    """public/art/cars_big: one side view per car the player can own."""
    from veh_portrait import KINDS, portrait
    with ProcessPoolExecutor(3) as pool:
        save_atlas('cars_big', dict(zip(KINDS, pool.map(portrait, KINDS))), width=1024, flat=True)


def main(argv):
    if argv == ['garage']:
        return garage()
    with open(os.path.join(ROOT, 'src', 'content', 'vehicles.json'), encoding='utf-8') as f:
        spec = json.load(f)
    kinds = [k for k in spec if k in CARS]
    missing = [k for k in spec if k not in CARS]
    if missing:
        print('no model yet:', ', '.join(missing))
    todo = [k for k in kinds if not argv or k in argv or not os.path.exists(os.path.join(CACHE, k + '.pkl'))]
    todo.sort(key=lambda k: -spec[k]['length'] * spec[k]['width'])
    with ProcessPoolExecutor(3) as pool:
        for k in pool.map(draw, todo):
            print(k, end=' ', flush=True)
    print()

    pages, area, index = [{}], 0, {'pages': 0, 'of': {}, 'lights': {}, 'wheels': {}, 'paint': PAINT}
    limit = 2048 * 1900
    for k in kinds:
        with open(os.path.join(CACHE, k + '.pkl'), 'rb') as f:
            frames, lights, wheels = pickle.load(f)
        if k == 'heli':
            frames.update(rotor_frames())
        a = sum((s.w + 1) * (s.h + 1) for s in frames.values())
        if area + a > limit:
            pages.append({}); area = 0
        area += a
        pages[-1].update(frames)
        index['of'][k] = len(pages) - 1
        index['lights'][k] = lights
        index['wheels'][k] = wheels
    index['of']['rotor'] = index['of'].get('heli', 0)
    index['pages'] = len(pages)
    for i, p in enumerate(pages):
        save_atlas(f'vehicles_{i}', p)
    with open(os.path.join(OUT, 'vehicles.json'), 'w', encoding='utf-8') as f:
        json.dump(index, f, separators=(',', ':'))
    print(len(pages), 'pages,', sum(len(p) for p in pages), 'frames')
    if not argv:
        garage()


if __name__ == '__main__':
    main(sys.argv[1:])
