/* node --test try */
import test from 'node:test';
import assert from 'node:assert/strict';
import { merge, pour } from '../repair_book/public/js/repair_book/merge.js';
const job = () => ({ plate: 'A', customer: { name: 'X', phone: '' }, lines: [{ id: '1', name: 'Horn', price: 10 }, { id: '2', name: 'Seat', price: 5 }], dates: {} });
const on = (f) => { const j = job(); f(j); return j; };
test('different fields of both tablets stay', () => {
  const r = merge(job(), on((j) => { j.plate = 'B'; j.lines[0].price = 11; }), on((j) => { j.customer.phone = '077'; j.lines[0].ok = true; }));
  assert.deepEqual(r, on((j) => { j.plate = 'B'; j.customer.phone = '077'; j.lines[0].price = 11; j.lines[0].ok = true; }));
});
test('lines added on both tablets stay, a removed one goes', () => {
  const r = merge(job(), on((j) => { j.lines.push({ id: '3', name: 'Visor' }); }), on((j) => { j.lines.splice(1, 1); j.lines.push({ id: '4', name: 'Fork' }); }));
  assert.deepEqual(r.lines.map((l) => l.id), ['1', '4', '3']);
});
test('a line removed here but changed there stays', () => {
  const r = merge(job(), on((j) => { j.lines.splice(1, 1); j.plate = 'C'; }), on((j) => { j.lines[1].price = 9; }));
  assert.deepEqual([r.lines.length, r.lines[1].price, r.plate], [2, 9, 'C']);
});
test('the same field on both: this tablet', () => assert.equal(merge(job(), on((j) => { j.plate = 'M'; }), on((j) => { j.plate = 'T'; })).plate, 'M'));
test('a removed key goes', () => {
  const base = on((j) => { j.lines[0].okAmt = 3; });
  assert.equal('okAmt' in merge(base, job(), { ...base, plate: 'Z' }).lines[0], false);
});
test('defaults that only the screen has stay', () => assert.equal(merge({ a: 1 }, { a: 1, year: '' }, { a: 2 }).year, ''));
test('pour keeps the objects an open sheet holds', () => {
  const j = job(), first = j.lines[0], who = j.customer;
  pour(j, on((x) => { x.lines[0].price = 77; x.lines.push({ id: '9' }); x.customer.name = 'Y'; delete x.dates; }));
  assert.equal(first.price, 77); assert.equal(who.name, 'Y'); assert.equal(j.lines.length, 3); assert.equal('dates' in j, false); assert.equal(j.lines[0], first);
});
