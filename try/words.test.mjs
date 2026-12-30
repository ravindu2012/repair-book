/* node --test try/words.test.mjs : the parts the page offers, and the order of the ERP's Items */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, partsAt, findParts, SCOOTERS, BRANDS } from '../repair_book/public/js/repair_book/words.js';
import { anyBike, arrange } from '../repair_book/public/js/repair_book/sold.js';

const dio = { type: 'scooter', brand: 'Honda', model: 'Dio BS-4', color: 'Red' }, yadea = { type: 'scooter', brand: 'Yadea', model: 'T5' }, pulsar = { type: 'bike', brand: 'Bajaj', model: 'Pulsar 150' };
const names = (list) => list.map((x) => x.en);

test('every part has its own name, a place in the list once, and no more ways than the ERP reads', () => {
  assert.equal(new Set(names(PARTS)).size, PARTS.length);
  for (const x of PARTS) assert.ok((x.f || '').split(',').length <= 8, x.en);
  for (const job of [dio, yadea, pulsar]) assert.ok(partsAt('usual', job).length >= 20);
});
test('an electric bike has a motor and no silencer', () => {
  const all = (job) => names(['front', 'handle', 'fwheel', 'body', 'rear', 'rwheel', 'engine'].flatMap((z) => partsAt(z, job)));
  for (const en of ['Silencer', 'Silencer guard', 'Throttle cable', 'Kick lever', 'Engine cover', 'Fuel tank']) assert.ok(!all(yadea).includes(en), en);
  for (const en of ['Motor', 'Controller', 'Charger', 'Throttle grip', 'Rear fork cover']) { assert.ok(all(yadea).includes(en), en); assert.ok(!all(dio).includes(en), en); }
  assert.deepEqual(names(findParts('charger', yadea)), ['Charger']);
  assert.deepEqual(names(findParts('charger', dio)), []);
});
test('every Yadea is drawn as a scooter', () => { assert.ok(BRANDS.Yadea.length > 3); for (const m of BRANDS.Yadea) assert.ok(SCOOTERS.test(m), m); assert.ok(!SCOOTERS.test('CT 100') && !SCOOTERS.test('Pulsar 150') && !SCOOTERS.test('MT 15')); });
test('what we really sell comes first, but not in another colour or another shape', () => {
  const item = (code, name, sold = 0) => ({ code, name, group: '', sold });
  const got = arrange([item('x1', 'BRAKE LEVER - DIO'), item('x2', 'BRAKE LEVER L'), item('1041', '53178-KWP-D00 - LEVER L STRG HAN - DIO 110HET', 17)], dio);
  assert.deepEqual(got.map((x) => x.code), ['1041', 'x1', 'x2']); assert.equal(got[0].sold, 17); assert.equal(got[1].sold, 0);
  assert.equal(arrange([item('x1', 'HEADLIGHT COULING BS4-RED'), item('85176', 'HEADLIGHT COULING BS3-WHITE', 9)], dio)[0].code, 'x1');
  assert.equal(arrange([item('x1', 'HEADLIGHT COULING BS4-RED'), item('85178', 'HEADLIGHT COULING BS4-MATT', 9)], dio)[0].code, 'x1');
  assert.equal(arrange([item('x1', '33100-N0T9-0100 - HEADLIGHT UNIT'), item('x2', '33100-N0T5-0100 - HEADLIGHT UNIT')], yadea)[0].code, 'x2');
  assert.equal(arrange([item('x1', 'BRAKE LEVER - DIO'), item('1041', 'LEVER L STRG HAN', 17)], dio, 'brake lever')[0].code, 'x1');
});
test('the Items that do not say the model come in when we sell them', () => {
  const item = (code, name, group = '', sold = 0) => ({ code, name, group, sold });
  const own = [item('x1', 'HANDLE CUP SET DIO 110')], any = [item('x2', 'CUP SET OLD'), item('85091', '05321-KEM-P01 - RACE CONE GREASE KIT', '', 12), item('x1', 'HANDLE CUP SET DIO 110')];
  assert.deepEqual(arrange(own, dio, '', any).map((x) => x.code), ['85091', 'x1']);
  assert.deepEqual(arrange([], dio, '', [item('x3', 'MAJJAD BS4 RED'), item('x4', 'MAJJAD BS3 RED'), item('x5', 'MAJJAD')]).map((x) => x.code), ['x3']);
  assert.deepEqual(arrange([item('x1', 'HANDLE COULING BS4 MATT'), item('x2', 'FRONT COVER', 'YADEA Genuine')], yadea).map((x) => x.code), ['x2']);
  assert.ok(!arrange([], pulsar, '', [item('85475', '05321-KEM-P00 - HANDLE CUPSET - HONDA', '', 8)]).length, 'an Item that names another maker');
  assert.equal(anyBike(dio, 1).model, 'BS-4'); assert.equal(anyBike(dio).model, ''); assert.equal(anyBike({ ...dio, model: 'Dio 110 On Light' }, 1).model, 'BS-4');
  assert.equal(anyBike({ ...dio, model: 'Dio' }, 1).model, 'BS'); assert.equal(anyBike({ ...dio, model: 'Dio 125' }, 1).model, 'BS-6'); assert.equal(anyBike(pulsar, 1).model, ''); assert.equal(anyBike({ brand: 'Honda', model: '' }), null);
});
