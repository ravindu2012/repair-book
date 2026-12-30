// Two tablets and a staff user on the repair book of a TEST ERP (never the live one): from the inspection to the bill.
// node try/erp_flow.cjs http://127.0.0.1:8000 [folder for the pictures]   (users and Items: repair_book/tests/site_book.py, run it first)
const { chromium } = require('playwright'), assert = require('assert');
const [, , SITE = 'http://127.0.0.1:8000', OUT = '/tmp', W = '1180', H = '820'] = process.argv, PASS = process.env.TEST_PASSWORD;
let n = 0;
const ok = (is, what) => { n++; assert(is, 'FAILED: ' + what); console.log('ok   ' + what); };
(async () => {
  const b = await chromium.launch({ args: ['--proxy-server=direct://'] }), errors = [];
  const login = async (usr, lang = 'en', size = [+W, +H]) => {
    const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true, acceptDownloads: true });
    const r = await ctx.request.post(SITE + '/api/method/login', { data: { usr, pwd: PASS } });
    assert(r.ok(), 'login of ' + usr);
    const p = await ctx.newPage();
    await p.route(/fonts\.g/, (x) => x.abort());
    p.on('pageerror', (e) => errors.push(usr + ' ' + e.stack.slice(0, 500)));
    await p.addInitScript((l) => { try { localStorage.setItem('repair-book-lang', l); } catch (_) { /* first blank page */ } }, lang);
    return { ctx, p, tap: (q) => p.click(q, { timeout: 6000 }), shot: (name) => p.screenshot({ path: `${OUT}/erp-${name}.png` }) };
  };
  const [A, B] = await Promise.all([login('tablet@test.local'), login('tablet@test.local', 'si', [800, 1280])]);
  // B reads the handwriting with a made-up answer: the test ERP has no key
  const plate = 'BK' + 'ABCDEFGH'[Date.now() % 8] + '-' + String(Date.now()).slice(-4);
  await Promise.all([A, B].map(async (t) => { await t.p.goto(SITE + '/repair-book'); await t.p.waitForSelector('[data-a=add]'); }));
  ok(!(await A.p.locator('#state span').count()), 'the book opens, no warning');

  await A.tap('header [data-a=add]'); await A.p.waitForSelector('#f-plate');
  await A.p.fill('#f-plate', plate); await A.tap('[data-a=model][data-v="Dio BS-4"]'); await A.tap('[data-a=colour][data-v="Red"]');
  await A.p.fill('#f-customer-name', 'Flow Rider'); await A.p.fill('#f-customer-phone', '071 555 01' + String(Date.now()).slice(-2));
  await A.p.selectOption('#f-company', { index: 2 }); await A.p.waitForTimeout(700);
  await A.tap('.form [data-a=step]'); await A.p.waitForSelector('.book');
  await A.tap('.zones [data-v=usual]'); await A.tap('.chips [data-v="Headlight cowling"]');
  await A.p.locator('.row [data-a=price]').first().click(); await A.p.waitForSelector('.key.shop #k-items button');
  await A.p.waitForTimeout(200); await A.shot('1-items');
  const first = await A.p.locator('#k-items button').first().innerText();
  ok(/COVER SET FR/.test(first) && /RED/.test(first) && /14,500/.test(first), 'the price sheet shows our Items: ' + first.replace(/\s+/g, ' '));
  await A.p.locator('#k-items button').first().click();
  ok(await A.p.locator('#k-items button[aria-pressed=true]').count() === 1 && /14,?500/.test(await A.p.locator('.key output').innerText()), 'a tap takes Item and price');
  await A.p.fill('#k-find', 'mirror'); await A.p.waitForFunction(() => /MIRROR/.test(document.querySelector('#k-items').innerText));
  ok(await A.p.evaluate(() => document.activeElement.id) === 'k-find', 'searching keeps the keyboard');
  await A.p.fill('#k-find', ''); await A.p.waitForTimeout(700); await A.tap('.key [data-s=ok]');
  await A.p.waitForTimeout(900);

  // the other tablet sees it, both change it
  await B.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await B.p.waitForSelector(`text=${plate}`, { timeout: 15000 });
  ok(true, 'the other tablet sees the job'); await B.shot('2-board-si');
  await B.p.locator('.card', { hasText: plate }).click(); await B.p.waitForTimeout(500);
  await A.ctx.setOffline(true);
  await A.tap('.zones [data-v=work]'); await A.tap('.chips [data-v="Labour charges"]'); await A.p.waitForSelector('#state span', { timeout: 15000 });
  await A.shot('3-offline'); ok(true, 'without internet it says so and work goes on');
  if (!(await B.p.locator('.book').count())) await B.p.locator('.tabs [data-v=damage], [data-a=step]').first().click();
  await B.p.waitForSelector('.book'); await B.tap('.zones [data-v=usual]'); await B.p.locator('.chips [data-v]').nth(3).click(); await B.p.waitForTimeout(900);
  await A.ctx.setOffline(false); await A.p.waitForFunction(() => !document.querySelector('#state span') && document.querySelectorAll('.row').length === 3, null, { timeout: 15000 });
  ok(true, 'back on the internet: the work of both tablets is there');
  await B.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await B.p.waitForFunction(() => document.querySelectorAll('.row').length === 3, null, { timeout: 20000 });
  ok(true, 'and on the other tablet'); await B.shot('4-damage-si');

  await B.p.locator('.row [data-a=price]').first().scrollIntoViewIfNeeded(); await B.p.locator('.row [data-a=price]').first().click(); await B.p.waitForSelector('#k-items button[aria-pressed=true]'); await B.p.waitForTimeout(200); await B.shot('4-items-si'); await B.tap('.key [data-s=shut]');

  // handwriting (the answer made up), a photo
  await A.p.route('**/repair_book.api.read_ink', (r) => r.fulfill({ json: { message: { lines: null } } }));
  await A.tap('.tabs [data-v=photos]');
  const jpg = await A.p.screenshot({ type: 'jpeg' });
  await A.p.setInputFiles('.shot.need input >> nth=0', { name: 'x.jpg', mimeType: 'image/jpeg', buffer: jpg });
  await A.p.waitForSelector('.shot img', { timeout: 20000 });
  await A.p.waitForFunction(() => [...document.querySelectorAll('.shot img')].some((i) => i.naturalWidth > 100), null, { timeout: 15000 });
  ok(true, 'a photo goes to the ERP and comes back');
  const src = await A.p.locator('.shot img').first().getAttribute('src');
  const guest = await (await b.newContext()).request.get(SITE + src), none = await login('nobook@test.local');
  ok(guest.status() === 403 && (await none.ctx.request.get(SITE + src)).status() === 403, 'nobody else can open it');
  await none.p.goto(SITE + '/repair-book'); ok(/not on for this login/.test(await none.p.innerText('body')), 'another login gets no book'); await none.shot('5-not-for-you');

  // prices of the rest, quotation
  await A.tap('.tabs [data-v=parts]');
  for (const row of await A.p.locator('.row').all()) {
    if (/[1-9]/.test(await row.locator('[data-a=price]').innerText())) continue;
    await row.locator('[data-a=price]').click(); await A.p.waitForSelector('.key');
    for (const k of ['3', '5', '00']) await A.tap(`.key .grid [data-v="${k}"]`);
    await A.p.locator('.key [data-s=end], .key [data-s=ok]').last().click();
  }
  await A.tap('.foot .btn.red'); await A.p.waitForSelector('.a4'); await A.p.waitForTimeout(400); await A.shot('6-quote');
  await A.tap('[data-a=pdf]'); await A.p.waitForSelector('[data-s=keep]', { timeout: 15000 }); await A.shot('7-pdf-ready');
  const [file] = await Promise.all([A.p.waitForEvent('download'), A.tap('[data-s=keep]')]); await file.saveAs(OUT + '/erp-quotation.pdf');
  ok(/^QT-\d{4}/.test(file.suggestedFilename()) && file.suggestedFilename().includes(plate), 'the quotation as a file: ' + file.suggestedFilename());

  // passed, repaired, billed
  await A.tap('[data-a=sent]'); await A.p.waitForSelector('.board'); await A.p.locator('.card', { hasText: plate }).click(); await A.p.waitForSelector('.dec');
  await A.tap('[data-a=allok]'); await A.p.fill('#f-ins-ref', 'APP/1'); await A.tap('[data-a=start]'); await A.p.waitForSelector('.tick');
  for (let i = 0; i < 3; i++) await A.tap(`.tick >> nth=${i}`);
  await A.tap('[data-a=ready]'); await A.p.waitForSelector('.erp'); await A.p.waitForTimeout(300); await A.shot('8-bill-before');
  ok(await A.p.locator('[data-a=pdf]').count() === 0, 'no invoice paper before the ERP has the bill');
  ok(await A.p.locator('[data-a=pickitem]').count() === 1, 'it names the part without an Item');
  await A.tap('[data-a=toerp]'); await A.p.waitForSelector('.sheet #k-items'); await A.p.waitForTimeout(700); await A.shot('9-which-item'); await A.tap('[data-s=outside]');
  await A.tap('[data-a=toerp]'); await A.p.waitForSelector('.erp .no', { timeout: 15000 }); await A.p.waitForTimeout(300); await A.shot('10-bill-draft');
  const bill = await A.p.innerText('.erp .no'); ok(/draft/i.test(await A.p.innerText('.erp')), 'the bill is a draft in the ERP: ' + bill);
  await A.tap('[data-a=pdf]'); await A.p.waitForSelector('[data-s=keep]', { timeout: 15000 });
  const [inv] = await Promise.all([A.p.waitForEvent('download'), A.tap('[data-s=keep]')]); await inv.saveAs(OUT + '/erp-invoice.pdf'); ok(inv.suggestedFilename().includes(bill), 'the invoice carries the ERP number: ' + inv.suggestedFilename());

  await B.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await B.tap('.steps [data-v=bill]'); await B.p.waitForSelector('.erp .no', { timeout: 15000 }); await B.p.waitForTimeout(300); await B.shot('10-bill-si');

  // staff submit it in the ERP
  const staff = await login('staff@test.local'), url = `${SITE}/api/resource/Sales%20Invoice/${encodeURIComponent(bill)}`;
  const doc = (await (await staff.ctx.request.get(url)).json()).data, shown = Number((await A.p.innerText('.a4')).match(/([\d,]+\.\d\d)(?![\s\S]*\d,?\d*\.\d\d)/)[1].replace(/,/g, ''));
  ok(doc.docstatus === 0 && doc.items.length === 3 && doc.owner === 'tablet@test.local', `the draft has ${doc.items.map((i) => `${i.item_code} ${i.rate}`).join(', ')}`);
  ok(doc.grand_total === shown, `the paper and the ERP have the same total: ${doc.grand_total}`);
  await staff.p.goto(SITE + '/repair-book').catch(() => {});
  const csrf = (await (await staff.ctx.request.get(SITE + '/desk')).text()).match(/csrf_token = "(\w+)"/);
  const put = await staff.ctx.request.put(url, { data: { docstatus: 1 }, headers: csrf ? { 'X-Frappe-CSRF-Token': csrf[1] } : {} });
  ok(put.ok(), 'staff submit it' + (put.ok() ? '' : ' ' + (await put.text()).slice(0, 300)));
  await A.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await A.p.waitForSelector('.erp .good', { timeout: 15000 }); await A.shot('11-bill-done');
  ok(await A.p.locator('[data-a=toerp]').count() === 0, 'submitted: the tablet shows it and can no longer change it');
  await A.tap('[data-a=payhow][data-v=Cash]'); await A.tap('[data-a=handed]'); await A.p.waitForTimeout(900);
  // four taps at the same moment on two tablets
  const names = await A.p.evaluate(async () => {
    const call = (m, a) => fetch('/api/method/repair_book.api.' + m, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Frappe-CSRF-Token': REPAIR_BOOK.csrf }, body: JSON.stringify(a) }).then((r) => r.json());
    const uid = 'tap' + Date.now().toString(36);
    await call('save', { uid, rev: 0, data: { status: 'ready', plate: uid, customer: { name: 'Four Taps', phone: '0715550188' }, lines: [{ id: 'a', name: 'Labour charges', work: 'labour', qty: 1, price: 900, done: true }] } });
    await Promise.all([1, 2, 3, 4].map(() => call('make_bill', { uid, customer: '' })));
    return [uid, (await call('make_bill', { uid, customer: '' })).message.name];
  });
  const made = (await (await staff.ctx.request.get(`${SITE}/api/resource/Sales%20Invoice?filters=${encodeURIComponent(JSON.stringify([['remarks', 'like', `%${names[0]}%`]]))}`)).json()).data;
  ok(made.length === 1 && made[0].name === names[1], 'four taps at once make one bill');

  // the same bike comes again
  await A.tap('[data-a=board]'); await A.p.waitForSelector('.board'); await A.tap('header [data-a=add]'); await A.p.fill('#f-plate', plate.replace('-', ' ').toLowerCase()); await A.p.locator('#f-plate').blur();
  await A.p.waitForSelector('.known', { timeout: 8000 }); await A.shot('12-known-bike');
  ok(await A.p.inputValue('#f-customer-name') === 'Flow Rider' && /here before/.test(await A.p.innerText('.known')), 'the bike comes again: name and number fill in by themselves');
  // the pen is off in the settings: tapping and typing only
  await A.tap('.form [data-a=step]'); await A.p.waitForSelector('button.pad'); await A.p.waitForTimeout(300); await A.shot('13-typing');
  ok(!(await A.p.locator('#pad, [data-a=finger]').count()) && !/pen|finger/i.test(await A.p.innerText('.book')), 'no lines for the pen and no word of it');
  await A.p.locator('button.pad').click({ position: { x: 300, y: 90 } }); ok(await A.p.evaluate(() => document.activeElement.id) === 'e-name', 'a tap on the empty lines opens the keyboard');
  await A.p.fill('#e-name', 'Rear carrier rack'); await A.p.fill('#e-price', '2500'); await A.p.press('#e-price', 'Enter'); await A.p.waitForSelector('.row');
  ok(/Rear carrier rack[\s\S]*2,500/.test(await A.p.innerText('.row')), 'what was typed is a line with its price');
  for (const [name, t] of [['A', A], ['B', B]]) ok(await t.p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `nothing runs off the screen of ${name}`);
  ok(!errors.length, 'no error on the pages ' + errors.join('\n'));
  console.log(`${n} OK`); await b.close();
})().catch((e) => { console.log(String(e.message).slice(0, 1200)); process.exit(1); });
