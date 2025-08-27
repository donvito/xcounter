const path = require('path');
const { ensureDirExists, sanitizeForFilename, timestampSlug, shortHash } = require('../utils/file');

async function captureScreenshot(page, outPath, options = {}) {
  await ensureDirExists(path.dirname(outPath));
  await page.screenshot({ path: outPath, fullPage: !!options.fullPage, clip: options.clip });
  return outPath;
}

function buildScreenshotPath(baseDir, domain, url) {
  const ts = timestampSlug();
  const urlHash = shortHash(url);
  const base = sanitizeForFilename(`${domain}_${ts}_${urlHash}`);
  const folder = path.join(baseDir, domain);
  return path.join(folder, `${base}.png`);
}

module.exports = { captureScreenshot, buildScreenshotPath };
