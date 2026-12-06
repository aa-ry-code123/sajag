// Coarse site categorisation and sensitive-page detection (pure; no URLs leave the content script).
export const CATEGORIES = ['video', 'social', 'search', 'games', 'shopping', 'news', 'education', 'other'];

const RULES = [
  ['video', /(youtube|youtu\.be|hotstar|jiocinema|netflix|primevideo|sonyliv|zee5|vimeo|twitch|mxplayer|dailymotion)/],
  ['social', /(facebook|instagram|twitter|(^|\.)x\.com|snapchat|sharechat|moj|reddit|pinterest|linkedin|threads|discord|koo)/],
  ['search', /(google\.|bing\.|duckduckgo|yahoo\.|ecosia|baidu)/],
  ['games', /(roblox|minecraft|krunker|poki|miniclip|crazygames|epicgames|steampowered|chess\.com|lichess|battlegrounds|freefire|garena)/],
  ['shopping', /(amazon|flipkart|myntra|meesho|ajio|nykaa|snapdeal|tatacliq|bigbasket|blinkit|zepto|swiggy|zomato|ebay)/],
  ['news', /(ndtv|timesofindia|indiatimes|hindustantimes|thehindu|indianexpress|bbc\.|cnn\.|aajtak|news18|indiatoday|reuters|theprint|scroll\.in)/],
  ['education', /(wikipedia|khanacademy|byjus|vedantu|unacademy|diksha|ncert|swayam|coursera|edx|duolingo|britannica|\.edu|\.ac\.in)/],
];

export function categorise(hostname) {
  const h = String(hostname || '').toLowerCase();
  for (const [cat, re] of RULES) if (re.test(h)) return cat;
  return 'other';
}

export const SENSITIVE_HOST = /(bank|pay|upi|wallet|gov|health|mail|login|auth|checkout|signin|account|secure|hospital|clinic|irctc|incometax|aadhaar|uidai|epfo|phonepe|paytm|gpay|bhim|razorpay|mobikwik|cred\.club|zerodha|groww|upstox|outlook|proton|practo|1mg|digilocker)/;

export function isSensitiveHost(hostname) {
  return SENSITIVE_HOST.test(String(hostname || '').toLowerCase());
}

const SENSITIVE_INPUTS = [
  'input[type="password"]',
  'input[autocomplete^="cc-"]',
  'input[name*="card" i]', 'input[name*="cvv" i]', 'input[name*="upi" i]', 'input[name*="pin" i]',
  'input[name*="otp" i]', 'input[autocomplete="one-time-code"]',
];

/** doc: anything with querySelector (a Document, or a stub in tests). */
export function hasSensitiveInputs(doc) {
  try {
    return SENSITIVE_INPUTS.some((sel) => !!doc.querySelector(sel));
  } catch {
    return true; // if unsure, treat as sensitive
  }
}

export function isSensitivePage({ hostname, doc, isTopFrame = true, protocol = 'https:' }) {
  if (!isTopFrame) return true;
  if (protocol !== 'http:' && protocol !== 'https:') return true;
  if (isSensitiveHost(hostname)) return true;
  if (doc && hasSensitiveInputs(doc)) return true;
  return false;
}
