const $ = s => document.querySelector(s),
  app = $('#app'),
  sheet = $('#sheet'),
  sheetBody = $('#sheet-body');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- data ---------- */
const CATEGORIES = ['Groceries', 'Eating out', 'Transport', 'Fun', 'Health', 'Clothes & beauty', 'Sports', 'Education', 'Home', 'Other'];
const METHODS = ['Credit card', 'Debit card', 'Apple Pay', 'PayPal', 'Cash', 'Bank transfer'];
const MOODS = ['Happy', 'Calm', 'Energetic', 'Inspired', 'Sensitive', 'Sleepy', 'Anxious', 'Meh'];
const DEF = {
  habits: {
    items: [
      {id: 'move', n: 'Exercise', g: 3},
      {id: 'walk', n: 'Walk or bike', g: 2},
      {id: 'read', n: 'Read', g: 3}
    ]
  },
  bills: {
    items: [
      ['rent', 'Rent'],
      ['power', 'Utilities'],
      ['net', 'Internet'],
      ['phone', 'Phone'],
      ['tv', 'Streaming'],
      ['card', 'Credit card', true]
    ].map(([id, n, x]) => ({id, n, cur: 'USD', x: !!x}))
  },
  study: {items: []},
  tasks: {items: []},
  dump: {items: []},
  savings: {items: []},
  goals: {items: []},
  travels: {items: []},
  hobbies: {items: []},
  routines: {items: []},
  events: {items: []},
  vision: {items: []},
  merchants: {map: {}},
  settings: {welcomed: 0}
};
const defOf = id =>
  DEF[id] ||
  (id.startsWith('d_')
    ? {top: ['a', 'b', 'c'].map(i => ({id: i, t: ''})), list: [], ev: [], habits: {}, routines: {}, mood: []}
    : id.startsWith('m_')
      ? {exp: [], bills: {}}
      : {});
let docs = {},
  mode = 'load',
  stale = false;
const pend = {},
  busy = {};
const get = id => ({...clone(defOf(id)), ...clone(docs[id] || {})});
const STORE_KEY = 'planner';
function put(id, o) {
  docs[id] = clone(o);
  if (mode === 'demo') return;
  if (mode === 'local') {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(docs));
    } catch {
      toast('Could not save on this device');
    }
    return;
  }
  pend[id] = docs[id];
  flush(id);
}
async function flush(id) {
  if (busy[id] || !pend[id]) return;
  busy[id] = 1;
  const o = pend[id];
  delete pend[id];
  try {
    await backend.save(id, clone(o));
    busy[id] = 0;
    flush(id);
  } catch {
    pend[id] ??= o;
    busy[id] = 0;
    toast('Offline: your changes are not saved yet');
    setTimeout(() => flush(id), 5000);
  }
}
const mut = (id, fn, msg) => {
  const old = docs[id],
    o = get(id);
  fn(o);
  put(id, o);
  if (msg)
    toast(msg, () => {
      put(id, old || defOf(id));
      render();
    });
};
/* a path such as "items.ID.t": inside lists it looks up by id */
const step = (o, k) => (Array.isArray(o) ? o.find(x => x.id === k) : (o[k] ??= {}));
const setP = (o, path, v) => {
  const p = path.split('.'),
    l = p.pop(),
    t = p.reduce(step, o);
  if (t) t[l] = v;
};
const at = (o, path) => path.split('.').reduce((a, k) => (Array.isArray(a) && !(k in a) ? a.find(x => x.id === k) : a?.[k]), o);

/* ---------- screen state ---------- */
const st = {
  v: 'today',
  day: today(),
  m: today().slice(0, 7),
  tab: 'week',
  q: 'expense',
  cur: 'USD',
  cat: CATEGORIES[0],
  gt: 'year',
  gy: plannerYear(),
  trip: '',
  open: {},
  ho: {},
  ft: '',
  gp: 'month',
  gc: 'USD',
  gx: '',
  gf: true,
  method: ''
};
try {
  Object.assign(st, JSON.parse(localStorage.getItem('planner-ui') || '{}'));
} catch {}
const saveUI = () => {
  try {
    localStorage.setItem('planner-ui', JSON.stringify({open: st.open, ho: st.ho, method: st.method}));
  } catch {}
};
let opened = today();
