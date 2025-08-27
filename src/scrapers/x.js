const { parseMetricFromText } = require('../utils/parse');
const { buildScreenshotPath, captureScreenshot } = require('../browser/screenshot');
const { gotoAndWait, handleCookieBanners } = require('../browser/puppeteer');

async function scrapeX({ page, url, ocr, screenshotBaseDir, logger, config }) {
  await gotoAndWait(page, url, logger, config);
  await handleCookieBanners(page);

  // Give time for counts to render
  try { await page.waitForSelector('article', { timeout: 8000 }); } catch {}
  await page.evaluate(() => window.scrollBy(0, 200));
  await new Promise(resolve => setTimeout(resolve, 1000));

  const outPath = buildScreenshotPath(screenshotBaseDir, 'x', url);

  // Always take full page screenshot for better OCR coverage
  await captureScreenshot(page, outPath, { fullPage: true });
  logger && logger.info('Captured full page screenshot', { url, path: outPath });

  const text = await ocr.recognize(outPath);
  const count = parseMetricFromText(text);
  return { count, screenshotPath: outPath, rawText: text };
}

module.exports = { scrapeX };
