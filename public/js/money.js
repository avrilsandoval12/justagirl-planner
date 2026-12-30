/* ---------- money ---------- */
const num = s => {
  /* reads 4,500 / 4,500.50 / 4.500,50 / 20.5: the last separator is a decimal one only if 1 or 2 digits follow */
  s = String(s ?? '')
    .replace(/[^\d.,]/g, '')
    .replace(/[.,]+$/, '');
  const m = s.match(/^(.*)[.,](\d{1,2})$/);
  return Number(m ? m[1].replace(/[.,]/g, '') + '.' + m[2] : s.replace(/[.,]/g, '')) || 0;
};
const $$ = (n, c) =>
  (c === 'EUR' ? '€' : '$') + n.toLocaleString('en-US', {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2});

/* a bill's amount: that month's or, if none was entered, the latest from an earlier month */
const billAmount = (id, m) => {
  const p = docs['m_' + m]?.bills?.[id];
  if (p?.amt !== undefined) return {v: p.amt, h: false};
  const k = Object.keys(docs)
    .filter(d => d.startsWith('m_') && d < 'm_' + m && docs[d].bills?.[id]?.amt)
    .sort()
    .pop();
  return {v: k ? docs[k].bills[id].amt : '', h: !!k};
};

/* everything spent in a month: transactions and paid bills (the credit card bill does not add up) */
const monthEntries = m => {
  const M = docs['m_' + m] || {};
  return [
    ...(M.exp || []).map(e => ({
      n: +e.n || 0,
      cur: e.cur === 'EUR' ? 'EUR' : 'USD',
      cat: e.cat,
      method: e.method || 'Not set',
      t: e.t || e.cat,
      date: e.date,
      x: m + '|' + e.id
    })),
    ...get('bills')
      .items.filter(b => M.bills?.[b.id]?.paid && !b.x)
      .map(b => ({
        n: num(billAmount(b.id, m).v),
        cur: b.cur === 'EUR' ? 'EUR' : 'USD',
        cat: 'Fixed bills',
        method: 'Bills',
        t: b.n,
        date: m + '-01',
        fixed: 1
      }))
  ].filter(e => e.n);
};
const sumOf = l => l.reduce((a, e) => a + e.n, 0);
const compact = (n, c) => (c === 'EUR' ? '€' : '$') + n.toLocaleString('en-US', {notation: 'compact', maximumFractionDigits: 1});
const knownMethods = () => {
  const v = new Set(METHODS);
  Object.keys(docs)
    .filter(d => d.startsWith('m_'))
    .sort()
    .slice(-3)
    .forEach(d => (docs[d].exp || []).forEach(e => e.method && v.add(e.method)));
  return [...v];
};
