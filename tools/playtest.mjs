// Real browser regressions. Run "npx playwright install chromium" once.
// This only serves on loopback and uses a new, empty browser context per test.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { createServer, preview } from 'vite';

const portable = process.argv.includes('--portable');
const production = portable || process.argv.includes('--production');
const engine = process.env.PLAY_BROWSER ?? 'chromium';
const location = { host: '127.0.0.1', port: 0 };
const browsers = { chromium, firefox, webkit };
assert.ok(Object.hasOwn(browsers, engine), 'Set PLAY_BROWSER to chromium, firefox or webkit');
const server = production
    ? await preview({
        preview: location, logLevel: 'error',
        ...(portable && { base: '/arcade/cabinet/', build: { outDir: 'dist-portable' } }),
    })
    : await createServer({ server: { ...location, hmr: false }, logLevel: 'error' });
let browser;

try {
    if (!production) await server.listen();
    browser = await browsers[engine].launch({
        headless: true,
        args: engine === 'chromium' ? ['--enable-unsafe-swiftshader'] : [],
    });
    if (production) {
        await check('production assets, sound mode, driving and persistent secrets', release);
    } else {
        await check('first job, bank, cash out and name through resize', story);
        await check('B-side return route, paint unlock and repaint after reload', recordRun);
        await check('crew steering, independent GPS, garage, guide and pause', crew);
        await check('Rivals, deadline and rematch isolation', rivals);
        await check('daily course, pickups and timetable survive a restart', daily);
        await check('twin touch input, rotation and player two nitro', touch, true);
    }
} finally {
    await browser?.close();
    server.httpServer.closeAllConnections();
    await server.close();
}

async function check(name, run, mobile = false) {
    const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1024, height: 768 },
        hasTouch: mobile, locale: mobile ? 'es-ES' : 'en-US',
    });
    const faults = [];
    page.on('pageerror', e => faults.push(e.stack));
    page.on('response', r => { if (r.status() >= 400) faults.push(r.status() + ' ' + r.url()); });
    const key = async code => {
        await page.keyboard.press(code);
        await page.waitForTimeout(115);
    };
    const scene = name => page.waitForFunction(n => window.game?.scene.isActive(n), name, { timeout: 15000 });
    try {
        // Exercise Phaser's Canvas fallback on machines without WebGL.
        if (process.env.PLAY_CANVAS === '1') await page.addInitScript(() => {
            const getContext = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, ...args) {
                return type.includes('webgl') ? null : getContext.call(this, type, ...args);
            };
        });
        // Keep the keyboard routes reproducible without adding test hooks to
        // the game. Map variation is exercised in the generation tests.
        if (!production) await page.addInitScript(() => {
            let state = 72;
            Math.random = () => {
                state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
                return state / 4294967296;
            };
        });
        await page.goto(server.resolvedUrls.local[0]);
        await page.locator('canvas').waitFor();
        if (!production) {
            await scene('MenuScene');
            await page.evaluate(() => { window.drive = game.scene.getScene('GameScene'); });
        }
        await run({ page, key, scene, faults });
        assert.deepEqual(faults, []);
        console.log('PASS', name);
    } catch (error) {
        console.error('FAIL', name, faults);
        throw error;
    } finally {
        await page.close();
    }
}

async function release({ page, key }) {
    assert.equal(await page.evaluate(() => typeof window.game), 'undefined');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    assert.ok(await page.evaluate(() => document.fonts.check('16px "Press Start 2P"')
        && document.fonts.check('bold 24px "Chakra Petch"')));
    // The title can only save a radio secret after Phaser has loaded the assets.
    const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('getaway-save')));
    for (let n = 0; n < 60 && !(await save())?.progress.secrets.includes('ghost'); n++) await key('0');
    assert.ok((await save()).progress.secrets.includes('ghost'));
    await key('m');
    assert.ok(await page.evaluate(() => localStorage.getItem('getaway-audio')));
    await key('Enter');
    await key('Enter');
    for (let n = 0; n < 24 && !(await save()).progress.secrets.includes('cat'); n++) await key('h');
    assert.ok((await save()).progress.secrets.includes('cat'));
    await key('d');
    await key('Escape');
    await page.reload();
    assert.deepEqual((await save()).progress.secrets.sort(), ['cat', 'ghost']);
}

// Read the next two GPS arrows. Use the keyboard for the entire job,
// including the U-turn after getting the tape. Never mutate the car or job.
function steer(record = false) {
    const car = drive.drivers[0].car;
    const [first, second] = drive.navigation.routes[0].path;
    const keys = ['w', 's', 'a', 'd'];
    const direction = (x, y, p) => p.x === x ? (p.y > y ? 1 : 0) : (p.x > x ? 3 : 2);
    if (drive.gameOver || (record && drive.sideB.round)) return 'done';
    if (car.waitingForInput) return 's';
    if (!first || car.turnQueue.length) return null;
    if (!car.isMoving) return keys[direction(car.gridX, car.gridY, first)];
    if (first.x !== car.targetX || first.y !== car.targetY) return keys[car.direction ^ 1];
    if (!second) return null;
    const next = direction(first.x, first.y, second);
    return next === car.direction ? null : keys[next];
}

async function driveRoute({ page, key, scene, faults }, record = false) {
    await key('Enter');
    await scene('RouteScene');
    await key('Enter');
    await scene('GameScene');
    if (record) await key('t');
    const until = Date.now() + 60000;
    while (Date.now() < until) {
        assert.deepEqual(faults, []);
        // Poll the route in the renderer so a long straight does not require
        // a round trip through the browser protocol on every frame.
        const decision = await page.waitForFunction(steer, record, { polling: 34, timeout: 12000 });
        const input = await decision.jsonValue();
        await decision.dispose();
        if (input === 'done') return;
        await page.keyboard.press(input);
        await page.waitForTimeout(34);
    }
    assert.fail('Navigation failed to reach the destination in 60 seconds');
}

async function recordRun(ctx) {
    const { page, key, scene } = ctx;
    await driveRoute(ctx, true);
    assert.ok(await page.evaluate(() => drive.run.score >= 1200 && drive.sideB.round === 1));
    assert.equal(await page.evaluate(() => drive.drivers[0].detour), null);
    await page.reload();
    await scene('MenuScene');
    await key('Enter');
    await scene('RouteScene');
    const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('getaway-save')).progress);
    assert.equal((await progress()).records, 1);
    assert.equal((await progress()).paint, 1);
    await key('x');
    assert.equal((await progress()).paint, 0);
    await key('x');
    assert.equal((await progress()).paint, 1);
    await key('Escape');
    await key('ArrowUp');
    await key('ArrowUp');
    await key('Enter');
    await scene('BestRunsScene');
    await key('ArrowRight');
    await key('Enter');
    const station = () => page.evaluate(() => {
        const log = game.scene.getScene('BestRunsScene');
        return { channel: log.channel, playing: !!log.preview, context: game.sound.context?.state };
    });
    const first = await station();
    assert.equal(first.channel, 0);
    if (first.context === 'running') assert.equal(first.playing, true);
    await key('ArrowDown');
    await key('Enter');
    assert.equal((await station()).playing, false, 'uncollected records stay locked');
    await key('Escape');
    await scene('MenuScene');
}

async function story(ctx) {
    const { page, key, scene } = ctx;
    await driveRoute(ctx);
    await scene('DebriefScene');
    assert.equal(await page.evaluate(() => drive.job.complete), true);
    const score = await page.evaluate(() => drive.run.score);
    assert.ok(score > 0);
    await key('Escape'); // Cash out after this region.
    const entry = page.getByRole('textbox');
    await entry.fill('ACE');
    await page.evaluate(() => { window.nameBox = document.activeElement; });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(480);
    assert.equal(await entry.inputValue(), 'ACE');
    assert.ok(await page.evaluate(() => window.nameBox.isConnected && document.activeElement === window.nameBox));
    await entry.press('Enter');
    await scene('RouteScene');
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('getaway-save')));
    assert.equal(save.topRuns[0].name, 'ACE');
    assert.equal(save.topRuns[0].banked, score);
    assert.equal(save.runsPlayed, 1);
    assert.equal(save.progress.cleared, 1);
    assert.equal(await entry.count(), 0);
}

async function selectPair({ key, scene }, duel = false) {
    await key('ArrowDown');
    await key('Enter');
    await scene('RouteScene');
    if (duel) await key('ArrowRight');
    await key('Enter');
    await scene('GameScene');
}

async function crew(ctx) {
    const { page, key, scene } = ctx;
    await selectPair(ctx);
    await key('p');
    await scene('GarageScene');
    await key('p');
    await scene('GameScene');
    await key('y');
    assert.deepEqual(await page.evaluate(() => drive.drivers.map(d => d.detour)), [null, 'record']);
    await page.keyboard.press('d');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => drive.drivers[0].landed.x > 25 && drive.drivers[1].landed.x < 25);
    await key('Escape');
    await scene('PauseScene');
    const elapsed = await page.evaluate(() => drive.job.elapsed);
    await key('ArrowDown');
    await key('ArrowDown');
    await key('Enter');
    await scene('InstructionsScene');
    for (let i = 0; i < 6; i++) await key('ArrowRight');
    await key('Escape');
    await scene('PauseScene');
    assert.equal(await page.evaluate(() => drive.job.elapsed), elapsed);
    await key('Escape');
    await scene('GameScene');
}

async function rivals(ctx) {
    const { page, key, scene } = ctx;
    await selectPair(ctx, true);
    assert.equal(await page.evaluate(() => drive.run.remaining), 120);
    // Set up the last second of a close match. Carried cash must not count.
    await page.evaluate(() => {
        const [one, two] = drive.run.states;
        one.carried = 2000;
        two.carried = 300;
        two.deposit();
        drive.run.timer = 500;
    });
    await key('ArrowLeft');
    await scene('DebriefScene');
    assert.equal(await page.evaluate(() => game.scene.getScene('DebriefScene').dataIn.record.winner), 2);
    await key('Enter');
    await scene('GameScene');
    assert.equal(await page.evaluate(() => drive.run.remaining), 120);
    assert.equal(await page.evaluate(() => drive.run.score), 0);
}

async function daily({ page, key, scene }) {
    for (let n = 0; n < 3; n++) await key('ArrowDown');
    await key('Enter');
    await scene('DailyScene');
    await key('Enter');
    await scene('GameScene');
    const snapshot = () => page.evaluate(() => JSON.stringify({
        grid: drive.mapManager.grid, train: drive.railManager.run.head, time: drive.run.timer,
        first: drive.sideB.spot, ride: drive.drivers[0].state.car.id,
        items: drive.mapManager.collectibles.map(c => [c.gridX, c.gridY, c.type]),
    }));
    const first = await snapshot();
    await key('Escape');
    await scene('PauseScene');
    await key('ArrowDown');
    await key('Enter');
    await scene('GameScene');
    assert.equal(await snapshot(), first);
}

async function touch(ctx) {
    const { page } = ctx;
    await selectPair(ctx);
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'es');
    const tap = async (x, y) => {
        await page.touchscreen.tap(x, y);
        await page.waitForTimeout(200);
    };
    await tap(352, 468);
    assert.deepEqual(await page.evaluate(() => drive.drivers.map(d => d.detour)), [null, 'record']);
    if (engine === 'chromium') {
        const client = await page.context().newCDPSession(page);
        const fire = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
        await fire('touchStart', [{ id: 1, x: 150, y: 202 }, { id: 2, x: 250, y: 592 }]);
        await fire('touchMove', [{ id: 1, x: 236, y: 202 }, { id: 2, x: 178, y: 592 }]);
        await fire('touchEnd', []);
    } else {
        await page.keyboard.press('d');
        await page.keyboard.press('ArrowLeft');
    }
    await page.waitForFunction(() => drive.drivers[0].landed.x > 25 && drive.drivers[1].landed.x < 25);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => drive.views[1].x > 0);
    await tap(816, 353);
    assert.deepEqual(await page.evaluate(() => drive.drivers.map(d => d.state.isNitroActive())), [false, true]);
}
