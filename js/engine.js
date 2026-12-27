/**
 * Pakka allocation engine.
 *
 * Every rupee the app shows comes from this file. There is no AI in here:
 * the same inputs always give the same plan.
 *
 * Conventions
 *   - Rates are yearly and compound yearly. Months use the equivalent monthly rate.
 *   - Money is added at the end of each month.
 *   - The last SAFE_MONTHS sit in a savings account, whatever the market does.
 */

export const RATES = { debt: 0.07, savings: 0.03, equity: 0.11, equityVol: 0.16 };
export const SAFE_MONTHS = 3;
export const HOLD_BAND = 0.01;      // within 1% of the goal: do nothing
export const DRIFT = 0.05;          // equity may drift 5 points over its limit
export const STRESS_FALL = 0.35;    // the fall a user must be able to repair
export const MIN_ODDS = 0.5;        // equity must give better than even odds

export const monthly = (yearly) => Math.pow(1 + yearly, 1 / 12) - 1;
export const roundUp50 = (x) => Math.max(0, Math.ceil((x - 1e-6) / 50) * 50) || 0;

/** The most equity allowed with this many months left. */
export function equityLimit(monthsLeft) {
  if (monthsLeft > 24) return 0.3;
  if (monthsLeft > 12) return 0.2;
  return 0;
}

/** What the goal costs in month k, including any price or tax events. */
export function priceAt(goal, k, events = []) {
  let p = goal.price * Math.pow(1 + goal.infl, k / 12);
  for (const e of events) {
    if (k < e.month) continue;
    if (e.type === 'price') p *= Math.pow((1 + e.to) / (1 + goal.infl), e.month / 12);
    if (e.type === 'tax') p *= (1 + e.to) / (1 + e.from);
  }
  return p;
}

/** Balance at month n if everything from month k on is debt, then savings. */
function safeFinish(balance, k, n, payment, debtRate) {
  let b = balance;
  for (let j = k + 1; j <= n; j++) {
    b = b * (1 + monthly(j > n - SAFE_MONTHS ? RATES.savings : debtRate(j))) + payment(j);
  }
  return b;
}

/**
 * Run a plan month by month.
 * plan:   { saved, monthly, months, gate }
 * events: [{ type, month, ...}] where type is
 *         dip | rally | price | tax | rate | pause | pay (a change of monthly saving)
 *         | once (a different amount on the payday after `month`)
 * path:   optional list of monthly equity returns, for simulation
 */
export function run(goal, plan, events = [], path = null) {
  const n = plan.months;
  const has = (t, by = Infinity) => events.filter((e) => e.type === t && e.month <= by);
  // `by` keeps the plan honest: a decision in month k may only use what is known by month k.
  const debtRate = (k, by) => has('rate', by).reduce((r, e) => (k > e.month ? r + e.change : r), RATES.debt);
  const payment = (k, by) => {
    const once = has('once', by).filter((e) => e.month + 1 === k).pop();
    if (once) return once.amount;
    if (has('pause', by).some((e) => k > e.month && k <= e.month + e.length)) return 0;
    return has('pay', by).reduce((p, e) => (k > e.month ? e.monthly : p), plan.monthly);
  };
  const rally = has('rally')[0];
  const target = priceAt(goal, n, events);

  let limit = plan.gate ? equityLimit(n) : 0;
  let equity = plan.saved * limit;
  let debt = plan.saved - equity;
  let locked = !plan.gate;
  const rows = [{ k: 0, debt, equity, savings: 0, total: plan.saved, price: goal.price }];
  const moves = [];

  for (let k = 1; k <= n; k++) {
    const inSavings = k > n - SAFE_MONTHS;
    debt *= 1 + monthly(inSavings ? RATES.savings : debtRate(k));
    equity *= 1 + (path ? path[k - 1] : monthly(rally && k <= rally.month ? rally.growth : RATES.equity));
    const share = locked ? 0 : equityLimit(n - k + 1);
    debt += payment(k) * (1 - share);
    equity += payment(k) * share;

    for (const d of has('dip')) {
      if (d.month === k && equity > 0) {
        moves.push({ k, kind: 'loss', amount: equity * d.fall });
        equity *= 1 - d.fall;
      }
    }

    if (equity > 0 && !locked) {
      const total = debt + equity;
      if (safeFinish(total, k, n, (j) => payment(j, k), (j) => debtRate(j, k)) >= priceAt(goal, n, events.filter((e) => e.month <= k))) {
        moves.push({ k, kind: 'lock', amount: equity });
        debt = total; equity = 0; locked = true;
      } else {
        limit = equityLimit(n - k);
        const stageEnded = limit < equityLimit(n - k + 1);
        if ((stageEnded && equity > limit * total) || equity > (limit + DRIFT) * total) {
          const move = equity - limit * total;
          moves.push({ k, kind: stageEnded ? 'stage' : 'drift', amount: move });
          equity -= move; debt += move;
        }
      }
    }
    rows.push({
      k, equity,
      debt: inSavings ? 0 : debt,
      savings: inSavings ? debt : 0,
      total: debt + equity,
      price: priceAt(goal, k, events),
    });
  }
  const end = rows[n].total;
  return { rows, moves, end, target, gap: target - end, months: n };
}

/** The tip a friend gives: every rupee in shares until the last day. */
export function runAllEquity(goal, plan, events = [], path = null) {
  const n = plan.months;
  let b = plan.saved;
  const rows = [{ k: 0, total: b }];
  let lost = 0;
  for (let k = 1; k <= n; k++) {
    b = b * (1 + (path ? path[k - 1] : monthly(RATES.equity))) + plan.monthly;
    for (const e of events) {
      if (e.type === 'dip' && e.month === k) { lost += b * e.fall; b *= 1 - e.fall; }
    }
    rows.push({ k, total: b });
  }
  const target = priceAt(goal, n, events);
  return { rows, end: b, target, gap: target - b, lost, months: n };
}

/** The smallest x in [lo, hi] for which f(x) >= goal. */
export function solve(goal, f, lo = 0, hi = 500000) {
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < goal) lo = mid; else hi = mid;
  }
  return hi;
}

/** The three fixes, always in the same order: save more, buy later, trim the goal. */
export function fixes(goal, plan) {
  const now = run(goal, { ...plan, gate: false });
  const need = roundUp50(solve(now.target, (p) => run(goal, { ...plan, monthly: p, gate: false }).end));
  let later = null;
  for (let n = plan.months; n <= plan.months + 48; n++) {
    if (run(goal, { ...plan, months: n, gate: false }).gap <= 0) { later = n; break; }
  }
  const trimmed = Math.floor(now.end / Math.pow(1 + goal.infl, plan.months / 12) / 500) * 500;
  return { now, need, later, trimmed };
}

/** Small seeded generator, so the odds do not flicker between visits. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Share of simulated markets in which the plan reaches the goal. */
export function odds(goal, plan, runs = 4000, seed = 7, model = run) {
  const next = rng(seed);
  const mean = monthly(RATES.equity), sd = RATES.equityVol / Math.sqrt(12);
  const ends = [];
  let hit = 0;
  for (let i = 0; i < runs; i++) {
    const path = Array.from({ length: plan.months }, () =>
      mean + sd * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()));
    const r = model(goal, plan, [], path);
    if (r.gap <= 0.5) hit++;
    ends.push(r.end);
  }
  ends.sort((a, b) => a - b);
  return { chance: hit / runs, worstTenth: ends[Math.floor(runs / 10)], ends };
}

/** The four checks that must all pass before any equity is allowed. */
export function gate(goal, plan, user) {
  const open = { ...plan, gate: true };
  const r = run(goal, open);
  const repairable = r.rows.every((x) => STRESS_FALL * x.equity <= user.spare * (plan.months - x.k) + 1);
  const o = equityLimit(plan.months) > 0 ? odds(goal, open) : { chance: 0, worstTenth: r.end };
  const checks = [
    { id: 'fund', ok: !!user.emergencyFund },
    { id: 'date', ok: !!user.canWait },
    { id: 'repair', ok: equityLimit(plan.months) > 0 && repairable },
    { id: 'odds', ok: o.chance >= MIN_ODDS },
  ];
  return { checks, open: checks.every((c) => c.ok), odds: o, run: r };
}

/** Compare the plan before and after an event, and list what the user may approve. */
export function respond(goal, plan, events, event) {
  const all = [...events, event];
  const before = run(goal, plan, events);
  const after = run(goal, plan, all);
  const from = event.type === 'pause' ? event.month + event.length : event.month;
  const base = after.gap / after.target;
  const act = base > HOLD_BAND || event.type === 'tax' || event.type === 'pause';

  const pay = roundUp50(solve(after.target, (p) => run(goal, plan, [...all, { type: 'pay', month: from, monthly: p }]).end));
  let months = null;
  for (let n = from + 1; n <= plan.months + 48; n++) {
    if (run(goal, { ...plan, months: n }, all).gap <= 0) { months = n; break; }
  }
  return { before, after, act, from, pay, months, all };
}

/**
 * Payday Check: the user saves a different amount in month k. Work out what keeps the plan alive.
 *   rest   the monthly amount after this payday that still reaches the goal on the same date
 *   months the date if every later month stays at the usual amount
 */
export function bend(goal, plan, events, k, amount) {
  const usual = events.filter((e) => e.type === 'pay' && e.month < k).reduce((_, e) => e.monthly, plan.monthly);
  const all = [...events, { type: 'once', month: k - 1, amount }];
  const kept = run(goal, plan, all);
  const rest = roundUp50(solve(kept.target, (p) => run(goal, plan, [...all, { type: 'pay', month: k, monthly: p }]).end));
  let months = null;
  for (let n = k + 1; n <= plan.months + 48; n++) {
    if (run(goal, { ...plan, months: n }, all).gap <= 0) { months = n; break; }
  }
  return { usual, all, kept, rest, months };
}
