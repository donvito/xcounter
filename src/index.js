const config = require('./config');
const { createLogger } = require('./utils/logger');
const { readCsv, detectAndBuildHeaders, writeCsv } = require('./utils/csv');
const { createOcr } = require('./ocr/ocr');
const { detectPlatform } = require('./scrapers/detector');
const { scrapeX } = require('./scrapers/x');
const { launchBrowser, newPageWithCookies, closeBrowser } = require('./browser/puppeteer');
const { timestampSlug, ensureDirExists } = require('./utils/file');
const path = require('path');
const fsp = require('fs').promises;

function chunks(arr, size) {
  const res = [];
  for (let i = 0; i < arr.length; i += size) res.push(arr.slice(i, i + size));
  return res;
}

async function processUrl(row, browser, ocr, logger, config) {
  // Use column index 1 for URL (0=id, 1=url)
  const url = row[1] || '';
  if (!url || !url.trim()) return { success: false, reason: 'Empty URL' };
  const platform = detectPlatform(url);
  
  if (platform === 'unknown') {
    logger.warn('Unknown platform', { url });
    return { success: false, reason: 'Unknown platform' };
  }

  let page;
  try {
    const cookiesPath = platform === 'x' ? config.X_COOKIES_PATH : null;
    page = await newPageWithCookies(browser, url, cookiesPath, config);
    const scrapeOpts = { page, url, ocr, screenshotBaseDir: config.SCREENSHOTS_DIR, logger, config };
    const result = await scrapeX(scrapeOpts);

    if (result.count != null) {
      // Add column 2 (impressions) and column 3 (last_updated)
      row[2] = String(result.count);
      row[3] = new Date().toISOString();
      logger.info('Updated impressions', { url, count: result.count, screenshot: result.screenshotPath });
      return { success: true, count: result.count, screenshotPath: result.screenshotPath };
    } else {
      logger.warn('No count extracted', { url, screenshot: result.screenshotPath });
      return { success: false, reason: 'OCR could not extract count', screenshotPath: result.screenshotPath };
    }
  } catch (e) {
    await logger.error('Processing failed', { url, err: String(e) });
    return { success: false, reason: String(e) };
  } finally {
    if (page) try { await page.close(); } catch {}
  }
}

async function processBatch(batch, browser, ocr, logger, config, progress) {
  const promises = batch.map(async (row, idx) => {
    const rowNum = progress.offset + idx + 1;
    logger.progress(`Processing URL ${rowNum}/${progress.total}`, { url: row[1] || '' }); // Column 1 is URL
    const result = await processUrl(row, browser, ocr, logger, config);
    if (config.RATE_LIMIT_DELAY_MS && idx < batch.length - 1) {
      await new Promise(resolve => setTimeout(resolve, config.RATE_LIMIT_DELAY_MS));
    }
    return result;
  });
  return await Promise.all(promises);
}

async function writeFailedLog(failures, logger) {
  if (!failures.length) return;
  const failedPath = path.join(config.LOGS_DIR, 'failed.csv');
  const lines = ['URL,Platform,Reason'];
  for (const f of failures) lines.push(`"${f.url}","${f.platform}","${f.reason}"`);
  await fsp.mkdir(path.dirname(failedPath), { recursive: true });
  await fsp.writeFile(failedPath, lines.join('\n'), 'utf8');
  logger.info('Wrote failed URLs log', { path: failedPath, count: failures.length });
}

async function main() {
  const t0 = Date.now();
  const logger = createLogger(config.LOGS_DIR);
  logger.info('Started scraper', { 
    config: { 
      DATA_CSV: config.DATA_CSV, 
      OUTPUT_DIR: config.OUTPUT_DIR,
      MAX_CONCURRENCY: config.MAX_CONCURRENCY 
    } 
  });

  const { rows, headers } = await readCsv(config.DATA_CSV);
  logger.info('Read CSV', { path: config.DATA_CSV, rows: rows.length, headers });

  const finalHeaders = detectAndBuildHeaders(headers);
  const browser = await launchBrowser(config);
  const ocr = createOcr(config, logger);

  try {
    await ocr.init();
    const rowsToProcess = rows.filter((r) => {
      const url = r[1]; // Column 1 is URL
      return url && url.trim() && (url.startsWith('http://') || url.startsWith('https://'));
    });
    const batches = chunks(rowsToProcess, config.MAX_CONCURRENCY);
    let successCount = 0;
    let skippedCount = 0;
    const failures = [];
    let offset = 0;

    for (const batch of batches) {
      const results = await processBatch(batch, browser, ocr, logger, config, { offset, total: rowsToProcess.length });
      results.forEach((result, i) => {
        if (result.success) {
          successCount++;
        } else {
          const row = batch[i];
          const url = row[1] || ''; // Column 1 is URL
          const platform = detectPlatform(url);
          failures.push({ url, platform, reason: result.reason });
        }
      });
      offset += batch.length;
    }

    // Create output directory and filename with timestamp
    const outputDir = path.isAbsolute(config.OUTPUT_DIR) 
      ? config.OUTPUT_DIR 
      : path.join(process.cwd(), config.OUTPUT_DIR);
    await ensureDirExists(outputDir);
    
    const timestamp = timestampSlug();
    const inputBasename = path.basename(config.DATA_CSV, path.extname(config.DATA_CSV));
    const outputFilename = `${inputBasename}_updated_${timestamp}.csv`;
    const outputPath = path.join(outputDir, outputFilename);
    
    // Write to new file instead of updating source
    await writeCsv(outputPath, rows, finalHeaders);
    logger.info('Created output CSV', { path: outputPath });
    await writeFailedLog(failures, logger);

    const t1 = Date.now();
    const actualFailures = failures.length - skippedCount;
    logger.info('Completed', { 
      durationMs: t1 - t0, 
      success: successCount, 
      skipped: skippedCount,
      failures: actualFailures,
      total: rowsToProcess.length 
    });
  } finally {
    await ocr.shutdown();
    await closeBrowser(browser);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[FATAL]', err);
    process.exit(1);
  });
}

module.exports = { main };
