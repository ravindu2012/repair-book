/* Which Items are offered first for a part. Each Item says on how many bills of the last two years it was (`sold`). */
const PAINT = [['red', /\bRED\b|MAROON/], ['black', /\bBLACK\b/], ['blue', /\bBLUE\b/], ['grey', /\bGR[AE]Y\b|SILVER/], ['yellow', /YELL?OW|GOLD/], ['green', /GRE+N/], ['orange', /ORANGE/], ['white', /\bWHITE\b/]];
const MAKERS = ['HONDA', 'YADEA', 'BAJAJ', 'TVS', 'YAMAHA', 'SUZUKI', 'HERO'], ROMAN = { III: '3', IV: '4', VI: '6' };
const YADEA = ['T5', 'T9', 'E8', 'M6'];   // stands in the part number too: 33100-N0T5-0100
const upper = (v) => String(v || '').toUpperCase(), isDio = (job) => upper(job.model).includes('DIO');

/** The '4' of 'Dio BS-4', by the same rules as bs_version() of core/job.py. */
function shape(job) {
  const model = upper(job.model), said = /BS[\s-]*(\d)/.exec(model), year = parseInt(job.year, 10) || 0;
  if (said || !isDio(job)) return said ? said[1] : '';
  if (/^ME4JF9[89]/.test(upper(job.chassis)) || /\b(?:125|STD|DLX|SMART)\b/.test(model) || year > 2020) return '6';
  if (/ON LIGHT|\bDX\b/.test(model) || (year >= 2017 && year <= 2019)) return '4';
  return /(?:TWO|SINGLE) TONE/.test(model) || (year >= 2012 && year <= 2016) ? '3' : '';
}
/** An Item of another colour, or of another shape of the Dio, than this bike. */
function another(name, job) {
  const mine = shape(job), its = /BS[\s-]*(?:(\d)|(III|IV|VI)\b)/.exec(name), colour = String(job.color || '').toLowerCase().replace('gray', 'grey');
  if (mine && its && mine !== (its[1] || ROMAN[its[2]])) return true;
  if (!colour) return false;
  const named = PAINT.filter(([, form]) => form.test(name));
  return (named.length > 0 && !named.some(([word]) => colour.includes(word))) || (/\bMATT?E?\b/.test(name) && !colour.includes('mat'));
}
/** The bike to ask the ERP about a second time. Many Items that we sell most do not say the model: MAJJAD BS4 BLUE, FORK
    COVER SET - HONDA. A name with the model hides them, so the second question leaves it out; for a part in the colour
    of a Dio it asks for the shape. */
export const anyBike = (job, coloured) => (job.model ? { ...job, model: coloured && isDio(job) ? 'BS' + (shape(job) && '-' + shape(job)) : '' } : null);
/** The ERP's own order (`own`), with what we really sell moved up. It never moves up another colour or another shape. Of
    the Items without the model in the name (`any`) only those that we sell, or that are of the Dio's shape. What the staff
    searched for themselves keeps the ERP's order. */
export function arrange(own, job, typed = '', any = []) {
  const sold = (x) => Number(x.sold) || 0;
  if (typed) return own;
  const brand = upper(job.brand), yadea = brand === 'YADEA', mine = yadea && YADEA.find((m) => upper(job.model).includes(m)), have = new Set(own.map((x) => x.code));
  const fits = (name) => !MAKERS.some((m) => m !== brand && new RegExp(`\\b${m}\\b`).test(name)) && (isDio(job) || !/\bBS[\s-]*\d/.test(name));
  const more = any.map((x, n) => ({ x, n: n + 1 })).filter(({ x }) => !have.has(x.code) && fits(upper(x.name)) && (sold(x) || (/\bBS[\s-]*\d/.test(upper(x.name)) && !another(upper(x.name), job))));
  const points = ({ x, n }) => {
    const name = upper(x.name);
    let up = sold(x) && !another(name, job) ? Math.min(5, 1.6 * Math.log2(sold(x))) : 0;
    if (yadea) up += (/YADEA/.test(upper(x.group)) ? 6 : 0) + (mine && name.includes(mine) ? 5 : YADEA.some((m) => name.includes(m)) ? -4 : 0);
    return up - n;
  };
  return [...own.map((x, n) => ({ x, n })), ...more].filter(({ x }) => !yadea || fits(upper(x.name)) || /YADEA/.test(upper(x.group)))
    .map((one) => ({ x: one.x, p: points(one) })).sort((a, b) => b.p - a.p).slice(0, 10).map(({ x }) => x);
}
