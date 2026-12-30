// What the calendar widget may read: events, exams, trips and open to-dos. Never money, mood or photos.
import { isDate, json } from './http.js';

const DAY = 864e5;
const FIELDS = {
  events: ['t', 'h', 'h2', 'cat', 'date', 'rep', 'days', 'until', 'skip', 'n'],
  study: ['n', 'date'],
  travels: ['t', 'date', 'to'],
  tasks: ['t', 'date', 'd']
};
const pick = (source, names) => Object.fromEntries(names.filter((name) => name in source).map((name) => [name, source[name]]));

export async function agendaForWidget(req, url, env) {
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if (!isDate(from) || !isDate(to) || Date.parse(to) - Date.parse(from) > 400 * DAY) return json({ error: 'dates' }, 400);

  const { results } = await env.DB.prepare(
    "SELECT id, data FROM docs WHERE id IN ('events', 'study', 'travels', 'tasks') OR (id >= ? AND id <= ?)"
  )
    .bind(`d_${from}`, `d_${to}`)
    .all();
  const docs = {};
  for (const row of results) {
    const data = JSON.parse(row.data);
    const fields = FIELDS[row.id];
    docs[row.id] = fields
      ? { items: (data.items || []).filter((x) => row.id !== 'tasks' || !x.d).map((x) => pick(x, fields)) }
      : pick(data, ['top', 'list', 'ev']);
  }
  return json({ docs });
}
