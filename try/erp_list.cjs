// The repair book on a TEST ERP that has its own list of bikes and more fields on its bills (never the live one).
// First: bench --site <test site> execute repair_book.tests.site_book.make_the_list     then: TEST_PASSWORD=... node try/erp_list.cjs http://<test site> [folder for the pictures]
// After it: bench --site <test site> execute repair_book.tests.site_book.forget_the_list
const { chromium } = require('playwright'), assert = require('assert');
const [, , SITE = 'http://127.0.0.1:8000', OUT = '/tmp'] = process.argv, pwd = process.env.TEST_PASSWORD;
let n = 0;
const ok = (is, what) => { n++; assert(is, 'FAILED: ' + what); console.log('ok   ' + what); };
(async () => {
  const b = await chromium.launch({ args: ['--proxy-server=direct://'] }), errors = [];
  const login = async (usr, lang) => {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }); ctx.setDefaultTimeout(10000);
    assert((await ctx.request.post(SITE + '/api/method/login', { data: { usr, pwd } })).ok(), 'login of ' + usr);
    const p = await ctx.newPage(); await p.route(/fonts\.g/, (x) => x.abort()); p.on('pageerror', (e) => errors.push(e.stack.slice(0, 400)));
    await p.addInitScript((l) => { try { localStorage.setItem('repair-book-lang', l); } catch (_) { /* first blank page */ } }, lang);
    return p;
  };
  const office = await login('Administrator', 'en');
  await office.goto(SITE + '/desk/repair-book-settings'); await office.waitForSelector('[data-fieldname=extra_fields] .grid-row', { timeout: 30000 }); await office.waitForTimeout(1500);
  ok(/\breg\b/.test(await office.inputValue('input[data-fieldname=list_plate]')), 'the settings show the fields of the list');
  await office.locator('[data-fieldname=list_section]').first().scrollIntoViewIfNeeded(); await office.screenshot({ path: OUT + '/list-1-settings.png' });
  await office.locator('input[data-fieldname=list_model]').fill(''); await office.locator('input[data-fieldname=list_model]').pressSequentially('Mod'); await office.waitForTimeout(500);
  ok(/Make \/ Model/.test(await office.locator('[data-fieldname=list_model] .awesomplete ul').first().innerText()), 'and offer its fields by their labels');

  const p = await login('tablet@test.local', 'en');
  const fresh = async (plate) => { await p.goto(SITE + '/repair-book'); await p.click('header [data-a=add]'); await p.fill('#f-plate', plate); await p.locator('#f-plate').blur(); await p.waitForSelector('.known', { timeout: 8000 }); };
  await fresh('bkl 0001'); await p.screenshot({ path: OUT + '/list-2-known.png' });
  ok(/bike list of the ERP/.test(await p.innerText('.known')) && await p.inputValue('#f-customer-name') === 'Listed Owner' && /DIO BS6/.test(await p.inputValue('#f-model')), 'the number of a bike in the list fills in the bike and its owner');
  await p.click('.form [data-a=step]'); await p.waitForSelector('#pad'); ok(await p.locator('[data-a=finger]').count() === 1 && /with the pen/.test(await p.innerText('.book')), 'with the pen switched on, its lines are there');
  const uid = 'list' + Date.now().toString(36);   // a job whose repair is finished, for somebody else than the owner in the list
  await p.evaluate((id) => fetch('/api/method/repair_book.api.save', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Frappe-CSRF-Token': REPAIR_BOOK.csrf }, body: JSON.stringify({ uid: id, rev: 0, data: {
    status: 'ready', plate: 'BKL-0001', brand: 'Honda', model: 'DIO BS6', customer: { name: 'Somebody Else ' + id, phone: '0715550129' }, lines: [{ id: 'a', name: 'Labour charges', work: 'labour', qty: 1, price: 900, done: true }] } }) }), uid);
  await p.goto(SITE + '/repair-book'); await p.locator('.card', { hasText: uid }).click(); await p.waitForTimeout(300);
  if (!(await p.locator('[data-a=toerp]').count())) await p.click('.steps [data-v=bill]');
  await p.route('**/repair_book.api.bill_ready', (r) => r.fulfill({ status: 417, json: { exc_type: 'ValidationError', _server_messages: JSON.stringify([JSON.stringify({ message: 'Row #<strong>1</strong>: something is wrong' })]) } }), { times: 1 });
  await p.click('[data-a=toerp]'); await p.waitForSelector('.erp .warn'); await p.waitForTimeout(5000); await p.screenshot({ path: OUT + '/list-5-refused.png' });
  ok(/not made.*something is wrong/.test((await p.innerText('.erp .warn')).replace(/\s+/g, ' ')), 'when the ERP refuses, its reason stays beside the button');
  await p.click('[data-a=toerp]'); await p.waitForSelector('.sheet .who'); ok(!(await p.locator('.erp .warn').count()), 'and goes with the next try'); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/list-3-whose.png' });
  ok(await p.locator('.sheet .who').count() === 2 && /Listed Owner[\s\S]*this bike/.test(await p.locator('.sheet .who').first().innerText()), 'another name: it asks whose bill it is');
  await p.locator('.sheet .who').first().click(); await p.waitForSelector('.erp .no', { timeout: 15000 });
  ok(/Kilometres/.test(await p.innerText('.erp .warn')), 'it says what the office still has to fill in: ' + await p.innerText('.erp .warn')); await p.screenshot({ path: OUT + '/list-4-bill.png' });
  const doc = (await (await office.context().request.get(`${SITE}/api/resource/Sales%20Invoice/${encodeURIComponent(await p.innerText('.erp .no'))}`)).json()).data;
  ok(doc.customer === 'Listed Owner' && doc.trial_type === 'Workshop' && doc.trial_bike === 'BKL-0001' && doc.docstatus === 0, 'a draft for the owner in the list, with the fields of the shop');
  ok(!errors.length, 'no error on the pages ' + errors.join('\n'));
  console.log(`${n} OK`); await b.close();
})().catch((e) => { console.log(String(e.message).slice(0, 1200)); process.exit(1); });
