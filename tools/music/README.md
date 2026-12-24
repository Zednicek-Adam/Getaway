# Music

The soundtrack is written in Python and rendered to files. One song per file in
`songs/`, instruments and mixing in `synth.py`.

```sh
pip install numpy scipy
python tools/music/render.py            # everything, needs ffmpeg on the path
python tools/music/render.py neon       # one song
python tools/music/render.py --check    # measures loudness and seams, writes nothing
```

It writes `public/audio/music/<name>.ogg`, an `.m4a` copy for browsers without
Ogg Vorbis (Safari), and `index.json` with the length, tempo and key of each.

Every region has one piece in three layers that run from one clock:

| Layer | When you hear it |
| --- | --- |
| `bed` | always |
| `lit` | in the city always, a little lower with the police about. Indoors when a guard gets suspicious |
| `chase` | with the police behind you |

`heist` plays inside banks and `prison` in Stonegate. They have the same three
layers, and there `chase` means the alarm is on.

`title`, `garage`, `boss`, `finale` and `dawn` are single tracks. The short
fanfares are in `songs/stings.py`. `src/audio/music.js` does the mixing.

Engine, sirens, effects and ambience are not files. The browser makes them from
the recipes in `src/audio/`.

## The two older tracks

`original/` keeps the theme and the gameplay loop of the first Getaway: the
[Strudel](https://strudel.cc) sources and the exported audio. The game does not
play them. Paste a `.strudel` file into the editor at strudel.cc to hear or
change it.
