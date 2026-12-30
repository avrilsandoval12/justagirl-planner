/* ---------- quick add ---------- */
function quick(q) {
  st.q = q || st.q;
  if (st.q === 'event') ed = {days: [], cat: 'Personal'};
  const T = {expense: 'Expense', task: 'Task', idea: 'Idea', event: 'Event'};
  sheetBody.innerHTML = `<div class="li"><h2 class="t flush">Quick <i>add</i></h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="chips">${Object.entries(
    T
  )
    .map(([k, v]) => `<button data-a="quick" data-x="${k}" aria-pressed="${st.q === k}">${v}</button>`)
    .join(
      ''
    )}</div>${st.q === 'event' ? evForm({date: st.v === 'today' ? st.day : today()}) : `<form id="qf">${st.q === 'expense' ? `<div class="amt"><input id="q-n" name="n" inputmode="decimal" placeholder="0" aria-label="Amount" required autocomplete="off"><div class="chips">${['USD', 'EUR'].map(c => `<button type="button" data-a="qcur" data-x="${c}" aria-pressed="${st.cur === c}">${c}</button>`).join('')}</div></div>${chips('qcat', CATEGORIES, x => st.cat === x)}<p class="s flush">How did you pay? (optional)</p>${chips('qmed', knownMethods(), x => st.method === x)}<input id="q-t" name="t" placeholder="Details (optional)" aria-label="Details" autocomplete="off">` : `<input id="q-t" name="t" required placeholder="${{task: 'What needs doing?', idea: 'Whatever is on your mind'}[st.q]}" aria-label="Text" autocomplete="off">`}${st.q === 'idea' ? '' : `<label class="s">Date<input id="q-d" type="date" name="date" value="${st.q === 'task' ? '' : today()}" ${st.q === 'task' ? '' : 'required'}></label>`}<button class="b">Save</button></form>`}`;
  if (!sheet.open) sheet.showModal();
  if (st.q === 'event') evVis();
  sheet.querySelector('form input').focus();
}
function saveQuick(f) {
  const v = Object.fromEntries(new FormData(f)),
    t = (v.t || '').trim(),
    id = uid();
  if (st.q === 'expense') {
    const n = num(v.n);
    if (!n) return toast('Enter an amount above zero');
    mut('m_' + v.date.slice(0, 7), o =>
      o.exp.push({id, n, cur: st.cur, cat: st.cat, t, date: v.date, ...(st.method ? {method: st.method} : {})})
    );
    saveUI();
    toast(`Expense saved: ${$$(n, st.cur)}`);
  } else if (!t) return;
  else if (st.q === 'task') {
    mut('tasks', o => o.items.push({id, t, date: v.date}));
    toast('Task saved');
  } else {
    mut('dump', o => o.items.push({id, t}));
    toast('Noted. You can let it go now.');
  }
  sheet.close();
  render();
}

/* ---------- editing an expense, and links that come from a notification ---------- */
const simplify = t =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
let eg = null;
function editExpense(m, id) {
  const e = get('m_' + m).exp.find(x => x.id === id);
  if (!e) return false;
  eg = {m, id};
  sheetBody.innerHTML = `<div class="li"><h2 class="t flush">${$$(e.n, e.cur)} <i>${esc(e.t || e.cat)}</i></h2><button class="x" data-a="close" aria-label="Close">×</button></div><p class="s up1 gap2">${e.t ? 'Choose the category. Next time, this shop goes straight there.' : 'Choose the category.'}</p>${chips('gcat', [...new Set([...CATEGORIES, e.cat])], x => e.cat === x)}<p class="s up3 gap1">How did you pay?</p>${chips('gmed', [...new Set([...knownMethods(), ...(e.method ? [e.method] : [])])], x => e.method === x)}<button class="b up3" data-a="close">Done</button>`;
  if (!sheet.open) sheet.showModal();
  return true;
}
function openLink(u, n = 0) {
  const q = new URL(u, location.href).searchParams;
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  if (q.get('add')) {
    if (q.get('method')) st.method = q.get('method');
    quick('expense');
    if (q.get('method') && !sheet.querySelector('[data-a=qmed][aria-pressed=true]'))
      sheet
        .querySelector('[data-a=qmed]')
        .parentNode.insertAdjacentHTML(
          'beforeend',
          `<button type="button" data-a="qmed" data-x="${esc(st.method)}" aria-pressed="true">${esc(st.method)}</button>`
        );
    if (q.get('cur') === 'EUR') A.qcur('EUR');
    $('#q-n').value = q.get('n') || '';
    $('#q-t').value = q.get('detail') || '';
  } else if (q.get('expense')) {
    /* the expense may take a moment to arrive from the server */
    const m = q.get('m') || '';
    st.m = /^\d{4}-\d\d$/.test(m) ? m : st.m;
    st.ft = '';
    if (!n) go('finance');
    if (!editExpense(st.m, q.get('expense')) && n < 12) setTimeout(() => openLink(u, n + 1), 700);
  }
}
navigator.serviceWorker?.addEventListener('message', e => {
  if (e.data?.url && mode !== 'load') openLink(e.data.url);
});
const entryUrl = location.search && !DEMO ? location.href : '';

/* ---------- links ---------- */
const url1 = s => {
  let u = (String(s || '').match(/(https?:\/\/|www\.)\S+/i) || [''])[0];
  if (!u && /^[\w-]+(\.[\w-]+)+\/\S*$/.test(String(s).trim())) u = String(s).trim();
  return u && 'https://' + u.replace(/^https?:\/\//i, '');
};
const safe = u => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' ? x.href : '';
  } catch {
    return '';
  }
};
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const linkLabel = u => {
  const h = safe(u) && new URL(u).hostname;
  return /instagram/.test(h)
    ? 'Reel'
    : /tiktok/.test(h)
      ? 'TikTok'
      : /youtu/.test(h)
        ? 'YouTube'
        : /google|goo\.gl/.test(h)
          ? 'Maps'
          : 'Open';
};

/* ---------- vision board photos ---------- */
let assets = null;
async function shrink(f, max) {
  const u = URL.createObjectURL(f),
    im = new Image();
  im.src = u;
  try {
    await im.decode();
  } finally {
    URL.revokeObjectURL(u);
  }
  const z = Math.min(1, max / Math.max(im.width, im.height)),
    c = document.createElement('canvas');
  c.width = im.width * z;
  c.height = im.height * z;
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return c;
}
async function uploadPhotos(files) {
  let n = 0;
  toast('Uploading…');
  for (const f of files)
    try {
      const c = await shrink(f, assets ? 1200 : 500),
        i = {id: uid(), y: st.gy};
      if (assets) i.img = (await assets.upload(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82)))).id;
      else i.src = c.toDataURL('image/jpeg', 0.7);
      mut('vision', o => o.items.push(i));
      n++;
    } catch {}
  toast(n === files.length ? 'Done, it is on your board' : `${n} of ${files.length} photos uploaded`);
  render();
}

/* ---------- the pencil: customising a section ---------- */
let lv = '';
const purge = id =>
  id &&
  assets &&
  setTimeout(() => {
    if (!Object.values(docs.look || {}).some(l => l?.img === id)) assets.delete(id).catch(() => {});
  }, 9000);
const setLook = (o, msg) => {
  const old = docs.look?.[lv]?.img;
  mut(
    'look',
    d => {
      if (o) d[lv] = {...d[lv], ...o};
      else delete d[lv];
    },
    msg
  );
  if (!o || o.img) purge(old);
  render();
  lookDraw();
};
const lookPrev = () => {
  const e = $('#lk-p');
  if (e) e.style.cssText = cover(lv);
};
function lookDraw() {
  const l = look(lv),
    tex = Object.entries(TEX)
      .map(
        ([k, n]) =>
          `<button type="button" data-a="ltex" data-x="${k}" aria-pressed="${l.tex === k}" aria-label="${n}" title="${n}" style="${k === 'emboss' ? 'background:#d995a4 var(--e)' : k === 'plain' ? 'background:' + l.color : `background-image:url(img/${k}.svg)`}"></button>`
      )
      .join('');
  sheetBody.innerHTML = `<div class="li"><h2 class="t flush">Customise <i>${TITLES[lv]}</i></h2><button class="x" data-a="close" aria-label="Close">×</button></div><div class="fold lkf"><button type="button" id="lk-p" tabindex="-1" style="${cover(lv)}"><span>${TITLES[lv]}</span></button></div><h3>Cover</h3><div class="tx">${tex}</div>${assets || mode === 'local' ? `<label class="b o up">${l.tex === 'photo' ? 'Change my photo' : 'Use my own photo'}<input id="lk-f" type="file" accept="image/*"></label>` : '<p class="s">Your own photos are not available in this view.</p>'}${['emboss', 'plain'].includes(l.tex) ? '' : `<label class="s lkr">Framing: up or down<input id="lk-y" type="range" min="0" max="100" value="${l.pos}" data-e="look|${lv}.pos"></label>`}<h3>Colour</h3><p class="s">${l.tex === 'plain' || l.tex === 'emboss' ? 'Fills the whole folder.' : 'Fills the folder tab. To fill all of it, choose "Plain colour", the last cover.'}</p><div class="tn">${SWATCHES.map(c => `<button type="button" data-a="lcol" data-x="${c}" aria-pressed="${l.color === c}" aria-label="Colour ${c}" style="background:${c}"></button>`).join('')}<label class="cu2" aria-label="Choose another colour"><input id="lk-c" type="color" value="${l.color}" data-e="look|${lv}.color"></label></div><div class="lkb"><button class="b" data-a="close">Done</button>${docs.look?.[lv] ? '<button class="b o" data-a="lreset">Back to the original</button>' : ''}</div>`;
}
async function lookPhoto(f) {
  toast('Uploading…');
  try {
    const c = await shrink(f, assets ? 1400 : 600);
    setLook(
      assets
        ? {tex: 'photo', img: (await assets.upload(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82)))).id, pos: 50}
        : {tex: 'photo', src: c.toDataURL('image/jpeg', 0.7), pos: 50}
    );
    toast('Photo ready');
  } catch {
    toast('That photo could not be uploaded');
  }
}
