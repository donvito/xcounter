# Twitter/X Impressions Scraper

A Node.js app that reads a CSV of post URLs, opens each URL in headless Chrome, takes a screenshot, extracts the impressions/views count via OCR (Tesseract.js), and updates the CSV with the latest count and a "Views Last Updated" timestamp.

## Quick start

1) Install dependencies
- Node >= 18 recommended (you have Node v23)
- Install packages:

```bash
npm i
```

2) Configure env (optional)
- Copy `.env.example` to `.env` and adjust values. Defaults should work.

3) Prepare your CSV
- Default input path is `./tweets.csv`
- Required format (2 columns):
  ```csv
  id,url
  1,https://x.com/username/status/123456789
  2,https://x.com/username/status/987654321
  ```
- The scraper will add 2 columns to the output:
  - `impressions` - the scraped view count
  - `last_updated` - timestamp of when it was scraped

4) Run

```bash
# Basic usage (uses default locations)
npm run start

# With custom input CSV (note the -- before arguments)
npm run start -- ~/Downloads/tweets.csv

# With custom input and output directory
npm run start -- tweets.csv -o ./results

# Alternative: run directly with node
node src/index.js tweets.csv -o ./results

# View help
npm run help
```

## Command-Line Usage

```bash
Usage: npm run start -- [input.csv] [options]
   OR: node src/index.js [input.csv] [options]

Arguments:
  input.csv             Path to input CSV file (default: ./tweets.csv or ./data/tweets.csv)

Options:
  -o, --output <dir>    Output directory for results (default: ./output)
  -h, --help           Show help message

Examples (with npm):
  npm run start                                          # Use defaults
  npm run start -- ~/Downloads/tweets.csv                # Custom input file
  npm run start -- tweets.csv -o ./results               # Custom input and output
  npm run start -- /path/to/tweets.csv --output ~/Desktop # Full paths

Examples (direct node):
  node src/index.js                                      # Use defaults
  node src/index.js ~/Downloads/tweets.csv               # Custom input file
  node src/index.js tweets.csv -o ./results              # Custom input and output
  node src/index.js /path/to/tweets.csv --output ~/Desktop # Full paths

IMPORTANT: When using npm run, you must use -- before passing arguments!
```

## Configuration (.env)

Configuration priority: Command-line args > Environment variables > Defaults

- PUPPETEER_HEADLESS=true
- PUPPETEER_EXECUTABLE_PATH= optional absolute path to Chrome/Chromium
- NAV_TIMEOUT_MS=45000
- MAX_CONCURRENCY=2
- RATE_LIMIT_DELAY_MS=1500
- SCREENSHOTS_DIR=./screenshots
- LOGS_DIR=./logs
- DATA_CSV=./tweets.csv (can be overridden via command-line)
- OUTPUT_DIR=./output (can be overridden via command-line)
- TESS_LANG=eng
- TESS_CACHE_DIR=./tmp/tessdata
- X_COOKIES_PATH=./config/cookies/x.json

## Output
- Creates a new timestamped CSV file in the `output/` directory
- Original `tweets.csv` is never modified
- Output filename: `tweets_updated_YYYYMMDD_HHMMSS_mmm.csv`
- Output format:
  ```csv
  id,url,impressions,last_updated
  1,https://x.com/username/status/123456789,6540,2025-08-27T08:57:20.220Z
  2,https://x.com/username/status/987654321,56500,2025-08-27T08:57:20.940Z
  ```

## Notes
- Full page screenshots are saved in `screenshots/` for debugging
- For better success rates with private posts, export your X cookies to `config/cookies/x.json`
- Each run creates a new output file, preserving history

