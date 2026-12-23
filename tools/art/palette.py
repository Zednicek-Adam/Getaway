"""The one palette. Everything drawn for the game takes its colours from here.

Colours are what a surface looks like under plain white light. The game is set at
night and lit by the engine, so art stays mid-bright: a wall painted black can't
be lit. Each ramp runs dark to light and shifts hue on the way (cool in the
shade, warm in the light).
"""
from PIL import Image

RAMPS = {
    # neutrals
    'ink':     ['#0d0f1e', '#171a30', '#232845', '#343b5e', '#4a5379', '#667195', '#8893b3', '#b0b9d0', '#d9dfeb', '#f7f8fb'],
    'asphalt': ['#20222f', '#292c3b', '#333748', '#3e4356', '#4a5065', '#5a6076'],
    'stone':   ['#2e2c3a', '#45424f', '#5f5a66', '#7d7680', '#9d959a', '#bdb5b3', '#dcd5cc'],
    'concrete': ['#2f3444', '#454b5c', '#5f6675', '#7c838f', '#9ba1a9', '#bcc1c4', '#dcdfdd'],
    # warm
    'brick':   ['#331a27', '#52252f', '#743538', '#964a43', '#b56352', '#d18469', '#ecb18f'],
    'rust':    ['#331d20', '#592c25', '#82402a', '#a95a32', '#c97a43', '#e2a163', '#f4cb93'],
    'wood':    ['#2c1d22', '#47302c', '#664735', '#876141', '#a98052', '#c9a26d', '#e6c996'],
    'sand':    ['#59433f', '#7d6150', '#a18463', '#c2a57a', '#dcc495', '#efdeb6', '#faf1d6'],
    'gold':    ['#5b3220', '#8d5020', '#c27d27', '#e9a936', '#ffcd5c', '#ffe79c', '#fff7da'],
    'red':     ['#3a1226', '#64192f', '#932637', '#c23a3f', '#e65a4d', '#f98a6c', '#ffc0a0'],
    'coral':   ['#5a2440', '#8b3650', '#bd5060', '#e27370', '#f79a86', '#ffc3a8', '#ffe4d0'],
    'pink':    ['#43163f', '#6e2059', '#a32e74', '#d5478e', '#f573ab', '#ffa6c9', '#ffd9e6'],
    # cool
    'purple':  ['#201634', '#35234f', '#4f3570', '#6e4e95', '#9170b6', '#b79ad3', '#dccbec'],
    'navy':    ['#131a36', '#1d2a50', '#2a3f70', '#3b5992', '#547ab4', '#7ba1d1', '#afcbe8'],
    'cyan':    ['#0d2c42', '#124a61', '#1a6f83', '#2a9aa6', '#52c5c4', '#92e3d8', '#d0f6ec'],
    'teal':    ['#0f2a33', '#174347', '#22615c', '#33836f', '#52a785', '#85c9a3', '#c2e7c8'],
    'ice':     ['#33507c', '#4a719f', '#6b95bf', '#94b8d8', '#bdd7ea', '#ddecf5', '#f6fbfd'],
    # growing things
    'leaf':    ['#12262b', '#1b3b35', '#28563d', '#3d7544', '#5f974c', '#8cb85c', '#c2d880'],
    'olive':   ['#2a2a24', '#41412c', '#5d5c35', '#7d7a42', '#a09a56', '#c4bb77', '#e3d9a4'],
    # people
    'skin':    ['#4a2a2d', '#6e4038', '#965d47', '#bd8059', '#dba377', '#f0c69c', '#fde3c6'],
}


def rgb(hexcode):
    hexcode = hexcode.lstrip('#')
    return tuple(int(hexcode[i:i + 2], 16) for i in (0, 2, 4))


P = {name: [rgb(c) for c in ramp] for name, ramp in RAMPS.items()}


def c(name, i):
    """c('brick', 3): one colour. Index is clamped, so c(x, 99) is the lightest."""
    ramp = P[name]
    return ramp[max(0, min(len(ramp) - 1, int(i)))]


# Paint keys. Pixels of these exact hues are recoloured in the engine, so one car
# comes in any colour: pure magenta (r == b, g == 0) is the main paint, pure cyan
# (g == b, r == 0) the second. The value of the channel is the shade.
def paint1(v):
    return (int(v), 0, int(v))


def paint2(v):
    return (0, int(v), int(v))


# What each region is built out of, and the colour of its light (0..255)
REGIONS = {
    'old':      dict(key=(255, 178, 77),  glow2=(255, 120, 60),  walls=['brick', 'stone', 'sand'],     roofs=['brick', 'purple'],  ground='stone',    trim='sand'),
    'docks':    dict(key=(64, 242, 204),  glow2=(255, 170, 70),  walls=['teal', 'rust', 'navy'],       roofs=['ink', 'rust'],      ground='concrete', trim='gold'),
    'frost':    dict(key=(115, 204, 255), glow2=(255, 180, 90),  walls=['wood', 'stone', 'red'],       roofs=['ice', 'wood'],      ground='ice',      trim='ice'),
    'foundry':  dict(key=(255, 92, 41),   glow2=(255, 200, 80),  walls=['brick', 'rust', 'concrete'],  roofs=['ink', 'rust'],      ground='concrete', trim='rust'),
    'neon':     dict(key=(255, 64, 191),  glow2=(60, 220, 255),  walls=['purple', 'navy', 'ink'],      roofs=['ink', 'purple'],    ground='asphalt',  trim='pink'),
    'beach':    dict(key=(255, 133, 107), glow2=(110, 230, 230), walls=['coral', 'cyan', 'sand'],      roofs=['sand', 'coral'],    ground='sand',     trim='cyan'),
    'desert':   dict(key=(255, 204, 89),  glow2=(255, 90, 60),   walls=['sand', 'rust', 'wood'],       roofs=['rust', 'stone'],    ground='sand',     trim='red'),
    'garden':   dict(key=(140, 255, 102), glow2=(200, 140, 255), walls=['stone', 'teal', 'concrete'],  roofs=['teal', 'leaf'],     ground='leaf',     trim='concrete'),
    'downtown': dict(key=(204, 230, 255), glow2=(255, 214, 120), walls=['navy', 'concrete', 'ink'],    roofs=['ink', 'navy'],      ground='concrete', trim='gold'),
}


def swatch(path):
    """Write the palette as a picture, to look at while drawing."""
    im = Image.new('RGB', (10 * 24, len(P) * 24))
    for y, ramp in enumerate(P.values()):
        for x, col in enumerate(ramp):
            im.paste(col, (x * 24, y * 24, x * 24 + 24, y * 24 + 24))
    im.save(path)
