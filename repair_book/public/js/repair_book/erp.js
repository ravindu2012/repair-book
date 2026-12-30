/* The shop's ERP as the home of the jobs (repair_book/api.py). Every change is first kept on the tablet and then sent, so
   a weak wifi beside the bike loses nothing; two tablets on one job are put together by merge.js. */
import { merge } from './merge.js';
import { anyBike, arrange } from './sold.js';
import { partByName } from './words.js';

const copy = (v) => JSON.parse(JSON.stringify(v));

export async function openErp(cfg, hooks) {
  const KEY = 'repair-book-unsent:' + cfg.user, known = new Map(), busy = new Map(), bills = {};
  let out = {}, mark = null, count = 0, made = 0, state = '';
  try { out = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { out = {}; }
  const keep = () => { try { if (Object.keys(out).length) localStorage.setItem(KEY, JSON.stringify(out)); else localStorage.removeItem(KEY); } catch (_) { /* full: the change is still sent below */ } };
  const alike = (a, b) => JSON.stringify({ ...a, no: 0 }) === JSON.stringify({ ...b, no: 0 });
  const show = (s) => { if (s !== state) { state = s; hooks.state(s); } };

  async function call(method, args = {}, ms = 25000) {
    const form = args instanceof FormData, stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
    let r, j;
    try {
      r = await fetch('/api/method/repair_book.api.' + method, { method: 'POST', credentials: 'same-origin', signal: stop.signal, headers: { Accept: 'application/json', 'X-Frappe-CSRF-Token': cfg.csrf, ...(form ? {} : { 'Content-Type': 'application/json' }) }, body: form ? args : JSON.stringify(args) });
      j = await r.json().catch(() => ({}));
    } catch (_) { show('offline'); throw Object.assign(new Error('offline'), { offline: true }); } finally { clearTimeout(timer); }
    if (r.ok) { if (state) show(''); return j.message; }
    if (r.status === 401 || r.status === 403 || j.exc_type === 'CSRFTokenError') { show('login'); throw Object.assign(new Error('login'), { offline: true }); }
    if (r.status >= 502) { show('offline'); throw Object.assign(new Error('offline'), { offline: true }); }
    let said = '';
    try { said = JSON.parse(JSON.parse(j._server_messages)[0]).message; } catch (_) { /* no words from the ERP */ }
    throw new Error(String(said).replace(/<[^>]*>/g, ' ').trim() || 'ERP ' + r.status);
  }

  /* Sending: one at a time for each job, always the newest copy */
  function send(id) {
    if (busy.has(id)) return busy.get(id);
    const run = (async () => {
      while (out[id]) {
        const o = out[id], n = o.n, sent = o.sent || [];
        // an answer can get lost on the way: any of these copies may be in the ERP already
        if (!sent.length || !alike(sent.at(-1), o.data)) { o.sent = [...sent, copy(o.data)].slice(-6); keep(); }
        const r = await call('save', { uid: id, data: o.data, rev: o.rev });
        const now = out[id];
        if (!now) { if (!r.gone) known.set(id, { rev: r.rev, data: r.data }); return; }   // removed here while it was on the way
        if (r.gone) { delete out[id]; known.delete(id); keep(); hooks.gone(id); return; }
        const before = copy(now.data);
        if (r.conflict || n === now.n) known.set(id, { rev: r.rev, data: r.data });
        if (r.conflict) now.data = merge(o.sent.find((x) => alike(x, r.data)) || o.base, now.data, r.data);
        else if (n === now.n) { delete out[id]; keep(); hooks.change(id, before, r.data, bills[id]); continue; }
        // changed again while it was on the way: the copy the ERP has now is the new starting point
        now.base = r.data; now.rev = r.rev; now.n = ++count; delete now.sent; keep();
        if (r.conflict) hooks.change(id, before, now.data, bills[id]); else { known.set(id, { rev: r.rev, data: r.data }); now.data = { ...now.data, no: r.data.no }; hooks.change(id, before, now.data, bills[id]); }
      }
    })().finally(() => busy.delete(id));
    busy.set(id, run);
    return run;
  }
  const put = async (job) => {
    const { id, bill, ...data } = copy(job), k = known.get(id), o = out[id];
    if (!o && k && JSON.stringify(k.data) === JSON.stringify(data)) return;
    out[id] = { data, base: o ? o.base : k ? k.data : null, rev: o ? o.rev : k ? k.rev : 0, n: ++count, ...(o && o.sent ? { sent: o.sent } : {}) };
    keep();
    try { await send(id); } catch (e) { if (!e.offline) throw e; }
  };
  /** Waits until the ERP has the job as it is on the screen; for what the ERP does with it next. */
  const sure = async (id) => { while (out[id]) await send(id); };

  /* What the other tablets did */
  let looking = null;
  const look = () => (looking ||= (async () => {
    const had = new Set(known.keys()), at = made, r = await call('jobs', { mark });
    if (r.same || at !== made) return;                // a bill made meanwhile is newer than this answer
    const billed = new Set([...Object.keys(bills), ...Object.keys(r.bills)].filter((k) => JSON.stringify(bills[k]) !== JSON.stringify(r.bills[k])));
    for (const k of Object.keys(bills)) if (!r.bills[k]) delete bills[k];
    Object.assign(bills, r.bills);
    const news = Object.keys(r.revs).filter((id) => !known.has(id) || known.get(id).rev < r.revs[id]).filter((id) => !busy.has(id));
    const got = news.length ? await call('read', { uids: news }, 60000) : {};
    for (const id of news) {
      const x = got[id], k = known.get(id);
      if (!x || busy.has(id) || (k && k.rev >= x.rev)) continue;
      if (out[id]) continue;                          // its own send finds the difference and puts both together
      known.set(id, x); hooks.change(id, k ? k.data : null, x.data, bills[id]); billed.delete(id);
    }
    for (const id of billed) if (known.has(id)) hooks.change(id, known.get(id).data, known.get(id).data, bills[id]);
    for (const id of had) if (known.has(id) && !(id in r.revs) && !out[id] && !busy.has(id)) { known.delete(id); hooks.gone(id); }
    mark = busy.size || known.size !== Object.keys(r.revs).length ? null : r.mark;
  })().finally(() => { looking = null; }));
  const tick = async () => {
    try {
      // a job that the ERP does not take must not hold up the others
      for (const id of Object.keys(out)) try { await send(id); } catch (e) { if (e.offline) throw e; }
      await look();
    } catch (_) { /* shown by state; tried again */ }
  };

  await look();
  for (const id of Object.keys(out)) hooks.change(id, null, known.has(id) ? merge(out[id].base, out[id].data, known.get(id).data) : out[id].data, bills[id]);
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 12000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  addEventListener('online', tick);

  const picture = (id, blob) => { const f = new FormData(); f.append('uid', id); f.append('photo', blob, 'photo.jpg'); return f; };
  return {
    home: 'erp', put, canPhoto: true, pen: !!cfg.pen, canRead: !!cfg.canRead, canSave: false,
    remove: async (id) => {
      const unsent = out[id];
      delete out[id]; keep();
      if (busy.has(id)) await busy.get(id).catch(() => {});
      try { if (known.has(id) || (unsent && unsent.sent)) await call('remove', { uid: id }); known.delete(id); } catch (e) { if (unsent && !out[id]) { out[id] = unsent; keep(); } throw e; }
    },
    addPhoto: async (blob, job) => {
      await put(job); await sure(job.id);
      for (let n = 0; ; n++) { try { return (await call('add_photo', picture(job.id, blob), 60000)).id; } catch (e) { if (!e.offline || n > 2) throw e; await new Promise((ok) => setTimeout(ok, 2500)); } }
    },
    photoUrl: (id) => '/private/files/' + encodeURIComponent(id),
    readInk: async (blob, job) => { await put(job); await sure(job.id); return call('read_ink', picture(job.id, blob), 90000); },
    items: async (job, line, typed = '') => {
      const ask = ({ brand, model, color, year, chassis }) => call('items', { name: line.name, side: line.side, bike: { brand, model, color, year, chassis }, typed }), any = !typed && anyBike(job, (partByName(line.name) || {}).c);
      const [own, more] = await Promise.all([ask(job), any ? ask(any).catch(() => []) : []]);
      return arrange(own, job, typed, more);
    },
    known: ({ id, plate, chassis }) => call('known', { plate, chassis, uid: id }),
    billReady: async (job) => { await put(job); await sure(job.id); return call('bill_ready', { uid: job.id }); },
    makeBill: async (job, customer) => { await put(job); await sure(job.id); const bill = await call('make_bill', { uid: job.id, customer }, 60000); bills[job.id] = bill; mark = null; made += 1; return bill; },
    savePdf: async (filename, blob) => ({ filename, blob }),
  };
}
