const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

function sanitizeForFilename(input) {
  return String(input)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
}

async function ensureDirExists(dir) {
  await fsp.mkdir(dir, { recursive: true });
}

function timestampSlug(d = new Date()) {
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${yyyy}${mm}${dd}_${hh}${mi}${ss}_${ms}`;
}

function shortHash(input, len = 8) {
  return crypto.createHash('md5').update(String(input)).digest('hex').slice(0, len);
}

module.exports = { sanitizeForFilename, ensureDirExists, timestampSlug, shortHash };

