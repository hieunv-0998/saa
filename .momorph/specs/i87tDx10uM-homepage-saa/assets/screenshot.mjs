import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:3000/';
const out = process.argv[3] || './implementation.png';
const width = Number(process.argv[4] || 1512);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('pageerror', (err) => console.error('[pageerror]', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('[console.error]', msg.text());
});

await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
// Give the countdown island a tick to mount and render real digits.
await page.waitForTimeout(500);
await page.screenshot({ path: out, fullPage: true });
console.log('saved:', out);

await browser.close();
