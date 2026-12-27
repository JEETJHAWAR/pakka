import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGoal, parseTip } from '../js/parse.js';

const cases = [
  ['Do saal mein bike leni hai, aaj 1.2 lakh ki hai. 40 hazaar jama hai, 3 hazaar mahina bacha sakta hoon.',
    { kind: 'bike', price: 120000, months: 24, saved: 40000, monthly: 3000 }],
  ['I want a camera worth ₹80,000 in 24 months. I have 60k saved.',
    { kind: 'camera', price: 80000, months: 24, saved: 60000, monthly: null }],
  ['Need a laptop for 90000 in 1 year, saved 20k, can put 5k per month',
    { kind: 'laptop', price: 90000, months: 12, saved: 20000, monthly: 5000 }],
  ['Goa trip 6 mahine mein, 45 hazaar lagenge, 10 hazaar jama hai, har mahine 4000 bacha lunga',
    { kind: 'trip', price: 45000, months: 6, saved: 10000, monthly: 4000 }],
  ['डेढ़ साल में स्कूटर लेना है, 1 लाख का है। 25 हज़ार जमा है, 3000 महीना बचा सकता हूँ',
    { kind: 'scooter', price: 100000, months: 18, saved: 25000, monthly: 3000 }],
  ['My sister’s wedding is in 2 years, budget 6 lakh, I already have 1.5 lakh and can save 12,000 every month',
    { kind: 'wedding', price: 600000, months: 24, saved: 150000, monthly: 12000 }],
  ['Course fees 3,62,800 in 3 years. I have 1 lakh. I can save 7,500 a month.',
    { kind: 'course', price: 362800, months: 36, saved: 100000, monthly: 7500 }],
  ['iPhone chahiye 70k ka, 10 months, nothing saved, 6k monthly',
    { kind: 'phone', price: 70000, months: 10, saved: 0, monthly: 6000 }],
  ['Bike leni hai', { kind: 'bike', price: null, months: null, saved: null, monthly: null }],
  ['hello', { kind: null, price: null, months: null, saved: null, monthly: null }],
];
for (const [text, want] of cases) {
  test(`goal: ${text.slice(0, 48)}`, () => assert.deepEqual(parseGoal(text), want));
}

const tips = {
  'Bhai FD mein kya rakha hai, sab equity mein daal de': 'equity',
  'Market crash coming!! Sell all your funds today': 'panic',
  'Guaranteed 3% monthly return, join our Telegram group': 'scam',
  'Daily SIP gives much higher returns than a monthly SIP': 'daily',
  'Bank Nifty options se roz 5000 kamao': 'fno',
  'Drink more water': 'unknown',
  '   ': 'empty',
};
for (const [text, want] of Object.entries(tips)) {
  test(`tip: ${text.slice(0, 40)}`, () => assert.equal(parseTip(text), want));
}
