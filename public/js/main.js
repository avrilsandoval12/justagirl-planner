/* ---------- side menu ---------- */
const nav = () => [
  [
    'Headquarters',
    'home',
    [
      ['today', 'Today'],
      ['planner|week', 'Week'],
      ['planner|month', 'Month'],
      ['planner|year', 'Year'],
      ['planner|tasks', 'Tasks'],
      ['ideas', 'Brain dump']
    ]
  ],
  [
    'Goals',
    'goals|year',
    [
      ['goals|year', 'My year'],
      ['goals|month', 'By month'],
      ['goals|vision', 'Vision board']
    ]
  ],
  ['Studies', 'study', get('study').items.map(s => ['study#course-' + s.id, s.n])],
  [
    'Finance',
    'finance',
    [
      ['finance|charts', 'Charts'],
      ['finance#transactions', 'Transactions'],
      ['finance#bills', 'Upcoming bills'],
      ['finance#savings', 'Savings']
    ]
  ],
  [
    'Wellness',
    'wellness',
    [
      ['wellness', 'Mood and sleep'],
      ['wellness#routines', 'Routines'],
      ['meals', 'Meal planner']
    ]
  ],
  ['Habits', 'habits', []],
  ['Hobbies', 'hobbies', []],
  ['Travels', 'travels', get('travels').items.map(t => ['travels|' + t.id, t.t])]
];
const here = () =>
  st.v === 'planner'
    ? 'planner|' + st.tab
    : st.v === 'goals'
      ? 'goals|' + st.gt
      : st.v === 'finance' && st.ft
        ? 'finance|' + st.ft
        : st.v === 'travels' && st.trip
          ? 'travels|' + st.trip
          : st.v;
const side = () => {
  const h = here();
  return `<p class="logo"><i>My planner</i>${plannerYear()}</p><button class="b" data-a="quick" data-x="expense">Quick add</button>${nav()
    .map(([n, x, l]) => {
      const act = x === h || x.split('|')[0] === st.v || l.some(i => i[0] === h),
        o = st.open[n] ?? act;
      return `<div class="sg"><div class="sh"><button class="${act ? 'on' : ''}" data-a="nav" data-x="${x}">${n}</button>${l.length ? `<button class="cv" data-a="fold" data-x="${n}|${o ? '' : 1}" aria-expanded="${!!o}" aria-label="Expand ${n}"></button>` : ''}</div>${o ? l.map(([k, t]) => `<button class="si" data-a="nav" data-x="${esc(k)}" ${k === h ? 'aria-current="page"' : ''}>${esc(t)}</button>`).join('') : ''}</div>`;
    })
    .join('')}`;
};

/* ---------- actions ---------- */
const A = {
  go: v => {
    st.trip = st.ft = '';
    go(v);
  },
  ft: t => {
    st.ft = t;
    st.gx = '';
    render();
    scrollTo(0, 0);
  },
  gp: k => {
    st.gp = k;
    st.gx = '';
    render();
  },
  gc: c => {
    st.gc = c;
    st.gx = '';
    render();
  },
  gx: k => {
    st.gx = st.gx === k ? '' : k;
    render();
  },
  gf: () => {
    st.gf = !st.gf;
    st.gx = '';
    render();
  },
  gm: m => {
    st.m = m;
    st.gp = 'month';
    st.gx = '';
    render();
  },
  nav: x => {
    const [p, h] = x.split('#'),
      [v, t] = p.split('|');
    if (v === 'planner') st.tab = t;
    if (v === 'goals') st.gt = t;
    if (v === 'travels') st.trip = t || '';
    if (v === 'finance') st.ft = t || '';
    go(v);
    if (h) document.getElementById(h)?.scrollIntoView();
  },
  look: v => {
    lv = v;
    lookDraw();
    if (!sheet.open) sheet.showModal();
    sheetBody.scrollTop = 0;
  },
  ltex: t => setLook({tex: t}),
  lcol: c => setLook({color: c}),
  lreset: () => {
    setLook(null, 'Back to the original');
    sheet.close();
  },
  fold: x => {
    const [g, o] = x.split('|');
    st.open[g] = !!o;
    saveUI();
    render();
  },
  acc: id => {
    st.ho[id] = !st.ho[id];
    saveUI();
    render();
  },
  gy: n => {
    st.gy = +n ? Math.max(FIRST_YEAR, st.gy + +n) : plannerYear();
    render();
  },
  later: () => sheet.close(),
  bring: (x, e, b) => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'),
  gt: t => {
    st.gt = t;
    render();
  },
  sel: k => {
    st.day = k;
    render();
  },
  ev: x => {
    const [id, k, src] = x.split('|'),
      e = (src === 'ev' ? get('events').items : get('d_' + k).ev).find(z => z.id === id);
    if (e) evOpen(e, k, src);
  },
  slot: (x, e, b) => {
    const [k, from] = x.split('|');
    let h = '';
    if (from != null) {
      const m = +from * 60 + Math.floor((e.clientY - b.getBoundingClientRect().top) / 24) * 30,
        f = n => `${String(Math.floor(n / 60)).padStart(2, 0)}:${String(n % 60).padStart(2, 0)}`;
      h = f(m);
      return evOpen({h, h2: m + 60 < 1440 ? f(m + 60) : ''}, k);
    }
    evOpen({}, k);
  },
  ecat: c => {
    ed.cat = c;
    press('ecat', c);
  },
  edow: n => {
    ed.days = ed.days.includes(+n) ? ed.days.filter(d => d !== +n) : [...ed.days, +n];
    evDow();
  },
  elv: () => {
    ed.days = [1, 2, 3, 4, 5];
    evDow();
  },
  edel: () => evDel(),
  scope: s => ed.go(s),
  vdel: id => {
    const i = get('vision').items.find(z => z.id === id);
    mut(
      'vision',
      o => {
        o.items = o.items.filter(z => z.id !== id);
      },
      'Removed from the board'
    );
    render();
    if (i.img && assets)
      setTimeout(() => {
        if (!get('vision').items.some(z => z.id === id)) assets.delete(i.img).catch(() => {});
      }, 9000);
  },
  open: k => {
    st.day = k;
    go('today');
  },
  month: m => {
    st.m = m;
    st.tab = 'month';
    render();
    scrollTo(0, 0);
  },
  tab: t => {
    st.tab = t;
    render();
  },
  day: n => {
    st.day = +n ? plus(st.day, +n) : today();
    render();
    scrollTo(0, 0);
  },
  wk: n => {
    st.day = +n ? plus(st.day, 7 * n) : today();
    render();
  },
  mon: n => {
    st.m = +n ? plusM(st.m, +n) : today().slice(0, 7);
    render();
  },
  yr: n => {
    st.m = +n ? plusM(st.m, 12 * n) : today().slice(0, 7);
    render();
  },
  tog: x => {
    const [d, p] = x.split('|');
    mut(d, o => setP(o, p, !at(o, p)));
    render();
  },
  del: x => {
    const [d, p] = x.split('|'),
      q = p.split('.'),
      id = q.pop();
    mut(
      d,
      o => {
        const a = at(o, q.join('.')),
          i = a.findIndex(z => z.id === id);
        if (i >= 0) a.splice(i, 1);
      },
      'Deleted'
    );
    render();
  },
  habits: x => {
    const [k, h] = x.split('|');
    mut('d_' + k, o => {
      o.habits[h] = !o.habits[h];
    });
    render();
  },
  mood: x => {
    mut('d_' + st.day, o => {
      o.mood = o.mood.includes(x) ? o.mood.filter(m => m !== x) : [...o.mood, x];
    });
    render();
  },
  water: n => {
    mut('d_' + st.day, o => {
      o.water = o.water === +n ? n - 1 : +n;
    });
    render();
  },
  sleep: n => {
    mut('d_' + st.day, o => {
      o.sleep = o.sleep == null ? 8 : Math.max(0, Math.min(16, o.sleep + +n));
    });
    render();
  },
  bringOver: () => moveP(plus(st.day, -1), st.day),
  carryOver: () => moveP(st.day, plus(st.day, 1)),
  /* paying freezes that month's amount, so a later increase does not change what was already paid */
  payBill: x => {
    const [m, id] = x.split('|'),
      a = billAmount(id, m).v;
    mut('m_' + m, o => {
      const b = (o.bills[id] ??= {});
      b.paid = !b.paid;
      if (b.paid && b.amt === undefined && a) b.amt = a;
    });
    render();
  },
  bcur: id => {
    mut('bills', o => {
      const b = o.items.find(x => x.id === id);
      b.cur = b.cur === 'EUR' ? 'USD' : 'EUR';
    });
    render();
  },
  min: x => {
    const [id, n] = x.split('|');
    mut('study', o => o.items.find(x => x.id === id)?.min.push({id: uid(), date: today(), n: +n}));
    toast(`${n} minutes added`);
    render();
  },
  gcat: c => {
    const {m, id} = eg;
    let t = '';
    mut('m_' + m, o => {
      const e = o.exp.find(x => x.id === id);
      if (e) {
        e.cat = c;
        t = simplify(e.t);
      }
    });
    if (t)
      mut('merchants', o => {
        (o.map ??= {})[t] = c;
      });
    press('gcat', c);
    render();
  },
  gmed: c => {
    const {m, id} = eg;
    let v = '';
    mut('m_' + m, o => {
      const e = o.exp.find(x => x.id === id);
      if (e) {
        v = e.method === c ? '' : c;
        if (v) e.method = v;
        else delete e.method;
      }
    });
    press('gmed', v);
    render();
  },
  expense: x => editExpense(...x.split('|')),
  notifications: async () => {
    const v = backend.notifications;
    try {
      if (v.on) {
        await v.disable();
        toast('Notifications are off');
      } else toast((await v.enable()) ? 'Done, a test one is on its way' : 'Turned on, but the test one could not be sent');
    } catch (e) {
      toast(e.message === 'permission' ? 'Permission is off: Settings, Notifications, Planner' : 'Could not turn them on. Try again');
    }
    render();
  },
  pick: () => {
    const i = get('hobbies').items;
    st.pick = i[Math.floor(Math.random() * i.length)].t;
    render();
  },
  convert: x => {
    const [id, w] = x.split('|'),
      i = get('dump').items.find(z => z.id === id);
    if (w) mut('d_' + (w === 'today' ? today() : plus(today(), 1)), o => o.list.push({id: i.id, t: i.t}));
    else mut('tasks', o => o.items.push({id: i.id, t: i.t}));
    mut('dump', o => {
      o.items = o.items.filter(z => z.id !== id);
    });
    toast(w === 'today' ? 'It is in your day' : w ? 'It is in tomorrow' : 'It is in your tasks');
    render();
  },
  quick,
  close: () => sheet.close(),
  qcur: c => {
    st.cur = c;
    press('qcur', c);
  },
  qcat: c => {
    st.cat = c;
    press('qcat', c);
  },
  qmed: c => {
    st.method = st.method === c ? '' : c;
    press('qmed', st.method);
  }
};
const press = (a, x) => sheet.querySelectorAll(`[data-a=${a}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.x === x));
function moveP(from, to) {
  const l = openItems(from);
  mut('d_' + to, o => l.forEach(i => o.list.push({id: uid(), t: i.t})));
  mut('d_' + from, o => {
    o.list = o.list.filter(i => i.d);
    o.top.forEach(i => {
      if (!i.d) i.t = '';
    });
  });
  toast(l.length === 1 ? '1 thing moved' : `${l.length} things moved`);
  render();
}
function go(v) {
  st.v = v;
  if (location.hash.slice(1) !== v) location.hash = v;
  render();
  scrollTo(0, 0);
}
let tt;
function toast(m, undo) {
  const e = $('#toast');
  e.textContent = m;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Undo';
    b.onclick = () => {
      undo();
      e.className = '';
    };
    e.append(b);
  }
  e.className = 'on';
  try {
    e.hidePopover();
    e.showPopover();
  } catch {
    try {
      e.showPopover();
    } catch {}
  }
  clearTimeout(tt);
  tt = setTimeout(
    () => {
      e.className = '';
    },
    undo ? 6000 : 2600
  );
}

const ICON = {
  home: '<path d="M3 7h7l2 3h9v9H3z"/>',
  today:
    '<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4c-3-6 3-6 0 0M14.5 11.2c5-4.600 6.700 1 0 0M13.500 14.100c6 3.500 1.500 7 0 0M10.500 14.100c-1.500 7-6 3.500 0 0M9.500 11.200c-6.700 1-5-4.600 0 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  planner: '<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500v4M15.500 3.500v4"/>',
  finance: '<path d="M12 20S4 15 4 9.300A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.300C20 15 12 20 12 20z"/>'
};
/* painted again only when the cover changes, because the soft layer is costly to blur */
let painted = '';
function paintBackground() {
  const look = cover(st.v);
  document.title = `My Planner ${plannerYear()}`;
  document.documentElement.style.setProperty('--e', embossed(plannerYear()));
  if (look === painted) return;
  painted = look;
  for (const layer of document.querySelectorAll('#bg i')) layer.style.cssText = look;
}
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 96), {passive: true});

function render() {
  if (mode === 'load') return;
  const f = document.activeElement,
    fid = f?.id,
    keep = [...app.querySelectorAll('[data-k]')].map(e => [e.id, e.value]);
  app.innerHTML = P[st.v]();
  paintBackground();
  app.querySelectorAll('textarea').forEach(grow);
  keep.forEach(([id, v]) => {
    const e = document.getElementById(id);
    if (e && v) e.value = v;
  });
  if (fid && app.contains(document.getElementById(fid))) document.getElementById(fid).focus({preventScroll: true});
  $('#side').innerHTML = side();
  $('#nav').innerHTML = [
    ['home', 'Home'],
    ['today', 'Today'],
    ['plus', ''],
    ['planner', 'Planner'],
    ['finance', 'Finance']
  ]
    .map(([v, t]) =>
      v === 'plus'
        ? `<button class="plus" data-a="quick" data-x="expense" aria-label="Quick add"><svg viewBox="0 0 24 24">${ICON.plus}</svg></button>`
        : `<button data-a="go" data-x="${v}" ${st.v === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24">${ICON[v]}</svg>${t}</button>`
    )
    .join('');
}

/* ---------- page events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && mode !== 'load') {
    commit();
    const f = () => A[b.dataset.a](b.dataset.x, e, b);
    b.tagName === 'A' ? setTimeout(f) : f();
  } else if (e.target === sheet) sheet.close();
});
const wait = new Map();
const commit = () => {
  wait.forEach(([t, d, p, v]) => {
    clearTimeout(t);
    mut(d, o => setP(o, p, v));
  });
  wait.clear();
};
const edit = (e, ms) => {
  const x = e.dataset.e;
  if (!x) return;
  const [d, p] = x.split('|');
  clearTimeout(wait.get(x)?.[0]);
  wait.set(x, [setTimeout(commit, ms), d, p, e.value]);
};
/* instant preview while the control moves */
const livePreview = e => {
  const p = $('#lk-p');
  if (e.id === 'lk-y') p.style.backgroundPosition = `50% ${+e.value}%`;
  else {
    p.style.setProperty('--tab', e.value);
    p.style.backgroundColor = e.value;
  }
};
document.addEventListener('input', e => {
  if (e.target.matches('textarea')) grow(e.target);
  edit(e.target, 500);
  if (/^lk-[yc]$/.test(e.target.id)) {
    livePreview(e.target);
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('textarea')) {
    e.preventDefault();
    e.target.blur();
  }
});
document.fonts?.ready.then(() => app.querySelectorAll('textarea').forEach(grow));
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'vb' && t.files.length) return uploadPhotos([...t.files]);
  if (t.id === 'lk-f' && t.files.length) return lookPhoto(t.files[0]);
  if (t.id === 'e-r') evVis();
  if (t.id === 'e-d' && t.value && ed.days.length < 2) {
    ed.days = [];
    evVis();
  }
  if (e.target.dataset.e) {
    edit(e.target, 0);
    commit();
    if (/^lk-/.test(e.target.id)) {
      render();
      lookPrev();
    }
    if ('r' in e.target.dataset) render();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) commit();
});
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (stale && !document.activeElement?.matches('input,select,textarea')) {
      stale = false;
      render();
    }
  }, 60)
);
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'qf') return saveQuick(f);
  if (f.id === 'ef') return evSave(f);
  if (f.id === 'ny') return startYear(f);
  if (!f.dataset.add) return;
  const [d, l] = f.dataset.add.split('|'),
    v = Object.fromEntries(new FormData(f));
  v.t = v.t.trim();
  if ('url' in v) {
    const u = safe(url1(v.url));
    if (v.url && !u) return toast('That link does not look right');
    v.url = u;
    if (!v.t && u) v.t = linkLabel(u);
  }
  if (!v.t) return;
  if (v.to && v.date && v.to < v.date) return toast('The return is before the departure');
  commit();
  const o = {id: uid(), ...v};
  if (v.y) o.y = +v.y;
  if (d === 'habits') {
    o.n = o.t;
    o.g = 3;
  }
  if (d === 'bills') {
    o.n = o.t;
    o.cur = 'USD';
  }
  if (d === 'study' && l === 'items') {
    o.n = o.t;
    o.min = [];
    o.topics = [];
  }
  mut(d, doc => {
    const p = l.split('.'),
      n = p.pop(),
      t = p.reduce(step, doc);
    (t[n] ??= []).push(o);
  });
  f.reset();
  render();
});
addEventListener('hashchange', () => {
  const v = location.hash.slice(1);
  if (VIEWS.includes(v) && v !== st.v) {
    st.v = v;
    render();
    scrollTo(0, 0);
  }
});

/* ---------- day change ---------- */
setInterval(() => {
  if (mode === 'load') return;
  if (today() !== opened) {
    /* whatever was showing the present moves on with it */
    if (st.day === opened) st.day = today();
    if (st.m === opened.slice(0, 7)) st.m = today().slice(0, 7);
    st.gy = plannerYear();
    opened = today();
    render();
    welcomeYear();
  }
}, 1000);

/* ---------- start ---------- */
const localDocs = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
  } catch {
    return {};
  }
};
async function start() {
  const view = location.hash.slice(1);
  if (VIEWS.includes(view)) st.v = view;
  /* ?demo shows made-up data and saves nothing */
  if (DEMO) {
    docs = demoDocs();
    mode = 'demo';
    render();
    return welcomeYear();
  }
  const slow = setTimeout(() => {
    if (mode === 'load') app.innerHTML = '<p class="wait">This is taking longer than usual. Still trying…</p>';
  }, 10000);
  const online = await backend.available();
  /* on a plain static host there is no server: everything stays in this browser */
  if (!online) {
    clearTimeout(slow);
    docs = localDocs();
    mode = 'local';
    render();
    return welcomeYear();
  }
  assets = backend.photos;
  backend.start(received => {
    clearTimeout(slow);
    const first = mode === 'load',
      fresh = clone(received);
    for (const id in docs) if (pend[id] || busy[id]) fresh[id] = docs[id];
    const changed = JSON.stringify(fresh) !== JSON.stringify(docs);
    docs = fresh;
    mode = 'db';
    if (first) {
      render();
      if (entryUrl) openLink(entryUrl);
      else welcomeYear();
      backend.notifications.check().then(on => {
        if (on && st.v === 'home') render();
      });
    } else if (changed) {
      if (document.activeElement?.matches('#app input,#app select,#app textarea')) stale = true;
      else render();
    }
  });
}
start();
