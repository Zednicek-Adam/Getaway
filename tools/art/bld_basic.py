"""Plain stand-in used for any id that has no drawing of its own yet."""
from bld_kit import brick, block, clap, corr, panel, plaster, tar, tile, slate, seam, snow, stripes
from bld_parts import ac, door, win, wins

WALL = {'old': brick('brick3'), 'docks': corr('teal3'), 'frost': clap('wood3'), 'foundry': brick('brick2'), 'neon': panel('purple2'),
        'beach': plaster('coral4'), 'desert': clap('sand3'), 'garden': block('stone5'), 'downtown': panel('navy3')}
ROOF = {'old': tile('brick3'), 'docks': seam('ink4'), 'frost': snow(5), 'foundry': seam('rust2'), 'neon': tar('ink3'),
        'beach': tar('sand4'), 'desert': seam('rust3'), 'garden': slate('teal3'), 'downtown': tar('ink4')}


def basic(b, v):
    f, t = b.box(0, 0, b.W, b.D, 0, b.H, WALL[b.reg], ROOF[b.reg], par=3)
    if b.H < 26:
        return
    n = max(1, b.W // 24)
    x0 = (b.W - n * 24) // 2 + 6
    floors = max(1, (b.H - 6) // 22)
    pat = 'wc.apw.tb,l'
    for j in range(floors - 1):
        wins(f, x0, 7 + j * 22, 13, 13, 24, 22, [''.join(pat[(i * 3 + j * 5) % len(pat)] for i in range(n))])
    y = 7 + (floors - 1) * 22
    for i in range(n):
        if i == n // 2:
            door(f, x0 + i * 24, lamp='side')
        else:
            win(f, x0 + i * 24, y, 13, 13, pat[(i * 5) % len(pat)])
    if b.W > 60:
        ac(b, 10, 14, b.H - 3)
