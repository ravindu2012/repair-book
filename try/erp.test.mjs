// The page's home in the ERP against a small made-up ERP: weak wifi, two tablets, deleted jobs and bills.
// node --test try/erp.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const copy = (v) => JSON.parse(JSON.stringify(v));
/** The ERP of repair_book/api.py in a few lines. lose = how many answers get lost after the work is done; off = no wifi. */
function makeErp() {
  const erp = { jobs: new Map(), bills: {}, no: 0, lose: 0, off: false, refuse: null, calls: [], slow: null };
  const does = {
    jobs: () => ({ mark: null, revs: Object.fromEntries([...erp.jobs].map(([k, x]) => [k, x.rev])), bills: copy(erp.bills) }),
    read: ({ uids }) => Object.fromEntries(uids.filter((u) => erp.jobs.has(u)).map((u) => [u, copy(erp.jobs.get(u))])),
    save: ({ uid, data, rev }) => {
      if (erp.refuse === uid) return { status: 417 };
      const held = erp.jobs.get(uid);
      if (held && held.rev !== rev) return { conflict: 1, ...copy(held) };
      if (!held && rev) return { gone: 1 };
      erp.jobs.set(uid, { rev: rev + 1, data: { ...copy(data), no: held ? held.data.no : ++erp.no } });
      return copy(erp.jobs.get(uid));
    },
    remove: ({ uid }) => { erp.jobs.delete(uid); return { gone: 1 }; },
    make_bill: ({ uid }) => (erp.bills[uid] = { name: 'SINV-1', docstatus: 0, total: 1 }),
  };
  erp.fetch = async (url, { body }) => {
    const name = url.split('.').pop();
    erp.calls.push(name);
    if (erp.off) throw new TypeError('no wifi');
    const answer = does[name](JSON.parse(body));
    if (erp.slow && erp.slow.name === name) await erp.slow.wait;
    if (erp.lose && name !== 'jobs') { erp.lose -= 1; throw new TypeError('lost on the way'); }
    return { ok: !answer.status, status: answer.status || 200, json: async () => (answer.status ? {} : { message: answer }) };
  };
  return erp;
}

let ticks = [];
globalThis.document = { hidden: false, addEventListener() {} };
globalThis.addEventListener = () => {};
globalThis.setInterval = (f) => { ticks.push(f); return 0; };
const { openErp } = await import('../repair_book/public/js/repair_book/erp.js');

/** A tablet: its own storage, the jobs on its screen, and tick() = the look every 12 seconds. */
async function tablet(erp, held = new Map()) {
  globalThis.fetch = erp.fetch;
  globalThis.localStorage = { getItem: (k) => held.get(k) ?? null, setItem: (k, v) => held.set(k, v), removeItem: (k) => held.delete(k) };
  const screen = {}, t = { held, screen, state: '' };
  ticks = [];
  t.home = await openErp({ user: 'u', csrf: 'x' }, {
    change(id, _before, after, bill) { screen[id] = { ...copy(after), id, bill }; }, gone(id) { delete screen[id]; }, state(s) { t.state = s; },
  });
  const [tick] = ticks;
  t.tick = async () => { tick(); for (let i = 0; i < 60; i += 1) await new Promise((ok) => setImmediate(ok)); };
  await t.tick();
  return t;
}
const JOB = { no: 0, plate: 'A', lines: [{ id: 'l1', name: 'Mirror', done: false }] };
const change = (t, id, f) => { const j = copy(t.screen[id]); f(j); t.screen[id] = j; return t.home.put(j); };

test('a job goes to the ERP and gets its number, the other tablet sees it', async () => {
  const erp = makeErp(), a = await tablet(erp), b = await tablet(erp);
  await a.home.put({ ...JOB, id: 'job001' });
  assert.equal(a.screen.job001.no, 1);
  await b.tick();
  assert.equal(b.screen.job001.plate, 'A');
  assert.equal(a.held.size, 0, 'nothing is left unsent');
});

test('without wifi the work stays on the tablet, also after it is closed', async () => {
  const erp = makeErp(), held = new Map(), a = await tablet(erp, held);
  await a.home.put({ ...JOB, id: 'job001' });
  erp.off = true;
  await change(a, 'job001', (j) => { j.plate = 'B'; });
  assert.equal(a.state, 'offline');
  erp.off = false;
  const again = await tablet(erp, held);
  assert.equal(erp.jobs.get('job001').data.plate, 'B');
  assert.equal(again.screen.job001.plate, 'B');
});

test('what was undone after a lost answer stays undone', async () => {
  const erp = makeErp(), a = await tablet(erp);
  await a.home.put({ ...JOB, id: 'job001' });
  erp.lose = 1;
  await change(a, 'job001', (j) => { j.lines[0].done = true; j.lines.push({ id: 'l2', name: 'Seat' }); });
  assert.equal(erp.jobs.get('job001').data.lines.length, 2, 'the ERP has it, the tablet does not know');
  erp.off = true;
  await change(a, 'job001', (j) => { j.plate = 'C'; });       // one more try that never arrives
  erp.off = false;
  await change(a, 'job001', (j) => { j.lines[0].done = false; j.lines.pop(); });
  await a.tick();
  assert.deepEqual(erp.jobs.get('job001').data.lines, [{ id: 'l1', name: 'Mirror', done: false }]);
  assert.equal(erp.jobs.get('job001').data.plate, 'C');
});

test('a first save with a lost answer makes one job with one number', async () => {
  const erp = makeErp(), a = await tablet(erp);
  erp.lose = 1;
  await a.home.put({ ...JOB, id: 'job001' });
  await a.tick();
  assert.equal(erp.jobs.size, 1);
  assert.equal(erp.no, 1);
  assert.equal(a.screen.job001.no, 1);
});

test('a job the ERP refuses does not hold up the others', async () => {
  const erp = makeErp(), a = await tablet(erp), b = await tablet(erp);
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  erp.refuse = 'job001';
  await assert.rejects(a.home.put({ ...JOB, id: 'job001' }));
  erp.off = true;
  await a.home.put({ ...JOB, id: 'job002' });
  erp.off = false;
  await b.home.put({ ...JOB, id: 'job003' });
  await a.tick();
  assert.ok(erp.jobs.has('job002') && a.screen.job003, 'the next one is sent, and what others did arrives');
});

test('a bill that staff delete in the ERP goes from the tablet', async () => {
  const erp = makeErp(), a = await tablet(erp);
  await a.home.put({ ...JOB, id: 'job001' });
  a.screen.job001.bill = await a.home.makeBill(a.screen.job001, '');      // as the page does
  await a.tick();
  assert.equal(a.screen.job001.bill.name, 'SINV-1');
  erp.bills = {};
  await a.tick();
  assert.equal(a.screen.job001.bill, undefined);
});

test('a job removed while it is on its way does not come back', async () => {
  const erp = makeErp(), a = await tablet(erp);
  let arrive;
  erp.slow = { name: 'save', wait: new Promise((ok) => { arrive = ok; }) };
  const sending = a.home.put({ ...JOB, id: 'job001' });
  const gone = a.home.remove('job001');
  arrive();
  await Promise.all([sending, gone]);
  assert.equal(erp.jobs.size, 0);
  erp.slow = null; erp.lose = 1;                             // and when its first save was answered into nothing
  await a.home.put({ ...JOB, id: 'job002' });
  await a.home.remove('job002');
  assert.equal(erp.jobs.size, 0);
});

test('removing without wifi keeps the job and what was not sent', async () => {
  const erp = makeErp(), a = await tablet(erp);
  await a.home.put({ ...JOB, id: 'job001' });
  erp.off = true;
  await change(a, 'job001', (j) => { j.plate = 'D'; });
  await assert.rejects(a.home.remove('job001'));
  erp.off = false;
  await a.tick();
  assert.equal(erp.jobs.get('job001').data.plate, 'D');
});

test('a new job does not vanish when a look was under way', async () => {
  const erp = makeErp(), a = await tablet(erp);
  let arrive;
  erp.slow = { name: 'jobs', wait: new Promise((ok) => { arrive = ok; }) };
  const looking = a.tick();
  a.screen.job001 = { ...JOB, id: 'job001' };
  await a.home.put(a.screen.job001);
  arrive(); erp.slow = null;
  await looking; await a.tick();
  assert.ok(a.screen.job001);
});

test('two tablets on one job: both changes stay', async () => {
  const erp = makeErp(), a = await tablet(erp);
  await a.home.put({ ...JOB, id: 'job001' });
  const b = await tablet(erp);
  await change(b, 'job001', (j) => { j.lines.push({ id: 'b1', name: 'Seat' }); });
  await change(a, 'job001', (j) => { j.lines.push({ id: 'a1', name: 'Horn' }); j.plate = 'E'; });
  assert.deepEqual(erp.jobs.get('job001').data.lines.map((l) => l.id).sort(), ['a1', 'b1', 'l1']);
  assert.equal(erp.jobs.get('job001').data.plate, 'E');
});
