function detectPlatform(url) {
  try {
    const u = new URL(url);
    const h = (u.hostname || '').toLowerCase();
    if (h.includes('x.com') || h.includes('twitter.com')) return 'x';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

module.exports = { detectPlatform };
