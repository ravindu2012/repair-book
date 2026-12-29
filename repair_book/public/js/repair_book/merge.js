/* Two tablets on one job. merge() puts two changed copies of the same job together; pour() brings the result into the
   job that is open on the screen without making new objects, because an open sheet still points to a line of it. */
const isList = (v) => Array.isArray(v) && v.every((x) => x && typeof x === 'object' && x.id);
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** base = the copy both started from, mine = changed here, theirs = changed on the other tablet.
    What only one side changed is taken from that side; what both changed is taken from here. */
export function merge(base, mine, theirs) {
  if (same(mine, base)) return theirs;
  if (same(theirs, base) || same(mine, theirs)) return mine;
  if (isList(mine) && isList(theirs)) {
    const before = new Map((Array.isArray(base) ? base : []).map((x) => [x.id, x])), have = new Map(mine.map((x) => [x.id, x])), out = [];
    for (const x of theirs) {
      const m = have.get(x.id), b = before.get(x.id);
      if (m) out.push(merge(b, m, x));
      else if (!b || !same(b, x)) out.push(x);        // new there, or changed there after it was removed here
    }
    const taken = new Set(out.map((x) => x.id));
    for (const m of mine) if (!taken.has(m.id) && (!before.has(m.id) || !same(before.get(m.id), m))) out.push(m);
    return out;
  }
  if (isObject(mine) && isObject(theirs)) {
    const b = isObject(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = merge(b[k], mine[k], theirs[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return mine;
}

export function pour(into, from) {
  for (const k of Object.keys(into)) if (!(k in from)) delete into[k];
  for (const k of Object.keys(from)) {
    const a = into[k], b = from[k];
    if (isList(a) && isList(b)) { const old = new Map(a.map((x) => [x.id, x])); a.splice(0, a.length, ...b.map((x) => (old.has(x.id) ? pour(old.get(x.id), x) : x))); } else if (isObject(a) && isObject(b)) pour(a, b);
    else into[k] = b;
  }
  return into;
}
