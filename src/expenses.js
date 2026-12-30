// Expenses sent by the home screen widget and by Shortcuts automations. Their key can add an
// expense or change its category, and gets nothing back but the day's total.
import { readDoc, updateDoc } from './docs.js';
import { isDate, json, readJson } from './http.js';
import { notify } from './push.js';

const SYMBOLS = { USD: '$', EUR: '€' };
const money = (amount, currency) =>
  SYMBOLS[currency] + amount.toLocaleString('en-US', { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 });
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** "Café Olé " and "CAFE OLE" are the same shop. */
const simplify = (name) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const isValid = (e) =>
  e &&
  typeof e === 'object' &&
  /^[\w-]{6,40}$/.test(e.id) &&
  Number.isFinite(e.n) &&
  e.n > 0 &&
  e.n < 1e12 &&
  Object.hasOwn(SYMBOLS, e.cur) &&
  text(e.cat, 41).length > 0 &&
  text(e.cat, 41).length <= 40 &&
  isDate(e.date);

export async function addExpense(req, url, env) {
  const body = await readJson(req, 4000);
  if (!isValid(body)) return json({ error: 'data' }, 400);

  const expense = {
    id: body.id,
    n: Math.round(body.n * 100) / 100,
    cur: body.cur,
    cat: text(body.cat, 40),
    t: text(body.t, 200),
    date: body.date
  };
  if (text(body.method, 60)) expense.method = text(body.method, 60);
  const shop = simplify(expense.t);

  // A category corrected once applies to that shop from then on.
  if (body.auto && shop) {
    const { map } = (await readDoc(env.DB, 'merchants')).data || {};
    if (map && Object.hasOwn(map, shop)) expense.cat = map[shop];
  }
  if (body.fix && shop) {
    await updateDoc(env.DB, 'merchants', { map: {} }, (doc) => {
      doc.map ??= {};
      if (doc.map[shop] === expense.cat) return false;
      doc.map[shop] = expense.cat;
    });
  }

  let added = false;
  const month = expense.date.slice(0, 7);
  const doc = await updateDoc(env.DB, `m_${month}`, { exp: [], bills: {} }, (data) => {
    data.exp ??= [];
    const existing = data.exp.find((e) => e.id === expense.id);
    added = !existing && !body.fix;
    if (added) data.exp.push(expense);
    else if (existing && body.fix && existing.cat !== expense.cat) existing.cat = expense.cat;
    else return false; // sending the same expense again does not duplicate it
  });

  const today = { USD: 0, EUR: 0 };
  for (const e of doc.exp) if (e.date === expense.date) today[e.cur === 'EUR' ? 'EUR' : 'USD'] += e.n;

  let push = 0;
  if (added && body.notify) {
    push = await notify(env.DB, url.origin, {
      title: `${money(expense.n, expense.cur)} on ${expense.cat}`,
      body: `${expense.t ? `${expense.t}. ` : ''}${money(today[expense.cur], expense.cur)} today. Tap to change the category or payment method.`,
      url: `/?expense=${expense.id}&m=${month}`
    });
  }
  return json({ ok: true, today, cat: expense.cat, push });
}

/** "Was this an expense?" Tapping the notification opens the form with the details filled in. */
export async function askAboutExpense(req, url, env) {
  const body = await readJson(req, 4000);
  if (!body || !text(body.title, 120)) return json({ error: 'data' }, 400);
  const query = new URLSearchParams({ add: '1', detail: text(body.detail, 200) });
  if (Number.isFinite(+body.n) && +body.n > 0) query.set('n', +body.n);
  if (body.cur === 'EUR') query.set('cur', 'EUR');
  if (text(body.method, 60)) query.set('method', text(body.method, 60));
  return json({ push: await notify(env.DB, url.origin, { title: text(body.title, 120), body: text(body.body, 300), url: `/?${query}` }) });
}
