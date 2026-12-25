"""Old Town, the docks, Frosthill and Foundry Row: one line per house. See bld_rows.py for what the words mean."""
from bld_rows import add

# ----------------------------------------------------------------- Old Town
# Merchants' houses round the market and along the canal: every gable another shape, every front another colour
O = 'old'
RT, RR, RP, RI = 'tile brick3', 'tile rust3', 'slate purple3', 'slate ink4'
add(O, 'front', 3, 3, 3, 'plaster coral5', 'step', RT, ['shop'], ground='shop', sign='BOOKS', goods='books', sfr='teal2', awn=('teal4', 'sand6'), win='tall', chim=[3])
add(O, 'front', 4, 3, 2, 'plaster sand5', 'ew', RP, base='block stone3', beams='wood2', dorm=[20, 44], door='m', dcol='teal3', dstyle='round', chim=[-3], win='lat', box='red4', lit=.6)
add(O, 'front', 3, 3, 3, 'brick brick4', 'bell', RR, ground='home', base='block stone3', band='sand4', win='tall', door='r', dcol='navy3', quoin='sand4', chim=[-3])
add(O, 'front', 5, 3, 3, 'plaster olive5', 'flat', 'tar ink4', ['shop'], ground='shop', sign='PHARMACY', goods='glass', sfr='leaf2', corn='sand5', win='arch', top=['hut', 'wash'], band='sand5', lit=.7, scol='leaf6', glow='leaf5')
add(O, 'front', 4, 3, 3, 'plaster teal5', 'ew', RT, base='block stone3', door='l', dcol='red3', win='sash', shut='teal2', dorm=[32], chim=[3, -3], quoin='sand5', lit=.5)
add(O, 'front', 3, 3, 2, 'block stone4', 'ns', RP, door='r', dcol='leaf3', dstyle='plank', win='sash', box='pink4', chim=[2], ivy='l', bloom='pink4')
add(O, 'front', 5, 3, 2, 'brick brick3', 'ew', RI, ['shop', 'corner'], ground='shop', sign='THE ANCHOR', goods='wine', sfr='red2', awn=None, win='lat', dorm=[18, 60], chim=[36], hang='navy3', lit=.7)
add(O, 'front', 3, 3, 4, 'plaster ice4', 'neck', RT, base='block stone3', win='tall', door='m', dcol='navy3', band='sand5', lit=.45)
add(O, 'front', 4, 3, 2, 'plaster rust5', 'ew', RR, ['shop'], ground='shop', sign='BUTCHER', goods='meat', sfr='red2', awn=('red4', 'sand6'), win='sash', shut='brick2', chim=[-4], panes=[16, 40])
add(O, 'front', 5, 3, 3, 'brick brick4', 'flat', 'tar ink3', base='block stone3', door='m', dcol='red2', win='arch', corn='sand4', band='sand4', top=['tank', 'sky'], lintel=None, quoin='sand4', lit=.6)
add(O, 'front', 3, 3, 3, 'plaster sand6', 'tri', RP, ['shop'], ground='shop', sign='TEA', goods='tins', sfr='purple2', awn=('purple4', 'sand6'), beams='wood1', win='lat', behind='roof')
add(O, 'front', 4, 3, 3, 'plaster coral4', 'ew', RP, ns=.8, ground='gate', base='block stone3', win='sash', dorm=[18, 46], chim=[-3], lit=.6)
add(O, 'front', 3, 3, 2, 'plaster gold4', 'ew', RT, door='l', dcol='leaf3', win='sash', shut='leaf3', box='red4', chim=[-2], dorm=[24])
add(O, 'front', 4, 3, 3, 'block sand3', 'bell', RI, ['shop'], ground='shop', sign='TOYS', goods='toys', sfr='navy3', awn=('gold4', 'red4'), win='arch', guest=True)
add(O, 'front', 5, 3, 3, 'plaster sand4', 'ew', RT, ['corner'], turret='l', hat='seam teal3', onion=True, door='r', dcol='wood3', base='block stone3', win='sash', dorm=[54], chim=[-3], n=3, band='sand6')
add(O, 'front', 5, 3, 3, 'brick brick3', 'ew', RP, ['corner', 'shop'], turret='r', hat='slate purple3', ground='shop', sign='RECORDS', goods='books', door='l', sfr='wood2', win='tall', dorm=[24], chim=[3], n=3, band='sand4')
add(O, 'front', 4, 3, 4, 'plaster olive5', 'flat', 'tar ink4', ground='shop', sign='BARBER', goods='glass', sfr='navy2', awn=('red4', 'sand6'), corn='sand6', win='sash', top=['dove', 'aerial'], lit=.6)
add(O, 'front', 3, 3, 3, 'clap sand5', 'ew', RI, door='r', dcol='gold2', win='sash', shut='navy3', panes=[20], chim=[3], box='pink4', lit=.5)
add(O, 'front', 4, 3, 2, 'block stone3', 'step', RT, ['shop'], ground='shop', sign='FLOWERS', goods='flowers', sfr='leaf2', awn=('leaf4', 'sand6'), win='tall')
add(O, 'front', 4, 3, 3, 'plaster purple5', 'ew', RT, base='block stone4', door='m', dcol='purple2', win='arch', dorm=[32], chim=[2, -2], band='sand6', lit=.5)
add(O, 'front', 2, 3, 3, 'plaster ice5', 'ns', RP, door='m', dcol='red3', win='tall', n=1, pitch=15)
add(O, 'front', 2, 3, 2, 'plaster coral5', 'ns', RR, door='m', dcol='teal3', win='sash', n=1, pitch=15, box='red4')
add(O, 'front', 3, 3, 2, 'plaster teal5', 'step', RR, ['shop'], ground='shop', sign='HATS', goods='hats', sfr='wood2', win='sash')
add(O, 'front', 4, 3, 3, 'brick brick4', 'neck', RP, ['shop'], ground='shop', sign='WINE', goods='wine', sfr='brick1', awn=('purple3', 'gold4'), win='arch', band='sand5')
# the rear of the same streets
add(O, 'back', 4, 3, 2, 'plaster sand3', 'ew', RT, door='r', dcol='wood3', win='small', pipe='l', chim=[4], lit=.5)
add(O, 'back', 3, 3, 2, 'plaster stone4', 'ew', RP, door='m', dcol='wood2', win='small', pipe='r', panes=[18], lit=.5)
add(O, 'back', 5, 3, 3, 'brick brick3', 'ew', RP, door='l', dcol='leaf2', win='small', balc=True, bcol='wood3', dorm=[56], chim=[-4], lit=.4)
add(O, 'back', 4, 3, 2, 'plaster coral3', 'ew', RR, door='l', dcol='navy2', win='small', ivy='r', dorm=[20], lit=.6)
add(O, 'back', 3, 3, 3, 'plaster olive4', 'ew', RT, door='r', dcol='wood3', win='small', pipe='l', chim=[-3], lit=.4)
add(O, 'back', 4, 3, 3, 'brick brick4', 'flat', 'tar ink4', door='m', win='small', pipe='r', top=['wash', 'vent'], lit=.5)
# houses along the side streets: only the roof and a narrow end show
add(O, 'side', 3, 4, 2, 'plaster sand4', 'ns', RT, door='m', win='small', panes=[14, 36], chim=[4], chy=26)
add(O, 'side', 3, 4, 2, 'brick brick3', 'ns', RP, door='l', win='small', panes=[24], chim=[-4], chy=12)
add(O, 'side', 3, 4, 2, 'plaster teal4', 'ns', RR, door='r', win='small', chim=[-4], chy=34, panes=[10])
add(O, 'side', 3, 3, 3, 'plaster coral4', 'ns', RI, door='m', win='small', panes=[18], chim=[3])
add(O, 'side', 3, 4, 3, 'brick brick4', 'flat', 'tar ink4', door='m', win='small', top=['sky', 'vent', 'vent'], corn='sand4')
add(O, 'side', 3, 3, 2, 'block stone3', 'ns', RT, door='r', win='small', chim=[4], chy=16)

# ---------------------------------------------------------------- the docks
# Brick warehouses with a hoist in every gable, black net lofts, and thin houses where the pilots live
K = 'docks'
KS, KR = 'seam ink4', 'slate ink4'
W = dict(lift=True, g=22, fh=17, ground='garage', n=3)
add(K, 'front', 5, 3, 3, 'brick brick3', 'tri', KR, ['ware'], fr='sand4', win='arch', dcol='teal3', chim=[], pitch=22, **W)
add(K, 'front', 5, 3, 3, 'brick rust3', 'step', KS, ['ware'], fr='stone5', win='arch', dcol='red3', **W)
add(K, 'front', 6, 3, 2, 'brick brick4', 'saw', KS, ['ware'], ground='garage', fr='stone4', win='loft', dcol='navy3', sign='ROPE', g=24, open=True)
add(K, 'front', 4, 3, 3, 'clap ink3', 'ns', KS, ['ware'], fr='stone5', win='small', dcol='rust3', lift=True, ground='garage', n=3, pitch=24)
add(K, 'front', 5, 3, 3, 'brick brick3', 'bell', KR, ['ware'], fr='sand5', win='arch', dcol='gold2', **W)
add(K, 'front', 4, 3, 2, 'corr teal3', 'arch', 'corr teal3', ['ware'], behind='roof', fr='stone5', win='small', ground='garage', dcol='rust3', g=24, open=True, pitch=16)
add(K, 'front', 3, 3, 3, 'clap red3', 'ns', KS, ['home'], fr='sand6', win='sash', door='l', dcol='sand5', chim=[-3], lit=.6)
add(K, 'front', 3, 3, 2, 'clap navy4', 'ew', KR, ['home'], fr='sand6', win='sash', door='r', dcol='gold3', dorm=[24], chim=[3])
add(K, 'front', 3, 3, 3, 'clap teal4', 'ew', KS, ['home'], fr='sand6', win='sash', door='m', dcol='red3', chim=[-3], lit=.5)
add(K, 'front', 3, 3, 2, 'clap sand4', 'ns', KR, ['home', 'shop'], fr='sand6', win='sash', ground='shop', sign='BAIT', goods='fish', sfr='navy2')
add(K, 'front', 4, 3, 2, 'brick brick4', 'ew', KS, ['shop'], fr='sand4', win='sash', ground='shop', sign='KNOTS', goods='tools', sfr='teal2', awn=('navy4', 'sand6'), chim=[-3])
add(K, 'front', 4, 3, 3, 'plaster stone5', 'flat', 'tar ink3', ['shop', 'corner'], fr='stone5', win='wide', ground='shop', sign='CUSTOMS', goods='none', sfr='navy2', corn='stone5', top=['aerial', 'ac'], ramp='gold')
add(K, 'front', 6, 3, 2, 'corr rust3', 'ew', 'corr ink4', ['ware'], fr='stone4', win='loft', ground='garage', dcol='ink4', g=24, panes=[24, 60], sign='SALT')
add(K, 'front', 5, 3, 2, 'brick rust3', 'saw', KS, ['ware'], fr='stone4', win='wide', ground='garage', dcol='gold2', g=24, sign='ICE', scol='ice6', glow='cyan4')
add(K, 'back', 5, 3, 2, 'brick brick3', 'ew', KS, win='small', door='l', pipe='r', lit=.4, fr='stone4')
add(K, 'back', 4, 3, 2, 'corr teal2', 'ew', 'corr ink4', win='small', door='r', lit=.4, fr='stone4', panes=[26])
add(K, 'back', 4, 3, 2, 'brick rust3', 'flat', 'tar ink3', win='small', door='m', lit=.4, fr='stone4', top=['ac', 'vent', 'sky'])
add(K, 'side', 3, 4, 2, 'brick brick3', 'ns', KS, win='small', door='m', panes=[20, 44], fr='stone4')
add(K, 'side', 3, 4, 2, 'clap ink4', 'ns', KR, win='small', door='l', panes=[14], fr='stone4')
add(K, 'side', 3, 3, 2, 'corr rust3', 'ns', 'corr ink4', win='small', door='r', fr='stone4')

# ---------------------------------------------------------------- Frosthill
# Timber on a plastered ground floor, a metre of snow on everything
F = 'frost'
add(F, 'lone', 4, 3, 2, 'clap wood3', 'ns', 'snow', base='plaster sand6', fr='sand6', win='sash', shut='red3', door='l', dcol='red3', box='red4', balc=False, chim=[-6], eaves=4, pitch=22)
add(F, 'lone', 5, 3, 2, 'logs wood2', 'ew', 'snow', base='block stone3', fr='sand5', win='sash', shut='teal3', door='m', dcol='teal3', dorm=[20, 60], chim=[36], eaves=3)
add(F, 'lone', 4, 3, 2, 'clap red3', 'ns', 'snow', base='block stone3', fr='sand6', win='sash', door='r', dcol='sand5', chim=[4], eaves=4, pitch=24)
add(F, 'lone', 4, 3, 1, 'logs wood3', 'ew', 'snow', fr='sand5', win='sash', door='l', dcol='navy3', chim=[-6], eaves=3, g=24, pitch=20, panes=[24])
add(F, 'lone', 5, 3, 2, 'clap teal3', 'ew', 'snow', base='plaster ice5', fr='sand6', win='sash', shut='sand5', door='r', dcol='red3', dorm=[40], chim=[4], eaves=3)
add(F, 'lone', 4, 3, 3, 'clap wood2', 'ns', 'snow', base='plaster ice5', fr='sand6', win='sash', balc=True, bcol='wood4', door='m', dcol='leaf3', eaves=4, pitch=24, chim=[-6], lit=.7)
add(F, 'lone', 4, 3, 2, 'plaster ice5', 'hip', 'snow', base='block stone3', fr='wood3', win='sash', shut='navy3', door='l', dcol='navy3', chim=[30])
add(F, 'lone', 5, 3, 2, 'clap gold2', 'ew', 'snow', base='block stone3', fr='sand6', win='sash', shut='leaf3', door='m', dcol='leaf3', dorm=[40], chim=[6, -6], eaves=3)
add(F, 'front', 4, 3, 2, 'clap red3', 'ew', 'snow', ['shop'], ground='shop', sign='SAUNA', goods='tins', sfr='wood2', awn=('sand6', 'red4'), fr='sand6', win='sash', chim=[-4])
add(F, 'front', 4, 3, 2, 'plaster ice5', 'ns', 'snow', ['shop'], ground='shop', sign='FONDUE', goods='bread', sfr='red2', fr='wood3', win='sash', shut='red3', pitch=22, box='red4')
add(F, 'front', 3, 3, 2, 'clap navy4', 'ns', 'snow', ['shop'], ground='shop', sign='WOOL', goods='toys', sfr='wood2', fr='sand6', win='sash', pitch=20)
add(F, 'front', 5, 3, 3, 'clap wood3', 'ew', 'snow', ['shop'], ground='shop', sign='PENSION', goods='none', sfr='leaf2', base='plaster ice5', fr='sand6', win='sash', dorm=[20, 60], balc=True, bcol='wood4', chim=[36])
add(F, 'front', 3, 3, 2, 'clap leaf3', 'ew', 'snow', door='r', dcol='red3', fr='sand6', win='sash', chim=[3])

# --------------------------------------------------------------- Foundry Row
# Terraces built by the works for the people of the works: all alike once, and altered by whoever has lived there since
N = 'foundry'
FS, FT = 'slate ink4', 'tile rust2'
T2 = dict(g=20, fh=16, win='sash', fr='sand4')
add(N, 'front', 3, 3, 2, 'brick brick2', 'ew', FS, ['home'], door='l', dcol='red3', chim=[-2], **T2)
add(N, 'front', 3, 3, 2, 'brick brick2', 'ew', FS, ['home'], door='l', dcol='navy4', chim=[-2], panes=[14], lit=.5, **T2)
add(N, 'front', 3, 3, 2, 'brick brick2', 'ew', FS, ['home'], door='l', dcol='leaf4', chim=[-2], dorm=[24], **T2)
add(N, 'front', 3, 3, 2, 'plaster stone5', 'ew', FS, ['home'], door='l', dcol='gold3', chim=[-2], lit=.5, **T2)
add(N, 'front', 3, 3, 2, 'brick brick3', 'ew', FT, ['home'], door='l', dcol='teal4', chim=[-2], box='red4', **T2)
add(N, 'front', 3, 3, 2, 'brick brick2', 'ew', FS, ['home'], door='l', dcol='wood3', chim=[-2], shut='rust3', lit=.3, **T2)
add(N, 'front', 4, 3, 2, 'brick rust3', 'ew', FS, ['shop', 'corner'], ground='shop', sign='THE FORGE', goods='wine', sfr='red2', win='sash', fr='sand4', chim=[-4], hang='red3')
add(N, 'front', 4, 3, 2, 'brick brick3', 'flat', 'tar ink3', ['shop', 'corner'], ground='shop', sign='CHIPS', goods='fruit', sfr='navy2', awn=('rust4', 'sand6'), win='sash', fr='sand4', top=['vent', 'vent', 'dish'])
add(N, 'front', 4, 3, 3, 'brick brick2', 'flat', 'tar ink3', ['shop'], ground='shop', sign='PAWN', goods='tools', sfr='wood2', win='sash', fr='sand4', corn='stone4', top=['hut', 'aerial'], lit=.5)
add(N, 'front', 5, 3, 2, 'brick rust3', 'saw', 'seam rust2', ['work'], ground='garage', dcol='rust3', win='wide', fr='stone4', sign='BOLTS', g=24, open=True, ramp='gold')
add(N, 'front', 4, 3, 2, 'brick brick3', 'tri', 'seam ink4', ['work'], ground='garage', dcol='teal3', win='arch', fr='stone4', g=24, pitch=16, open=True)
add(N, 'front', 5, 3, 2, 'corr rust3', 'ew', 'seam ink4', ['work'], ground='garage', dcol='ink4', win='loft', fr='stone4', sign='CHAIN', g=24, panes=[20, 56])
add(N, 'back', 3, 3, 2, 'brick brick2', 'ew', FS, door='r', dcol='wood2', win='small', chim=[2], pipe='l', lit=.5, fr='sand3')
add(N, 'back', 3, 3, 2, 'brick brick2', 'ew', FS, door='r', dcol='navy2', win='small', chim=[2], pipe='l', panes=[24], lit=.6, fr='sand3')
add(N, 'back', 3, 3, 2, 'brick brick3', 'ew', FT, door='r', dcol='red2', win='small', chim=[2], pipe='l', lit=.4, fr='sand3')
add(N, 'side', 3, 4, 2, 'brick brick2', 'ns', FS, door='m', win='small', chim=[4], chy=20, panes=[34], fr='sand3')
add(N, 'side', 3, 4, 2, 'brick brick3', 'ns', FT, door='l', win='small', chim=[-4], chy=30, panes=[12], fr='sand3')
# A few more, for the corners of the map where the same house would turn up twice in one street
add(O, 'front', 2, 3, 3, 'brick brick4', 'step', RT, door='m', dcol='navy3', win='tall', n=1, pitch=15, band='sand4')
add(O, 'front', 2, 3, 3, 'plaster teal5', 'ns', RI, door='m', dcol='gold2', win='sash', n=1, pitch=15, box='pink4')
add(O, 'front', 2, 3, 2, 'plaster gold4', 'ew', RP, door='m', dcol='red3', win='tall', n=1, chim=[2])
add(O, 'front', 3, 3, 3, 'plaster navy5', 'step', RP, ['shop'], ground='shop', sign='TOBACCO', goods='tins', sfr='brick1', awn=('leaf4', 'sand6'), win='sash', lit=.6)
add(O, 'front', 4, 3, 3, 'plaster leaf5', 'ew', RT, base='block stone3', door='r', dcol='wood3', win='sash', shut='leaf3', dorm=[18, 46], chim=[3], lit=.5)
add(K, 'front', 5, 3, 3, 'clap red3', 'ns', KS, ['ware'], fr='sand5', win='small', dcol='ink4', pitch=24, sign='SAILS', **dict(W, lift=False))
add(K, 'front', 3, 3, 3, 'clap gold3', 'ew', KR, ['home'], fr='sand6', win='sash', door='l', dcol='navy3', chim=[3], lit=.5)
add(F, 'front', 4, 3, 2, 'logs wood3', 'ew', 'snow', door='m', dcol='teal3', base='block stone3', fr='sand6', win='sash', dorm=[32], chim=[4], lit=.6)
add(F, 'front', 4, 3, 2, 'clap teal3', 'ns', 'snow', door='l', dcol='sand5', base='plaster ice5', fr='sand6', win='sash', pitch=22, chim=[-5], box='red4')
add(N, 'front', 4, 3, 2, 'corr teal2', 'saw', 'corr ink4', ['work'], fr='stone4', win='wide', ground='garage', dcol='rust3', g=24, sign='TOOLS')
