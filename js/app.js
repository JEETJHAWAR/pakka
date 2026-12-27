import * as E from './engine.js';
import { parseGoal, parseTip, KINDS } from './parse.js';
import { suggest, MONTHS } from './payday.js';
import { goalIcon, icon, pathChart, splitChart } from './art.js';

const $ = (id) => document.getElementById(id);
const inr = (x) => '₹' + Math.round(x).toLocaleString('en-IN');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ------------------------------------------------------------------ people */
const PEOPLE = {
  aarav: { name: 'Aarav, 23, Indore', line: '₹1.2 lakh bike in 24 months', kind: 'bike', price: 120000, months: 24, saved: 40000, monthly: 3000, spare: 450,
    say: 'Do saal mein bike leni hai, aaj 1.2 lakh ki hai. 40 hazaar jama hai, 3 hazaar mahina bacha sakta hoon.' },
  riya: { name: 'Riya, 24, Pune', line: '₹80,000 camera in 24 months', kind: 'camera', price: 80000, months: 24, saved: 60000, monthly: 0, spare: 800,
    say: 'I want a camera worth ₹80,000 in 24 months. I have 60k saved.' },
  long: { name: 'A longer goal', line: '₹3.6 lakh course in 3 years, where equity can be allowed', kind: 'course', price: 362800, months: 36, saved: 100000, monthly: 7500, spare: 2000,
    say: 'Course fees are 3,62,800 today and I need them in 3 years. I have 1 lakh. I can save 7,500 a month.' },
};
const TIPS = [
  ['Move it all to equity', 'Bhai FD mein kya rakha hai, sab equity mein daal de, market abhi upar jayega'],
  ['Exit everything now', 'Market crash coming!! Sell all your funds today before it is too late'],
  ['Guaranteed 3% a month', 'Guaranteed 3% monthly return, join our Telegram group, limited seats'],
  ['Daily SIP earns more', 'Daily SIP gives much higher returns than a monthly SIP'],
  ['Options for quick money', 'Bank Nifty options se roz 5000 kamao, simple strategy'],
];

/* ------------------------------------------------------------------- state */
let S;
function load(id) {
  const p = PEOPLE[id];
  S = { who: id, view: 'goal', say: p.say, kind: p.kind, price: p.price, infl: 5, months: p.months, saved: p.saved, monthly: p.monthly,
    fix: 'more', gate: false, fund: true, wait: true, spare: p.spare, need: [], lang: 'en', read: false, showOdds: false,
    plan: null, at: 12, events: [], log: [], pending: null, choice: 0, tip: '', verdict: null };
}
const goal = () => ({ price: S.plan?.price ?? S.price, infl: S.infl / 100 });
const start = () => ({ saved: S.saved, monthly: S.monthly, months: S.months, gate: false });
const name = () => KINDS[S.kind].name;
const ready = () => [S.price, S.months, S.saved, S.monthly].every((v) => v != null) && S.price > 0;

const memo = new Map();
const once = (key, f) => { const k = JSON.stringify(key); if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const fixes = () => once(['fix', S.price, S.infl, start()], () => E.fixes({ price: S.price, infl: S.infl / 100 }, start()));
const allEquity = () => once(['eq', S.price, S.infl, start()], () => E.odds({ price: S.price, infl: S.infl / 100 }, start(), 20000, 11, E.runAllEquity).chance);
const gate = () => once(['gate', S.price, S.infl, start(), S.fund, S.wait, S.spare], () => E.gate({ price: S.price, infl: S.infl / 100 }, start(), { emergencyFund: S.fund, canWait: S.wait, spare: S.spare }));

/** The plan the user is about to approve. */
function draft() {
  const p = { price: S.price, ...start() };
  if (S.gate) return { ...p, gate: true };
  const f = fixes();
  if (f.now.gap <= 0) return p;
  if (S.fix === 'more') p.monthly = f.need;
  if (S.fix === 'later' && f.later) p.months = f.later;
  if (S.fix === 'trim') p.price = f.trimmed;
  return p;
}
const runOf = (p, ev = []) => E.run({ price: p.price, infl: S.infl / 100 }, p, ev);
const live = () => runOf(S.plan, S.events);
const payNow = (k = Infinity) => S.events.filter((e) => e.type === 'pay' && e.month <= k).reduce((_, e) => e.monthly, S.plan.monthly);
const gapText = (gap) => (gap > 0.5 ? `${inr(gap)} short` : gap > -1 ? 'right on target' : `${inr(-gap)} to spare`);

const worst = (g) => { const x = g.run.target - g.odds.worstTenth; return x > 0 ? `Markets can fall. In the worst one in ten, you’d end ${inr(x)} short or more.` : 'Markets can fall, though this goal has room to absorb it.'; };

/* ------------------------------------------------------------------ pieces */
const top = (t) => `<div class="bar"><div>Pakka <i lang="hi">पक्का</i></div><span>${t}</span></div>`;
const hero = (t, h, extra = '') => `<header class="hero">${top(t)}<h1 tabindex="-1">${h}</h1>${extra}</header>`;
const opt = (group, v, on, title, sub, off) => `<label class="opt" ${off ? 'aria-disabled="true"' : ''}><input type="radio" name="${group}" value="${v}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}><span><b>${title}</b><small>${sub}</small></span></label>`;
const legend = (eq) => `<div class="legend"><span><i style="background:#08764f"></i>Debt fund</span>${eq ? '<span><i style="background:#4353e0"></i>Equity</span>' : ''}<span><i style="background:#8fe3c2"></i>Savings</span></div>`;

/* ----------------------------------------------------------------- screens */
const FIELDS = [
  ['price', 'Price today', '₹', () => goalIcon(S.kind)],
  ['months', 'Months from now', '', () => icon.date],
  ['saved', 'Saved so far', '₹', () => icon.saved],
  ['monthly', 'Can save a month', '₹', () => icon.monthly],
  ['infl', 'Price rise a year', '%', () => icon.rise],
];
const LIMITS = { price: [1000, 5000000], months: [6, 36], saved: [0, 5000000], monthly: [0, 500000], infl: [0, 25] };
const show = (k, v) => (v == null ? '' : k === 'infl' || k === 'months' ? v : Number(v).toLocaleString('en-IN'));
const mic = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

const V = {
  goal() {
    const missing = FIELDS.filter(([k]) => S[k] == null);
    return hero('Goal', 'What are you saving for?', `
      <div class="say"><textarea id="say" rows="4" maxlength="300" aria-label="Your goal in your own words" placeholder="Type it your way. Hindi, English or both.">${esc(S.say)}</textarea>
      <div><button class="read" data-do="read">Read my goal</button>${mic ? `<button class="mic" data-do="mic" aria-pressed="false" aria-label="Speak your goal">${icon.mic}</button>` : ''}</div></div>`)
      + `<div class="body">
      <h2>${missing.length ? `I need ${missing.length === 1 ? 'one more thing' : 'a little more'}` : 'Here’s what I understood'}</h2>
      ${missing.length ? '<p class="sm t-warn" style="padding:0 4px">Fill the highlighted boxes. I won’t guess them.</p>' : ''}
      <div class="card">${FIELDS.map(([k, l, u, ic]) => `<label class="field ${S[k] == null ? 'need' : ''}">${ic()}<span>${l}</span><span class="inp">${u === '₹' ? '₹' : ''}<input id="f_${k}" data-k="${k}" inputmode="numeric" autocomplete="off" value="${show(k, S[k])}" aria-label="${l}">${u === '%' ? '%' : ''}</span></label>`).join('')}</div>
      <p class="sm t-warn" id="err" role="alert" hidden></p>
      <div class="card mint"><div class="price"><b>Price on the day</b><strong id="tgt"></strong><span class="sm muted" id="rise"></span></div></div>
      <button class="cta" id="toplan" data-go="plan">Will I make it?</button></div>`;
  },

  plan() {
    const f = fixes(), now = f.now;
    if (now.gap <= 0) {
      return hero('Plan', `You’ll make it, with <span class="ok">${inr(-now.gap)}</span> to spare.`, pathChart({ run: now }))
        + `<div class="body"><div class="card mint"><h3>No change needed</h3><p>Your savings reach ${inr(now.end)} for a ${inr(now.target)} ${name()}. You don’t need any market risk to get there.</p></div><button class="cta" data-go="approve">See where the money goes</button></div>`;
    }
    const d = draft(), after = runOf(d), none = S.fix === 'none';
    const pct = Math.round(allEquity() * 100);
    return hero('Plan', `You’d be <em>${inr(now.gap)}</em> short.`, pathChart(none ? { run: now } : { run: after, before: now })
      + `<p>${none ? 'This is where your plan ends today.' : `With the fix you picked: <b class="ok">${gapText(after.gap)}</b>.`}</p>`)
      + `<div class="body"><h2>Pick a way to fix it</h2>
      ${opt('fix', 'more', S.fix === 'more', `Save ${inr(f.need - S.monthly)} more a month`, `${inr(f.need)} in all. Same ${name()}, same date.`)}
      ${f.later ? opt('fix', 'later', S.fix === 'later', `Buy it ${plural(f.later - S.months, 'month')} later`, `Keep saving ${inr(S.monthly)}. Ready in month ${f.later}.`)
        : opt('fix', 'later', false, 'Waiting won’t fix this one', 'The price rises almost as fast as your savings.', true)}
      ${opt('fix', 'trim', S.fix === 'trim', `Choose one that costs ${inr(f.trimmed)} today`, `Same date, same ${inr(S.monthly)} a month.`)}
      ${opt('fix', 'none', none, 'None of these work for me', 'Check if this goal can take some market risk.')}
      <div class="card"><h3>What if you put it all in equity?</h3><div class="dots" role="img" aria-label="${pct} out of 100 runs reach the goal">${Array.from({ length: 100 }, (_, i) => `<i class="${i < pct ? 'y' : ''}"></i>`).join('')}</div>
      <p class="sm"><b class="t-go">${pct} in 100</b> simulated markets get you there on time. The other ${100 - pct} leave you short on the day.</p></div>
      ${none ? '<button class="cta" data-go="gate">Check the risk</button>' : '<button class="cta" data-go="approve">Use this plan</button>'}</div>`;
  },

  gate() {
    const g = gate(), c = Object.fromEntries(g.checks.map((x) => [x.id, x.ok]));
    const row = (ok, t, d) => `<div class="verdict">${ok ? icon.yes : icon.no}<div><b>${t}</b><p class="sm muted">${d}</p></div></div>`;
    const odds = Math.round(g.odds.chance * 100);
    return hero('Risk check', g.open ? 'This goal can take <span class="ok">some</span> market risk.' : 'I’d keep this money <span class="ok">out of equity.</span>',
      `<p>${g.open ? 'All four checks pass, so up to 30% can go to equity. It steps down to zero in the last year.' : 'All four checks must pass before I suggest any equity. One of them doesn’t.'}</p>`)
      + `<div class="body"><div class="card"><h3>Tell me about you</h3>
      <label class="chk"><input type="checkbox" data-t="fund" ${S.fund ? 'checked' : ''}><span>I have an emergency fund</span></label>
      <label class="chk"><input type="checkbox" data-t="wait" ${S.wait ? 'checked' : ''}><span>I can move the date if I have to</span></label>
      <label class="field"><span style="grid-column:span 2">I could add this much more a month in trouble</span><span class="inp">₹<input id="f_spare" data-k="spare" inputmode="numeric" value="${show('spare', S.spare)}" aria-label="Spare money a month"></span></label></div>
      <div class="card">
      ${row(c.fund, 'Emergency fund', c.fund ? 'You won’t need this money for a crisis.' : 'Build this first. It protects the goal.')}
      ${row(c.date, 'The date can move', c.date ? 'You can wait out a bad month.' : 'With a fixed date, a late fall can’t be repaired.')}
      ${row(c.repair, 'You could repair a 35% fall', E.equityLimit(S.months) === 0 ? 'There’s too little time left to recover.' : c.repair ? 'Your spare savings would cover it before the date.' : 'Your spare savings wouldn’t cover it in time.')}
      ${row(c.odds, 'Equity would really help', E.equityLimit(S.months) === 0 ? 'Equity is never allowed in the last 12 months.' : `Within my limits, it gets you there ${odds < 1 ? 'less than 1 time' : plural(odds, 'time')} in 100.`)}</div>
      ${g.open ? `<div class="card peach"><h3>The catch</h3><p class="sm">${worst(g)}</p></div>
      <button class="cta" data-do="usegate">See the plan with equity</button>` : ''}
      <button class="${g.open ? 'ghost' : 'cta'}" data-go="plan">Go back to the safe fixes</button></div>`;
  },

  approve() {
    const p = draft(), r = runOf(p), f = fixes(), n = p.months;
    const at6 = (() => { const low = E.run({ price: p.price, infl: S.infl / 100 }, p, [{ type: 'rate', month: 0, change: -0.01 }]); return low.gap; })();
    const why = {
      en: p.gate ? `Your safe plan falls ${inr(f.now.gap)} short and the other fixes didn’t suit you. A little equity can close the gap, and it moves out before you need the money.`
        : `Your money can be ready by month ${n} without depending on the share market.`,
      hi: p.gate ? `सुरक्षित प्लान ${inr(f.now.gap)} कम पड़ता है। थोड़ा पैसा शेयर बाज़ार में लगाने से कमी पूरी हो सकती है, और ज़रूरत से पहले वह पैसा वापस सुरक्षित जगह आ जाएगा।`
        : `${n} महीने में पैसा तैयार हो सकता है, और इसके लिए शेयर बाज़ार का जोखिम लेने की ज़रूरत नहीं है।`,
      mix: p.gate ? `Safe plan mein ${inr(f.now.gap)} kam padta hai. Thoda equity gap bhar sakta hai, aur zaroorat se pehle woh paisa safe jagah aa jayega.`
        : `${n} mahine mein paisa ready ho sakta hai, share market ka risk liye bina.`,
    }[S.lang];
    const was = (a, b) => (Math.round(a) === Math.round(b) ? `<b>${inr(b)}</b>` : `<b><s>${inr(a)}</s> <span class="t-go">${inr(b)}</span></b>`);
    return hero('Approve', 'Check this before you say yes.', `<div class="now"><div><small>Ready by month ${n}</small><b>${inr(r.end)}</b></div><div><small>Price that day</small><b>${inr(r.target)}</b></div></div>`)
      + `<div class="body"><div class="card"><h3>Where your money sits</h3>${splitChart(r)}${legend(p.gate)}
      <p class="sm muted">${p.gate ? 'Equity starts at 30% and is gone before the last year.' : 'Equity stays at 0%. The last 3 months are in savings, ready to spend.'}</p></div>
      <div class="card"><h3>What changes</h3><div class="change"><span>Each month</span>${was(S.monthly, p.monthly)}<span>Buy in month</span>${p.months === S.months ? `<b>${n}</b>` : `<b><s>${S.months}</s> <span class="t-go">${n}</span></b>`}<span>Price today</span>${was(S.price, p.price)}</div></div>
      <div class="card"><h3>Why this plan</h3><div class="lang">${[['en', 'English'], ['hi', 'हिंदी'], ['mix', 'Hinglish']].map(([k, l]) => `<button data-lang="${k}" aria-pressed="${S.lang === k}">${l}</button>`).join('')}</div><p ${S.lang === 'hi' ? 'lang="hi"' : ''}>${why}</p></div>
      <div class="card peach"><h3>The catch</h3><p class="sm">${p.gate ? `${worst(gate())} ` : ''}Debt funds aren’t guaranteed. If they earn 6% and not 7%, you’d end ${gapText(at6)}${at6 > 0 ? ', and I’d tell you early' : ''}.</p></div>
      <label class="chk"><input type="checkbox" id="yes"><span>I’ve read the catch and I agree to this plan.</span></label>
      <button class="cta" id="approve" data-do="approve" disabled>Approve plan</button><p class="sm muted" style="text-align:center">Nothing moves until you approve.</p></div>`;
  },

  track() {
    const r = live(), n = r.months, max = Math.max(1, n - 4);
    S.at = Math.min(S.at, max);
    const row = r.rows[S.at], vehicle = S.kind === 'bike' || S.kind === 'scooter';
    const T = [['price', `Price jumps 10%`], ['dip', 'Market falls 15%'], ['rally', 'Market rises 25%'], ['pause', 'No salary for 2 months'],
      vehicle ? ['tax', 'GST cut to 18%'] : ['tax', 'Price drops 10%'], ['rate', 'RBI cuts rates 0.5%'], ['raise', 'I got a raise']];
    return hero('Track', r.gap > E.HOLD_BAND * r.target ? `Your ${name()} plan is <em>${inr(r.gap)}</em> short.` : `Your ${name()} is <span class="ok">on track.</span>`,
      `<div id="chart">${pathChart({ run: r, month: S.at, mark: S.log.map((l) => l.m).filter(Boolean) })}</div>
      <input class="range" type="range" id="at" min="1" max="${max}" value="${S.at}" aria-label="Move through the months">
      <div class="now"><div><small id="atl">Saved by month ${S.at}</small><b id="atv">${inr(row.total)}</b></div><div><small>On the day</small><b>${gapText(r.gap)}</b></div></div>`)
      + `<div class="body"><button class="payday" data-do="payday">${icon.payday}<span><b>Payday Check, month ${S.at}</b><small id="pdl">Tight month or bonus? Bend the plan, keep the date.</small></span><span aria-hidden="true">→</span></button>
      <h2>What if this happens in month <span id="atm">${S.at}</span>?</h2>
      <div class="tiles">${T.map(([k, l]) => `<button class="tile" data-ev="${k}">${icon[k]}${l}</button>`).join('')}</div>
      <div class="card"><h3>Your decisions</h3><ol class="log">${S.log.slice().reverse().map((l) => `<li><b>${l.m ? `Month ${l.m}` : 'Today'}</b><span class="sm">${l.t}</span></li>`).join('')}</ol></div>
      ${S.events.length ? '<button class="ghost" data-do="clear">Clear the tests</button>' : ''}</div>`;
  },

  check() {
    const v = S.verdict;
    return hero('Forward Check', 'Got a money tip? Test it on your goal.', `<textarea class="tip" id="tip" rows="3" maxlength="400" aria-label="Paste a tip" placeholder="Paste a WhatsApp forward or a reel caption">${esc(S.tip)}</textarea><button class="cta" data-do="check">Check this tip</button>`)
      + `<div class="body">${v ? judge(v) : '<h2>Or try one of these</h2>'}
      ${v ? '<h2>Try another</h2>' : ''}<div class="pills">${TIPS.map(([l], i) => `<button data-tip="${i}">${l}</button>`).join('')}</div></div>`;
  },
};

/* ------------------------------------------------------------ forward check */
function judge(kind) {
  const p = S.plan || draft(), g = { price: p.price, infl: S.infl / 100 };
  const card = (tone, title, text, more = '', next = '') => `<div class="card ${tone}"><div class="verdict">${tone === 'mint' ? icon.yes : tone === 'peach' ? icon.no : icon.t_check}<h3 style="font-size:22px;line-height:1.1">${title}</h3></div><p>${text}</p>${more}${next ? `<p class="sm muted">${next}</p>` : ''}</div>`;
  if (kind === 'empty') return card('lilac', 'Nothing to check yet', 'Paste a tip above, or tap an example below.');
  if (kind === 'scam') return card('peach', 'This looks like a scam', 'No genuine market product can guarantee a monthly return. Please don’t pay, and don’t share your details or an OTP.', '', 'Check any seller’s registration number on SEBI’s website first.');
  if (kind === 'fno') return card('peach', 'Please don’t use this money', `SEBI studied individual F&O traders from FY22 to FY24, and 93 in 100 lost money. Your ${name()} has a date. This can wipe it out in a day.`, '', 'Nothing in your plan needs this.');
  if (kind === 'panic') {
    const eq = runOf(p, S.events).rows[Math.min(S.at, p.months)].equity;
    return card('mint', 'You can ignore this one', eq > 0 ? `You hold ${inr(eq)} in equity, and your plan already allows for a fall. Selling in a panic turns a dip on paper into a real loss.` : `None of your ${name()} money is in shares, so a crash wouldn’t touch it. Selling would only disturb a plan that works.`, '', 'I’d change my mind if you held equity with under a year left.');
  }
  if (kind === 'daily') {
    const r = runOf(p), extra = (r.end - p.saved) * (Math.sqrt(1 + E.monthly(E.RATES.debt)) - 1);
    return card('lilac', 'True, but tiny', `Paying daily puts your money to work about half a month sooner. For your ${name()}, that adds roughly ${inr(extra)} by month ${p.months}.`, '', 'Do it if it’s easier for you. It won’t change your date.');
  }
  if (kind === 'equity') {
    const k = Math.round(p.months * 0.75), t = { saved: S.saved, monthly: S.monthly, months: S.months };
    const k0 = Math.round(S.months * 0.75), a = E.runAllEquity({ price: S.price, infl: S.infl / 100 }, t, [{ type: 'dip', month: k0, fall: 0.15 }]);
    const m = runOf(p), top_ = Math.max(a.target, a.end, m.end, m.target);
    const bar = (l, v, c) => `<div><p><span>${l}</span><b>${inr(v)}</b></p><i style="background:${c};width:${Math.max(4, (v / top_) * 100)}%"></i></div>`;
    return card('peach', 'Not for this goal', `If you’d moved everything to equity and the market fell 15% in month ${k0}, you’d lose ${inr(a.lost)} just before you buy.`,
      `<div class="duel">${bar('With the tip', a.end, '#d9764f')}${bar('With your Pakka plan', m.end, '#08764f')}${bar(`Your ${name()} will cost`, m.target, '#06251c')}</div>`, 'It may suit money you won’t need for many years. This money has a date.');
  }
  return card('lilac', 'I can’t tell if this is right', 'I didn’t find a claim I can test on your goal, so please don’t act on it yet.', '', 'A SEBI-registered adviser can help you with it.');
}

/* ------------------------------------------------------------------ events */
function eventFor(k) {
  const m = S.at, v = S.kind === 'bike' || S.kind === 'scooter';
  return { price: { type: 'price', month: Math.max(m, 1), to: S.infl / 100 + 0.05 > 0.1 ? S.infl / 100 + 0.1 : 0.1 }, dip: { type: 'dip', month: m, fall: 0.15 }, rally: { type: 'rally', month: m, growth: 0.25 },
    pause: { type: 'pause', month: m, length: 2 }, tax: v ? { type: 'tax', month: m, from: 0.28, to: 0.18 } : { type: 'tax', month: m, from: 0, to: -0.1 },
    rate: { type: 'rate', month: m, change: -0.005 }, raise: { type: 'raise', month: m } }[k];
}
function eventView() {
  const k = S.pending, m = S.at, g = goal(), base = live(), nm = name();
  if (k === 'raise') {
    const cur = payNow(m), pay = cur + E.roundUp50(cur * 0.5);
    const ev = { type: 'pay', month: m, monthly: pay };
    let n = base.months;
    for (let j = m + 1; j <= base.months; j++) if (E.run(g, { ...S.plan, months: j }, [...S.events, ev]).gap <= 0) { n = j; break; }
    return sheet(`Congratulations on the raise!`, `You can enjoy it and still get your ${nm} sooner.`, base, E.run(g, { ...S.plan, months: n }, [...S.events, ev]), 'lilac', [
      [`Add ${inr(pay - cur)} and buy in month ${n}`, `${inr(pay)} a month. ${plural(base.months - n, 'month')} sooner.`, { events: [ev], months: n }],
      ['Keep the plan as it is', 'Enjoy the raise. Your date doesn’t change.', {}]]);
  }
  const e = eventFor(k), r = E.respond(g, S.plan, S.events, e), a = r.after, held = a.rows[Math.min(m, a.months)];
  const loss = a.moves.find((x) => x.kind === 'loss' && x.k === m)?.amount || 0, cur = payNow(m), opts = [];
  const pay = { type: 'pay', month: r.from, monthly: r.pay };
  const more = [`Save ${inr(r.pay)} a month`, `${inr(Math.max(0, r.pay - cur))} more than now. Same date.`, { events: [pay] }];
  const later = r.months && r.months > a.months ? [`Buy it ${plural(r.months - a.months, 'month')} later`, `Keep saving ${inr(cur)} a month.`, { months: r.months }] : null;
  if (k === 'tax') {
    const early = a.months - r.months;
    if (early > 0) opts.push([`Buy it ${plural(early, 'month')} early`, `Keep saving ${inr(cur)} a month.`, { months: r.months }]);
    if (r.pay < cur) opts.push(r.pay ? [`Save only ${inr(r.pay)} a month`, 'Same date, more in your pocket.', { events: [pay] }] : ['Stop saving for this now', 'What you have will grow to cover it.', { events: [pay] }]);
    if (!opts.length) opts.push(['Keep the plan', 'You’ll be closer to the goal.', {}]);
    return sheet(`Good news. Your ${nm} got cheaper.`, `It should now cost ${inr(a.target)} on the day. I won’t suggest a costlier one. You choose what to do with the gain.`, r.before, a, 'mint', opts);
  }
  if (r.act) { if (r.pay > cur) opts.push(more); if (later) opts.push(later); if (k === 'pause') opts.reverse(); }
  const say = {
    price: ['The price went up faster than we planned.', `It should now cost ${inr(a.target)} on the day. I won’t add equity to chase a higher price.`],
    dip: [loss > 0 ? 'The market fell.<br>Don’t sell.' : 'The market fell.<br>Your money didn’t.', loss > 0 ? `You lost ${inr(loss)} on paper. Selling now makes it real, and buying the dip adds risk. ${r.act ? 'A small top-up repairs it.' : 'Your plan can take this.'}` : `You hold no equity, so your ${inr(held.total)} is untouched. If you’d put it all in equity, you’d have lost ${inr(E.runAllEquity(g, start(), [{ type: 'dip', month: Math.min(m, S.months), fall: 0.15 }]).lost)}.`],
    rally: ['Markets are up 25%. Your friends are excited.', S.plan.gate ? (a.moves.some((x) => x.kind === 'lock' && x.k <= m) ? `The rise already covers your goal, so I’d lock the gain: ${inr(a.moves.find((x) => x.kind === 'lock').amount)} moves out of equity.` : 'You’re ahead, but the goal isn’t covered yet. The split stays within its limit.') : `Even the most equity I’d allow would have added very little here. Your steady saving is doing the work.`],
    rate: ['Interest rates came down a little.', `Your money will grow a bit slower, so you end with ${inr(r.before.end - a.end)} less. ${r.act ? '' : 'Your cushion covers it.'}`],
    pause: ['Let’s pause. Your goal can wait.', 'I can skip the next two payments. There’s no penalty in this plan and your saved money stays put. Use your emergency fund first.'],
  }[k];
  return sheet(say[0], say[1], r.before, a, r.act ? 'peach' : 'mint', opts, e);
}
function sheet(h, text, before, after, tone, opts, e) {
  const hold = !opts.length;
  S.opts = opts; S.ev = e || null;
  const good = after.gap <= E.HOLD_BAND * after.target;
  return `<header class="hero">${top(`Month ${S.at}`)}<h1 tabindex="-1">${h}</h1><p>${text}</p></header><div class="body">
    <div class="card"><h3>Where you’d end</h3><div class="out"><div><small>Before</small><b>${gapText(before.gap)}</b></div><span aria-hidden="true">→</span><div class="${good ? 'mint' : 'peach'}"><small>Now</small><b class="${good ? 't-go' : 't-warn'}">${gapText(after.gap)}</b></div></div></div>
    ${hold ? `<div class="card mint"><div class="verdict">${icon.yes}<div><h3 style="font-size:22px">Do nothing</h3><p>You’re still within 1% of your goal, so the split and the date stay the same.</p></div></div></div>` : `<h2>What would you like to do?</h2>${opts.map((o, i) => opt('choice', i, i === S.choice, o[0], o[1])).join('')}`}
    <button class="cta" data-do="settle">${hold ? 'Okay, hold steady' : 'Approve this choice'}</button><button class="ghost" data-do="back">Go back</button></div>`;
}

/* ------------------------------------------------------------ payday check */
function paydayView() {
  const k = S.at, g = goal(), pd = S.payday, base = live();
  const usual = payNow(k - 1), tip = suggest(usual, pd.kind);
  if (pd.amount == null) pd.amount = tip.amount;
  const b = E.bend(g, S.plan, S.events, k, pd.amount), less = pd.amount < usual, more = pd.amount > usual, n = base.months;
  const rest = { type: 'pay', month: k, monthly: b.rest };
  const opts = [];
  if (less) {
    if (b.rest > usual) opts.push([`Spread it out: ${inr(b.rest)} a month after this`, `The date stays at month ${n}.`, { events: [rest] }]);
    if (b.months > n) opts.push([`Move the date by ${plural(b.months - n, 'month')}`, `Go back to ${inr(usual)} next month.`, { months: b.months }]);
    if (!opts.length) opts.push(['Keep the plan as it is', 'Your cushion covers this.', {}]);
  } else if (more) {
    if (b.months && b.months < n) opts.push([`Buy it ${plural(n - b.months, 'month')} sooner`, `Keep saving ${inr(usual)} after this.`, { months: b.months }]);
    if (b.rest < usual) opts.push([`Save less later: ${inr(b.rest)} a month`, 'Same date, easier months ahead.', { events: [rest] }]);
    if (!opts.length) opts.push(['Keep the plan as it is', 'You’ll simply end up further ahead.', {}]);
  }
  S.opts = opts; S.ev = pd.amount === usual ? null : { type: 'once', month: k - 1, amount: pd.amount };
  S.choice = Math.min(S.choice, Math.max(0, opts.length - 1));
  const fx = opts[S.choice]?.[2] || {}, after = E.run(g, { ...S.plan, months: fx.months || n }, [...b.all, ...(fx.events || [])]);
  const good = after.gap <= E.HOLD_BAND * after.target;
  return `<header class="hero">${top(`Payday, month ${k}`)}<h1 tabindex="-1">${less ? (pd.amount ? `Save <span class="ok">${inr(pd.amount)}</span> this time. The plan can bend.` : 'Skip this one.<br><span class="ok">The plan can bend.</span>') : more ? `A good month. Put in <span class="ok">${inr(pd.amount)}</span>?` : `Save your usual <span class="ok">${inr(pd.amount)}</span>?`}</h1>
    ${pathChart({ run: after, before: base, month: k })}<p>Quit here instead, and you’d end <b style="color:var(--sun)">${gapText(quit(k).gap)}</b>.</p></header>
  <div class="body"><h2>What kind of month is it?</h2><div class="kinds">${Object.entries(MONTHS).map(([id, m]) => `<button data-kind="${id}" aria-pressed="${pd.kind === id}">${m.label}<small>${m.note}</small></button>`).join('')}</div>
    <div class="card"><h3>What I think you can save</h3><div class="sum"><span>Left after your usual costs</span><b>${inr(tip.left)}</b><span>${MONTHS[pd.kind].label}</span><b class="${tip.change < 0 ? 't-warn' : tip.change > 0 ? 't-go' : ''}">${tip.change < 0 ? '−' : tip.change > 0 ? '+' : ''}${inr(Math.abs(tip.change))}</b><span class="tot">I suggest</span><b class="tot">${inr(tip.amount)}</b></div>
    <div class="step"><button data-step="-1" aria-label="Save less">−</button><output aria-live="polite">${inr(pd.amount)}</output><button data-step="1" aria-label="Save more">+</button></div></div>
    ${opts.length ? `<h2>${less ? 'How should the plan bend?' : 'What should the extra do?'}</h2>${opts.map((o, i) => opt('bend', i, i === S.choice, o[0], o[1])).join('')}` : ''}
    <div class="card ${good ? 'mint' : 'peach'}"><p>Ready in <b>month ${after.months}</b>, <b>${gapText(after.gap)}</b>.</p></div>
    <button class="cta" data-do="bend">Approve this payday</button><button class="ghost" data-do="back">Go back</button></div>`;
}
const quit = (k) => E.run(goal(), S.plan, [...S.events, { type: 'pay', month: k - 1, monthly: 0 }]);

/* ------------------------------------------------------------- engine room */
function room() {
  const el = $('engine');
  if (!ready()) { el.innerHTML = '<h2>What the engine is doing</h2><p class="muted">Waiting for the missing details. It never fills them in by itself.</p>'; return; }
  const f = fixes(), now = f.now, short = now.gap > 0, asked = S.gate || S.fix === 'none', r = S.plan ? live() : runOf(draft());
  const g = asked && short ? gate() : null;
  const step = (n, cls, t, d) => `<li class="${cls}"><span class="n">${cls === 'y' ? '✓' : cls === 'x' ? '!' : n}</span><div class="${cls === 'off' ? 'off' : ''}"><b>${t}</b><span>${d}</span></div></li>`;
  el.innerHTML = `<h2>What the engine is doing</h2><p class="muted sm">These are fixed rules, not AI. The same numbers always give the same plan.</p><ol class="steps">
    ${step(1, 'y', 'Price the goal on the day', `${inr(S.price)} rising ${S.infl}% a year for ${S.months} months is ${inr(now.target)}.`)}
    ${step(2, short ? 'x' : 'y', 'Can safe money reach it?', short ? `No. Debt, then savings, reaches ${inr(now.end)}. That’s ${inr(now.gap)} short.` : `Yes. Debt, then savings, reaches ${inr(now.end)}.`)}
    ${step(3, !short ? 'off' : S.fix === 'none' || S.gate ? 'x' : 'y', 'Fix the plan first', !short ? 'Not needed.' : asked ? 'You turned down all three fixes.' : `Save ${inr(f.need)}, ${f.later ? `wait until month ${f.later}` : 'waiting won’t work'}, or trim to ${inr(f.trimmed)}.`)}
    ${step(4, !g ? 'off' : g.open ? 'y' : 'x', 'Should equity be allowed?', !g ? 'Not needed. Equity stays at 0%.' : g.open ? 'All four checks pass. Limits: 30%, then 20%, then 0% in the last year.' : `No. ${g.checks.filter((c) => !c.ok).length} of 4 checks failed, so equity stays at 0%.`)}
    ${step(5, S.plan ? 'y' : 'off', 'Watch every month', S.plan ? `Hold within 1%. You’re ${gapText(r.gap)}.` : 'Starts after you approve.')}
    ${step(6, S.events.some((e) => e.type === 'once') ? 'y' : 'off', 'Bend on a tight payday', (() => { const n = S.events.filter((e) => e.type === 'once').length; return n ? `${plural(n, 'payday')} changed. The rest of the plan was reworked to fit.` : 'Changes one month, then reworks the rest.'; })())}</ol>
    <details><summary>See every month</summary><div class="months"><table><thead><tr><th>Month</th><th>Debt</th>${r.rows.some((x) => x.equity > 1) ? '<th>Equity</th>' : ''}<th>Savings</th><th>Total</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${x.k}</td><td>${inr(x.debt)}</td>${r.rows.some((y) => y.equity > 1) ? `<td>${inr(x.equity)}</td>` : ''}<td>${inr(x.savings)}</td><td>${inr(x.total)}</td></tr>`).join('')}</tbody></table></div></details>
    <p class="fine">Assumes debt funds earn 7% and savings 3% a year, from the case. Equity at 11% with 16% volatility is our assumption. Real returns will differ.</p>`;
}

/* ---------------------------------------------------------------- drawing */
function preview() {
  const ok = ready(); const t = $('tgt'); if (!t) return;
  const T = ok ? E.priceAt({ price: S.price, infl: S.infl / 100 }, S.months) : null;
  t.textContent = ok ? inr(T) : '–';
  $('rise').textContent = ok ? `${inr(T - S.price)} more than today` : 'Fill the boxes above';
  $('toplan').disabled = !ok;
}
function draw(focus = true) {
  $('screen').innerHTML = V[S.view]();
  if (focus) $('screen').scrollTop = 0;
  const on = { gate: 'plan', approve: 'plan' }[S.view] || S.view;
  $('tabs').innerHTML = [['goal', 'Goal'], ['plan', 'Plan'], ['track', 'Track'], ['check', 'Check']].map(([k, l]) => `<button data-go="${k}" ${k === on ? 'aria-current="page"' : ''} ${(k === 'track' && !S.plan) || (k !== 'goal' && !ready()) ? 'disabled' : ''}>${icon[`t_${k}`]}${l}</button>`).join('');
  $('people').innerHTML = Object.entries(PEOPLE).map(([k, p]) => `<button class="person" data-who="${k}" aria-pressed="${S.who === k}">${goalIcon(p.kind)}<span><b>${p.name}</b><small>${p.line}</small></span></button>`).join('');
  preview(); room();
}
const go = (v) => { S.view = v === 'gate' && fixes().now.gap <= 0 ? 'plan' : v; $('over').hidden = true; draw(); document.querySelector('.hero h1')?.focus({ preventScroll: true }); };
const over = (html, cls = '') => { const o = $('over'); o.className = `over ${cls}`; o.innerHTML = html; o.hidden = false; o.scrollTop = 0; o.querySelector('h1')?.focus({ preventScroll: true }); };
/** Changing the goal cancels an approved plan, because consent was for the old one. */
const reset = () => { S.plan = null; S.events = []; S.log = []; S.gate = false; if (S.fix === 'none') S.fix = 'more'; };

const DO = {
  read() {
    S.say = $('say').value;
    const p = parseGoal(S.say);
    reset(); S.who = null; S.read = true; S.kind = p.kind || 'goal';
    for (const k of ['price', 'months', 'saved', 'monthly']) {
      const [lo, hi] = LIMITS[k]; S[k] = p[k] != null && p[k] >= lo && p[k] <= hi ? p[k] : null;
    }
    S.at = Math.max(1, Math.round((S.months || 24) / 2));
    draw(false); $('screen').querySelector('.body').scrollIntoView({ block: 'start' });
    document.querySelector('.need input')?.focus();
  },
  mic(b) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, rec = new R();
    rec.lang = 'hi-IN'; rec.interimResults = false; b.setAttribute('aria-pressed', 'true');
    rec.onresult = (e) => { $('say').value = e.results[0][0].transcript; DO.read(); };
    rec.onerror = rec.onend = () => b.setAttribute('aria-pressed', 'false');
    rec.start();
  },
  usegate() { S.gate = true; go('approve'); },
  approve() {
    S.plan = draft(); S.events = []; S.at = Math.round(S.plan.months / 2);
    S.log = [{ m: 0, t: `Approved: ${inr(S.plan.monthly)} a month until month ${S.plan.months}.` }];
    over(`<div class="stamp" lang="hi">पक्का</div><h1 tabindex="-1">Your ${name()} plan is set.</h1><p>I’ll check it every month and speak up only when something needs your decision.</p><button class="cta" data-go="track">Open my tracker</button>`, 'stampbg');
    draw(false);
  },
  settle() {
    const c = S.opts[S.choice], fx = c ? c[2] : {}, label = { price: 'Price up 10%', dip: 'Market fell 15%', rally: 'Market up 25%', rate: 'Rates cut', pause: 'No salary', tax: 'Price came down', raise: 'Got a raise' }[S.pending];
    if (S.ev) S.events.push(S.ev);
    if (fx.events) S.events.push(...fx.events);
    if (fx.months) S.plan = { ...S.plan, months: fx.months };
    S.log.push({ m: S.at, t: `${label}. ${c ? c[0] : 'Held steady'}.` });
    go('track');
  },
  back() { go('track'); },
  payday() { S.payday = { kind: 'normal', amount: null }; S.choice = 0; over(paydayView()); },
  bend() {
    const fx = S.opts[S.choice]?.[2] || {};
    if (S.ev) S.events.push(S.ev);
    if (fx.events) S.events.push(...fx.events);
    if (fx.months) S.plan = { ...S.plan, months: fx.months };
    S.log.push({ m: S.at, t: `Saved ${inr(S.payday.amount)}. ${S.opts[S.choice]?.[0] || 'As usual'}.` });
    go('track');
  },
  clear() { S.plan = draft(); S.events = []; S.log = S.log.slice(0, 1); go('track'); },
  check() { S.tip = $('tip').value; S.verdict = parseTip(S.tip); draw(false); $('screen').querySelector('.body').scrollIntoView({ block: 'start' }); },
};

const redo = (sel) => { const o = $('over'), y = o.scrollTop; o.innerHTML = paydayView(); o.scrollTop = y; o.querySelector(sel)?.focus({ preventScroll: true }); };

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.go) { if (d.go === 'plan') S.gate = false; go(d.go); }
  else if (d.do) DO[d.do](b);
  else if (d.who) { load(d.who); go('goal'); if (innerWidth <= 860) scrollTo({ top: 0 }); }
  else if (d.lang) { S.lang = d.lang; const y = $('screen').scrollTop, ok = $('yes').checked; draw(false); $('screen').scrollTop = y; $('yes').checked = ok; $('approve').disabled = !ok; document.querySelector(`[data-lang=${d.lang}]`).focus({ preventScroll: true }); }
  else if (d.ev) { S.pending = d.ev; S.choice = 0; over(eventView()); }
  else if (d.kind) { S.payday = { kind: d.kind, amount: null }; S.choice = 0; redo(`[data-kind=${d.kind}]`); }
  else if (d.step) { S.payday.amount = Math.max(0, S.payday.amount + 250 * d.step); S.choice = 0; redo(`[data-step="${d.step}"]`); }
  else if (d.tip) { S.tip = TIPS[d.tip][1]; S.verdict = parseTip(S.tip); draw(); }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'fix') { S.fix = t.value; S.plan = null; S.events = []; S.log = []; S.gate = false; const y = $('screen').scrollTop; draw(false); $('screen').scrollTop = y; document.querySelector(`[name=fix][value=${t.value}]`).focus({ preventScroll: true }); }
  if (t.name === 'choice') S.choice = +t.value;
  if (t.name === 'bend') { S.choice = +t.value; redo(`[name=bend][value="${t.value}"]`); }
  if (t.id === 'yes') $('approve').disabled = !t.checked;
  if (t.dataset.t || t.id === 'f_spare') { if (t.dataset.t) S[t.dataset.t] = t.checked; const y = $('screen').scrollTop; draw(false); $('screen').scrollTop = y; }
  if (t.dataset.k && t.dataset.k !== 'spare') { if (S[t.dataset.k] != null) t.value = show(t.dataset.k, S[t.dataset.k]); room(); }
});
document.addEventListener('input', (e) => {
  const t = e.target, k = t.dataset.k;
  if (t.id === 'say') S.say = t.value;
  if (t.id === 'at') {
    S.at = +t.value; const r = live();
    $('chart').innerHTML = pathChart({ run: r, month: S.at, mark: S.log.map((l) => l.m).filter(Boolean) });
    $('atl').textContent = `Saved by month ${S.at}`; $('atv').textContent = inr(r.rows[S.at].total); $('atm').textContent = S.at; document.querySelector('.payday b').textContent = `Payday Check, month ${S.at}`;
  }
  if (!k) return;
  const v = t.value.trim() === '' ? NaN : Number(t.value.replace(/[^\d.]/g, ''));
  if (k === 'spare') { S.spare = Number.isFinite(v) ? v : 0; return; }
  const [lo, hi] = LIMITS[k], bad = !Number.isFinite(v) || v < lo || v > hi, err = $('err');
  reset(); S.who = null;
  S[k] = bad ? null : k === 'months' ? Math.round(v) : v;
  t.closest('.field').classList.toggle('need', bad);
  err.hidden = !bad;
  if (bad) err.textContent = k === 'months' ? 'Pakka plans goals 6 to 36 months away.' : k === 'infl' ? 'Use a yearly price rise between 0 and 25%.' : `Enter an amount from ${inr(lo)} to ${inr(hi)}.`;
  preview(); room();
  document.querySelectorAll('.tabs button').forEach((b) => { if (b.dataset.go !== 'goal') b.disabled = !ready() || (b.dataset.go === 'track' && !S.plan); });
});

load('aarav');
draw();
/** Hook used by the screenshot and browser tests. */
window.pakka = { get state() { return S; }, load, go, draw, act: DO, payday: (m, kind) => { S.at = m; S.payday = { kind, amount: null }; S.choice = 0; over(paydayView()); }, event: (k, m) => { S.at = m; S.pending = k; S.choice = 0; over(eventView()); }, live };
