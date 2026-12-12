// The Future Predictor's 42 yes/no facts, read the same way as its predictor/features.py,
// so a live page can be forecast with the published trend rates. tests/features-parity.mjs
// checks this file against the Python version on every archived 2026 page.

const ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–',
  hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·', copy: '©',
  reg: '®', trade: '™', bull: '•', rarr: '→', larr: '←', times: '×', laquo: '«', raquo: '»'};

function unescape(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      try { return String.fromCodePoint(n); } catch { return whole; }
    }
    return ENTITIES[code] ?? ENTITIES[code.toLowerCase()] ?? whole;
  });
}

export function visibleText(html) {
  let body = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ');
  body = body.replace(/<!--[\s\S]*?-->/g, ' ');
  return unescape(body.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function navText(html) {
  return visibleText((html.match(/<(header|nav)\b[\s\S]*?<\/\1>/gi) || []).join(' '));
}

function view(html, css) {
  const text = visibleText(html), nav = navText(html), style = html + '\n' + css.join('\n');
  const test = (source, pattern, flags = 'i') => new RegExp(pattern, flags).test(source);
  return {
    html, text, style,
    says: (p, flags = 'i') => test(text, p, flags),
    navSays: p => test(nav, p),
    has: p => test(style, p),
    count: p => (style.match(new RegExp(p, 'gi')) || []).length,
  };
}

function darkByDefault(v) {
  if (/<meta[^>]+name=["']color-scheme["'][^>]+content=["']dark/i.test(v.html)) return true;
  const opening = v.html.match(/<html\b[^>]*>/i);
  return Boolean(opening && /class=["'][^"']*\bdark\b|data-(theme|color-mode)=["']dark/i.test(opening[0]));
}

function serifFont(v) {
  return [...v.style.matchAll(/font-family:([^;}]+)/gi)].some(m => /(?<![-\w])serif\b/i.test(m[1]));
}

// [id, rule]. `fromStyles` marks facts read from stylesheets: when some stylesheets could not be read,
// a "no" for these is uncertain, so the forecast leaves them out rather than predict a change.
export const RULES = [
  ['c_ai', v => v.says('\\bAI\\b', '') || v.says('artificial intelligence|machine learning')],
  ['c_agent', v => v.says('\\bagents?\\b|\\bagentic\\b')],
  ['c_assistant', v => v.says('\\bcopilot\\b|\\bassistant\\b|\\bchatbot\\b')],
  ['c_pricing_nav', v => v.navSays('pricing')],
  ['c_docs_nav', v => v.navSays('\\bdocs\\b|documentation')],
  ['c_enterprise', v => v.says('enterprise')],
  ['c_customers', v => v.says('customer stories|case stud|\\bcustomers\\b')],
  ['c_login', v => v.says('\\blog ?in\\b|\\bsign ?in\\b')],
  ['c_free', v => v.says('free trial|for free|(start|try|get started|sign up)\\W+(\\w+\\W+){0,2}free')],
  ['c_demo', v => v.says('(book|request|get|watch) a demo|contact sales|talk to sales')],
  ['c_open_source', v => v.says('open[- ]source')],
  ['c_email_capture', v => /<input[^>]+type=["']?email/i.test(v.html)],
  ['c_security', v => v.says('\\bsecurity\\b|\\bSOC ?2\\b|\\bGDPR\\b|compliance')],
  ['c_community', v => v.says('\\bcommunity\\b|\\bdiscord\\b')],
  ['c_changelog', v => v.says("changelog|what'?s new|release notes")],
  ['c_developers', v => v.says('\\bAPIs?\\b|\\bSDKs?\\b', '') || v.says('\\bdevelopers?\\b')],
  ['c_mobile_app', v => v.says('App Store|Google Play|\\biOS\\b|\\bAndroid\\b', '')],
  ['c_newsletter', v => v.says('newsletter|\\bsubscribe\\b')],
  ['c_long', v => v.text.split(/\s+/).filter(Boolean).length > 800],
  ['c_templates', v => v.says('\\btemplates?\\b|marketplace')],

  ['d_dark_default', darkByDefault],
  ['d_dark_support', v => v.has('prefers-color-scheme\\s*:\\s*dark'), true],
  ['d_video', v => /<video\b/i.test(v.html)],
  ['d_gradients', v => v.count('(linear|radial|conic)-gradient\\(') >= 5, true],
  ['d_glass', v => v.has('backdrop-filter'), true],
  ['d_variable_font', v => v.has('font-variation-settings|font-weight:\\s*\\d{3}\\s+\\d{3}'), true],
  ['d_grid', v => v.has('display:\\s*(inline-)?grid'), true],
  ['d_tokens', v => v.count('var\\(--') >= 100, true],
  ['d_fluid_type', v => v.has('\\bclamp\\('), true],
  ['d_round', v => v.has('border-radius:\\s*(1[2-9]|[2-9]\\d|\\d{3,})px|border-radius:\\s*(\\.[7-9]\\d*|0\\.[7-9]\\d*|[1-9]\\d*(\\.\\d+)?)rem'), true],
  ['d_motion', v => v.count('@keyframes') >= 8, true],
  ['d_modern_color', v => v.has('\\bokl(ch|ab)\\(|color-mix\\(|display-p3'), true],
  ['d_container_queries', v => v.has('@container\\b'), true],
  ['d_has_selector', v => v.has(':has\\('), true],
  ['d_scroll_motion', v => v.has('animation-timeline|view-transition|scroll-timeline'), true],
  ['d_serif', serifFont, true],
  ['d_modern_images', v => v.has('\\.avif\\b|\\.webp\\b|image/avif|image/webp'), true],
  ['d_canvas', v => /<canvas\b/i.test(v.html)],
  ['d_svg_heavy', v => (v.html.match(/<svg\b/gi) || []).length >= 10],
  ['d_layers', v => v.has('@layer\\b'), true],
  ['d_sticky', v => v.has('position:\\s*(-webkit-)?sticky'), true],
  ['d_aspect_ratio', v => v.has('aspect-ratio\\s*:'), true],
];

export const FROM_STYLES = new Set(RULES.filter(rule => rule[2]).map(rule => rule[0]));

export function english(html) {
  const lang = html.match(/<html\b[^>]*\blang=["']?([a-zA-Z-]+)/i);
  return !lang || lang[1].toLowerCase().startsWith('en');
}

export function extract(html, css) {
  const v = view(html, css);
  return Object.fromEntries(RULES.map(([id, rule]) => [id, rule(v) ? 1 : 0]));
}
