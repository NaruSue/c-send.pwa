const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const prefix = '/test-pwa/';
const gameFolder = prefix + 'easter-egg/supatto-cut/';
const catFolder = prefix + 'easter-egg/cat-game/';
const gameAssets = new Set(['index.html', 'style.css', 'materials.js', 'catalog.js', 'music.js', 'audio.js', 'sharing.js', 'game.js']);
const mimeTypes = {
  '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
};

async function main() {
  const requests = [];
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    try {
      if (!url.pathname.startsWith(prefix)) throw Error('outside test scope');
      const relative = decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html';
      const file = path.resolve(root, relative);
      if (!file.startsWith(root + path.sep)) throw Error('outside test root');
      requests.push(url.pathname);
      const data = await fs.readFile(file);
      response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(file)] || 'application/octet-stream' });
      response.end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const base = 'http://127.0.0.1:' + server.address().port + prefix;
    browser = await chromium.launch({ args: ['--mute-audio'] });
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await context.newPage();
    await page.goto(base);
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    assert.equal(await page.evaluate(async () => (await caches.keys()).some(key => key.startsWith('csend-supatto-'))), false);
    assert.deepEqual(requests.filter(url => url.startsWith(gameFolder) || url.startsWith(catFolder)), []);
    const logo = page.locator('#nekoTitle');
    for (let i = 0; i < 4; i++) await logo.click();
    assert.equal(await page.locator('#supattoGameLayer').count(), 0);
    await page.waitForTimeout(1900);
    await logo.click();
    assert.equal(await page.locator('#supattoGameLayer').count(), 0);
    for (let i = 0; i < 4; i++) await logo.click();
    const game = page.frameLocator('#supattoGameLayer iframe');
    await game.locator('#start').waitFor({ state: 'visible' });
    assert.deepEqual(new Set(requests.filter(url => url.startsWith(gameFolder)).map(url => url.slice(gameFolder.length))), gameAssets);
    assert.deepEqual(requests.filter(url => url.startsWith(catFolder)), []);
    assert.equal(await game.locator('#share').isVisible(), false);
    const frames = page.frames();
    const frame = frames.find(frame => frame.url().includes(gameFolder));
    await frame.evaluate(() => {
      const copper = levels[0].items.findIndex(item => item.name === '銅線');
      const swapped = state.run.decks[0].indexOf(copper);
      if (swapped >= 0) state.run.decks[0][swapped] = state.run.decks[0][0];
      state.run.decks[0][0] = copper;
    });
    await game.locator('#start').click();
    const center = await frame.evaluate(() => {
      const { centerline } = state.material;
      const target = centerline.at(-1).length / 2;
      const index = centerline.findIndex(point => point.length >= target);
      const first = centerline[index - 1];
      const next = centerline[index];
      const part = (target - first.length) / (next.length - first.length);
      return {
        x: first.x + part * (next.x - first.x),
        y: first.y + part * (next.y - first.y),
        length: target * 2,
        extent: [Math.min(...centerline.map(point => point.y)), Math.max(...centerline.map(point => point.y))],
        samples: centerline.length,
      };
    });
    assert(center.samples > 2 && center.length > 470 && center.extent[1] - center.extent[0] > 30);
    const bounds = await game.locator('#board').boundingBox();
    const x = bounds.x + center.x * bounds.width / 740;
    await page.mouse.move(x, bounds.y + 12);
    await page.mouse.down();
    await page.mouse.move(x, bounds.y + bounds.height - 12);
    await page.mouse.up();
    assert.equal(await frame.evaluate(() => state.run.scores.at(-1)?.correct), true);
    assert.equal(await frame.evaluate(() => state.run.scores.at(-1)?.nearPerfect), true);
    assert.equal(await game.locator('#share').isVisible(), false);

    const legacy = await frame.evaluate(() => {
      const originalBend = state.run.bend;
      delete state.run.bend;
      try {
        resetCut();
        const previous = makeMaterial(state.item, state.run.angle, false, state.run.bend ?? null);
        return { shape: previous.centerline.length, length: previous.centerline.at(-1).length };
      } finally {
        state.run.bend = originalBend;
      }
    });
    assert.equal(legacy.shape, 2);
    assert(Math.abs(legacy.length - 460) < 1e-6);

    const scores = await frame.evaluate(() => {
      const oldResult = isMiss({ exactRate: 80, timeout: false });
      for (const exactRate of [89.99, 90]) {
        beginQuestion();
        grade({ exactRate, rate: exactRate, correct: true, timeout: false });
      }
      return { oldResult, misses: missCount(), results: state.run.scores.slice(-2).map(isMiss), correct: state.run.scores.slice(-2).map(score => score.correct) };
    });
    assert.deepEqual(scores, { oldResult: false, misses: 1, results: [true, false], correct: [false, true] });

    const colorsBySplit = await frame.evaluate(() => {
      const original = state.run.scores;
      try {
        return [0, 4, 140, 143, 146].map(index => {
          state.run.scores = Array.from({ length: index }, () => ({ rate: 100, exactRate: 100, correct: true }));
          beginQuestion();
          return [state.count, getComputedStyle(board.parentElement, '::before').backgroundColor];
        });
      } finally {
        state.run.scores = original;
      }
    });
    assert.deepEqual(colorsBySplit.map(([split]) => split), [2, 3, 4, 5, 6]);
    assert.equal(new Set(colorsBySplit.map(([, color]) => color)).size, 5);

    assert.deepEqual(await frame.evaluate(() => ({
      music: bgmTracks.length,
      resultSounds: Object.keys(resultCues).length,
      cutSounds: new Set(levels.flatMap(level => level.items.map(soundFor))).size > 1,
      countdown: typeof synthesizeCountdown === 'function',
    })), { music: 6, resultSounds: 6, cutSounds: true, countdown: true });


    await frame.evaluate(() => {
      state.run.scores = Array.from({ length: 50 }, () => ({ rate: 100, exactRate: 100, correct: true }));
      beginQuestion();
      grade({ rate: 100, exactRate: 100, correct: true, timeout: false });
    });
    assert.equal(await game.locator('#share').isVisible(), false);
    await frame.evaluate(() => {
      state.run.scores = Array.from({ length: 100 }, () => ({ rate: 100, exactRate: 100, correct: true }));
      beginQuestion();
      cut({ x: 370, y: 5 }, { x: 370, y: 439 });
      if (state.run.phase === 'active') grade({ rate: 90, exactRate: 90, correct: true, timeout: false });
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: data => data.files.length === 1 });
      Object.defineProperty(navigator, 'share', { configurable: true, value: data => { window.sharedResult = data; return Promise.resolve(); } });
    });
    await game.locator('#share').waitFor({ state: 'visible' });
    await game.locator('#share').click();
    const shared = await frame.evaluate(async () => {
      const { files, text } = window.sharedResult;
      const bytes = [...new Uint8Array((await files[0].arrayBuffer()).slice(0, 8))];
      const image = await createImageBitmap(files[0]);
      return { bytes, text, mime: files[0].type, dimensions: [image.width, image.height] };
    });
    assert.deepEqual(shared.bytes, [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(shared.mime, 'image/png');
    assert.deepEqual(shared.dimensions, [900, 700]);
    assert.match(shared.text, /上級/);

    await frame.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false });
    });
    const download = page.waitForEvent('download');
    await game.locator('#share').click();
    assert.equal((await download).suggestedFilename(), 'supatto-result.png');
    await game.locator('#next').click();
    assert.equal(await game.locator('#share').isVisible(), false);
    const runForScore = score => frame.evaluate(rate => {
      const valid = { rate, exactRate: rate, correct: true, missed: false };
      const failed = { rate: 0, exactRate: 0, correct: false, missed: true, timeout: true };
      state.run = newRun();
      state.run.scores = [valid, failed, failed];
      beginQuestion();
      grade({ ...failed });
      return { highScore: state.run.highScore, phase: state.run.phase, persisted: loadRun().highScore };
    }, score);
    assert.deepEqual(await runForScore(98), { highScore: true, phase: 'over', persisted: true });
    await game.getByRole('button', { name: '自己ベストを共有' }).waitFor({ state: 'visible' });
    const recordDownload = page.waitForEvent('download');
    await game.getByRole('button', { name: '自己ベストを共有' }).click();
    assert.equal((await recordDownload).suggestedFilename(), 'supatto-high-score.png');
    assert.deepEqual(await runForScore(98), { highScore: false, phase: 'over', persisted: false });
    assert.equal(await game.locator('#share').isVisible(), false);
    assert.deepEqual(await runForScore(100), { highScore: true, phase: 'over', persisted: true });
    await game.getByRole('button', { name: '自己ベストを共有' }).waitFor({ state: 'visible' });

    await frame.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: text => { window.copiedResult = text; return Promise.resolve(); },
      } });
    });
    await game.getByRole('button', { name: '自己ベストを共有' }).click();
    const invitation = await frame.evaluate(() => ({ file: window.sharedResult.files[0].name, text: window.sharedResult.text }));
    assert.equal(invitation.file, 'supatto-high-score.png');
    assert.match(invitation.text, /自己ベスト 100点/);
    assert.match(invitation.text, /c-sendのロゴをすばやく５回タップ／クリック/);
    assert.match(invitation.text, /https:\/\/narusue\.github\.io\/c-send\.pwa\/$/);
    await game.getByRole('button', { name: '紹介文とリンクをコピー' }).click();
    assert.equal(await frame.evaluate(() => window.copiedResult), invitation.text);

    await game.locator('#board').press('Escape');
    await page.locator('#supattoGameLayer').waitFor({ state: 'detached' });
    assert.equal(await logo.evaluate(el => document.activeElement === el), true);

    await logo.hover();
    await page.mouse.down();
    await page.locator('#nekoGameLayer iframe').waitFor({ timeout: 8000 });
    await page.mouse.up();
    assert.equal(await page.locator('#supattoGameLayer').count(), 0);
    await page.locator('#nekoGameLayer button').click();

    const touch = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await touch.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const phone = await touch.newPage();
    await phone.goto(base);
    for (let i = 0; i < 5; i++) await phone.locator('#nekoTitle').tap();
    await phone.frameLocator('#supattoGameLayer iframe').locator('#start').waitFor({ state: 'visible' });
    console.log('Supatto: lazy load with Service Worker, click/tap, cat long press, upper PNG share/download, and close verified.');
  } finally {
    if (browser) await browser.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
