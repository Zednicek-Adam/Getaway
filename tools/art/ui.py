"""Small pictures for the interface: logo, icons, map windows, stand-ins.

    python tools/art/ui.py

Writes public/art/ui/*.png. The interface shows them at whole multiples of a
pixel, so nothing here is ever smoothed. Unlike world sprites these are not lit
by the engine: they carry their own light, and light is always gold.
"""
import os

from PIL import Image, ImageDraw

from palette import P

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'art', 'ui'))


def col(name, i):
    return P[name][i] + (255,)


CLEAR = (0, 0, 0, 0)
INK = [col('ink', i) for i in range(10)]
GOLD = [col('gold', i) for i in range(7)]

# One letter per colour, for icons drawn as text
KEY = {
    '.': CLEAR, '#': INK[0], '1': INK[1], '2': INK[2], '3': INK[3], '4': INK[4], '5': INK[5], '6': INK[6],
    '7': INK[7], '8': INK[8], '9': INK[9],
    'g': GOLD[3], 'G': GOLD[4], 'W': GOLD[6], 'o': GOLD[2], 'b': GOLD[1],
    'r': col('red', 3), 'R': col('red', 4), 'c': col('cyan', 4), 'C': col('cyan', 5), 'i': col('ice', 4), 'I': col('ice', 6),
}

# 16 x 16 each. The order is ICONS in src/ui/dom.js.
ICONS = {
    'pin': '''
................
.......##.......
......#WW#......
.....#WGGW#.....
....#WGGGGW#....
...#WGGGGGGW#...
..#WGGGGGGGGW#..
.#GGGGGGGGGGGG#.
.#gGGGGGGGGGGg#.
..#gGGGGGGGGg#..
...#gGGGGGGg#...
....#gGGGGg#....
.....#gGGg#.....
......#gg#......
.......##.......
................''',
    'lock': '''
................
................
.....######.....
....#677776#....
....#7####7#....
....#7#..#7#....
...##7####7##...
...#55555555#...
...#56666665#...
...#566##665#...
...#566##665#...
...#5666#665#...
...#55555555#...
...##########...
................
................''',
    'lights_on': '''
................
................
.......####.....
.....##GGWW#.G.G
....#GGGGWW#....
...#GGGGGWW#GGGG
..##GGGGGWW#....
..#4GGGGGWW#.GG.
..#4GGGGGWW#.GG.
..##GGGGGWW#....
...#GGGGGWW#GGGG
....#GGGGWW#....
.....##GGWW#.G.G
.......####.....
................
................''',
    'lights_off': '''
................
..R.............
..RR...####.....
...RR##3344#....
....RR33344#....
...#RR33344#....
..##3RR3344#....
..#433RR344#....
..#4333RR44#....
..##3333RR4#....
...#33333RR#....
....#3333#RR....
.....##334#RR...
.......####.RR..
.............R..
................''',
    'hurt': '''
................
................
................
....#######.....
...#5588R55#....
..#5#88R8#55#...
.##55555R5555##.
.#5555555R55555#
.#R5555R5R55558#
.#5555555R55555#
.##22###5###22##
..#22#...#.#22#.
...##.......##..
................
................
................''',
    'pause': '''
................
................
................
....####.####...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....#99#.#99#...
....####.####...
................
................
................''',
    'map': '''
................
..############..
..#55#55#5555#..
..#55#55#5555#..
..############..
..#55#GG#5555#..
..#55#GG#5555#..
..############..
..#GG#55#55GG#..
..#GG#55#55GG#..
..############..
..#55#55#GG55#..
..#55#55#GG55#..
..############..
................
................''',
    'bolt': '''
................
........####....
.......#WWG#....
......#WWG#.....
.....#WWG#......
....#WWG####....
...#WWWWWWG#....
...####WWG#.....
......#WG#......
.....#WG#.......
.....#G#........
.....##.........
................
................
................
................''',
    'pulse': '''
................
.....######.....
...##CCCCCC##...
..#CC######CC#..
..#C##....##C#..
.#C#...##...#C#.
.#C#..#II#..#C#.
.#C#.#IIII#.#C#.
.#C#.#IIII#.#C#.
.#C#..#II#..#C#.
.#C#...##...#C#.
..#C##....##C#..
..#CC######CC#..
...##CCCCCC##...
.....######.....
................''',
    'finger': '''
................
......##........
.....#99#.......
.....#99#.......
.....#99#.......
.....#99###.....
.....#99#99###..
..##.#99#99#99#.
.#99##999999999#
.#999#99999999#.
..#99999999999#.
...#9999999999#.
....#99999999#..
....#88888888#..
.....########...
................''',
    'stick': '''
................
.....######.....
...##333333##...
..#3333333333#..
..#3333333333#..
.#3333####3333#.
.#333#8999#333#.
.#33#889999#33#.
.#33#888999#33#.
.#33#788899#33#.
.#333#7888#333#.
..#333####333#..
..#3333333333#..
...##333333##...
.....######.....
................''',
    'pad_a': 'A', 'pad_b': 'B', 'pad_x': 'X', 'pad_y': 'Y',
    'start': '''
................
................
................
................
..############..
.#333333333333#.
.#333999999333#.
.#333333333333#.
.#333999999333#.
.#333333333333#.
.#333999999333#.
.#333333333333#.
..############..
................
................
................''',
    'here': '''
................
................
......####......
.....#9999#.....
....#999999#....
....#9####9#....
....#9####9#....
....#999999#....
....#999999#....
....#999999#....
....#9####9#....
....#999999#....
....#R9999R#....
.....######.....
................
................''',
    'dot': '''
................
................
................
................
......####......
.....#iIIi#.....
....#iIIIIi#....
....#IIIIII#....
....#IIIIII#....
....#iIIIIi#....
.....#iIIi#.....
......####......
................
................
................
................''',
    'check': '''
................
................
................
............##..
...........#WG#.
..........#WGG#.
..##.....#WGG#..
.#WG#...#WGG#...
.#GGG#.#WGG#....
..#GGG#WGG#.....
...#GGGGG#......
....#GGG#.......
.....#G#........
......#.........
................
................''',
    'eye': '''
................
................
................
.....######.....
...##IIIIII##...
..#II######II#..
.#II##cIIc##II#.
#II###IIII###II#
#II###IIII###II#
.#II##cIIc##II#.
..#II######II#..
...##IIIIII##...
.....######.....
................
................
................''',
    'star': '''
................
.......##.......
......#WW#......
......#WG#......
.....#WGGG#.....
.#####WGGG#####.
#WWWWGGGGGGGGGg#
.#gGGGGGGGGGGg#.
..#gGGGGGGGGg#..
...#gGGGGGGg#...
...#GGGGGGGG#...
..#GGGGggGGGG#..
..#GGgg##ggGG#..
.#ggg##..##ggg#.
.####......####.
................''',
    'star_off': '''
................
.......##.......
......#33#......
......#33#......
.....#3333#.....
.#####3333#####.
#33333333333333#
.#333333333333#.
..#3333333333#..
...#33333333#...
...#33333333#...
..#3333333333#..
..#3333##3333#..
.#333##..##333#.
.####......####.
................''',
    'heart': '''
................
................
..####....####..
.#RRRR#..#RRRR#.
#R9RRRR##RRRRRr#
#R99RRRRRRRRRRr#
#RRRRRRRRRRRRRr#
#RRRRRRRRRRRRrr#
.#RRRRRRRRRRRr#.
..#RRRRRRRRrr#..
...#RRRRRRrr#...
....#RRRRrr#....
.....#RRrr#.....
......#rr#......
.......##.......
................''',
    'heart_off': '''
................
................
..####....####..
.#3333#..#3333#.
#33333333333333#
#33333333333333#
#33333333333333#
#33333333333333#
.#333333333333#.
..#3333333333#..
...#33333333#...
....#333333#....
.....#3333#.....
......#33#......
.......##.......
................''',
    'bomb': '''
................
.........###....
........#GGW#...
.......#g###....
.......#g#......
....######......
...#554444#.....
..#57544443#....
.#5775444433#...
.#5754444433#...
.#5544444333#...
.#4444443333#...
..#44443333#....
...#333333#.....
....######......
................''',
    'gun': '''
................
................
................
.#############..
.#7788888887#8#.
.#5666666666556#
.#55555555555##.
..#3#4433####...
.#33##44#.......
.#333###........
.#333#..........
#333#...........
#333#...........
.###............
................
................''',
    'bag': '''
................
.....######.....
.....#oGGo#.....
......#rr#......
......#rr#......
.....#oGGo#.....
....#oGGGGo#....
...#oGG##GGGo#..
..#oGG#GG#GGGo#.
..#oGGG##GGGGo#.
..#oGG#GG#GGGo#.
..#oGGG##GGGo#..
...#ooGGGGoo#...
....########....
................
................''',
    'cash': '''
................
................
................
.##############.
#iiiiiiiiiiiiii#
#iCCCCCCCCCCCCi#
#iC##CC##CC##Ci#
#iCCC##II##CCCi#
#iCCC#IIII#CCCi#
#iCCC##II##CCCi#
#iC##CC##CC##Ci#
#iCCCCCCCCCCCCi#
#iiiiiiiiiiiiii#
.##############.
................
................''',
    'wheel': '''
................
.....######.....
...##555555##...
..#5533333355#..
.#553##77##355#.
.#53#77##77#35#.
#53##7#77#7##35#
#53#7#7777#7#35#
#53#7#7777#7#35#
#53##7#77#7##35#
.#53#77##77#35#.
.#553##77##355#.
..#5533333355#..
...##555555##...
.....######.....
................''',
    'hand': '''
................
......##........
.....#89###.....
.....#89#89##...
...###89#89#9#..
..#9##89#89#9##.
..#89#89#89#9#9#
...#8#89999999##
...##8999999999#
....#899999999#.
....#899999999#.
.....#8999999#..
.....#8999999#..
......#88888#...
......#######...
................''',
}
PAD_LETTER = {
    'A': ('leaf', '.###./#...#/#...#/#####/#...#/#...#/#...#'),
    'B': ('red', '####./#...#/#...#/####./#...#/#...#/####.'),
    'X': ('navy', '#...#/#...#/.#.#./..#../.#.#./#...#/#...#'),
    'Y': ('gold', '#...#/#...#/.#.#./..#../..#../..#../..#..'),
}


def pad_button(letter):
    ramp, rows = PAD_LETTER[letter]
    im = Image.new('RGBA', (16, 16), CLEAR)
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 15, 15), fill=INK[0])
    d.ellipse((1, 1, 14, 14), fill=col(ramp, 1))
    d.ellipse((1, 1, 14, 12), fill=col(ramp, 3))
    for y, row in enumerate(rows.split('/')):
        for x, ch in enumerate(row):
            if ch == '#':
                im.putpixel((x + 5, y + 4), INK[9])
                if x + 6 < 16:
                    im.putpixel((x + 6, y + 4), INK[9])
    return im


def icons():
    sheet = Image.new('RGBA', (16 * len(ICONS), 16), CLEAR)
    for n, (name, art) in enumerate(ICONS.items()):
        if len(art) == 1:
            im = pad_button(art)
        else:
            im = Image.new('RGBA', (16, 16), CLEAR)
            for y, row in enumerate(art.strip('\n').split('\n')):
                for x, ch in enumerate(row[:16]):
                    im.putpixel((x, y), KEY.get(ch, INK[9]))
        sheet.paste(im, (n * 16, 0))
    sheet.save(os.path.join(OUT, 'icons.png'))


# ---------------------------------------------------------------- logo
GLYPHS = {
    'G': '.####/#####/##.../##.##/##.##/#####/.####',
    'E': '#####/#####/##.../####./##.../#####/#####',
    'T': '######/######/..##../..##../..##../..##../..##..',
    'A': '.####./######/##..##/######/######/##..##/##..##',
    'W': '##...##/##...##/##.#.##/##.#.##/#######/#######/.##.##.',
    'Y': '##..##/##..##/######/.####./..##../..##../..##..',
}
SMALL = {
    'B': '####./#...#/#...#/####./#...#/#...#/####.',
    'L': '#..../#..../#..../#..../#..../#..../#####',
    'A': '.###./#...#/#...#/#####/#...#/#...#/#...#',
    'C': '.####/#..../#..../#..../#..../#..../.####',
    'K': '#...#/#..#./#.#../##.../#.#../#..#./#...#',
    'O': '.###./#...#/#...#/#...#/#...#/#...#/.###.',
    'U': '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
    'T': '#####/..#../..#../..#../..#../..#../..#..',
    'D': '####./#...#/#...#/#...#/#...#/#...#/####.',
    'E': '#####/#..../#..../####./#..../#..../#####',
    'R': '####./#...#/#...#/####./#.#../#..#./#...#',
}


def logo(lit):
    """GETAWAY caught in a car's headlights: bright on the left, going dark on
    the right. DEAD BROKE below, with a coin for its O."""
    cell, lean, big = 5, 5, 'GETAWAY'
    letters = [GLYPHS[ch].split('/') for ch in big]
    width = sum(len(g[0]) for g in letters) * cell + (len(big) - 1) * 4
    hgt = 7 * cell
    w, h = width + 24, hgt + 40
    im = Image.new('RGBA', (w, h), CLEAR)
    face = Image.new('1', (w, h), 0)
    x0 = 4
    for g in letters:
        for ry, row in enumerate(g):
            for rx, ch in enumerate(row):
                if ch == '#':
                    for yy in range(cell):
                        y = ry * cell + yy
                        sx = (hgt - 1 - y) // lean
                        for xx in range(cell):
                            face.putpixel((x0 + rx * cell + xx + sx, 3 + y), 1)
        x0 += len(g[0]) * cell + 4
    fp = face.load()
    on = lambda x, y: 0 <= x < w and 0 <= y < h and fp[x, y]
    px = im.load()
    # thick outline and a drop of 3
    for y in range(h):
        for x in range(w):
            if on(x, y):
                for dy in range(-2, 6):
                    for dx in range(-2, 3):
                        if 0 <= x + dx < w and 0 <= y + dy < h:
                            px[x + dx, y + dy] = INK[0]
    for y in range(h):
        for x in range(w):
            if on(x, y):
                for dy in range(1, 4):
                    if not on(x, y + dy) and y + dy < h:
                        px[x, y + dy] = GOLD[1] if lit and x < w * 0.72 else (GOLD[0] if lit else INK[2])
    # The beam: a cone from the lower left. How far along decides the step
    for y in range(h):
        for x in range(w):
            if not on(x, y):
                continue
            if not lit:
                c = INK[3] if not on(x, y - 1) else INK[2]
            else:
                f = x / w + abs((y - 3) / hgt - 0.55) * 0.16
                step = 6 if f < 0.24 else 5 if f < 0.46 else 4 if f < 0.74 else 3 if f < 0.92 else 3
                if not on(x, y - 1) or not on(x, y - 2):
                    step = min(6, step + 1)
                elif not on(x, y + 1):
                    step = max(2, step - 1)
                c = GOLD[step]
            px[x, y] = c
    # DEAD BROKE
    word, sc = 'DEAD BROKE', 2
    span = width - 12
    gap = (span - len(word) * 5 * sc) / (len(word) - 1)
    ty = hgt + 17
    d = ImageDraw.Draw(im)
    for i, ch in enumerate(word):
        lx = round(5 + i * (5 * sc + gap))
        if ch == ' ':
            continue
        rows = SMALL[ch].split('/')
        if ch == 'O':
            # the last coin
            edge, face, hot = (GOLD[2], GOLD[4], GOLD[6]) if lit else (INK[2], INK[3], INK[4])
            d.ellipse((lx - 4, ty - 3, lx + 13, ty + 15), fill=INK[0])
            d.ellipse((lx - 2, ty - 1, lx + 11, ty + 13), fill=edge)
            d.ellipse((lx - 1, ty - 1, lx + 10, ty + 11), fill=face)
            d.ellipse((lx + 1, ty + 1, lx + 8, ty + 9), outline=edge)
            d.line((lx + 4, ty + 2, lx + 4, ty + 8), fill=hot)
            d.line((lx + 5, ty + 2, lx + 5, ty + 8), fill=hot)
            d.line((lx + 1, ty + 2, lx + 2, ty + 1), fill=hot)
            continue
        for pas in range(2):
            for y, row in enumerate(rows):
                for x, c in enumerate(row):
                    if c == '#':
                        X, Y = lx + x * sc, ty + y * sc
                        if pas == 0:
                            d.rectangle((X - 2, Y - 2, X + sc + 1, Y + sc + 1), fill=INK[0])
                        else:
                            d.rectangle((X, Y, X + sc - 1, Y + sc - 1), fill=INK[7] if lit else INK[3])
    im.save(os.path.join(OUT, 'logo.png' if lit else 'logo_off.png'))


# ---------------------------------------------------------------- map windows
# dark figure, wall, light, brightest, per region
GLASS = {
    'old': [('gold', 0), ('gold', 2), ('gold', 3), ('gold', 4)],
    'docks': [('cyan', 0), ('cyan', 3), ('cyan', 4), ('cyan', 5)],
    'frost': [('ice', 0), ('navy', 4), ('navy', 5), ('navy', 6)],
    'foundry': [('red', 0), ('red', 3), ('red', 4), ('red', 5)],
    'neon': [('pink', 0), ('pink', 3), ('pink', 4), ('pink', 5)],
    'beach': [('coral', 0), ('coral', 3), ('coral', 4), ('coral', 5)],
    'desert': [('sand', 0), ('sand', 3), ('sand', 4), ('gold', 5)],
    'garden': [('leaf', 0), ('leaf', 4), ('leaf', 5), ('leaf', 6)],
    'downtown': [('ink', 2), ('ink', 7), ('ink', 8), ('ink', 9)],
}


def scene(d, n, region, f, hi):
    """Nine little rooms, f = figure colour. Drawn on an 18 x 18 pane at 1, 1."""
    if n == 0:      # curtains
        d.rectangle((1, 1, 4, 18), fill=f)
        d.rectangle((15, 1, 18, 18), fill=f)
        d.rectangle((1, 1, 18, 2), fill=f)
        d.point([(5, 3), (5, 4), (14, 3), (14, 4)], fill=f)
    elif n == 1:    # plant on the sill
        d.rectangle((7, 14, 12, 18), fill=f)
        d.line((9, 13, 9, 7), fill=f, width=2)
        d.ellipse((4, 7, 8, 10), fill=f)
        d.ellipse((11, 5, 15, 8), fill=f)
        d.ellipse((8, 3, 11, 7), fill=f)
    elif n == 2:    # cat
        d.ellipse((6, 10, 13, 19), fill=f)
        d.rectangle((6, 7, 11, 11), fill=f)
        d.point([(6, 6), (6, 5), (11, 6), (11, 5)], fill=f)
        d.line((13, 17, 16, 15), fill=f)
        d.line((16, 15, 16, 12), fill=f)
    elif n == 3:    # somebody waving
        d.ellipse((7, 6, 11, 10), fill=f)
        d.rectangle((6, 11, 12, 18), fill=f)
        d.line((12, 12, 15, 9), fill=f, width=2)
        d.line((15, 9, 15, 6), fill=f, width=2)
    elif n == 4:    # what the region is about
        {
            'old': lambda: (d.rectangle((8, 3, 11, 5), fill=f), d.rectangle((6, 6, 13, 13), fill=f), d.rectangle((8, 8, 11, 11), fill=hi), d.rectangle((8, 14, 11, 18), fill=f)),
            'docks': lambda: (d.ellipse((8, 2, 11, 5), outline=f), d.rectangle((9, 5, 10, 16), fill=f), d.rectangle((6, 7, 13, 8), fill=f), d.arc((3, 6, 16, 17), 10, 170, fill=f, width=2)),
            'frost': lambda: (d.line((9, 3, 9, 16), fill=f, width=2), d.line((3, 9, 16, 9), fill=f, width=2), d.line((5, 5, 14, 14), fill=f), d.line((14, 5, 5, 14), fill=f)),
            'foundry': lambda: (d.ellipse((4, 4, 15, 15), fill=f), d.rectangle((8, 2, 11, 17), fill=f), d.rectangle((2, 8, 17, 11), fill=f), d.ellipse((7, 7, 12, 12), fill=hi)),
            'neon': lambda: (d.rectangle((4, 5, 15, 14), fill=f), d.rectangle((6, 7, 7, 12), fill=hi), d.rectangle((9, 7, 10, 12), fill=hi), d.rectangle((12, 7, 13, 12), fill=hi)),
            'beach': lambda: (d.line((9, 18, 10, 8), fill=f, width=2), d.line((10, 7, 4, 5), fill=f, width=2), d.line((10, 7, 15, 4), fill=f, width=2), d.line((10, 7, 5, 9), fill=f), d.line((10, 7, 16, 9), fill=f, width=2)),
            'desert': lambda: (d.rectangle((8, 4, 11, 18), fill=f), d.rectangle((4, 7, 5, 11), fill=f), d.rectangle((4, 11, 8, 12), fill=f), d.rectangle((14, 6, 15, 9), fill=f), d.rectangle((11, 9, 15, 10), fill=f)),
            'garden': lambda: (d.line((9, 18, 9, 9), fill=f, width=2), d.ellipse((7, 6, 12, 11), fill=hi), d.ellipse((8, 2, 11, 5), fill=f), d.ellipse((3, 6, 6, 9), fill=f), d.ellipse((13, 6, 16, 9), fill=f), d.ellipse((5, 11, 8, 14), fill=f), d.ellipse((11, 11, 14, 14), fill=f)),
            'downtown': lambda: (d.rectangle((7, 5, 12, 18), fill=f), d.rectangle((9, 1, 10, 5), fill=f), d.rectangle((3, 11, 6, 18), fill=f), d.rectangle((13, 9, 16, 18), fill=f), d.rectangle((9, 7, 10, 8), fill=hi)),
        }[region]()
    elif n == 5:    # hanging lamp over a table
        d.line((9, 1, 9, 5), fill=f, width=2)
        d.polygon([(5, 9), (14, 9), (11, 5), (8, 5)], fill=f)
        d.rectangle((3, 15, 16, 16), fill=f)
        d.rectangle((5, 16, 6, 18), fill=f)
        d.rectangle((13, 16, 14, 18), fill=f)
        d.rectangle((8, 10, 11, 10), fill=hi)
    elif n == 6:    # blinds
        for y in (2, 5, 8):
            d.rectangle((1, y, 18, y + 1), fill=f)
        d.line((15, 9, 15, 13), fill=f)
    elif n == 7:    # two of them
        d.ellipse((4, 7, 8, 11), fill=f)
        d.rectangle((3, 12, 9, 18), fill=f)
        d.ellipse((11, 8, 15, 12), fill=f)
        d.rectangle((10, 13, 16, 18), fill=f)
    else:           # books and a bottle
        d.rectangle((1, 9, 18, 10), fill=f)
        for x, t in ((3, 4), (5, 3), (7, 5), (12, 4)):
            d.rectangle((x, t, x + 1, 9), fill=f)
        d.rectangle((3, 16, 16, 18), fill=f)
        d.rectangle((12, 12, 13, 16), fill=f)
        d.rectangle((5, 13, 8, 16), fill=f)


def windows():
    """20 x 20 a window. Rows are regions in story order, columns the nine
    blocks of a region; column 9 is an open (dark) window, 10 a sealed one."""
    sheet = Image.new('RGBA', (20 * 11, 20 * len(GLASS)), CLEAR)
    for r, (region, ramp) in enumerate(GLASS.items()):
        f, wall, light, hi = [col(*c) for c in ramp]
        for n in range(11):
            im = Image.new('RGBA', (20, 20), INK[0])
            d = ImageDraw.Draw(im)
            if n < 9:
                d.rectangle((1, 1, 18, 18), fill=wall)
                d.polygon([(4, 18), (2, 13), (3, 6), (7, 3), (12, 3), (16, 6), (17, 13), (15, 18)], fill=light)
                d.polygon([(7, 15), (6, 9), (8, 6), (11, 6), (13, 9), (12, 15)], fill=hi)
                scene(d, n, region, f, hi)
            elif n == 9:
                # nobody home yet: moonlight on the glass, a hint of the region
                d.rectangle((1, 1, 18, 18), fill=INK[2])
                d.polygon([(1, 12), (12, 1), (16, 1), (1, 16)], fill=INK[3])
                d.rectangle((1, 1, 18, 1), fill=INK[1])
            else:
                d.rectangle((1, 1, 18, 18), fill=INK[1])
                for y in (4, 8, 12, 16):
                    d.rectangle((1, y, 18, y), fill=INK[0])
            sheet.paste(im, (n * 20, r * 20))
    sheet.save(os.path.join(OUT, 'windows.png'))


# ---------------------------------------------------------------- stand-ins and small scenes
def silhouette():
    im = Image.new('RGBA', (96, 96), CLEAR)
    d = ImageDraw.Draw(im)
    for grow, c in ((2, INK[4]), (0, INK[2])):
        d.ellipse((30 - grow, 16 - grow, 66 + grow, 60 + grow), fill=c)
        d.rectangle((40 - grow, 52, 56 + grow, 72), fill=c)
        d.ellipse((10 - grow, 66 - grow, 86 + grow, 130), fill=c)
    im.save(os.path.join(OUT, 'nobody.png'))


CAR = '''
..................##########................
...............###3333333333##..............
.............##rrr#6777#77766##.............
............#rrrr#67777#777776##............
...........#rrrr#677777#7777766r##..........
..#########rrrr#6777777#77777766rr#######...
.#RRRRRRRRRRRRRRRRRRRRR#RRRRRRRRRRRRRRRRR##.
.#rRRRRRRRRRRRRRRRRRRRR#RR55RRRRRRRRRRRRRGW#
#9rrrrrrrrrrrrrrrrrrrrr#rrrrrrrrrrrrrrrrrGW#
#9999999999999999999999#99999999999999999GG#
#rrrrrr####rrrrrrrrrrrr#rrrrrrrr####rrrrrr3#
#5rrrr#2222#rrrrrrrrrrr#rrrrrrr#2222#rrrr55#
.#33##225522##3333333333333333##225522##33#.
..####256652###################256652####...
......225522...................225522.......
.......2222.....................2222........'''


def small_car():
    """The Wren from the side for the welcome card: 0 driving, 1 boosting."""
    rows = CAR.strip('\n').split('\n')
    cw = max(len(r) for r in rows)
    W, H = 112, 28
    sheet = Image.new('RGBA', (W, H * 2), CLEAR)
    for n in range(2):
        im = Image.new('RGBA', (W, H), CLEAR)
        d = ImageDraw.Draw(im)
        ox, oy = 26, 6
        # headlight beam in three flat steps
        bx, by = ox + 43, oy + 8
        for reach, spread, c in ((41, 9, GOLD[0]), (30, 6, GOLD[1]), (17, 3, GOLD[2])):
            d.polygon([(bx, by - 1), (bx + reach, by - spread + 2), (bx + reach, by + spread), (bx, by + 1)], fill=c)
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch != '.':
                    im.putpixel((ox + x, oy + y), KEY[ch])
        if n == 1:
            d.polygon([(ox - 1, oy + 9), (ox - 12, oy + 10), (ox - 20, oy + 12), (ox - 12, oy + 13), (ox - 1, oy + 13)], fill=GOLD[2])
            d.polygon([(ox - 1, oy + 10), (ox - 9, oy + 11), (ox - 13, oy + 12), (ox - 1, oy + 12)], fill=GOLD[5])
            for y, a, b in ((2, 6, 18), (6, 0, 12), (17, 2, 16)):
                d.line((a, oy + y, b, oy + y), fill=INK[5])
        sheet.paste(im, (0, n * H))
    sheet.save(os.path.join(OUT, 'car.png'))


def big_unknown():
    """A car under a sheet, for when the vehicle artist's picture is missing."""
    im = Image.new('RGBA', (160, 72), CLEAR)
    d = ImageDraw.Draw(im)
    body = [(8, 54), (8, 40), (14, 34), (44, 30), (58, 14), (64, 11), (102, 11), (110, 14), (126, 31), (148, 36), (153, 42), (153, 54)]
    d.polygon(body, fill=INK[2], outline=INK[4])
    d.line(body[1:-1], fill=INK[5])
    for cx in (38, 122):
        d.ellipse((cx - 13, 42, cx + 13, 68), fill=INK[1], outline=INK[4])
        d.ellipse((cx - 5, 50, cx + 5, 60), fill=INK[3])
    im.save(os.path.join(OUT, 'car_unknown.png'))


def roof():
    """Top of the tower that frames the map: mast, tank, parapet. 240 wide."""
    im = Image.new('RGBA', (240, 26), CLEAR)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 20, 239, 25), fill=INK[3])
    d.rectangle((0, 20, 239, 20), fill=INK[4])
    d.rectangle((0, 24, 239, 25), fill=INK[1])
    # mast
    d.rectangle((119, 1, 120, 19), fill=INK[4])
    d.rectangle((116, 8, 123, 8), fill=INK[4])
    d.rectangle((114, 13, 125, 13), fill=INK[4])
    d.rectangle((112, 17, 127, 19), fill=INK[3])
    d.rectangle((118, 0, 121, 2), fill=GOLD[4])
    # water tank
    d.rectangle((30, 6, 50, 15), fill=INK[3])
    d.polygon([(28, 6), (40, 1), (52, 6)], fill=INK[4])
    d.rectangle((30, 10, 50, 10), fill=INK[2])
    for x in (31, 40, 48):
        d.rectangle((x, 16, x + 1, 19), fill=INK[3])
    # stair house and vents
    d.rectangle((178, 9, 206, 19), fill=INK[2])
    d.rectangle((176, 8, 208, 9), fill=INK[4])
    d.rectangle((184, 12, 189, 19), fill=INK[1])
    for x in (74, 84, 150):
        d.rectangle((x, 15, x + 5, 19), fill=INK[3])
        d.rectangle((x - 1, 14, x + 6, 14), fill=INK[4])
    im.save(os.path.join(OUT, 'roof.png'))


MASK = """
........................
........................
.......#########........
.....##333333333##......
....#33444433333332#....
...#3444433333333332#...
...#3444333333333332#...
..#344333333333333332#..
..#343333333333333322#..
..#333333333333333322#..
..#33gggggggggggggg32#..
..#3gGG999GGGG999GGg2#..
..#3gG99#9GGGG99#9Gg2#..
..#3gGG999GGGG999GGg2#..
..#33gggggggggggggg32#..
..#333333333333333322#..
..#333333333333333322#..
...#33333rrrrrr3332#....
...#333333rrrr33332#....
....#3333333333322#.....
.....##333333322##......
....rRR#########RRr.....
..rRRRRRRRRRRRRRRRRRr...
.rRRRRRRRRRRRRRRRRRRRr..
"""


def app_icon():
    """A man in a ski mask under a street lamp: the browser tab and the phone's home screen."""
    n = 24
    im = Image.new('RGBA', (n, n), INK[1])
    for r, c in ((13.5, INK[2]), (11.5, GOLD[0]), (10, GOLD[1])):
        for y in range(n):
            for x in range(n):
                if ((x - 11.5) ** 2 + (y - 11) ** 2) ** 0.5 < r:
                    im.putpixel((x, y), c)
    for y, row in enumerate(MASK.strip('\n').split('\n')):
        for x, ch in enumerate(row[:n]):
            if ch != '.':
                im.putpixel((x, y), KEY[ch])
    root = os.path.dirname(os.path.dirname(OUT))
    im.resize((96, 96), Image.NEAREST).save(os.path.join(root, 'favicon.png'), optimize=True)
    big = Image.new('RGBA', (192, 192), INK[1])
    big.paste(im.resize((168, 168), Image.NEAREST), (12, 12))
    big.convert('RGB').save(os.path.join(root, 'icon-192.png'), optimize=True)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    icons()
    logo(True)
    logo(False)
    windows()
    silhouette()
    small_car()
    big_unknown()
    roof()
    app_icon()
    for f in sorted(os.listdir(OUT)):
        print(f, Image.open(os.path.join(OUT, f)).size, os.path.getsize(os.path.join(OUT, f)))
