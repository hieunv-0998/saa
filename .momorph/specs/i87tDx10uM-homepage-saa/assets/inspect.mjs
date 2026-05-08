import { chromium } from 'playwright';

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1512, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });

const result = await page.evaluate(() => {
  const kudosSection = document.querySelector('section[aria-labelledby="kudos-heading"]');
  if (!kudosSection) return { error: 'no kudos section' };
  const card = kudosSection.querySelector(':scope > div');
  const bgImg = card?.querySelector('img[alt=""]');
  const wordmarkImg = card?.querySelector('img[alt="Sun* Kudos"]');
  return {
    sectionRect: kudosSection.getBoundingClientRect(),
    cardRect: card?.getBoundingClientRect(),
    bgImg: bgImg ? {
      naturalW: bgImg.naturalWidth,
      naturalH: bgImg.naturalHeight,
      rect: bgImg.getBoundingClientRect(),
      complete: bgImg.complete,
      currentSrc: bgImg.currentSrc,
    } : null,
    wordmarkImg: wordmarkImg ? {
      naturalW: wordmarkImg.naturalWidth,
      naturalH: wordmarkImg.naturalHeight,
      rect: wordmarkImg.getBoundingClientRect(),
      complete: wordmarkImg.complete,
      currentSrc: wordmarkImg.currentSrc,
      computedDisplay: getComputedStyle(wordmarkImg.parentElement).display,
    } : null,
  };
});

console.log(JSON.stringify(result, null, 2));
await browser.close();
