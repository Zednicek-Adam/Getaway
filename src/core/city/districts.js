// The nine districts, drawn by hand. One letter is one cell (a street with its pavements, or that much of a block).
//   +  street        /  alley, too narrow for a police car        =  bridge        ~  water
//   A..Z  the ground of a place in the story, always a rectangle with a street along its south side
//   a..z  a piece of town: what stands there is decided in zones.js
// Four avenues frame every district, so a street may run off any edge. test/city.test.js checks the drawings.
export const DISTRICTS = {
    // A church, a market square, terraces, a canal and a park
    old: {
        places: { A: 'home', B: 'garage', C: 'bakery', D: 'bank_old' },
        zones: { h: 'terrace', k: 'church', q: 'market', s: 'shops', f: 'flats', p: 'park' },
        map: `
hhhh+AAA+kkkk+hhhhh
hhhh+AAA+kkkk+hhhhh
hhhh+AAA+kkkk+hhhhh
+++++++++++++++++++
ss/ss+qqqqqq+sss+CC
ss/ss+qqqqqq+sss+CC
++++++qqqqqq+sss+CC
hhhhh+qqqqqq+++++++
hhhhh++++++++fff+ff
hhhhh+hh/hhh+fff+ff
hhhhh+hh/hhh+fff+ff
+++++++++++++++++++
~~~=~~~~~~=~~~~~=~~
+++++++++++++++++++
pppp+hhh+hh/hh+ssss
pppp+hhh+hh/hh+ssss
pppp+BBB+++++++DDDs
pppp+BBB+hhhhh+DDDs
pppp+BBB+hhhhh+DDDs`,
    },
    // Two basins with a pier and a lighthouse, a container yard with its crane, warehouses behind
    docks: {
        places: { D: 'bank_docks', P: 'pier', S: 'spray_docks' },
        zones: { w: 'warehouses', c: 'containers', f: 'fish', b: 'bars', y: 'boatyard', h: 'offices', l: 'lighthouse' },
        map: `
wwwww+ccccc+www+DDD
wwwww+ccccc+www+DDD
wwwww+ccccc+www+DDD
+++++++++++++++++++
~~~~~~~~+cc/c+fffff
~~~~~~~~+cc/c+fffff
~~~~~~~~+cc/c++++++
+++++++++cc/c+wwwww
PPP~~~~~+cc/c+wwwww
PPP~~~~~+++++++++++
PPP~~~~~+w/ww+fffff
+++++++++w/ww+fffff
~~~~~~~~+w/ww+ffSSS
~~~ll~~~+w/ww+ffSSS
~~~ll~~~+w/ww+ffSSS
+++++++++++++++++++
yyyyyy+bb/bb+hhhhhh
yyyyyy+bb/bb+hhhhhh`,
    },
    // A frozen lake with the village round it, the forest and the observatory up the hill
    frost: {
        places: { B: 'bank_frost', L: 'lodge' },
        zones: { t: 'forest', o: 'observatory', v: 'chalets', i: 'lake', k: 'church', s: 'shops' },
        map: `
tt+tttttttttt+ooooo
tt+tttttttttt+ooooo
tt+tttttttttt+ooooo
++++ttttt+++++ooooo
vvv+ttttt+vvv++++++
vvv++++++++vv+vvvvv
vvv+iiiiii+vv+vvvvv
vvv+iiiiii+vv+vvvvv
++++iiiiii+++++++++
ttt+iiiiii+BBB+tttt
ttt+iiiiii+BBB+tttt
ttt++++++++BBB+tttt
ttt+kkkvvv+++++tttt
ttt+kkkvvv+v/v+tttt
++++kkkvvv+v/v+++++
LLL+kkkvvv+v/v+vvvv
LLL++++++++v/v+vvvv
LLLssss+vvvv/v+vvvv
LLLssss+vvvv/v+vvvv`,
    },
    // The works, its sidings, and the flats of the people who used to work there
    foundry: {
        places: { P: 'power_foundry', H: 'hideout', S: 'spray_foundry', B: 'bank_foundry' },
        zones: { f: 'flats', m: 'works', y: 'yard', r: 'sidings', w: 'workshops', k: 'canteens' },
        map: `
ffff+mmmmmmmm+PPPyy
ffff+mmmmmmmm+PPPyy
ffff+mmmmmmmm+PPPyy
+++++mmmmmmmm+PPPyy
ffff+mmmmmmmm++++++
ffff+mmmmmmmm+yyyyy
ffff+mmmmmmmm+yyyyy
+++++++++++++++++++
HHH+rrrrrrrrrr+yyyy
HHH+rrrrrrrrrr+yyyy
HHH++++++++++++++++
++++ww/ww+kk/kk+SSS
fff+ww/ww+kk/kk+SSS
fff+ww/ww+kk/kk+SSS
fff++++++++++++++++
++++mmmm+yyy+mmmmmm
fff+mmmm+BBB+mmmmmm
fff+mmmm+BBB+mmmmmm
fff+mmmm+BBB+mmmmmm`,
    },
    // One long boulevard with palms down the middle; the casino and its lake look onto it
    neon: {
        places: { C: 'casino', P: 'power_neon', B: 'bank_neon' },
        zones: { h: 'hotels', n: 'clubs', i: 'median', t: 'theatre', g: 'flamingos', k: 'carpark' },
        map: `
hhhh+nnn+i+ttttt+nn
hhhh+nnn+i+ttttt+nn
hhhh+nnn+i+ttttt+nn
+++++++++++++++++++
nnn+CCCC+i+ggggg+nn
nnn+CCCC+i+ggggg+nn
++++CCCC+i+ggggg+nn
nnn+CCCC+i+ggggg+nn
nnn++++++++++++++++
nnn+~~~~+i+PPP+nn/n
nnn+~~~~+i+PPP+nn/n
++++~~~~+i+PPP+nn/n
nnn+~~~~+i+PPP+nn/n
nnn++++++++++++++++
nnn+n/nn+i+kkkk+nnn
nnn+n/nn+i+kkkk+nnn
++++n/nn+i+kkkk+BBB
nnn+n/nn+i+kkkk+BBB
nnn+n/nn+i+kkkk+BBB`,
    },
    // A tidy grid round one enormous tower
    downtown: {
        places: { S: 'station', T: 'tower', B: 'bank_downtown' },
        zones: { o: 'offices', q: 'plaza', p: 'park', m: 'museum' },
        map: `
ooooo+qSSSSqq+ooooo
ooooo+qSSSSqq+ooooo
ooooo+qSSSSqq+ooooo
+++++++++++++++++++
ooooo+qTTTTTq+ooooo
ooooo+qTTTTTq+ooooo
ooooo+qTTTTTq+ooooo
++++++qTTTTTq++++++
oo/oo+qTTTTTq+oo/oo
oo/oo+qTTTTTq+oo/oo
oo/oo+qTTTTTq+oo/oo
oo/oo+qTTTTTq+oo/oo
+++++++++++++++++++
qqqqq+ppp/ppp+mmmmm
BBBBq+ppp/ppp+mmmmm
BBBBq+ppp/ppp+mmmmm
BBBBq+ppp/ppp+mmmmm
BBBBq+ppp/ppp+mmmmm`,
    },
    // Pastel hotels, a canal, a boardwalk, and then the sea
    beach: {
        places: { V: 'villa', P: 'power_beach', S: 'spray_beach', B: 'bank_beach' },
        zones: { d: 'deco', g: 'grand', a: 'aquarium', s: 'sands' },
        map: `
ddd+ggg+ddd+sss~~~~
ddd+ggg+ddd+sss~~~~
ddd+ggg+ddd+sss~~~~
++++++++++++sss~~~~
~~~=~~~=~~~=~~~~~~~
ddd+VVV+ddd+sss~~~~
ddd+VVV+ddd+sss~~~~
ddd+VVV+ddd+sss~~~~
+++++++++++++++++++
d/d+d/d+PPP+sss~~~~
d/d+d/d+PPP+sss~~~~
++++d/d+PPP+sss~~~~
SSS+d/d+PPP+sss~~~~
SSS+++++++++sss~~~~
SSS+aaa+ddd+sss~~~~
++++aaa+BBB+sss~~~~
ddd+aaa+BBB+sss~~~~
ddd+aaa+BBB+sss~~~~`,
    },
    // One main street, an oil field, an airstrip, a prison, and a great deal of nothing
    desert: {
        places: { M: 'motel', X: 'prison', B: 'bank_desert' },
        zones: { o: 'oilfield', m: 'mainstreet', r: 'desert', a: 'airfield', d: 'drivein' },
        map: `
ooooooo+mm/mmm+MMMr
ooooooo+mm/mmm+MMMr
ooooooo+mm/mmm+MMMr
ooooooo++++++++++++
ooooooo+mmmmmm+rrrr
++++++++mmmmmm+rrrr
rrrr+rrr+++++++rrrr
rrrr+rrr+rrrrrrrrrr
rrrr+++++rrrXXXXXXr
rrrr+rrr+rrrXXXXXXr
+++++rrr+rrrXXXXXXr
rrrrrrrr+rrrXXXXXXr
rrrrrrrr+rrrXXXXXXr
aaaaa++++++++++++++
aaaaa+dddddd+rrrrrr
aaaaa+dddddd+rrrrrr
aaaaa+dddddd+BBBrrr
aaaaa+dddddd+BBBrrr
aaaaa+dddddd+BBBrrr`,
    },
    // The same on the left as on the right: the mansion at the top, the lake at the bottom
    garden: {
        places: { G: 'mansion', B: 'bank_garden', S: 'spray_garden' },
        zones: { v: 'villas', g: 'formal', z: 'maze', h: 'cottages', p: 'lakeside' },
        map: `
vvv+ggggggggggg+vvv
vvv+gggGGGGGggg+vvv
vvv+gggGGGGGggg+vvv
++++gggGGGGGggg++++
v/v+gggGGGGGggg+v/v
v/v+gggGGGGGggg+v/v
v/v+++++++++++++v/v
v/v+zzzz+~+zzzz+v/v
++++zzzz+~+zzzz++++
hhh+zzzz+~+zzzz+hhh
hhh+zzzz+~+zzzz+hhh
hhh++++++=++++++hhh
BBB+ppp~~~~~ppp+SSS
BBB+pp~~~~~~~pp+SSS
BBB+pp~~~~~~~pp+SSS
++++ppp~~~~~ppp++++
vvv+++++++++++++vvv
vvv+ppppp+ppppp+vvv
vvv+ppppp+ppppp+vvv`,
    },
};
