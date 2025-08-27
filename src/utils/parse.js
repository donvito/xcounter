function normalizeNumberStringToInt(str) {
  if (!str) return null;
  let s = String(str).trim().toLowerCase();
  // Replace common OCR mistakes
  s = s.replace(/[,\s]/g, '');
  // Replace letter O with zero when between digits
  s = s.replace(/(?<=\d)o(?=\d)/g, '0');
  const match = s.match(/^(\d+(?:\.\d+)?)([kmb])?$/i);
  if (!match) return null;
  let num = parseFloat(match[1]);
  const suffix = match[2];
  if (suffix === 'k') num *= 1e3;
  if (suffix === 'm') num *= 1e6;
  if (suffix === 'b') num *= 1e9;
  return Math.round(num);
}

function parseMetricFromText(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  
  // Try multiple patterns to find view/impression counts
  const patterns = [
    // LinkedIn specific patterns
    /(\d[\d\.,]*\s*[kmb]?)\s*impressions/i,
    /impressions\s*[:\-\s]*([\d\.,]+\s*[kmb]?)/i,
    /(\d[\d\.,]*[kmb]?)\s+organic\s+impressions/i,
    /([\d\.,]+\s*[kmb]?)\s*post\s+impressions/i,
    // Standard formats: "12.3k views", "987 impressions"
    /(\d[\d\.,]*\s*[kmb]?)\s*(views?|impressions?|analytics impressions)/i,
    // Reverse format: "Views: 12,345"
    /(views?|impressions?|analytics impressions)\s*[:\-\s]*([\d\.,]+\s*[kmb]?)/i,
    // X/Twitter specific: standalone number followed by views on next line
    /(\d[\d\.,]*[kmb]?)\s*\n\s*(views?)/i,
    // Analytics format
    /analytics\s+impressions\s+([\d\.,]+\s*[kmb]?)/i,
  ];
  
  for (const re of patterns) {
    const m = t.match(re);
    if (m) {
      const numStr = (m[1] && /\d/.test(m[1]) ? m[1] : m[2] || m[3] || '').replace(/,/g, '').trim();
      const normalized = normalizeNumberStringToInt(numStr);
      if (Number.isInteger(normalized) && normalized > 0) return normalized;
    }
  }
  
  // Look for view count in proximity to "views" keyword
  // This handles cases where the number and label are separated by whitespace/newlines
  const viewsIndex = t.search(/\b(views?|impressions?)\b/i);
  if (viewsIndex !== -1) {
    // Extract text around the keyword (100 chars before and after)
    const start = Math.max(0, viewsIndex - 100);
    const end = Math.min(t.length, viewsIndex + 100);
    const nearbyText = t.substring(start, end);
    
    // Find all numbers near the keyword
    const nearbyNums = Array.from(nearbyText.matchAll(/(\d[\d\.,]*\s*[kmb]?)/g)).map(x => x[1]);
    for (const n of nearbyNums) {
      const v = normalizeNumberStringToInt(n.replace(/,/g, ''));
      if (Number.isInteger(v) && v > 0) return v;
    }
  }
  
  return null;
}

module.exports = { parseMetricFromText, normalizeNumberStringToInt };
