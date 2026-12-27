import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';

const bike = { price: 120000, infl: 0.05 };
const today = { saved: 40000, monthly: 3000, months: 24, gate: false };
const fixed = { ...today, monthly: 3450 };
const near = (a, b, d = 1) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

test('the bike costs ₹1,32,300 in 24 months', () => near(E.priceAt(bike, 24), 132300));

test('the balance matches a sum done by hand', () => {
  let b = 40000;
  for (let k = 1; k <= 24; k++) b = b * Math.pow(k > 21 ? 1.03 : 1.07, 1 / 12) + 3000;
  near(E.run(bike, today).end, b, 0.01);
});

test('fixes come out in order and each one closes the gap alone', () => {
  const f = E.fixes(bike, today);
  assert.equal(f.need, 3450);
  assert.equal(f.later, 28);
  assert.equal(f.trimmed, 110000);
  assert.ok(E.run(bike, { ...today, monthly: f.need }).gap <= 0);
  assert.ok(E.run(bike, { ...today, months: f.later }).gap <= 0);
  assert.ok(E.run({ ...bike, price: f.trimmed }, today).gap <= 0);
  assert.ok(E.run(bike, { ...today, monthly: f.need - 50 }).gap > 0);
});

test('a market fall cannot touch a plan with no equity', () => {
  const r = E.respond(bike, fixed, [], { type: 'dip', month: 18, fall: 0.15 });
  assert.equal(r.act, false);
  near(r.after.end, r.before.end, 0.01);
});

test('Aarav is refused equity because it would not get him there', () => {
  const g = E.gate(bike, today, { emergencyFund: true, canWait: true, spare: 450 });
  assert.equal(g.open, false);
  assert.equal(g.checks.find((c) => c.id === 'odds').ok, false);
});

test('equity never breaks its limit at a month end, and is zero in the last year', () => {
  const goal = { price: 362800, infl: 0.05 };
  const plan = { saved: 100000, monthly: 7500, months: 36, gate: true };
  for (const ev of [[], [{ type: 'dip', month: 18, fall: 0.15 }], [{ type: 'rally', month: 12, growth: 0.25 }]]) {
    for (const r of E.run(goal, plan, ev).rows) {
      assert.ok(r.equity <= (E.equityLimit(36 - r.k) + E.DRIFT) * r.total + 1, `month ${r.k}`);
      if (r.k >= 24) near(r.equity, 0, 0.01);
      if (r.k > 33) near(r.debt, 0, 0.01);
    }
  }
});

test('no money appears or disappears when the split moves', () => {
  const goal = { price: 362800, infl: 0.05 };
  const plan = { saved: 100000, monthly: 7500, months: 36, gate: true };
  for (const r of E.run(goal, plan).rows) near(r.debt + r.equity + r.savings, r.total, 0.001);
});

test('the same inputs always give the same odds', () => {
  const p = { saved: 100000, monthly: 7500, months: 36, gate: true };
  const g = { price: 362800, infl: 0.05 };
  assert.equal(E.odds(g, p, 500).chance, E.odds(g, p, 500).chance);
});

test('a plan cannot see an event before it happens', () => {
  const goal = { price: 362800, infl: 0.05 };
  const plan = { saved: 100000, monthly: 7500, months: 36, gate: true };
  const dip = { type: 'dip', month: 18, fall: 0.15 };
  const a = E.run(goal, plan, [dip]);
  const b = E.run(goal, plan, [dip, { type: 'pay', month: 18, monthly: 9000 }]);
  for (let k = 0; k < 18; k++) near(a.rows[k].equity, b.rows[k].equity, 0.001);
});

test('two tight paydays bend the plan but do not break it', () => {
  const a = E.bend(bike, fixed, [], 10, 1000);
  const ev = [...a.all, { type: 'pay', month: 10, monthly: a.rest }];
  const b = E.bend(bike, fixed, ev, 11, 1000);
  assert.equal(b.rest, 3800);
  const done = E.run(bike, fixed, [...b.all, { type: 'pay', month: 11, monthly: b.rest }]);
  assert.ok(done.gap <= 0);
  assert.equal(done.months, 24);
});

test('saving the usual amount on payday changes nothing', () => {
  const a = E.bend(bike, fixed, [], 12, 3450);
  near(a.kept.end, E.run(bike, fixed).end, 0.01);
});
