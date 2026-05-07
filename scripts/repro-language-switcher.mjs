// Reproduce the "mouse selection not work" bug on the language switcher.
// Open /login, click the combobox, click the EN option, observe the result.
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1024 },
});
const page = await ctx.newPage();

const consoleMsgs = [];
page.on('console', (m) => consoleMsgs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (err) => consoleMsgs.push(`[pageerror] ${err.message}`));

await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);

console.log('--- Initial state ---');
console.log('html lang:', await page.getAttribute('html', 'lang'));
console.log('combobox aria-expanded:', await page.getAttribute('[role=combobox]', 'aria-expanded'));
console.log('combobox text:', (await page.textContent('[role=combobox]'))?.trim());
console.log('listbox present:', await page.locator('[role=listbox]').count());

console.log('\n--- Click combobox to open ---');
await page.click('[role=combobox]');
await page.waitForTimeout(200);
console.log('combobox aria-expanded:', await page.getAttribute('[role=combobox]', 'aria-expanded'));
console.log('listbox present:', await page.locator('[role=listbox]').count());
const optionsCount = await page.locator('[role=option]').count();
console.log('options count:', optionsCount);
for (let i = 0; i < optionsCount; i++) {
  console.log(
    `  option[${i}] text:`,
    (await page.locator('[role=option]').nth(i).textContent())?.trim(),
    'aria-selected:',
    await page.locator('[role=option]').nth(i).getAttribute('aria-selected'),
  );
}

console.log('\n--- Click EN option (idx 1) ---');
await page.locator('[role=option]').nth(1).click();
await page.waitForTimeout(800);
console.log('listbox present:', await page.locator('[role=listbox]').count());
console.log('html lang after:', await page.getAttribute('html', 'lang'));
console.log('combobox text after:', (await page.textContent('[role=combobox]'))?.trim());
console.log('cookies:', (await ctx.cookies()).filter((c) => c.name === 'saa_locale'));

console.log('\n--- Console messages during run ---');
for (const m of consoleMsgs) console.log('  ', m);

await browser.close();
