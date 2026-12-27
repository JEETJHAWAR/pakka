/**
 * Reads a goal or a money tip written in English, Hinglish or Hindi.
 *
 * This is the part a language model does in the real product. The demo uses
 * plain rules so that it runs in the browser, needs no key and sends nothing
 * anywhere. Both have the same contract: return only what was found, and leave
 * the rest empty so the app can ask.
 */

const WORDS = {
  ek: 1, one: 1, 'एक': 1, do: 2, two: 2, 'दो': 2, teen: 3, three: 3, 'तीन': 3, char: 4, chaar: 4, four: 4, 'चार': 4,
  paanch: 5, panch: 5, five: 5, 'पांच': 5, 'पाँच': 5, chhe: 6, che: 6, six: 6, 'छह': 6, saat: 7, seven: 7, aath: 8, eight: 8,
  nau: 9, nine: 9, das: 10, ten: 10, 'दस': 10, barah: 12, twelve: 12, pandrah: 15, fifteen: 15, bees: 20, twenty: 20, 'बीस': 20,
  pachees: 25, tees: 30, thirty: 30, 'तीस': 30, chalis: 40, chalees: 40, forty: 40, 'चालीस': 40, pachas: 50, fifty: 50, 'पचास': 50,
  saath: 60, sixty: 60, sattar: 70, seventy: 70, assi: 80, eighty: 80, 'अस्सी': 80, nabbe: 90, ninety: 90, sau: 100,
  dedh: 1.5, 'डेढ़': 1.5, dhai: 2.5, 'ढाई': 2.5,
};
const LAKH = 'lakhs|lakh|lacs|lac|लाख|l';
const THOUSAND = 'hazaar|hazar|hajar|hajaar|thousand|हज़ार|हजार|k';
const YEAR = 'saalon|saal|sal|years|year|yrs|yr|साल';
const MONTH = 'mahinon|mahine|mahina|maheene|maheena|months|month|mths|महीनों|महीने|महीना|माह';

export const KINDS = {
  bike: { words: /bike|motorcycle|bullet|pulsar|royal enfield|बाइक/, name: 'bike', hi: 'बाइक' },
  scooter: { words: /scooty|scooter|activa|स्कूटी|स्कूटर/, name: 'scooter', hi: 'स्कूटर' },
  camera: { words: /camera|dslr|mirrorless|कैमरा/, name: 'camera', hi: 'कैमरा' },
  laptop: { words: /laptop|macbook|लैपटॉप/, name: 'laptop', hi: 'लैपटॉप' },
  phone: { words: /phone|iphone|mobile|फ़ोन|फोन/, name: 'phone', hi: 'फ़ोन' },
  trip: { words: /trip|travel|holiday|vacation|ghoom|goa|ladakh|bali|यात्रा/, name: 'trip', hi: 'ट्रिप' },
  wedding: { words: /wedding|shaadi|shadi|शादी/, name: 'wedding', hi: 'शादी' },
  course: { words: /course|degree|mba|masters|master’s|master's|college|coaching|fees|कोर्स|पढ़ाई/, name: 'course', hi: 'कोर्स' },
  goal: { words: /$^/, name: 'goal', hi: 'लक्ष्य' },
};

const tidy = (text) => text.toLowerCase().replace(/[\u0966-\u096f]/g, (d) => d.charCodeAt(0) - 0x966)
  .replace(/(\d),(?=\d)/g, '$1').replace(/₹|\brs\.?|\binr\b/g, ' ').replace(/\s+/g, ' ').trim();

export function parseGoal(text) {
  const s = tidy(text);
  const out = { kind: null, price: null, months: null, saved: null, monthly: null };
  for (const [k, v] of Object.entries(KINDS)) if (v.words.test(s)) { out.kind = k; break; }

  const num = `(\\d+(?:\\.\\d+)?|${Object.keys(WORDS).join('|')})`;
  const unit = `(${[LAKH, THOUSAND, YEAR, MONTH].join('|')})`;
  const re = new RegExp(`(?<![\\p{L}\\p{M}\\d.])${num}\\s*(?:${unit}(?![\\p{L}\\p{M}]))?`, 'gu');
  const is = (list, u) => new RegExp(`^(?:${list})$`, 'u').test(u || '');
  const amounts = [];
  let months = 0;
  for (const m of s.matchAll(re)) {
    const v = WORDS[m[1]] ?? parseFloat(m[1]);
    const end = m.index + m[0].length;
    if (is(YEAR, m[2])) { months += v * 12; continue; }
    if (is(MONTH, m[2]) && v <= 60) { months += v; continue; }
    if (is(MONTH, m[2])) { out.monthly ??= v; amounts.push({ v, at: m.index, end, used: true }); continue; }
    const scale = is(LAKH, m[2]) ? 1e5 : is(THOUSAND, m[2]) ? 1e3 : 1;
    if (v * scale < 100) continue;               // a stray number, not money
    amounts.push({ v: v * scale, at: m.index, end });
  }
  if (months) out.months = Math.round(months);

  // Look at the words around each amount, but never past the next amount.
  amounts.forEach((a, i) => {
    a.after = s.slice(a.end, Math.min(amounts[i + 1]?.at ?? s.length, a.end + 34));
    a.before = s.slice(Math.max(amounts[i - 1]?.end ?? 0, a.at - 26), a.at);
  });
  const MONTHLY = new RegExp(`^\\s*(?:/|a |per |every |each |har |हर |rupaye |रुपये |bucks )*\\s*(?:${MONTH}|pm\\b|p\\.m)`, 'u');
  const MONTHLY_BEFORE = new RegExp(`(?:every|each|har|per|monthly|हर)\\s*(?:${MONTH})?[^.]*$`, 'u');
  const HAVE = /jama|saved|already|in hand|mere paas|bachat|savings|जमा|मेरे पास|i have|i've|i’ve/;
  for (const a of amounts) {
    if (!out.monthly && (MONTHLY.test(a.after) || MONTHLY_BEFORE.test(a.before))) { out.monthly = a.v; a.used = true; }
  }
  for (const a of amounts) {
    if (a.used || out.saved != null) continue;
    if (HAVE.test(a.after.split(/[.,;।]/)[0]) || HAVE.test(a.before.split(/[.;।]/).pop())) { out.saved = a.v; a.used = true; }
  }
  const rest = amounts.filter((a) => !a.used).sort((a, b) => b.v - a.v);
  if (rest[0]) out.price = rest[0].v;
  if (out.saved == null && /(no|zero|kuch nahi|nothing).{0,12}(saved|savings|jama|bachat)|nothing saved/.test(s)) out.saved = 0;
  return out;
}

/** Finds the claim inside a forwarded tip. The engine then works out the effect. */
export function parseTip(text) {
  const s = tidy(text);
  if (!s) return 'empty';
  if (/guarante|assured|pakka return|fixed profit|double|telegram|limited seats|risk ?free|गारंटी/.test(s)) return 'scam';
  if (/\bf&o\b|futures|options?\b|intraday|call put|banknifty|bank nifty|leverage/.test(s)) return 'fno';
  if (/sell|exit|crash|nikal|bech|बेच/.test(s)) return 'panic';
  if (/daily sip|sip daily|roz.{0,8}sip|weekly sip/.test(s)) return 'daily';
  if (/equity|small ?cap|mid ?cap|stock|share|nifty|crypto|bitcoin|शेयर/.test(s)) return 'equity';
  return 'unknown';
}
