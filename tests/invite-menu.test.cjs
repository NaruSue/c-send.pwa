const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
async function main() {
  const server = http.createServer(async (req, res) => {
    const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    try {
      if (!file.startsWith(root + path.sep)) throw Error();
      const data = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.addInitScript(() => { navigator.share = async data => { window.shared = data; }; });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.locator('#settingsButton').click();
    await page.locator('#menuShare').click();
    assert.equal(await page.locator('#inviteQr').isVisible(), true);
    await page.locator('#inviteQr').click();
    assert.equal(await page.locator('#inviteBackdrop img').evaluate(img => img.complete && img.naturalWidth > 0), true);
    await page.locator('#inviteBackdrop [data-close]').click();
    await page.locator('#settingsButton').click();
    await page.locator('#menuShare').click();
    await page.locator('#inviteBack').click();
    assert.equal(await page.locator('#menuShare').isVisible(), true);
    await page.locator('#menuShare').click();
    await page.locator('#inviteNativeShare').click();
    assert.equal(await page.evaluate(() => window.shared.url), 'https://loose.bz/c-send/');
    console.log('Invite menu tests passed');
  } finally { await browser?.close(); server.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
