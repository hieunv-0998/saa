import { chromium } from 'playwright';

const url = process.env.URL ?? 'http://localhost:3000/login';
const out =
  process.env.OUT ??
  '.momorph/specs/GzbNeVGJHz-login/assets/implementation.png';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1024 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

console.log(`Navigating to ${url}`);
await page.goto(url, { waitUntil: 'networkidle' });
// Allow web fonts / images to settle.
await page.waitForTimeout(800);

await page.screenshot({ path: out, fullPage: false });
console.log(`Saved ${out}`);

await browser.close();
