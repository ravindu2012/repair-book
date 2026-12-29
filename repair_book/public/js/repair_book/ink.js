/* Writing on the blank lines of the page, as in the paper book.
   Pen (or mouse) writes at once; a finger scrolls, unless "finger writes" is on. */
export class Ink {
  constructor(canvas, { rowH, strokes, finger, onChange }) {
    Object.assign(this, { canvas, rowH, strokes, finger, onChange, cur: null, penAt: 0 });
    this.ctx = canvas.getContext('2d');
    this.size();
    const on = (t, f, o) => canvas.addEventListener(t, f, o);
    on('pointerdown', (e) => this.down(e));
    on('pointermove', (e) => this.move(e));
    on('pointerup', (e) => this.up(e));
    on('pointercancel', (e) => this.up(e));
    // The pen must not scroll the page. A palm resting while the pen writes must not either.
    const hold = (e) => {
      const pen = [...e.changedTouches].some((t) => t.touchType === 'stylus');
      if ((pen || this.cur || this.finger || Date.now() - this.penAt < 700) && e.cancelable) e.preventDefault();
    };
    on('touchstart', hold, { passive: false });
    on('touchmove', hold, { passive: false });
    on('contextmenu', (e) => e.preventDefault());
    canvas.style.touchAction = finger ? 'none' : 'pan-y';
  }
  size() {
    const r = this.canvas.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * k); this.canvas.height = Math.round(r.height * k);
    this.ctx.setTransform(k, 0, 0, k, 0, 0);
    this.redraw();
  }
  writes(e) { return e.pointerType !== 'touch' || this.finger; }
  at(e) {
    const r = this.canvas.getBoundingClientRect();
    const force = e.pointerType === 'pen' && e.pressure ? e.pressure : 0.5;
    // x is kept as a share of the width, so a turned tablet still shows the writing in its place
    return [(e.clientX - r.left) / this.w, e.clientY - r.top, force];
  }
  down(e) {
    if (e.pointerType === 'pen') this.penAt = Date.now();
    if (!this.writes(e) || (e.pointerType === 'mouse' && e.button) || this.cur) return;
    if (e.pointerType === 'touch' && Date.now() - this.penAt < 1500) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* the pointer has already gone */ }
    this.cur = { id: e.pointerId, pts: [this.at(e)] };
    this.dot(this.cur.pts[0]);
  }
  move(e) {
    if (!this.cur || e.pointerId !== this.cur.id) return;
    if (e.pointerType === 'pen') this.penAt = Date.now();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of list.length ? list : [e]) {
      const a = this.cur.pts[this.cur.pts.length - 1], b = this.at(ev);
      if (Math.hypot((b[0] - a[0]) * this.w, b[1] - a[1]) < 1.2) continue;
      this.cur.pts.push(b);
      this.seg(this.cur.pts, this.cur.pts.length - 1);
    }
  }
  up(e) {
    if (!this.cur || e.pointerId !== this.cur.id) return;
    const pts = this.cur.pts.map(([x, y, f]) => [Math.round(x * 5000) / 5000, Math.round(y * 10) / 10, Math.round(f * 20) / 20]);
    this.cur = null;
    this.strokes.push(pts);
    this.onChange();
  }
  pen(f) { const c = this.ctx; c.strokeStyle = c.fillStyle = '#1b2f8f'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 1.2 + f * 2.6; }
  dot(p) { this.pen(p[2]); this.ctx.beginPath(); this.ctx.arc(p[0] * this.w, p[1], this.ctx.lineWidth / 2, 0, 7); this.ctx.fill(); }
  seg(pts, i) {
    const X = (p) => p[0] * this.w, a = pts[Math.max(0, i - 2)], b = pts[i - 1], c = pts[i], g = this.ctx;
    this.pen(c[2]);
    g.beginPath();
    g.moveTo((X(a) + X(b)) / 2, (a[1] + b[1]) / 2);
    g.quadraticCurveTo(X(b), b[1], (X(b) + X(c)) / 2, (b[1] + c[1]) / 2);
    g.stroke();
  }
  redraw() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    for (const s of this.strokes) { this.dot(s[0]); for (let i = 1; i < s.length; i++) this.seg(s, i); }
  }
}

/** Strokes sorted onto the lines they were written on: [{row, strokes}] from the top. */
export function inkRows(strokes, rowH) {
  const rows = new Map();
  for (const s of strokes) {
    const ys = s.map((p) => p[1]).sort((a, b) => a - b);
    const row = Math.max(0, Math.floor(ys[ys.length >> 1] / rowH));
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(s);
  }
  return [...rows].sort((a, b) => a[0] - b[0]).map(([row, list]) => ({ row, strokes: list }));
}

/** One picture of the written lines, each with its number printed in the margin, for reading. */
export function inkPicture(rows, rowH, width) {
  const W = 1100, k = (W - 90) / width, H = Math.round(rowH * k) + 26, c = document.createElement('canvas');
  c.width = W; c.height = H * rows.length;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height);
  rows.forEach(({ row, strokes }, i) => {
    const top = i * H;
    g.fillStyle = '#c00'; g.font = '700 34px sans-serif'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 18, top + H / 2);
    g.fillStyle = '#d5dbe3'; g.fillRect(0, top + H - 2, W, 2); g.fillRect(72, top, 2, H);
    g.strokeStyle = g.fillStyle = '#111'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3.4;
    for (const s of strokes) {
      const X = (p) => 86 + p[0] * width * k, Y = (p) => top + 13 + (p[1] - row * rowH) * k;
      g.beginPath();
      if (s.length < 3) { g.arc(X(s[0]), Y(s[0]), 2.4, 0, 7); g.fill(); continue; }
      g.moveTo(X(s[0]), Y(s[0]));
      for (let j = 1; j < s.length; j++) g.lineTo(X(s[j]), Y(s[j]));
      g.stroke();
    }
  });
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

/** The writing of one line as a small drawing that is saved with the line. */
export function inkThumb({ row, strokes }, rowH, width) {
  const all = strokes.flat(), xs = all.map((p) => p[0] * width), ys = all.map((p) => p[1] - row * rowH);
  const x0 = Math.min(...xs) - 3, y0 = Math.min(...ys) - 3, w = Math.max(...xs) - x0 + 3, h = Math.max(...ys) - y0 + 3;
  const d = strokes.map((s) => {
    const step = s.length > 40 ? 2 : 1, pts = s.filter((_, i) => i % step === 0 || i === s.length - 1);
    return 'M' + pts.map((p) => `${Math.round(p[0] * width - x0)} ${Math.round(p[1] - row * rowH - y0)}`).join('L') + (pts.length === 1 ? 'l.1 0' : '');
  }).join('');
  return { w: Math.round(w), h: Math.round(h), d };
}
