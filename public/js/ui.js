/* ---------- building blocks ---------- */
const ck = (a, on, label) => `<button type="button" class="ck" ${a} aria-pressed="${!!on}" aria-label="${esc(label)}"></button>`;
const inp = (doc, path, v, ph, extra = '') =>
  `<input id="i-${doc}-${path.replace(/\W/g, '_')}" data-e="${doc}|${path}" value="${esc(v)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off" ${extra}>`;
const txt = (doc, path, v) =>
  `<textarea rows="1" id="i-${doc}-${path.replace(/\W/g, '_')}" data-e="${doc}|${path}" aria-label="Text">${esc(v)}</textarea>`;
const grow = e => {
  e.style.height = 'auto';
  e.style.height = e.scrollHeight + 1 + 'px';
};
const del = (doc, path) => `<button class="x" data-a="del" data-x="${doc}|${path}" aria-label="Delete">×</button>`;
const row = (doc, list, i) =>
  `<li class="li ${i.d ? 'done' : ''}">${ck(`data-a="tog" data-x="${doc}|${list}.${i.id}.d"`, i.d, 'Mark ' + i.t)}${txt(doc, `${list}.${i.id}.t`, i.t)}${del(doc, `${list}.${i.id}`)}</li>`;
const add = (doc, list, ph, more = '', cls = '') =>
  `<form class="add ${cls}" data-add="${doc}|${list}"><input id="add-${doc}-${list.replace(/\W/g, '_')}" name="t" data-k placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off" required>${more}<button class="b">Add</button></form>`;
/* the look of each section: a texture, a photo or a colour, edited with the pencil */
const TEX = {
  lace: 'Lace',
  petals: 'Petals',
  blossoms: 'Blossoms',
  fur: 'Fur',
  leopard: 'Leopard',
  vinyl: 'Vinyl',
  safari: 'Safari',
  emboss: 'Embossed year',
  plain: 'Plain colour'
};
const SWATCHES = ['#f0b6c4', '#d995a4', '#e0709a', '#b83e63', '#8b4c5f', '#4a1628', '#a5487a', '#7d4a86', '#c9a27e', '#2b0e18'];
const LOOK = {
  today: ['petals', '#8b4c5f'],
  home: ['leopard', '#2b0e18'],
  planner: ['lace', '#a8687c'],
  goals: ['petals', '#8b4c5f'],
  study: ['blossoms', '#c98f9f'],
  finance: ['emboss', '#d995a4'],
  wellness: ['fur', '#dd8ba0'],
  habits: ['leopard', '#2b0e18'],
  meals: ['lace', '#8b4c5f'],
  hobbies: ['vinyl', '#e3b0c6'],
  travels: ['safari', '#a5487a'],
  ideas: ['fur', '#b83e63']
};
const TITLES = {
  today: 'Today',
  home: 'Headquarters',
  planner: 'Planner',
  goals: 'Goals',
  study: 'Studies',
  finance: 'Finance',
  wellness: 'Wellness',
  habits: 'Habits',
  meals: 'Meal planner',
  hobbies: 'Hobbies',
  travels: 'Travels',
  ideas: 'Brain dump'
};
const VIEWS = Object.keys(TITLES);
const look = v => {
  const l = docs.look?.[v] || {},
    d = LOOK[v];
  return {
    tex: TEX[l.tex] || l.tex === 'photo' ? l.tex : d[0],
    color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : d[1],
    img: l.img,
    src: l.src,
    pos: Math.max(0, Math.min(100, +(l.pos ?? 50))) || 0
  };
};
const cover = v => {
  const l = look(v),
    u =
      l.tex === 'photo'
        ? l.img
          ? '/photo/' + encodeURIComponent(l.img)
          : esc(l.src)
        : TEX[l.tex] && l.tex !== 'emboss' && l.tex !== 'plain'
          ? `img/${l.tex}.svg`
          : '';
  return (
    `--tab:${l.color};background-color:${l.color};background-position:50% ${l.pos}%;` +
    (l.tex === 'emboss'
      ? 'background-size:auto;background-image:var(--e);background-blend-mode:luminosity'
      : `background-image:${u ? `url(${u})` : 'none'}`)
  );
};
/* the year pressed into the paper, as a tile */
const embossed = year =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='92'%3E%3Cg font-family='Didot,Georgia,serif' font-size='42'%3E%3Cg fill='%23f7ccd5'%3E%3Ctext x='7' y='39'%3E${String(year).slice(0, 2)}%3C/text%3E%3Ctext x='61' y='81'%3E${String(year).slice(2)}%3C/text%3E%3C/g%3E%3Cg fill='%23a85a6d'%3E%3Ctext x='10' y='42'%3E${String(year).slice(0, 2)}%3C/text%3E%3Ctext x='64' y='84'%3E${String(year).slice(2)}%3C/text%3E%3C/g%3E%3Cg fill='%23d995a4'%3E%3Ctext x='8.5' y='40.5'%3E${String(year).slice(0, 2)}%3C/text%3E%3Ctext x='62.5' y='82.5'%3E${String(year).slice(2)}%3C/text%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;
const PENCIL =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.5.5a2.100 2.100 0 0 1 0 3L8.500 19z M14.500 6l3.500 3.500"/></svg>';
const hd = (sc, t, img, sub = '', big = '', mv = '') => {
  return `<header class="hd ${big} ${mv ? 'hm2' : ''} ">${mv}<button class="pen" data-a="look" data-x="${st.v}" aria-label="Customise ${TITLES[st.v]}">${PENCIL}</button><p class="sc">${sc}</p><h1>${t}</h1>${sub ? `<p class="s">${sub}</p>` : ''}</header>`;
};
const pager = (a, label) =>
  `<div class="mv"><button data-a="${a}" data-x="-1" aria-label="Previous">‹</button><button data-a="${a}" data-x="0">${label}</button><button data-a="${a}" data-x="1" aria-label="Next">›</button></div>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p || 0))}%"></i></div>`;
const chips = (a, arr, on) =>
  `<div class="chips">${arr.map(x => `<button type="button" data-a="${a}" data-x="${esc(x)}" aria-pressed="${on(x)}">${esc(x)}</button>`).join('')}</div>`;
const habN = (id, k) => week(k).filter(d => docs['d_' + d]?.habits?.[id]).length;
