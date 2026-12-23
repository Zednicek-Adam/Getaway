// Stand-in until the real one is written: same shape, no sound.
export function createAudio() {
    const none = () => {};
    return { listener: { x: 0, y: 0 }, unlock: none, setVolumes: none, play: none, talk: none, siren: none, ambient: none, duck: none, pause: none, update: none, engine: { set: none }, music: { region: none, mix: none, track: none, sting: none } };
}
