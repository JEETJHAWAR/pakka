import test from 'node:test';
import assert from 'node:assert/strict';
import { suggest } from '../js/payday.js';

test('a normal month suggests the usual amount', () => assert.equal(suggest(3450, 'normal').amount, 3450));
test('a festival month suggests ₹1,000 for Aarav', () => assert.equal(suggest(3450, 'festival').amount, 1000));
test('a medical bill suggests nothing, never a negative', () => assert.equal(suggest(3450, 'medical').amount, 0));
test('a bonus month never suggests more than is free', () => { const s = suggest(3450, 'bonus'); assert.equal(s.amount, 8000); assert.ok(s.amount <= s.free); });
