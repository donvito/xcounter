const puppeteer = require('puppeteer');
const fs = require('fs');

async function launchBrowser(config) {
  const args = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-notifications',
    '--window-size=1366,900',
  ];
  const launchOpts = {
    headless: config.PUPPETEER_HEADLESS,
    args,
    defaultViewport: { width: 1366, height: 900, deviceScaleFactor: 2 },
  };
  if (config.PUPPETEER_EXECUTABLE_PATH) launchOpts.executablePath = config.PUPPETEER_EXECUTABLE_PATH;
  const browser = await puppeteer.launch(launchOpts);
  return browser;
}

async function loadCookies(page, url, cookiesPath) {
  try {
    if (!cookiesPath || !fs.existsSync(cookiesPath)) return;
    const cookies = JSON.parse(fs.readFileSync(cookiesPath, 'utf8'));
    if (Array.isArray(cookies) && cookies.length) {
      // Some exports need a URL context to set correctly
      for (const c of cookies) {
        const cookie = { ...c };
        if (!cookie.url && !cookie.domain) cookie.url = url;
        await page.setCookie(cookie);
      }
    }
  } catch (e) {
    // ignore cookie load errors
  }
}

async function newPageWithCookies(browser, url, cookiesPath, config) {
  const page = await browser.newPage();
  // Realistic desktop UA
  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36');
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  page.setDefaultNavigationTimeout(config.NAV_TIMEOUT_MS);
  await loadCookies(page, url, cookiesPath);
  return page;
}

async function gotoAndWait(page, url, logger, config) {
  const maxAttempts = 3;
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: config.NAV_TIMEOUT_MS });
      await new Promise(resolve => setTimeout(resolve, 1500));
      return;
    } catch (e) {
      lastErr = e;
      if (logger) logger.warn(`Navigation attempt ${attempt} failed`, { url, err: String(e) });
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw lastErr;
}

async function handleCookieBanners(page) {
  const selectors = [
    'button:has-text("Accept")',
    'button:has-text("Agree")',
    'button:has-text("Accept all")',
    'button[aria-label*="Accept"]',
  ];
  try {
    // Try a few different strategies quickly
    await page.evaluate(() => {
      const texts = ['accept', 'agree', 'ok'];
      const btns = Array.from(document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"]'));
      for (const b of btns) {
        const t = (b.innerText || b.value || '').trim().toLowerCase();
        if (texts.some(x => t.includes(x))) b.click();
      }
    });
  } catch {}
}

async function closeBrowser(browser) {
  try { await browser.close(); } catch {}
}

module.exports = { launchBrowser, newPageWithCookies, gotoAndWait, handleCookieBanners, closeBrowser };

