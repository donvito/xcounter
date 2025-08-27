const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

function ts() {
  return new Date().toISOString();
}

function line(msg, level, meta) {
  const base = `[${ts()}] [${level}] ${msg}`;
  if (meta && Object.keys(meta).length) {
    return base + ' ' + JSON.stringify(meta);
  }
  return base;
}

async function append(filePath, content) {
  const dir = path.dirname(filePath);
  await fsp.mkdir(dir, { recursive: true });
  await fsp.appendFile(filePath, content + '\n', 'utf8');
}

function createLogger(logDir) {
  const errorsPath = path.join(logDir, 'errors.log');

  return {
    info(msg, meta = {}) {
      console.log(line(msg, 'INFO', meta));
    },
    warn(msg, meta = {}) {
      console.warn(line(msg, 'WARN', meta));
    },
    progress(msg, meta = {}) {
      console.log(line(msg, 'PROGRESS', meta));
    },
    async error(msg, meta = {}) {
      const l = line(msg, 'ERROR', meta);
      console.error(l);
      try {
        await append(errorsPath, l);
      } catch (e) {
        console.error(line('Failed to write error log', 'ERROR', { err: String(e) }));
      }
    },
  };
}

module.exports = { createLogger };

