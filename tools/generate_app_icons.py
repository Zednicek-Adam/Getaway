"""The browser and home-screen icons: Vane's locomotive, head on.

    python tools/generate_app_icons.py

Drawn as 32x32 rectangles and scaled up with hard edges, so every size shows
the same pixels.
"""
from pathlib import Path

from PIL import Image, ImageDraw

NIGHT, GLOW = '#15132a', '#3a2a5c'
BODY, BODY_L, BODY_D = '#7a1c33', '#b03048', '#4a1022'
GOLD, GOLD_D = '#ffc83d', '#c07a20'
LAMP, CREAM = '#fff4c4', '#f3e6c8'
RED, STEEL, DARK = '#e2373f', '#8b90ac', '#0d0c16'

# (x, y, right, bottom, colour), all inclusive, back to front
RECTS = [
    (0, 0, 31, 31, NIGHT), (0, 18, 31, 24, GLOW), (0, 25, 31, 31, DARK),
    (13, 1, 18, 5, DARK), (12, 1, 19, 2, GOLD_D),                     # funnel
    (6, 5, 25, 23, DARK), (7, 6, 24, 22, BODY), (7, 6, 24, 7, BODY_L), (7, 21, 24, 22, BODY_D),
    (8, 9, 11, 12, CREAM), (20, 9, 23, 12, CREAM),                    # cab windows
    (11, 9, 20, 19, DARK), (12, 8, 19, 20, DARK), (12, 9, 19, 19, GOLD), (11, 10, 20, 18, GOLD),
    (13, 10, 18, 18, LAMP), (12, 11, 19, 17, LAMP), (14, 11, 16, 13, '#ffffff'),
    (4, 22, 27, 25, RED), (4, 25, 27, 25, '#8c1c34'),                 # buffer beam
    (5, 21, 8, 26, STEEL), (23, 21, 26, 26, STEEL),
    (8, 26, 10, 29, STEEL), (21, 26, 23, 29, STEEL), (6, 30, 25, 31, GOLD_D),
]

if __name__ == '__main__':
    im = Image.new('RGB', (32, 32))
    d = ImageDraw.Draw(im)
    for x, y, r, b, c in RECTS:
        d.rectangle((x, y, r, b), fill=c)
    public = Path(__file__).resolve().parent.parent / 'public'
    for name, size in (('favicon.png', 64), ('icon-192.png', 192), ('icon-512.png', 512)):
        im.resize((size, size), Image.Resampling.NEAREST).save(public / name, optimize=True)
