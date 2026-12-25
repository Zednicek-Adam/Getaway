"""Draws every building in src/content/buildings.json, and every ordinary house of bld_rows.py, and packs them into pages.

  python tools/art/buildings.py                 everything
  python tools/art/buildings.py --sheet old     contact sheets only, into --out
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import importlib
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from atlas import OUT, ROOT, list_atlases, preview, save_atlas  # noqa: E402
from bld_kit import B  # noqa: E402
import bld_basic  # noqa: E402
import bld_rows  # noqa: E402

MODULES = ['old', 'docks', 'frost', 'foundry', 'neon', 'beach', 'desert', 'garden', 'downtown', 'grid', 'story']
SPEC = json.load(open(os.path.join(ROOT, 'src', 'content', 'buildings.json'), encoding='utf-8'))
ROWS = bld_rows.register()
HOUSES = bld_rows.entries()
SPEC.update(HOUSES)
# whole regions share a page, in the order the story visits them
PAGES = [['old', 'docks'], ['frost', 'foundry'], ['neon', 'beach'], ['desert', 'garden'], ['downtown']]


def registry():
    reg = {}
    for m in MODULES:
        if os.path.exists(os.path.join(HERE, f'bld_{m}.py')):
            reg.update(importlib.import_module(f'bld_{m}').REG)
    reg.update(ROWS)
    return reg


def draw(name, reg, v=0):
    s = SPEC[name]
    b = B(name, s['w'], s['d'], s['h'], s['region'])
    fn = reg.get(name, (bld_basic.basic, 1))[0]
    fn(b, v)
    return b


def make(names, reg, strict=False):
    sprites, lights, variants = {}, {}, {}
    for name in names:
        n = reg.get(name, (None, 1))[1]
        for v in range(n):
            try:
                b = draw(name, reg, v)
            except Exception as e:  # one bad building must not stop the others' art
                if strict:
                    raise
                print(f'!! {name}~{v}: {type(e).__name__} {e}')
                b = draw(name, {}, 0)
            sprites[name if v == 0 else f'{name}~{v}'] = b.sprite()
            if name in HOUSES:
                HOUSES[name]['t'] = int(getattr(b, 'top_', b.D + b.H))
            if v == 0:
                lights[name] = b.lights
        variants[name] = n
    return sprites, lights, variants


def page(i):
    t = time.time()
    reg = registry()
    names = [n for n in SPEC if SPEC[n]['region'] in PAGES[i]]
    sp, li, va = make(names, reg)
    save_atlas(f'buildings_{i}', sp)
    print(f'page {i} {"+".join(PAGES[i])}: {len(sp)} frames, {time.time() - t:.1f}s', flush=True)
    return names, li, va, {n: HOUSES[n]['t'] for n in names if n in HOUSES}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sheet', nargs='*')
    ap.add_argument('--out', default='.')
    ap.add_argument('--scale', type=int, default=2)
    ap.add_argument('--cols', type=int, default=6)
    ap.add_argument('--dark', action='store_true')
    a = ap.parse_args()
    reg = registry()
    if a.sheet is not None:
        names = [n for n in SPEC if any(n == s or SPEC[n]['region'] == s or n.startswith(s) for s in a.sheet)]
        sp, _, _ = make(names, reg, strict=True)
        preview(sp, os.path.join(a.out, f'sheet_{"_".join(a.sheet)}{"_dark" if a.dark else ""}.png'), a.scale, a.cols, glow=not a.dark,
                ambient=.45)
        return
    index = {'pages': len(PAGES), 'of': {}, 'variants': {}, 'lights': {}}
    with ProcessPoolExecutor(len(PAGES)) as pool:
        for i, (names, li, va, tops) in enumerate(pool.map(page, range(len(PAGES)))):
            for n in names:
                index['of'][n] = i
            index['variants'].update(va)
            index['lights'].update(li)
            for n, top in tops.items():
                HOUSES[n]['t'] = top
    list_atlases()
    with open(os.path.join(OUT, 'buildings.json'), 'w', encoding='utf-8') as f:
        json.dump(index, f, separators=(',', ':'))
    with open(os.path.join(ROOT, 'src', 'content', 'houses.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f'  {json.dumps(n)}: {json.dumps(h)}' for n, h in HOUSES.items()) + '\n}\n')


if __name__ == '__main__':
    main()
