// To-dos for Apple Reminders: only tasks, the top 3 and the checklist (text, date and done).
import { updateDoc } from './docs.js';
import { isDate, json, readJson } from './http.js';

const KEY = /^(tasks\|items|d_\d{4}-\d\d-\d\d\|(?:top|list))\|([\w-]{1,40})$/;

function changeFor(op) {
  const title = typeof op?.t === 'string' ? op.t.trim().slice(0, 500) : '';
  const date = op?.date === '' || isDate(op?.date) ? op.date : undefined;

  if (op?.op === 'create') {
    if (!/^[\w-]{4,40}$/.test(op.id) || !title) return null;
    return {
      doc: 'tasks',
      apply(data) {
        data.items ??= [];
        if (!data.items.some((x) => x.id === op.id)) data.items.push({ id: op.id, t: title, date: date || '' });
      }
    };
  }

  const key = String(op?.k).match(KEY);
  if (!key) return null;
  const [doc, list] = key[1].split('|');
  return {
    doc,
    apply(data) {
      const items = data[list] || [];
      const i = items.findIndex((x) => x.id === key[2]);
      if (i < 0) return;
      if (op.op === 'delete') {
        // The top 3 always keeps its three slots.
        if (list === 'top') Object.assign(items[i], { t: '', d: false });
        else items.splice(i, 1);
      } else if (op.op === 'edit') {
        if (typeof op.d === 'boolean') items[i].d = op.d;
        if (title) items[i].t = title;
        if (date !== undefined && doc === 'tasks') items[i].date = date;
      }
    }
  };
}

export async function todos(req, url, env) {
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if (!isDate(from) || !isDate(to)) return json({ error: 'dates' }, 400);

  if (req.method === 'POST') {
    const body = await readJson(req, 3e5);
    if (!Array.isArray(body?.ops) || body.ops.length > 100) return json({ error: 'data' }, 400);
    const changes = body.ops.map(changeFor);
    if (changes.includes(null)) return json({ error: 'data' }, 400);
    for (const doc of new Set(changes.map((c) => c.doc))) {
      const mine = changes.filter((c) => c.doc === doc);
      await updateDoc(env.DB, doc, { items: [] }, (data) => {
        if (doc !== 'tasks' && !data.top && !data.list) return false;
        mine.forEach((c) => c.apply(data));
      });
    }
  }

  const { results } = await env.DB.prepare("SELECT id, data FROM docs WHERE id = 'tasks' OR (id >= ? AND id <= ?)")
    .bind(`d_${from}`, `d_${to}`)
    .all();
  const items = [];
  for (const row of results) {
    const data = JSON.parse(row.data);
    const isTasks = row.id === 'tasks';
    for (const list of isTasks ? ['items'] : ['top', 'list']) {
      for (const x of data[list] || []) {
        if (x.t?.trim()) items.push({ k: `${row.id}|${list}|${x.id}`, t: x.t, d: !!x.d, date: isTasks ? x.date || '' : row.id.slice(2) });
      }
    }
  }
  return json({ items });
}
