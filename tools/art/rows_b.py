"""The Neon Strip, Sunset Beach, the Dustbowl, the gardens and Downtown: one line per house."""
from bld_rows import add

# ------------------------------------------------------------- the Neon Strip
N = 'neon'


def s(w, fl, wall, sign, ramp, ramp2, tags=(), **k):
    k.setdefault('goods', 'none')
    add(N, 'front', w, 3, fl, wall, 'flat', 'tar ink3', tags, fn='strip', ground=k.pop('ground', 'shop'), sign=sign, ramp=ramp, ramp2=ramp2, g=20, fh=15, attic=6, **k)


s(3, 4, 'brick purple3', 'TATTOO', 'pink', 'cyan', icon='heart', blade='r', word='INK', top=['vent', 'ac'])
s(4, 3, 'panel navy3', 'PAWN', 'gold', 'pink', icon='dice', steps=True, top=['tank'])
s(3, 5, 'panel ink4', 'SUSHI', 'cyan', 'pink', icon='fish', blade='l', word='BAR', top=['aerial'])
s(5, 3, 'brick navy3', 'BINGO', 'pink', 'gold', board='LUCKY', top=[])
s(4, 4, 'brick purple2', 'PIZZA', 'red', 'gold', icon='slice', steps=True, awn=('red4', 'sand6'), top=['vent', 'vent', 'dish'])
s(3, 3, 'corr purple3', 'LOANS', 'gold', 'cyan', blade='r', word='CASH', top=['ac'])
s(4, 5, 'panel purple3', 'HOSTEL', 'cyan', 'pink', blade='r', word='ROOMS', steps=True, top=['tank', 'wash'], ground='shop')
s(5, 4, 'panel navy2', 'JAZZ', 'purple', 'gold', icon='note', disc=True, top=['hut', 'sky'])
s(3, 4, 'brick ink4', 'VIDEO', 'cyan', 'red', icon='star', top=['aerial', 'ac'], goods='books')
s(4, 3, 'corr navy3', 'KEBAB', 'red', 'gold', icon='bolt', awn=('gold4', 'red4'), top=['vent', 'ac'])
s(3, 5, 'panel purple2', 'WIGS', 'pink', 'gold', icon='lips', blade='l', word='HAIR', goods='toys', top=['vent'])
s(5, 3, 'panel ink4', 'POKER', 'red', 'cyan', board='ACES', top=[])
s(4, 4, 'brick navy2', 'COFFEE', 'gold', 'cyan', icon='cup', disc=True, steps=True, top=['garden'])
s(3, 3, 'brick purple3', 'MAGIC', 'purple', 'pink', icon='moon', top=['dove'])
s(4, 4, 'corr ink4', 'KARAOKE', 'pink', 'cyan', blade='r', word='SING', top=['tank'])
s(5, 5, 'panel navy3', 'KINO', 'cyan', 'gold', icon='eye', board='LATE SHOW', top=[])
s(2, 4, 'brick purple2', 'KEYS', 'gold', 'cyan', top=['vent'])
s(3, 4, 'panel navy2', 'CHAPEL', 'pink', 'gold', icon='heart', disc=True, goods='flowers', top=['garden'])
s(4, 3, 'brick ink4', 'WAFFLES', 'gold', 'pink', icon='crown', awn=('pink4', 'sand6'), top=['shade'])
s(2, 3, 'panel purple3', 'GUM', 'cyan', 'pink', goods='toys')
add(N, 'back', 4, 3, 3, 'brick purple2', 'flat', 'tar ink3', fr='purple4', win='small', pipe='l', balc=True, top=['ac', 'vent'], lit=.5, ramp='pink', door='r')
add(N, 'back', 3, 3, 4, 'panel navy2', 'flat', 'tar ink3', fr='navy4', win='small', pipe='r', top=['tank'], lit=.5, door='l', ramp='cyan')
add(N, 'back', 5, 3, 3, 'brick navy2', 'flat', 'tar ink3', fr='purple4', win='small', pipe='l', top=['hut', 'wash', 'dish'], lit=.5, door='m')
add(N, 'back', 3, 3, 2, 'corr purple2', 'flat', 'tar ink3', fr='purple4', win='small', top=['sky', 'ac'], lit=.6, door='m', ramp='pink')
add(N, 'side', 3, 4, 3, 'brick purple2', 'flat', 'tar ink3', fr='purple4', win='small', top=['ac', 'vent', 'sky'], door='m')
add(N, 'side', 3, 4, 2, 'panel navy2', 'flat', 'tar ink3', fr='navy4', win='small', top=['tank'], door='l')
add(N, 'side', 3, 3, 3, 'corr ink4', 'flat', 'tar ink3', fr='purple4', win='small', top=['vent', 'vent'], door='r')

# --------------------------------------------------------------- Sunset Beach
B = 'beach'


def d(w, fl, wall, roof='tar sand4', tags=(), **k):
    add(B, 'front', w, 3, fl, wall, 'flat', roof, tags, fn='deco', g=20, fh=16, attic=6, **k)


d(5, 3, 'plaster coral5', line='cyan4', fin=True, word='TIDE', ramp='cyan', top=['shade'])
d(4, 3, 'plaster cyan5', line='coral4', round=12, rr=False, ports=True, top=['garden'], dcol='coral3')
d(4, 2, 'plaster sand6', line='pink4', ports=False, dcol='pink3', top=['pool'])
d(5, 4, 'plaster purple5', line='gold4', fin=True, word='PALMS', ramp='gold', top=['vent', 'shade'])
d(4, 3, 'plaster gold5', line='cyan4', round=12, rl=False, dcol='cyan3', top=['sky'])
d(3, 3, 'plaster pink5', line='cyan4', ports=True, dcol='navy3', top=['shade'])
d(6, 3, 'plaster teal5', line='coral4', fin=True, word='REEF', ramp='coral', top=['garden'], dcol='coral3')
d(4, 2, 'plaster coral4', line='sand6', ground='shop', sign='BIKINIS', goods='toys', sfr='cyan2', awn=('cyan4', 'sand6'), top=['shade'], tags=['shop'])
d(3, 2, 'plaster ice5', line='coral4', ground='shop', sign='TACOS', goods='fruit', sfr='red3', awn=('gold4', 'red4'), top=['vent'], tags=['shop'])
d(5, 3, 'plaster sand5', line='teal4', round=14, ports=True, dcol='teal3', top=['garden'])
d(4, 4, 'plaster coral5', line='purple4', dcol='purple3', mul='cross', top=['ac', 'shade'])
d(3, 2, 'plaster cyan5', line='sand6', ground='shop', sign='SNACKS', goods='tins', sfr='pink3', awn=('pink4', 'sand6'), top=['sky'], tags=['shop'])
d(6, 2, 'plaster pink5', line='gold4', dcol='gold2', top=['pool'], mul='three')
add(B, 'lone', 4, 3, 1, 'plaster sand6', 'hip', 'tile coral3', fr='sand6', win='sash', shut='cyan3', door='l', dcol='cyan3', g=26, pitch=14, box='pink4')
add(B, 'lone', 5, 3, 1, 'plaster coral5', 'hip', 'tile rust4', fr='sand6', win='wide', door='m', dcol='navy3', g=26, pitch=15)
add(B, 'lone', 4, 3, 1, 'plaster ice5', 'ew', 'tile coral3', fr='sand6', win='sash', shut='coral3', door='r', dcol='coral3', g=26, eaves=2)
add(B, 'back', 4, 3, 2, 'plaster sand5', 'flat', 'tar sand4', fr='sand6', win='small', door='m', dcol='cyan3', top=['wash', 'vent'], lit=.5)
add(B, 'back', 5, 3, 2, 'plaster coral4', 'flat', 'tar sand4', fr='sand6', win='small', door='l', dcol='teal3', top=['ac', 'ac', 'sky'], lit=.5)
add(B, 'back', 3, 3, 3, 'plaster teal5', 'flat', 'tar sand4', fr='sand6', win='small', door='r', dcol='navy3', top=['vent'], lit=.5)

# --------------------------------------------------------------- the Dustbowl
W = 'desert'


def ff(w, wall, name, tags=('shop',), **k):
    k.setdefault('cover', 'false')
    add(W, 'front', w, 3, k.pop('fl', 1), wall, k.pop('cover'), k.pop('roof', 'seam rust2'), tags, fn='false', behind='roof', blind=True, name_=name, g=24, pitch=k.pop('pitch', 24), chim=k.pop('chim', []), **k)


ff(4, 'plank sand3', 'BARBER', win='sash', door='l', dcol='red3', fr='sand5')
ff(5, 'plank wood4', 'GRAND HOTEL', fl=2, win='sash', door='m', dcol='leaf3', fr='sand5', shut='leaf3', pitch=15, ncol='sand6', nback='red2', nglow='gold4')
ff(3, 'clap rust3', 'TOOLS', win='sash', door='r', dcol='wood2', fr='sand5', ncol='sand6', nback='wood1')
ff(4, 'plank red3', 'SHERIFF', win='sash', door='m', dcol='wood3', fr='sand5', ncol='gold5', nback='navy2', nglow='gold4', cover='tri', pitch=26)
ff(4, 'clap sand4', 'BOOTS', win='wide', door='r', dcol='teal3', fr='wood4', ncol='brick2')
ff(3, 'plank olive4', 'POST', win='sash', door='l', dcol='navy3', fr='sand5', ncol='sand6', nback='navy2', cover='step', pitch=22)
ff(5, 'clap wood3', 'GRAIN & FEED', win='wide', door='m', dcol='rust3', fr='sand4', ncol='sand6', nback='leaf2', cover='tri', pitch=26)
ff(3, 'clap teal4', 'DOC', win='sash', door='r', dcol='red3', fr='sand6', ncol='red2')
ff(4, 'plank wood3', 'CANTINA', win='sash', door='l', dcol='red3', fr='sand4', ncol='coral5', nback='purple1', nglow='coral4', cover='arch', pitch=22)
add(W, 'lone', 4, 3, 1, 'plaster rust5', 'flat', 'tar sand3', fn='adobe', win='sash', door='l', dcol='teal3', fr='teal3', g=24, attic=6, top=['wash'])
add(W, 'lone', 5, 3, 1, 'plaster sand4', 'flat', 'tar sand3', fn='adobe', win='sash', door='m', dcol='navy3', fr='wood3', g=24, attic=6, top=['tank'])
add(W, 'lone', 4, 3, 1, 'plaster coral4', 'flat', 'tar sand3', fn='adobe', win='sash', door='r', dcol='sand6', fr='sand5', g=24, attic=6, top=['dish', 'vent'])
add(W, 'back', 4, 3, 1, 'plank wood3', 'ew', 'seam rust2', fr='sand4', win='small', door='m', dcol='wood2', g=22, chim=[4])
add(W, 'back', 3, 3, 1, 'plank sand3', 'ew', 'seam rust3', fr='sand4', win='small', door='l', dcol='rust2', g=22)
add(W, 'back', 5, 3, 1, 'clap rust3', 'ew', 'seam rust2', fr='sand4', win='small', door='r', dcol='wood2', g=22, chim=[-5])

# ---------------------------------------------------------------- the gardens
G = 'garden'


def v(w, fl, wall, roof, **k):
    add(G, 'lone', w, k.pop('d', 4), fl, wall, k.pop('cover', 'hip'), roof, ['villa'], fn='villa', g=23, fh=19, **k)


v(6, 2, 'plaster stone6', 'slate teal3', win='arch', door='m', dcol='navy3', fr='sand6', pediment=True, tall=True, chim=[8, -8], shut=None, band='stone6')
v(6, 2, 'brick brick4', 'slate ink4', win='sash', door='m', dcol='sand6', fr='sand6', quoin='sand5', chim=[6, -6], band='sand5', shut=None)
v(5, 2, 'plaster coral5', 'tile rust3', win='sash', door='m', dcol='leaf3', fr='sand6', shut='teal3', cols=2, pw=22, chim=[-6])
v(7, 2, 'plaster ice5', 'slate navy3', win='tall', door='m', dcol='navy2', fr='stone6', pediment=True, chim=[10, -10], cols=4, pw=36, band='stone6')
v(5, 2, 'block stone5', 'slate teal3', win='arch', door='l', dcol='red3', fr='sand6', off=-24, cols=2, pw=20, chim=[-8], ivy='r', cover='ew')
v(6, 2, 'plaster sand6', 'tile brick3', win='sash', door='m', dcol='red3', fr='sand6', shut='leaf3', cols=2, pw=24, chim=[8], cover='ew', dorm=[22, 74])
C = dict(g=22, fh=16, eaves=2, pitch=24)
add(G, 'front', 4, 3, 1, 'plaster sand6', 'ew', 'straw sand2', fr='wood3', win='lat', door='m', dcol='leaf3', dstyle='round', box='pink4', chim=[-6], ivy='l', bloom='pink5', **C)
add(G, 'front', 4, 3, 1, 'block stone4', 'ew', 'straw sand2', fr='wood4', win='lat', door='l', dcol='red3', dstyle='plank', box='red4', chim=[4], dorm=[42], **C)
add(G, 'front', 4, 3, 2, 'plaster coral5', 'ew', 'tile brick3', fr='sand6', win='lat', beams='wood2', door='r', dcol='navy3', chim=[4], g=21, fh=16, eaves=2)
add(G, 'front', 3, 3, 1, 'plaster teal6', 'ew', 'straw sand2', fr='wood3', win='lat', door='r', dcol='gold2', box='gold4', chim=[3], **C)
add(G, 'front', 4, 3, 2, 'brick brick4', 'ns', 'slate teal3', fr='sand6', win='sash', door='l', dcol='teal3', ivy='r', bloom='purple5', chim=[-6], g=21, fh=16, eaves=2)

# ------------------------------------------------------------------- Downtown
D = 'downtown'


def t(w, d_, tiers, wall, **k):
    h = sum(x[1] for x in tiers)
    add(D, 'front', w, d_, 1, wall, 'flat', k.pop('roof', 'tar ink3'), k.pop('tags', ['tower'] if h > 84 else ['office']), fn='tower', tiers=tiers, ze=h, g=22, **k)


t(5, 4, [(0, 62)], 'brick brick3', face='piers', trim='sand5', corn=True, sign='DELI', goods='bread', sfr='leaf2', awn=('leaf4', 'sand6'), top=['tank', 'hut'])
t(4, 4, [(0, 84)], 'panel concrete5', face='ribbon', glass='navy2', trim='concrete6', crown='sign', logo='NOVA', sramp='cyan')
t(6, 4, [(0, 58)], 'block stone5', face='grid', trim='stone6', corn=True, crown='glass', lob='gold')
t(5, 5, [(0, 52), (6, 38), (12, 26)], 'block sand4', face='piers', trim='sand6', crown='spire', px=10)
t(4, 4, [(0, 104)], 'panel navy3', face='curtain', glass='navy2', bar='navy5', trim='navy5', crown='pad')
t(6, 4, [(0, 46), (10, 44)], 'panel concrete4', face='fins', glass='navy1', trim='concrete6', top=['ac', 'ac'], mast=True)
t(3, 4, [(0, 72)], 'brick rust3', face='grid', trim='sand5', corn=True, sign='SHOES', goods='hats', sfr='ink2', top=['vent', 'sky'])
t(5, 4, [(0, 92)], 'panel teal2', face='curtain', glass='teal2', bar='teal5', trim='teal5', crown='glass')
t(4, 4, [(0, 56), (6, 30)], 'brick brick4', face='piers', trim='sand6', px=10, sign='BAGELS', goods='bread', sfr='red2', awn=('red4', 'sand6'), crown='crest')
t(7, 4, [(0, 50)], 'panel concrete5', face='ribbon', trim='concrete6', crown='sign', logo='DAILY POST', sramp='gold', lob='gold')
t(5, 5, [(0, 118)], 'panel purple3', face='fins', glass='navy1', trim='purple5', rings=[(40, 3), (80, 3)], ringglow='purple4', crown='pad')
t(4, 4, [(0, 66)], 'plaster sand5', face='grid', trim='sand6', corn=True, sign='TAILOR', goods='hats', sfr='navy2', top=['dove', 'aerial'])
t(6, 5, [(0, 74), (8, 36)], 'block stone4', face='piers', trim='stone6', crown='crest', px=12, lob='gold')
t(3, 4, [(0, 90)], 'panel ink4', face='grid', px=7, py=8, trim='ink6', mast=True, sign='BANH MI', goods='fruit', sfr='teal2')
t(5, 4, [(0, 70)], 'corr ink4', face='curtain', glass='navy3', bar='ink6', trim='gold3', crown='sign', logo='ARCADIA', sramp='pink')
add(D, 'back', 5, 3, 3, 'brick brick3', 'flat', 'tar ink3', fr='sand4', win='small', pipe='l', top=['ac', 'ac', 'vent'], door='r', lit=.5)
add(D, 'back', 4, 3, 4, 'panel concrete4', 'flat', 'tar ink3', fr='concrete5', win='small', top=['tank', 'vent'], door='m', lit=.5)
add(D, 'back', 6, 3, 3, 'brick rust3', 'flat', 'tar ink3', fr='sand4', win='small', pipe='r', balc=True, top=['hut', 'sky', 'dish'], door='l', lit=.5)
# A few more, for the corners of the map where the same house would turn up twice in one street
d(4, 3, 'plaster navy5', line='gold4', ports=True, dcol='gold2', top=['garden'])
d(4, 3, 'plaster teal5', line='pink4', mul='cross', dcol='pink3', top=['pool'])
d(4, 2, 'plaster gold5', line='red4', ground='shop', sign='CIGARS', goods='tins', sfr='red2', awn=('red4', 'sand6'), top=['sky'], tags=['shop'])
d(3, 3, 'plaster sand6', line='coral4', dcol='coral3', top=['garden'])
d(3, 2, 'plaster coral5', line='cyan4', ground='shop', sign='DIVING', goods='toys', sfr='navy2', awn=('cyan4', 'gold4'), top=['shade'], tags=['shop'])
add(G, 'front', 3, 3, 1, 'plaster pink5', 'ew', 'straw sand2', fr='wood3', win='lat', door='l', dcol='teal3', box='pink4', chim=[-3], ivy='r', bloom='gold5', **C)
add(G, 'front', 4, 3, 2, 'plaster ice5', 'ew', 'slate purple3', fr='sand6', win='sash', shut='purple3', door='m', dcol='purple2', chim=[-5], g=21, fh=16, eaves=2, dorm=[32])
add('neon', 'front', 2, 3, 3, 'brick purple3', 'flat', 'tar ink3', fr='purple5', win='small', door='m', dcol='teal3', n=1, lit=.6, top=['vent'])
