"""Draws the props atlas: python tools/art/props.py [--sheet path] [name ...]

The drawings live in props_light.py (lamps, power, Voss, gates, ramps), props_nature.py, props_street.py and
props_big.py; each registers functions with @prop. Anything in props.json that nobody has drawn yet becomes a plain
box of the right size, so the game always has every name.
"""
import json
import os
import sys

from atlas import ROOT, preview, save_atlas
from props_draw import Can
from props_kit import DRAWN

for _m in ('props_light', 'props_nature', 'props_street', 'props_big', 'props_loot'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), _m + '.py')):
        __import__(_m)

FRAMES = {'campfire': 3, 'pumpjack': 4, 'fountain': 3, 'pickup_dog': 2, 'fire_0': 4}


def placeholder(spec):
    c = Can()
    w, h = spec['w'], spec['h']
    d = min(h // 3, 8)
    c.box(-w // 2, d // 2, w, h - d, d, 'concrete', 4, 3)
    c.outline(0)
    return c.sprite()


def build(only=None):
    with open(os.path.join(ROOT, 'src', 'content', 'props.json'), encoding='utf-8') as f:
        specs = json.load(f)
    out, missing = {}, []
    for name, fn in DRAWN.items():
        if only and not any(name.startswith(o) for o in only):
            continue
        out[name] = fn()
    for name, spec in specs.items():
        if only:
            break
        base = name[:-2] if name.endswith('_0') else name
        if name in out or f'{base}_0' in out:
            continue
        missing.append(name)
        n = FRAMES.get(name, 0)
        for k in range(n or 1):
            out[f'{base}_{k}' if n else name] = placeholder(spec)
    return out, missing


if __name__ == '__main__':
    args = sys.argv[1:]
    sheet = None
    if '--sheet' in args:
        k = args.index('--sheet')
        sheet = args[k + 1]
        del args[k:k + 2]
    sprites, missing = build(args or None)
    if sheet:
        preview(sprites, sheet, 3, max(1, min(12, 1900 // (3 * (4 + max(s.w for s in sprites.values()))))))
    if not args:
        save_atlas('props', sprites, width=1024)
        print(len(sprites), 'sprites,', 'placeholders:', missing or 'none')
