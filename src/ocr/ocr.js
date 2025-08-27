const { createWorker } = require('tesseract.js');

function createOcr(config, logger) {
  let worker = null;
  let initialized = false;

  async function init() {
    if (initialized) return;
    process.env.TESSDATA_PREFIX = config.TESS_CACHE_DIR;
    // Create worker with language specified
    worker = await createWorker(config.TESS_LANG);
    initialized = true;
    logger && logger.info('OCR worker initialized', { lang: config.TESS_LANG });
  }

  async function recognize(imagePath) {
    if (!initialized) await init();
    const t0 = Date.now();
    const { data } = await worker.recognize(imagePath);
    const t1 = Date.now();
    logger && logger.info('OCR done', { ms: t1 - t0, imagePath });
    return data.text;
  }

  async function shutdown() {
    try { if (worker) await worker.terminate(); } catch {}
  }

  return { init, recognize, shutdown };
}

module.exports = { createOcr };
