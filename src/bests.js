// Run summary and personal bests (issue #17, idea 1).
//
// The world counts a run as it goes (newRunStats). When the run ends,
// summarizeRun turns those counters into the whole numbers the game-over
// panel shows, recordBests folds them into the save's `bests`, and
// recordTopRun files the whole run in the save's `topRuns` list, under a
// name the player can change on that panel (renameTopRun).

// The order here is the order of the rows on the game-over panel. `kind`
// picks the formatting: dollars, a m:ss time, or a plain count.
export const BEST_STATS = [
    { key: 'banked', kind: 'money' },
    { key: 'biggestDeposit', kind: 'money' },
    { key: 'longestChase', kind: 'time' },
    { key: 'timeAtFiveStars', kind: 'time' },
    { key: 'policeDestroyed', kind: 'count' },
    { key: 'diamondsStolen', kind: 'count' },
    { key: 'timeSurvived', kind: 'time' },
];

// Counters for one run. Times are in ms; summarizeRun rounds them down to
// whole seconds.
export function newRunStats() {
    return {
        banked: 0,          // every deposit this run, added up
        biggestDeposit: 0,  // the largest single deposit
        chaseMs: 0,         // the chase running now (0 when not wanted)
        longestChaseMs: 0,  // longest unbroken stretch at 1 star or more
        fiveStarMs: 0,      // all the time spent at 5 stars
        policeDestroyed: 0, // police and SWAT units blown up
        diamondsStolen: 0,  // diamond cars rammed
        survivedMs: 0,      // time played, pauses and the garage excluded
        // These feed the end-of-run ticket and the unlocks, not the records
        bestCombo: 0,
        nearMisses: 0,
        outplayed: 0,
        smashed: 0,
        railroaded: 0,
        trainHits: 0,
        trainsBeaten: 0,
        railRides: 0,
        jumps: 0,
        gold: 0,
        jobs: 0,
        busts: 0,
    };
}

// The run's counters as the whole numbers bests are kept in: dollars, counts
// and seconds. Comparing whole seconds means a record only falls when the
// clock on the panel shows a bigger number.
export function summarizeRun(run) {
    const seconds = (ms) => Math.floor(ms / 1000);
    return {
        banked: run.banked,
        biggestDeposit: run.biggestDeposit,
        longestChase: seconds(run.longestChaseMs),
        timeAtFiveStars: seconds(run.fiveStarMs),
        policeDestroyed: run.policeDestroyed,
        diamondsStolen: run.diamondsStolen,
        timeSurvived: seconds(run.survivedMs),
    };
}

export function defaultBests() {
    return Object.fromEntries(BEST_STATS.map(({ key }) => [key, 0]));
}

// Coerce a raw (possibly untrusted, or missing in an older save) value into
// clean bests: every known key a non-negative whole number, missing → 0,
// unknown keys dropped.
export function sanitizeBests(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const clean = defaultBests();
    for (const { key } of BEST_STATS) {
        const value = Math.floor(Number(source[key]));
        clean[key] = Number.isFinite(value) && value > 0 ? value : 0;
    }
    return clean;
}

// Fold one run's summary into the bests. Returns the updated bests (a new
// object) and the keys whose record this run beat. A record has to be beaten,
// not equalled, and a zero never counts.
export function recordBests(bests, summary) {
    const updated = sanitizeBests(bests);
    const newBests = [];
    for (const { key } of BEST_STATS) {
        if (summary[key] > updated[key]) {
            updated[key] = summary[key];
            newBests.push(key);
        }
    }
    return { bests: updated, newBests };
}

// How many whole runs the BEST RUNS page keeps, ranked by money banked
export const TOP_RUNS = 5;

// A run's name: what the player typed on the game-over panel, or the
// default (RUN 7 for the seventh run played). 12 characters fills the
// BEST RUNS name column.
export const RUN_NAME_MAX = 12;

// Characters Press Start 2P draws and a name may use: the same rules as the
// UI text in i18n.js, so letters are upper case and Ñ, ¡ and ¿ are allowed
const NAME_UNSUPPORTED = /[^A-Z0-9Ñ .,!?¡¿'&#_-]/g;

// What the name field keeps while the player types: upper case, supported
// characters only, cut to the maximum. Spaces stay as typed.
export function filterRunNameInput(raw) {
    return String(raw).toUpperCase().replace(NAME_UNSUPPORTED, '').slice(0, RUN_NAME_MAX);
}

// A name as it's kept: filtered, runs of spaces collapsed, trimmed. '' when
// nothing usable is left (or the value isn't a string).
export function sanitizeRunName(raw) {
    if (typeof raw !== 'string') return '';
    return filterRunNameInput(raw.replace(/\s+/g, ' ').trim()).trim();
}

// A clean top-run entry: the summary's numbers plus its name
function sanitizeRun(raw) {
    const run = sanitizeBests(raw);
    run.name = sanitizeRunName(raw && raw.name);
    return run;
}

// Coerce a raw `topRuns` value into a clean list: each entry a clean run
// summary (same shape as bests, plus `name`), runs that banked nothing
// dropped, best first, at most TOP_RUNS. Missing or malformed → empty.
export function sanitizeTopRuns(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
        .map(sanitizeRun)
        .filter((run) => run.banked > 0)
        .sort((a, b) => b.banked - a.banked) // stable: on a tie the older run stays ahead
        .slice(0, TOP_RUNS);
}

// File one run's summary in the top runs. Returns the updated list (a new
// array) and the run's place in it, 1-based, or null when it didn't make the
// list. A run that banked nothing never does, and a tie goes to the run that
// set it first.
export function recordTopRun(topRuns, summary) {
    const list = sanitizeTopRuns(topRuns);
    if (!(summary.banked > 0)) return { topRuns: list, rank: null };
    let index = list.findIndex((run) => run.banked < summary.banked);
    if (index === -1) index = list.length;
    if (index >= TOP_RUNS) return { topRuns: list, rank: null };
    list.splice(index, 0, sanitizeRun(summary));
    return { topRuns: list.slice(0, TOP_RUNS), rank: index + 1 };
}

// Give the run at `rank` (1-based, as recordTopRun returned it) a new name.
// Returns the updated list (a new array). A name with nothing usable in it
// keeps the old one, and so does a rank that isn't on the list.
export function renameTopRun(topRuns, rank, name) {
    const list = sanitizeTopRuns(topRuns);
    const clean = sanitizeRunName(name);
    const run = list[rank - 1];
    if (!run || !clean) return list;
    list[rank - 1] = { ...run, name: clean };
    return list;
}

// Seconds as m:ss: 65 → "1:05". Minutes keep counting past an hour.
export function formatDuration(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
