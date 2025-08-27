const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const csvParser = require('csv-parser');
const { createObjectCsvWriter } = require('csv-writer');
const { ensureDirExists } = require('./file');

async function readCsv(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    const headers = [];
    let headerParsed = false;
    let isFirstRow = true;

    const stream = fs.createReadStream(filePath);
    stream
      .pipe(csvParser({ headers: false })) // Don't use headers, get raw arrays
      .on('data', (data) => {
        if (isFirstRow) {
          // First row is headers
          Object.values(data).forEach(h => headers.push((h || '').trim()));
          isFirstRow = false;
        } else {
          // Convert array data to indexed object
          const row = {};
          Object.keys(data).forEach(key => {
            const idx = parseInt(key);
            row[idx] = data[key];
          });
          rows.push(row);
        }
      })
      .on('end', () => resolve({ rows, headers }))
      .on('error', (err) => reject(err));
  });
}

function detectAndBuildHeaders(existingHeaders) {
  const headers = [...existingHeaders];
  // For new format: id, url, impressions, last_updated
  if (headers.length === 2) {
    headers.push('impressions');
    headers.push('last_updated');
  }
  // For old format compatibility
  else if (!headers.includes('Views Last Updated')) {
    headers.push('Views Last Updated');
  }
  return headers;
}

async function writeCsv(filePath, rows, headers) {
  const tmpDir = path.join(process.cwd(), 'tmp');
  await ensureDirExists(tmpDir);
  const tmpPath = path.join(tmpDir, `out_${Date.now()}_${Math.random().toString(16).slice(2)}.csv`);

  // Convert indexed rows back to header-keyed objects for csv-writer
  const convertedRows = rows.map(row => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = row[idx] || '';
    });
    return obj;
  });

  const headerDefs = headers.map((h) => ({ id: h, title: h }));
  const writer = createObjectCsvWriter({ path: tmpPath, header: headerDefs, alwaysQuote: false });
  await writer.writeRecords(convertedRows);
  await fsp.rename(tmpPath, filePath);
}

module.exports = { readCsv, detectAndBuildHeaders, writeCsv };

