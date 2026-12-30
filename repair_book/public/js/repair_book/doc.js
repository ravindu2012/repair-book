/* The papers: quotation, estimate, extra quotation, final invoice. One description of the paper (paper())
   is drawn twice: as the page on the screen and as the A4 PDF. Printed words are always English. The words, the
   signatures and the assessor's codes follow the shop's printed quotation and invoice books. */
import { partByName, CODES } from './words.js';
// The head of the papers is the shop's own, from Repair Book Settings. Lines that are empty there are left out.
const PLACES = globalThis.REPAIR_BOOK || {}, LOGO = PLACES.logo || '';
export const SHOP = { name: '', line: '', dealer: '', address: '', phones: '', mail: '', tin: '', ...PLACES.shop };
const HEAD = [SHOP.dealer, SHOP.address, SHOP.phones, SHOP.mail, SHOP.tin && 'TIN ' + SHOP.tin].filter(Boolean);
export const WORK = { new: 'New part', fix: 'Repair', paint: 'Paint', labour: 'Labour' };
export const money = (n) => (Number(n) || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const rs = (n) => (Number(n) || 0).toLocaleString('en-LK', { maximumFractionDigits: 0 });
export const amount = (l) => (Number(l.price) || 0) * (Number(l.qty) || 0);
export const isWork = (l) => l.work !== 'new';
export const lineName = (l) => (l.name || l.said || 'Item to be named') + (l.side ? (l.side === 'L' ? ' - LH' : ' - RH') : '');
/** The name on the paper: with the colour for a painted part, and the work where the paper has no column for it. */
export const paperName = (l, job, withWork) => {
  const x = partByName(l.name), colour = x && x.c && l.work === 'new' && job.color ? ` - ${job.color}` : '';
  return lineName(l) + colour + (!withWork ? '' : l.work === 'fix' ? ', repair' : l.work === 'paint' && !(x && x.work) ? ', paint' : '');
};
/** What the insurance pays for a line. okAmt = the amount the assessor wrote; empty = as quoted. */
export const okAmount = (l) => (l.ok ? (l.okAmt === undefined || l.okAmt === null || l.okAmt === '' ? amount(l) : Number(l.okAmt)) : 0);
/** A line on the final bill: at our price, or at what the assessor passed when the job is billed that way. */
export const billSum = (job) => { const all = sum(linesFor(job, 'invoice')); return Math.max(0, all - Math.min(Number(job.discount) || 0, all)); };
export const codeName = (k) => (k && k.length === 2 ? `${k[0]}/${k[1]}` : k || '');
export const sum = (list, f = amount) => list.reduce((a, l) => a + f(l), 0);
export const showDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
};
export const today = (plus = 0) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const small = (n) => (n >= 100 ? `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ' and ' + small(n % 100) : ''}` : n >= 20 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : ONES[n]);
export function inWords(value) {
  const cents = Math.round((Number(value) || 0) * 100), n = Math.floor(cents / 100), c = cents % 100, out = [];
  if (n >= 1e6) out.push(small(Math.floor(n / 1e6)) + ' million');
  if (Math.floor(n / 1000) % 1000) out.push(small(Math.floor(n / 1000) % 1000) + ' thousand');
  if (n % 1000) out.push((out.length && n % 1000 < 100 ? 'and ' : '') + small(n % 1000));
  const text = (out.join(' ') || 'zero') + ' rupees' + (c ? ` and ${small(c)} cents` : '') + ' only';
  return text[0].toUpperCase() + text.slice(1);
}

const HEADS = { checked: 'QT-', extra: 'QT-', invoice: 'IN-' };
/** The number on the paper. A new job gets its number from the ERP; the final bill has the number of the Sales Invoice. */
export const docNo = (job, kind) => (kind === 'invoice' && (job.bill || globalThis.REPAIR_BOOK) ? (job.bill ? job.bill.name : '...') : (HEADS[kind] || (job.insured ? 'QT-' : 'ES-')) + (job.no ? String(job.no).padStart(4, '0') : '...') + (kind === 'extra' ? '/S1' : ''));

/** Lines that go on a paper. */
export function linesFor(job, kind) {
  if (kind === 'extra') return job.lines.filter((l) => l.extra);
  if (kind === 'invoice') return job.lines.filter((l) => l.done);
  return job.lines.filter((l) => !l.extra);
}

export function paper(job, kind) {
  const lines = linesFor(job, kind), parts = lines.filter((l) => !isWork(l)), work = lines.filter(isWork);
  const c = job.customer, i = job.ins, inv = kind === 'invoice', chk = kind === 'checked', ins = job.insured;
  const cost = amount, total = sum(lines, cost), off = kind === 'extra' ? 0 : Math.min(Number(job.discount) || 0, total);
  const own = inv && ins ? lines.filter((l) => l.ok === false) : [];
  const row = (l) => ({ name: paperName(l, job, chk), work: WORK[l.work], note: [l.note, l.brand, own.includes(l) ? "Customer's account, not in the insurance approval" : ''].filter(Boolean).join('. '), qty: l.qty, rate: money(cost(l) / (Number(l.qty) || 1)), amount: money(cost(l)), code: codeName(l.code), passed: l.ok ? money(okAmount(l)) : l.ok === false ? 'Not approved' : 'Pending' });
  return {
    kind, sample: !!job.sample,
    title: inv ? 'Invoice' : kind === 'extra' ? 'Supplementary quotation' : ins ? 'Repair quotation' : 'Repair estimate',
    // The columns after the description: heading, value, place in mm on the A4 page (the right edge; for Work the left).
    cols: chk ? [['Qty', 'qty', 112], ['Quoted (Rs.)', 'amount', 144], ['Code', 'code', 160], ['Approved (Rs.)', 'passed', 194]]
      : [['Work', 'work', 112], ['Qty', 'qty', 143], ['Rate (Rs.)', 'rate', 168], ['Amount (Rs.)', 'amount', 194]],
    under: chk ? 'As checked by the insurance assessor' : inv ? (ins ? 'Accident repair, for the insurance claim' : 'Repair') : ins ? 'Accident repair, for the insurance claim' : 'Prices for the repair, before work starts',
    no: docNo(job, kind), date: showDate(job.dates[kind] || today()),
    to: ins && !inv ? { head: 'To', lines: ['The Manager, Motor Claims', i.company || ''].filter(Boolean) } : { head: 'Customer', lines: [c.name, c.address, c.phone].filter(Boolean) },
    facts: [
      ['Vehicle no.', job.plate], ['Make and model', [job.brand, job.model].filter(Boolean).join(' ')], ['Year', job.year],
      ['Chassis no.', job.chassis], ['Engine no.', job.engine], ['Meter', job.km ? `${rs(job.km)} km` : ''],
      ...(ins ? [...(inv ? [['Insurer', i.company]] : [['Owner', c.name], ['Owner phone', c.phone]]), ['Policy no.', i.policy], ['Claim no.', i.claim], ['Accident date', showDate(i.date)],
        ...(inv ? [['Quotation no.', docNo(job, 'quote')], ['Approval', [i.ref, showDate(i.okDate)].filter(Boolean).join(', ')]] : [])] : []),
    ].filter(([, v]) => v),
    tables: [['Spare parts', parts], ['Labour, repair and paint', work]].filter(([, l]) => l.length).map(([head, l]) => ({ head, rows: l.map(row), total: { amount: money(sum(l, cost)), passed: money(sum(l, okAmount)) } })),
    totals: chk ? [['Total quoted', money(total)], ['Total approved', money(sum(lines, okAmount))]] : [...(off ? [['Total', money(total)], ['Discount', '- ' + money(off)]] : []), [inv ? 'Total to pay' : 'Total', money(total - off)]],
    words: inWords(chk ? sum(lines, okAmount) : total - off),
    paid: inv && job.paid.date ? `Paid in full on ${showDate(job.paid.date)}${job.paid.how ? ` by ${job.paid.how.toLowerCase()}` : ''}.` : '',
    notes: chk ? [lines.some((l) => l.ok !== true && l.ok !== false) ? 'Pending lines are decided after the bike is opened.' : ''] : inv
      ? [ins && job.oldKept ? 'Replaced parts are kept for the insurance company to see.' : '']
      : [`These prices are valid for 30 days, until ${showDate(addDays(job.dates[kind] || today(), 30))}.`,
        'Damage that is seen only after the bike is opened will be sent as a supplementary quotation.', ins ? 'Work starts after the written approval of the insurance company.' : ''],
    sign: (inv ? [['Checked by supervisor', 'Dealer signature and rubber stamp'], ['Customer signature', 'Date']]
      : [['Prepared by', 'Dealer signature and rubber stamp'], ...(ins ? [[chk ? { s: 'Assessor name', v: i.assessor } : 'Assessor name', chk ? { s: 'Date and signature', v: showDate(job.dates.checked), ink: i.sign } : 'Date and signature', 'Checked by engineer']] : [])]).map((list) => list.map((x) => (typeof x === 'string' ? { s: x } : x))),
    codes: ins && !inv ? 'For the assessor: ' + Object.entries(CODES).map(([k, v]) => `${codeName(k)} ${v.en.toLowerCase()}`).join(', ') + '.' : '',
    photos: inv || chk ? [] : job.photos.filter((x) => x.cap !== 'Approval letter').map((x) => ({ id: x.id, cap: x.cap })),
  };
}
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const inkSvg = (k) => `<svg class="ink" viewBox="0 0 ${Number(k.w) || 1} ${Number(k.h) || 1}" aria-hidden="true"><path d="${esc(k.d)}"/></svg>`;
export function paperHtml(p, photoUrl) {
  return `<article class="a4 ${p.kind}">${p.sample ? '<b class="stamp">SAMPLE</b>' : ''}
  <header>${LOGO ? `<img src="${esc(LOGO)}" alt="${esc(SHOP.name)}">` : `<strong class="shop">${esc(SHOP.name)}</strong>`}<div>${[SHOP.line && `<b>${esc(SHOP.line)}</b>`, ...HEAD.map(esc)].filter(Boolean).join('<br>')}</div></header>
  <div class="ttl"><div><h2>${esc(p.title)}</h2><p>${esc(p.under)}</p></div><dl><dt>No.</dt><dd class="no">${esc(p.no)}</dd><dt>Date</dt><dd>${esc(p.date)}</dd></dl></div>
  <div class="who"><div><small>${esc(p.to.head)}</small>${p.to.lines.map((l) => `<div>${esc(l)}</div>`).join('') || '<div class="gap">Not filled yet</div>'}</div>
  <dl>${p.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
  <table><thead><tr><th>No.</th><th>Description</th>${p.cols.map(([h, k]) => `<th class="${k}">${h}</th>`).join('')}</tr></thead>
  ${p.tables.map((t) => `<tbody><tr class="sec"><th colspan="${p.cols.length + 2}">${esc(t.head)}</th></tr>${t.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</td>${p.cols.map(([, k]) => `<td class="${k}">${esc(r[k])}</td>`).join('')}</tr>`).join('')}<tr class="sub"><td></td><td>${esc(t.head)} total</td>${p.cols.map(([, k]) => `<td>${t.total[k] || ''}</td>`).join('')}</tr></tbody>`).join('')}
  <tfoot>${p.totals.map(([k, v], i) => `<tr class="${i === p.totals.length - 1 ? 'big' : ''}"><td></td><td>${esc(k)}</td><td colspan="${p.cols.length}">${v}</td></tr>`).join('')}</tfoot></table>
  <p class="words">${esc(p.words)}</p>${p.paid ? `<p class="paidline">${esc(p.paid)}</p>` : ''}
  <ul>${p.notes.filter(Boolean).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
  ${p.sign.map((row) => `<div class="sign">${row.map((x) => `<span>${x.ink ? inkSvg(x.ink) : ''}${x.v ? `<b>${esc(x.v)}</b>` : ''}<i>${esc(x.s)}</i></span>`).join('')}</div>`).join('')}${p.codes ? `<p class="codes">${esc(p.codes)}</p>` : ''}
  ${p.photos.length ? `<h3>Photos of the damage</h3><div class="pics">${p.photos.map((x) => `<figure><img src="${esc(photoUrl(x.id))}" alt="${esc(x.cap)}"><figcaption>${esc(x.cap)}</figcaption></figure>`).join('')}</div>` : ''}
  </article>`;
}

let lib;
const jsPdf = () => (lib ||= new Promise((ok, no) => {
  if (self.jspdf) return ok(self.jspdf.jsPDF);
  const s = document.createElement('script');
  s.src = PLACES.jspdf;
  s.onload = () => ok(self.jspdf.jsPDF);
  s.onerror = () => { lib = null; no(new Error('The PDF maker did not load. Check the internet and try again.')); };
  document.head.append(s);
}));
const picture = (src, max, type = 'image/jpeg') => new Promise((ok) => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    try { ok({ data: c.toDataURL(type, 0.82), w: c.width, h: c.height }); } catch (_) { ok(null); }
    c.width = c.height = 0;
  };
  im.onerror = () => ok(null);
  im.src = src;
});

export async function paperPdf(p, photoUrl) {
  const JsPDF = await jsPdf(), d = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  const L = 14, R = 196, BOTTOM = 281, RED = [207, 24, 34], INK = [23, 23, 26], GREY = [105, 108, 115];
  let y = 0;
  const font = (size, style = 'normal', color = INK) => { d.setFont('helvetica', style); d.setFontSize(size); d.setTextColor(...color); };
  // The PDF's own letters are Latin only, so Sinhala words go in as a small picture.
  const put = (text, x, yy, align = 'left', w = 0) => {
    text = String(text ?? '');
    if (/^[\x20-\x7e\xa0-\xff\n]*$/.test(text)) { d.text(w ? d.splitTextToSize(text, w) : text, x, yy, { align }); return; }
    const px = d.getFontSize() * 4, c = document.createElement('canvas'), g = c.getContext('2d'), f = `${d.getFont().fontStyle === 'bold' ? 700 : 400} ${px}px "Anek Sinhala","Noto Sans Sinhala","Iskoola Pota",sans-serif`;
    g.font = f;
    c.width = Math.ceil(g.measureText(text).width) + 4; c.height = Math.ceil(px * 1.6);
    g.font = f; g.fillStyle = '#17171a'; g.textBaseline = 'alphabetic'; g.fillText(text, 2, px * 1.1);
    const k = 0.3528 / 4, W = Math.min(c.width * k, w || 999), H = c.height * k * (W / (c.width * k));
    d.addImage(c.toDataURL('image/png'), 'PNG', align === 'right' ? x - W : x, yy - px * 1.1 * k, W, H);
  };
  const rule = (yy, color = [200, 203, 208], w = 0.2) => { d.setDrawColor(...color); d.setLineWidth(w); d.line(L, yy, R, yy); };
  const page = (need) => { if (y + need > BOTTOM) { d.addPage(); y = 18; return true; } return false; };

  // Writing kept as "M x y L x y ...", drawn as lines in the same place and shape.
  const drawInk = (k, x, yy, w, h) => {
    const z = Math.min(w / k.w, h / k.h); d.setDrawColor(27, 47, 143); d.setLineWidth(0.4);
    for (const s of String(k.d).split('M').filter(Boolean)) { const q = s.replace(/l\.1 0$/, '').split('L').map((c) => c.split(' ').map(Number)); for (let n = 1; n < q.length; n++) d.line(x + q[n - 1][0] * z, yy + q[n - 1][1] * z, x + q[n][0] * z, yy + q[n][1] * z); }
  };
  const logo = LOGO && (await picture(LOGO, 900, 'image/png'));
  if (logo) { const k = Math.min(48 / logo.w, 28 / logo.h); d.addImage(logo.data, 'PNG', L, 10, logo.w * k, logo.h * k); }
  else { font(17, 'bold'); put(SHOP.name, L, 17, 'left', 76); }
  font(10, 'bold'); put(SHOP.line, R, 14, 'right');
  font(9, 'normal', GREY); HEAD.forEach((t, n) => put(t, R, (SHOP.line ? 18.4 : 14) + n * 4.2, 'right'));
  y = 41; d.setFillColor(...RED); d.rect(L, y, R - L, 1.2, 'F');
  y = 52; font(20, 'bold'); put(p.title, L, y); font(9.5, 'normal', GREY); put(p.under, L, y + 5.5);
  font(9, 'normal', GREY); put('No.', 150, y - 3.5); put('Date', 150, y + 2.5); font(11, 'bold', RED); put(p.no, R, y - 3.5, 'right'); font(10); put(p.date, R, y + 2.5, 'right');
  y += 13; rule(y); y += 6;
  const top = y;
  font(8.5, 'normal', GREY); put(p.to.head, L, y); font(10.5, 'bold');
  p.to.lines.forEach((t, n) => { if (n) font(10); const parts = d.splitTextToSize(String(t), 74); put(t, L, y + 5.2, 'left', 74); y += 5 * (/^[\x20-\xff\n]*$/.test(t) ? parts.length : 1); });
  const half = Math.ceil(p.facts.length / 2);
  p.facts.forEach(([k, v], n) => { const col = n < half ? 0 : 1, yy = top + (n - col * half) * 8.6, x = 94 + col * 52; font(8, 'normal', GREY); put(k, x, yy); font(9.8, 'bold'); put(v, x, yy + 4, 'left', 50); });
  y = Math.max(y + 6, top + half * 8.6 + 1);

  const NAME = p.cols[0][2] - (p.cols[0][1] === 'work' ? 3 : 12) - 25;
  const head = () => { d.setFillColor(...INK); d.rect(L, y, R - L, 7, 'F'); font(9, 'bold', [255, 255, 255]); put('No.', L + 2, y + 4.8); put('Description', 25, y + 4.8); p.cols.forEach(([h, k, x]) => put(h, x, y + 4.8, k === 'work' ? 'left' : 'right')); y += 7; };
  head();
  for (const t of p.tables) {
    if (page(20)) head();
    font(9.5, 'bold', RED); put(t.head, L + 2, y + 5.2); y += 7.4;
    t.rows.forEach((r, n) => {
      font(10); const name = d.splitTextToSize(r.name, NAME); font(8); const note = r.note ? d.splitTextToSize(r.note, NAME) : [], h = 2.6 + name.length * 4.4 + note.length * 3.6;
      if (page(h)) head();
      font(10); put(n + 1, L + 2, y + 4.8); put(r.name, 25, y + 4.8, 'left', NAME); p.cols.forEach(([, k, x]) => put(r[k], x, y + 4.8, k === 'work' ? 'left' : 'right'));
      if (note.length) { font(8, 'normal', GREY); d.text(note, 25, y + 4.4 + name.length * 4.4); }
      y += h; rule(y);
    });
    if (page(8)) head();
    font(9.5, 'normal', GREY); put(`${t.head} total`, 25, y + 5); font(10, 'bold'); p.cols.forEach(([, k, x]) => t.total[k] && put(t.total[k], x, y + 5, 'right')); y += 8;
  }
  const A = R - 2;
  page(20 + p.totals.length * 7); y += 2; rule(y, INK, 0.5);
  p.totals.forEach(([k, v], n) => { const last = n === p.totals.length - 1; y += last ? 8 : 6; font(last ? 13 : 10, last ? 'bold' : 'normal'); put(k, A - 34, y, 'right'); put(v, A, y, 'right'); });
  y += 3.5; rule(y, INK, 0.5); y += 6; font(9.5, 'italic', GREY); const words = d.splitTextToSize(p.words, R - L); d.text(words, L, y); y += words.length * 4.6 + 2;
  if (p.paid) { font(10.5, 'bold'); put(p.paid, L, y + 2); y += 7; }
  const notes = p.notes.filter(Boolean); page(notes.length * 4.8 + p.sign.length * 21 + 12); font(9);
  notes.forEach((n) => { put(n, L, y + 2, 'left', R - L); y += 4.8; });
  for (const row of p.sign) {
    y += 17;
    const w = 52, gap = row.length > 2 ? (R - L - 3 * w) / 2 : 0;
    row.forEach((s, n) => { d.setDrawColor(...INK); d.setLineWidth(0.3); const x = gap ? L + n * (w + gap) : n ? 126 : L, end = gap ? x + w : n ? R : 84; d.line(x, y, end, y); font(8.5, 'normal', GREY); put(s.s, x, y + 4.2);
      if (s.ink) drawInk(s.ink, x + 20, y - 13, end - x - 20, 12);
      if (s.v) { font(9.5, 'bold'); put(s.v, x, y - 1.5, 'left', s.ink ? 24 : end - x); } });
    y += 4.2;
  }
  if (p.codes) { font(8, 'normal', GREY); const c = d.splitTextToSize(p.codes, R - L); d.text(c, L, y + 6); y += 6 + c.length * 3.6; }

  if (p.photos.length) {
    const W = 88, H = 70;
    d.addPage(); font(14, 'bold'); put('Photos of the damage', L, 20); font(9.5, 'normal', GREY); put(`${p.title} ${p.no}`, R, 20, 'right'); y = 27;
    let col = 0;
    for (const x of p.photos) {
      const im = await picture(photoUrl(x.id), 1200);
      if (!im) continue;
      if (col === 0 && y + H + 8 > BOTTOM) { d.addPage(); y = 18; }
      const k = Math.min(W / im.w, H / im.h), w = im.w * k, h = im.h * k, X = L + col * (R - L - W);
      d.addImage(im.data, 'JPEG', X, y, w, h); font(9); put(x.cap, X, y + h + 4.5);
      col = 1 - col; if (!col) y += H + 10;
    }
  }
  const pages = d.getNumberOfPages();
  for (let n = 1; n <= pages; n++) {
    d.setPage(n); font(8, 'normal', GREY); put(`${p.no}   page ${n} of ${pages}`, R, 290, 'right');
    if (p.sample) { font(70, 'bold', [240, 225, 225]); d.setGState(new d.GState({ opacity: 0.45 })); d.text('SAMPLE', 105, 190, { align: 'center', angle: 35 }); d.setGState(new d.GState({ opacity: 1 })); }
  }
  return d.output('blob');
}
