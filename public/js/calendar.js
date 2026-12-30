/* ---------- events, repetitions and the hour grid ---------- */
const CAL = {Work: '#4a1628', Exercise: '#b83e63', Personal: '#a3536d', Health: '#7d4a86', Study: '#23232b', Social: '#c23a78'};
const REP = {
  '': 'Does not repeat',
  day: 'Every day',
  every: 'Every few days',
  week: 'Every week',
  week2: 'Every 2 weeks',
  month: 'Every month',
  year: 'Every year'
};
const DOW = [
  [1, 'M'],
  [2, 'T'],
  [3, 'W'],
  [4, 'T'],
  [5, 'F'],
  [6, 'S'],
  [0, 'S']
];
const everyN = n => Math.max(1, Math.min(365, Math.round(+n) || 2));
const hits = (e, k) => {
  if (k < e.date || (e.until && k > e.until) || e.skip?.includes(k)) return false;
  if (!e.rep) return k === e.date;
  if (e.rep === 'day') return true;
  if (e.rep === 'every') return diff(e.date, k) % everyN(e.n) === 0;
  if (e.rep === 'month') return k.slice(8) === e.date.slice(8);
  if (e.rep === 'year') return k.slice(5) === e.date.slice(5);
  const ds = e.days?.length ? e.days : [D(e.date).getDay()];
  return ds.includes(D(k).getDay()) && (e.rep === 'week' || Math.round(diff(monday(e.date), monday(k)) / 7) % 2 === 0);
};
const agenda = k =>
  [
    ...(docs.study || DEF.study).items.filter(s => s.date === k).map(s => ({t: 'Exam: ' + s.n, cat: 'Study', go: 'study'})),
    ...(docs.travels?.items || [])
      .filter(s => s.date && k >= s.date && k <= (s.to || s.date))
      .map(s => ({t: 'Trip: ' + s.t, cat: 'Social', go: 'travels|' + s.id})),
    ...(docs.events?.items || []).filter(e => hits(e, k)).map(e => ({...e, x: `${e.id}|${k}|ev`})),
    ...(docs['d_' + k]?.ev || []).map(e => ({...e, x: `${e.id}|${k}|day`}))
  ].sort((a, b) => (a.h || '').localeCompare(b.h || ''));
const evBtn = e => `data-a="${e.go ? 'nav' : 'ev'}" data-x="${esc(e.go || e.x)}"`;
const timeRange = e => (e.h ? e.h + (e.h2 ? ' – ' + e.h2 : '') : 'All day');
const colorOf = e => CAL[e.cat] || CAL.Personal;
const mins = h => +h.slice(0, 2) * 60 + +h.slice(3);
/* hour grid: 7 columns on a computer, one day on a phone */
function grid(ks) {
  const HH = 48,
    days = ks.map(agenda),
    tm = days.map(a =>
      a
        .filter(e => e.h)
        .map(e => {
          const s = mins(e.h);
          let f = e.h2 ? mins(e.h2) : s + 60;
          if (f <= s) f = 1440;
          return {...e, s, f: Math.max(f, s + 30)};
        })
    );
  const all = tm.flat(),
    from = Math.min(7, ...all.map(e => Math.floor(e.s / 60))),
    to = Math.max(22, ...all.map(e => Math.min(24, Math.ceil(e.f / 60)))),
    now = new Date(),
    nm = now.getHours() * 60 + now.getMinutes();
  const lay = l => {
    let cl = [],
      end = -1,
      out = [];
    const close = () => {
      const n = Math.max(1, ...cl.map(e => e.l + 1));
      cl.forEach(e => out.push({...e, n}));
      cl = [];
    };
    l.forEach(e => {
      if (e.s >= end) {
        close();
        end = -1;
      }
      let i = 0;
      while (cl.some(c => c.l === i && c.f > e.s)) i++;
      cl.push({...e, l: i});
      end = Math.max(end, e.f);
    });
    close();
    return out;
  };
  return `<div class="gw"><div class="gt"><div class="gh"></div>${Array.from({length: to - from}, (_, i) => `<small style="height:${HH}px">${from + i}:00</small>`).join('')}</div>${ks
    .map(
      (k, i) =>
        `<div class="gd ${k === st.day ? 'sel' : ''}"><button class="gh ${k === today() ? 'now' : ''}" data-a="open" data-x="${k}"><small>${dayName(k).slice(0, 3)}</small> <b>${+k.slice(8)}</b></button><div class="ga">${days[
          i
        ]
          .filter(e => !e.h)
          .map(e => `<button ${evBtn(e)} style="background:${colorOf(e)}">${esc(e.t)}</button>`)
          .join('')}</div><div class="gc" data-a="slot" data-x="${k}|${from}" style="height:${(to - from) * HH}px">${lay(tm[i])
          .map(
            e =>
              `<button ${evBtn(e)} style="background:${colorOf(e)};top:${(e.s / 60 - from) * HH}px;height:${((Math.min(e.f, to * 60) - e.s) / 60) * HH - 2}px;left:${(e.l / e.n) * 100}%;width:calc(${100 / e.n}% - 2px)"><b>${esc(e.t)}</b><span>${esc(timeRange(e))}</span>${e.loc ? `<span>${esc(e.loc)}</span>` : ''}</button>`
          )
          .join(
            ''
          )}${k === today() && nm >= from * 60 && nm < to * 60 ? `<i class="nl" style="top:${(nm / 60 - from) * HH}px"></i>` : ''}</div></div>`
    )
    .join('')}</div>`;
}
const openItems = k => {
  const d = get('d_' + k);
  return [...d.top.filter(x => x.t && !x.d), ...d.list.filter(x => !x.d)];
};

/* ---------- calendar events ---------- */
let ed = null;
const evForm = e =>
  `<form id="ef"><input id="e-t" name="t" required placeholder="What is on?" aria-label="Title" autocomplete="off" value="${esc(e.t)}">${chips('ecat', Object.keys(CAL), x => ed.cat === x)}<div class="g2"><label class="s">Date<input id="e-d" name="date" type="date" required value="${esc(e.date)}"></label><span></span><label class="s">Starts<input id="e-h" name="h" type="time" value="${esc(e.h)}"></label><label class="s">Ends<input id="e-h2" name="h2" type="time" value="${esc(e.h2)}"></label></div><p class="s">Without a time it becomes an all-day event.</p><label class="s">Repeat<select id="e-r" name="rep">${Object.entries(
    REP
  )
    .map(([k, v]) => `<option value="${k}" ${(e.rep || '') === k ? 'selected' : ''}>${v}</option>`)
    .join(
      ''
    )}</select></label><label class="s" id="e-nw">Every how many days<input id="e-n" name="n" type="number" inputmode="numeric" min="2" max="365" step="1" value="${everyN(e.n)}"></label><div id="e-w"><div class="dw">${DOW.map(([n, l]) => `<button type="button" data-a="edow" data-x="${n}" aria-label="${DAYS[n]}" aria-pressed="${ed.days.includes(n)}">${l}</button>`).join('')}</div><button type="button" class="lv" data-a="elv">Monday to Friday</button></div><label class="s" id="e-uw">Until (optional)<input id="e-u" name="until" type="date" value="${esc(e.until)}"></label><input id="e-l" name="loc" placeholder="Place (optional)" aria-label="Place" autocomplete="off" value="${esc(e.loc)}"><button class="b">Save</button>${ed.id ? '<button type="button" class="b o" data-a="edel">Delete event</button>' : ''}</form>`;
const evVis = () => {
  const v = $('#e-r').value;
  $('#e-w').hidden = !v.startsWith('week');
  $('#e-uw').hidden = !v;
  $('#e-nw').hidden = v !== 'every';
  $('#e-n').disabled = v !== 'every';
  if (v.startsWith('week') && !ed.days.length && $('#e-d').value) {
    ed.days = [D($('#e-d').value).getDay()];
    evDow();
  }
};
const evDow = () => sheet.querySelectorAll('[data-a=edow]').forEach(b => b.setAttribute('aria-pressed', ed.days.includes(+b.dataset.x)));
function evOpen(e, k, src) {
  ed = {id: e.id, k, src, days: [...(e.days || [])], cat: e.cat || 'Personal', old: e.id ? clone(e) : null};
  sheetBody.innerHTML = `<div class="li"><h2 class="t flush">${e.id ? 'Edit <i>event</i>' : 'New <i>event</i>'}</h2><button class="x" data-a="close" aria-label="Close">×</button></div>${evForm({...e, date: k})}`;
  if (!sheet.open) sheet.showModal();
  evVis();
  if (!e.id) $('#e-t').focus();
}
function evAsk(title, go) {
  ed.go = go;
  sheetBody.innerHTML = `<h2>${title}</h2><p class="s">This event repeats.</p><form>${[
    ['this', 'Only this one'],
    ['next', 'This and the following'],
    ['all', 'All of them']
  ]
    .map(([k, v]) => `<button type="button" class="b ${k === 'this' ? '' : 'o'}" data-a="scope" data-x="${k}">${v}</button>`)
    .join('')}<button type="button" class="b o" data-a="close">Cancel</button></form>`;
}
const first = (e, k) => {
  for (let d = e.date; d < k; d = plus(d, 1)) if (hits(e, d)) return false;
  return true;
};
function evSave(f) {
  const v = Object.fromEntries(new FormData(f)),
    wk = v.rep.startsWith('week');
  v.t = v.t.trim();
  if (!v.t) return;
  if (v.h2 && !v.h) return toast('The start time is missing');
  if (v.rep && v.until && v.until < v.date) return toast('The "until" date is before the event');
  const base = {
      t: v.t,
      h: v.h,
      h2: v.h2,
      cat: ed.cat,
      loc: v.loc.trim(),
      rep: v.rep,
      days: wk ? ed.days : [],
      until: v.rep ? v.until : '',
      n: v.rep === 'every' ? everyN(v.n) : 0
    },
    {id, k, src, old} = ed;
  const go = sc => {
    if (src === 'day')
      mut('d_' + k, o => {
        o.ev = o.ev.filter(x => x.id !== id);
      });
    mut('events', o => {
      const i = src === 'ev' && o.items.find(x => x.id === id);
      if (!i) o.items.push({id: uid(), ...base, date: v.date});
      else if (!i.rep) Object.assign(i, base, {date: v.date});
      else if (sc === 'all' || (sc === 'next' && first(old, k)))
        Object.assign(i, base, {date: wk ? (v.date < i.date ? v.date : i.date) : v.date === k ? i.date : plus(i.date, diff(k, v.date))});
      else if (sc === 'next') {
        o.items.push({id: uid(), ...base, date: v.date, skip: (i.skip || []).filter(x => x > k)});
        i.until = plus(k, -1);
      } else {
        (i.skip ??= []).push(k);
        o.items.push({id: uid(), ...base, rep: '', days: [], until: '', date: v.date});
      }
    });
    sheet.close();
    toast('Event saved');
    render();
  };
  if (src === 'ev' && old.rep) evAsk('What do you want to <i>change?</i>', go);
  else go();
}
function evDel() {
  const {id, k, src, old} = ed;
  const go = sc => {
    if (src === 'day')
      mut(
        'd_' + k,
        o => {
          o.ev = o.ev.filter(x => x.id !== id);
        },
        'Event deleted'
      );
    else
      mut(
        'events',
        o => {
          const i = o.items.find(x => x.id === id);
          if (old.rep && sc === 'this') (i.skip ??= []).push(k);
          else if (old.rep && sc === 'next' && !first(old, k)) i.until = plus(k, -1);
          else o.items = o.items.filter(x => x.id !== id);
        },
        'Event deleted'
      );
    sheet.close();
    render();
  };
  if (src === 'ev' && old.rep) evAsk('What do you want to <i>delete?</i>', go);
  else go();
}
