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

// Force-load lazy images by scrolling through the full page height.
// next/image defaults to loading="lazy" so images far below the initial
// viewport don't fetch until scrolled into view; networkidle fires before
// they're requested.
await page.evaluate(async () => {
  const totalH = document.documentElement.scrollHeight;
  for (let y = 0; y < totalH; y += 500) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 60));
  }
  window.scrollTo(0, totalH);
  await new Promise((r) => setTimeout(r, 200));
  // Wait for every <img> to finish decoding.
  await Promise.all(
    Array.from(document.images).map((img) =>
      img.complete ? Promise.resolve() : img.decode().catch(() => {}),
    ),
  );
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 200));
});

await page.screenshot({ path: out, fullPage: true });
console.log('saved:', out);

await browser.close();
