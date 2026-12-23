// What every kind of stage needs and may have. The validator reads this, docs/JOBS.md explains it.
// place = something places.js can find; places = a list of them; `at least one of` groups sit in `any`.
export const STAGES = {
    goto: { need: { at: 'place' }, may: ['r', 'stop', 'dark'] },
    pickup: { need: { at: 'place' }, any: [['who', 'what']], may: ['r', 'wait', 'keep'] },
    drop: { need: { at: 'place' }, any: [['who', 'what']], may: ['r', 'wait'] },
    escape: { need: { heat: 'number' }, may: [] },
    survive: { need: { time: 'number', heat: 'number' }, may: ['at', 'by'] },
    collect: { need: { what: 'string' }, any: [['items', 'n']], may: ['within', 'ordered', 'fast', 'throw', 'r', 'refill'] },
    relight: { need: { spark: 'number' }, any: [['lamps', 'n']], may: ['within', 'ordered', 'r'] },
    race: { need: { route: 'places' }, may: ['laps', 'rivals', 'refill', 'place', 'count', 'r'] },
    ram: { need: { target: 'target' }, may: ['drops', 'what', 'lose'] },
    tail: { need: { target: 'target', near: 'number', far: 'number' }, may: [] },
    sneak: { need: { at: 'place', guards: 'list' }, may: ['r', 'alarm'] },
    smash: { need: { targets: 'places', what: 'string' }, may: ['r', 'min', 'ordered'] },
    deliver: { need: { at: 'place', what: 'string', fragile: 'number' }, may: ['r', 'stop', 'smoothly', 'max'] },
    outrun: { need: { route: 'places', speed: 'number', what: 'string' }, may: ['lead'] },
    escort: { need: { target: 'target' }, may: ['foes', 'every', 'far'] },
    minspeed: { need: { min: 'number' }, any: [['route', 'time']], may: ['grace'] },
    tow: { need: { what: 'string', from: 'place', to: 'place' }, may: ['r'] },
    stunt: { need: {}, any: [['ramps', 'n']], may: ['air'] },
    hose: { need: { fires: 'places' }, may: ['r', 'soak'] },
    pulsehit: { need: { targets: 'list' }, may: ['n'] },
    drift: { need: { amount: 'number' }, may: [] },
    herd: { need: { n: 'number', what: 'string', to: 'place' }, may: ['from', 'r'] },
    boss: { need: { who: 'string', kind: 'string', hp: 'number', phases: 'list' }, may: ['route', 'paint1', 'name', 'at'] },
};

// Steps that happen at once and move on by themselves
export const INSTANT = {
    say: { need: { lines: 'lines' }, may: ['hold'] },
    scene: { need: { id: 'string' }, may: ['params'] },
    power: { need: {}, may: ['at', 'block', 'r'] },
    gate: { need: { open: 'boolean' }, may: ['id', 'at'] },
    swap: { need: { car: 'string' }, may: ['at', 'as', 'paint1', 'paint2'] },
    heat: { need: { heat: 'number' }, may: [] },
    weather: { need: { weather: 'string' }, may: [] },
    spawn: { need: { cars: 'list' }, may: [] },
    clear: { need: {}, may: ['as'] },
    wait: { need: { time: 'number' }, may: [] },
    give: { need: {}, any: [['ability', 'what', 'who']], may: ['take'] },
    camera: { need: {}, may: ['at', 'zoom', 'time', 'hold'] },
};

// Fields any stage may carry on top of its own
export const COMMON = ['do', 'text', 'say', 'hint', 'time', 'heat', 'spawn', 'failIf', 'bark', 'checkpoint', 'fail', 'weather', 'music', 'watch', 'cops'];
export const HINTS = ['drive', 'boost', 'lights', 'pulse', 'map'];
export const FAIL_IF = ['seen', 'hit', 'lightsOn'];
export const BARK_WHEN = ['start', 'half', 'low', 'near', 'hit', 'seen', 'late', 'lost', 'count'];
export const WAVES = ['dark', 'snow', 'water', 'fire'];
export const WEATHER = ['clear', 'drizzle', 'fog', 'snow', 'embers', 'rain', 'dust', 'fireflies', 'storm', 'aurora', 'dawn', 'blizzard'];
export const JOB_FIELDS = ['id', 'block', 'title', 'who', 'ring', 'intro', 'scene', 'car', 'gates', 'weather', 'stages', 'outro', 'outroScene', 'reward', 'lead', 'call', 'auto', 'start', 'patrols', 'main', 'notes'];
