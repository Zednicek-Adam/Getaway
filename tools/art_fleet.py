"""Midnight Frequency vehicles and the floating mission pictograms, drawn at 1x."""
from pixelkit import Art, hexc as c, mix

INK, TYRE, WINDOW, SKY, WHITE, LAMP = map(c, ('090d22', '211d34', '171f45', '5094c0', 'fff6db', 'fff693'))
GOLD, MINT, PINK = map(c, ('ffbd41', '4ef5df', 'ff587e'))
# body, highlight, shadow, decal, width, length
PAINT = {
    'comet': ('fc404d', 'ff9c6f', 'aa193b', 'fff2cc', 14, 24),
    'bolt':  ('13d7e5', 'b2ffff', '2071ae', '162549', 12, 22),
    'van':   ('ff922e', 'ffdf72', 'ba422f', 'f9f2cc', 16, 26),
    'cab':   ('dbf554', 'fffac9', '669243', '182139', 14, 24),
    'rally': ('9266ff', 'd4acff', '4a3db7', 'ffc740', 14, 22),
    'ghost': ('f584b4', 'fff4ef', 'ad4295', '52fced', 16, 24),
}


REMIX = {
    'comet': ('fff1c8', 'ffffff', 'a294bb', 'fa2649'),
    'bolt':  ('ff6344', 'ffe477', '972346', 'fff3b1'),
    'van':   ('9f56f7', 'ff9bdf', '552ba8', 'ffed7e'),
    'cab':   ('1679c0', '6aefff', '1d2c63', 'fff3b4'),
    'rally': ('79f4c5', 'edfff2', '1f7593', 'fa4d79'),
    'ghost': ('ffd84a', 'fff6ac', 'b07238', '613471'),
}


def car(key, remix=False):
    paint, light, shade, decal, w, h = PAINT[key]
    if remix:
        paint, light, shade, decal = REMIX[key]
    base, rim, shadow, stripe = map(c, (paint, light, shade, decal))
    a = Art(32, 32)
    l, t = 16 - w // 2, 16 - h // 2
    r, b = l + w - 1, t + h - 1
    van, wedge = key == 'van', key in ('bolt', 'ghost')
    for y in range(t, b + 1):
        inset = int(y == t or y == b)
        if wedge:
            inset += int(y < t + 3) + int(y == t)
        a.hline(l + inset, r - inset, y, base)
        a.set(l + inset, y, rim)
        a.set(r - inset, y, shadow)
    a.hline(l + 2, r - 2, t, rim)
    a.hline(l + 1, r - 1, b, shadow)
    # Flared wheel arches and a pair of wing mirrors
    for side in (-1, 1):
        x = l if side == -1 else r
        for y in (t + 3, b - 6):
            a.vline(x + side, y, y + 3, TYRE)
            a.set(x, y, WHITE if side < 0 else rim)
            a.vline(x - side, y + 1, y + 3, rim if side < 0 else shadow)
        a.rect(x + side, t + 8, 1, 2, base)
        a.set(x + 2 * side, t + 8, rim)
        a.vline(x - side, t + 10, b - 7, WINDOW)
        if not wedge:
            a.hline(x - side * 3, x - side, t + 1, WHITE)
            a.hline(x - side * 3, x - side, t, LAMP)
        else:
            a.hline(x - side * 4, x - side * 2, t + 2, LAMP)
            a.set(x - side * 2, t + 1, WHITE)
        a.hline(x - side * 3, x - side, b - 1, c('ff2045'))
        a.set(x - side, b - 1, c('ffb763'))
        a.set(x - side * 3, b + 1, c('96acc7'))

    wind = t + (4 if van else 7)
    a.rect(l + 2, wind, w - 4, 4, WINDOW)
    a.hline(l + 3, r - 3, wind, SKY)
    a.hline(l + 3, r - 3, wind + 1, c('274b80'))
    a.line(l + 2, wind + 3, l + 5, wind, c('90faff'))
    a.line(l + 5, wind + 2, l + 7, wind, SKY)
    a.rect(l + 2, wind + 4, w - 4, 5, mix(base, rim, 0.28))
    a.hline(l + 2, r - 2, wind + 4, rim)
    if not van:
        a.rect(l + 2, b - 7, w - 4, 3, WINDOW)
        a.hline(l + 3, r - 3, b - 5, SKY)
        a.line(l + 4, b - 5, l + 6, b - 7, c('6bc9d9'))
    if key == 'comet':
        for y in [*range(t + 1, wind), *range(wind + 4, b - 7), *range(b - 4, b)]:
            for x in (13, 17):
                a.rect(x, y, 2, 1, stripe)
        a.rect(13, t + 3, 6, 2, shadow)
        a.hline(14, 17, t + 3, INK)
        a.hline(l - 1, r + 1, b - 3, INK)
        a.hline(l, r, b - 4, rim)
    elif key == 'van':
        a.rect(l + 2, wind + 4, w - 4, 16, base)
        for x in (l + 2, r - 3):
            a.rect(x, wind + 4, 2, 16, stripe)
        a.rect(13, 14, 6, 10, shadow)
        a.grid(13, 15, ['...##.', '..##..', '.##...', '#####.', '..##..', '.##...', '.#....'], {'#': WHITE})
        a.hline(l + 1, r - 1, b - 3, shadow)
        a.vline(16, b - 2, b, INK)
    elif key == 'cab':
        for y in (t + 3, b - 4):
            for x in range(l + 1, r):
                a.set(x, y + x % 2, stripe)
        a.rect(12, 16, 8, 4, INK)
        a.rect(13, 16, 6, 3, WHITE)
        a.hline(14, 17, 18, GOLD)
    elif key == 'rally':
        for dx in (0, 3):
            a.line(11 + dx, t + 6, 15 + dx, t + 1, stripe)
            a.line(12 + dx, t + 6, 16 + dx, t + 1, stripe)
        a.rect(11, 16, 10, 4, WHITE)
        a.grid(13, 16, ['###.##', '..#..#', '.#...#', '.#...#'], {'#': INK})
        for x in (12, 14, 16, 18):
            a.set(x, t - 1, LAMP)
        a.rect(l - 1, b - 2, w + 2, 2, INK)
        a.hline(l, r, b - 2, stripe)
    elif key == 'ghost':
        for y in range(t + 2, wind):
            a.hline(15 - (wind - y), 16 + (wind - y), y, stripe if y % 2 else rim)
        for y in (b - 7, b - 5, b - 3):
            a.hline(l + 2, r - 2, y, stripe)
        a.hline(l, r, b - 1, WHITE)
        a.rect(13, 15, 6, 5, WINDOW)
        a.grid(13, 15, ['.####.', '##..##', '######', '.####.', '#.##.#'], {'#': stripe})
    else:
        a.rect(14, t + 1, 4, 6, stripe)
        a.rect(14, wind + 4, 4, 5, stripe)
        a.hline(l, r, b - 3, stripe)
        a.rect(l - 2, b - 2, w + 4, 2, INK)
        a.hline(12, 19, b - 2, rim)
    return a.outline(INK)


def dispatch(kind):
    a = Art(24, 24)
    if kind == 'record':
        a.disc(12, 12, 9.5, PINK)
        a.disc(12, 12, 8.5, WINDOW)
        a.disc(12, 12, 7.5, INK)
        a.disc(12, 12, 4.5, PINK)
        a.disc(12, 12, 1.8, WHITE)
        for i in range(2):
            a.line(5, 11 - i, 10, 5 - i, MINT)
            a.line(13, 19 - i, 18, 13 - i, MINT)
    elif kind == 'tape':
        a.rect(3, 6, 18, 12, PINK)
        a.hline(4, 19, 6, WHITE)
        a.rect(5, 8, 14, 6, WHITE)
        a.rect(6, 10, 12, 3, WINDOW)
        for x in (8, 16):
            a.disc(x, 11.5, 2.4, INK)
            a.disc(x, 11.5, 1.2, MINT)
        a.rect(7, 16, 10, 2, WINDOW)
    elif kind == 'crate':
        a.rect(5, 5, 14, 14, c('b94b33'))
        a.rect(6, 6, 12, 12, GOLD)
        a.rect(8, 8, 8, 8, c('e5772c'))
        a.line(7, 7, 16, 16, WHITE)
        a.line(7, 16, 16, 7, WHITE)
        a.vline(11, 5, 18, TYRE)
        a.vline(12, 5, 18, WINDOW)
    elif kind == 'battery':
        a.rect(5, 7, 14, 12, c('11ae93'))
        a.rect(5, 7, 14, 3, MINT)
        a.rect(7, 5, 3, 2, WHITE)
        a.rect(14, 5, 3, 2, PINK)
        a.grid(9, 9, ['...##.', '..##..', '.##...', '######', '...##.', '..##..', '.##...', '.#....'], {'#': LAMP})
    elif kind in ('relay', 'tower', 'air'):
        color = MINT if kind != 'air' else GOLD
        a.line(11, 8, 8, 19, WHITE)
        a.line(12, 8, 15, 19, WHITE)
        a.rect(7, 19, 10, 1, WHITE)
        a.hline(10, 13, 15, WHITE)
        for x in (5, 8):
            for side in (-1, 1):
                u = 12 + side * x
                a.vline(u, 6, 10, color)
                a.line(u, 6, u - 2 * side, 4, color)
                a.line(u, 10, u - 2 * side, 12, color)
        a.disc(12, 8, 2.5, PINK)
        a.set(11, 7, WHITE)
    elif kind == 'key':
        a.disc(8, 9, 5.2, GOLD)
        a.disc(8, 9, 2.4, INK)
        for i in range(-1, 2):
            a.line(11 + i, 11, 18 + i, 18, GOLD)
        a.line(15, 16, 13, 18, GOLD)
        a.line(17, 18, 15, 20, GOLD)
        a.hline(6, 9, 5, WHITE)
    elif kind == 'switch':
        a.rect(6, 3, 12, 17, WINDOW)
        a.hline(7, 16, 3, WHITE)
        a.disc(12, 8, 3, PINK)
        a.disc(12, 15, 3, MINT)
        a.set(11, 14, WHITE)
    elif kind in ('home', 'vault'):
        a.rect(4, 4, 16, 16, GOLD)
        a.rect(5, 5, 14, 14, INK)
        if kind == 'home':
            a.grid(8, 6, ['...##...', '.######.', '##.##...', '##.##...', '.######.', '...##.##', '...##.##', '#######.', '...##...'], {'#': GOLD})
        else:
            a.disc(12, 12, 6, WHITE)
            a.disc(12, 12, 4, c('cc633e'))
            a.rect(11, 8, 2, 8, GOLD)
            a.rect(8, 11, 8, 2, GOLD)
    else:
        a.grid(4, 5, [
            '..#.......#.....', '..##.....##.....', '..#########.....', '.###########....',
            '.###y####y##....', '.#####p#####....', '..###www###.....', '...#######....#.',
            '...########...#.', '...###w#####..#.', '...###ww####..#.', '...###########..',
            '...ww##ww###....'], {'#': c('423257'), 'y': GOLD, 'p': PINK, 'w': WHITE})
    return a.outline(INK).outline(c('b2fff3') if kind != 'cat' else c('4f4561'))
