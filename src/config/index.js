require('dotenv').config();
const fs = require('fs');
const path = require('path');

// Parse command-line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const result = {
    csvPath: null,
    outputDir: null
  };
  
  for (let i = 0; i < args.length; i++) {
    // Check for output directory flag
    if (args[i] === '-o' || args[i] === '--output') {
      if (i + 1 < args.length) {
        result.outputDir = args[i + 1];
        i++; // Skip next arg since we consumed it
      }
    }
    // Check for help flag
    else if (args[i] === '-h' || args[i] === '--help') {
      console.log(`
Usage: npm run start [input.csv] [options]

Arguments:
  input.csv             Path to input CSV file (default: ./tweets.csv or ./data/tweets.csv)

Options:
  -o, --output <dir>    Output directory for results (default: ./output)
  -h, --help           Show this help message

Examples:
  npm run start
  npm run start ~/Downloads/tweets.csv
  npm run start tweets.csv -o ./results
  npm run start /path/to/tweets.csv --output /path/to/output
`);
      process.exit(0);
    }
    // Otherwise, treat as CSV file path if it ends with .csv
    else if (!args[i].startsWith('-') && !result.csvPath) {
      result.csvPath = args[i];
    }
  }
  
  return result;
}

const cmdArgs = parseArgs();

// Debug logging for argument parsing (remove in production)
if (process.env.DEBUG_ARGS === 'true') {
  console.log('[DEBUG] Raw process.argv:', process.argv);
  console.log('[DEBUG] Parsed args:', cmdArgs);
}

function bool(val, def) {
  if (val === undefined || val === null || val === '') return def;
  if (typeof val === 'boolean') return val;
  const s = String(val).toLowerCase();
  if (['1', 'true', 'yes', 'y', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'n', 'off'].includes(s)) return false;
  return def;
}

function pickCsvPath() {
  // First check command-line argument
  if (cmdArgs.csvPath) {
    const resolvedPath = path.resolve(cmdArgs.csvPath);
    if (fs.existsSync(resolvedPath)) {
      return cmdArgs.csvPath;
    } else {
      console.warn(`Warning: CSV file not found at ${cmdArgs.csvPath}, falling back to defaults`);
    }
  }
  
  // Then check environment variable
  const envPath = process.env.DATA_CSV && process.env.DATA_CSV.trim();
  if (envPath) return envPath;
  
  // Finally check default locations
  const cwd = process.cwd();
  const rootCsv = path.resolve(cwd, 'tweets.csv');
  if (fs.existsSync(rootCsv)) return './tweets.csv';
  return './data/tweets.csv';
}

function pickOutputDir() {
  // First check command-line argument
  if (cmdArgs.outputDir) {
    return cmdArgs.outputDir;
  }
  
  // Then check environment variable
  if (process.env.OUTPUT_DIR) {
    return process.env.OUTPUT_DIR;
  }
  
  // Default
  return './output';
}

const config = {
  PUPPETEER_HEADLESS: bool(process.env.PUPPETEER_HEADLESS, true),
  PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  NAV_TIMEOUT_MS: Number(process.env.NAV_TIMEOUT_MS || 45000),
  MAX_CONCURRENCY: Number(process.env.MAX_CONCURRENCY || 2),
  RATE_LIMIT_DELAY_MS: Number(process.env.RATE_LIMIT_DELAY_MS || 1500),
  SCREENSHOTS_DIR: process.env.SCREENSHOTS_DIR || './screenshots',
  LOGS_DIR: process.env.LOGS_DIR || './logs',
  DATA_CSV: pickCsvPath(),
  OUTPUT_DIR: pickOutputDir(),
  TESS_LANG: process.env.TESS_LANG || 'eng',
  TESS_CACHE_DIR: process.env.TESS_CACHE_DIR || './tmp/tessdata',
  X_COOKIES_PATH: process.env.X_COOKIES_PATH || './config/cookies/x.json',
};

module.exports = config;
