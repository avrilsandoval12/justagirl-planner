/* ---------- screens ---------- */
const P = {
  today() {
    const k = st.day,
      id = 'd_' + k,
      d = get(id),
      now = today(),
      next = plus(k, 1),
      T = get('d_' + next);
    const tk = get('tasks').items.filter(t => t.date === k || (k === now && t.date && t.date < k && !t.d));
    const leftover = openItems(plus(k, -1)),
      events = agenda(k);
    return (
      hd(
        dayName(k),
        `${monthName(k)} ${+k.slice(8)}`,
        'petals',
        k === now
          ? 'One step at a time. The rest is written down.'
          : k > now
            ? 'Write it down and let it go.'
            : 'This is how the day went.',
        'big',
        pager('day', k === now ? 'Today' : 'Back to today')
      ) +
      `<div class="wrap two"><div class="col">
    <section class="c int"><h2>Daily <i>intention</i></h2>${inp(id, 'int', d.int, 'Today I want to feel…')}</section>
    <section class="c d top3"><h2>Top 3 <i>priorities</i></h2><ul>${d.top.map((t, i) => `<li class="li ${t.d ? 'done' : ''}"><b>${i + 1}</b>${inp(id, `top.${t.id}.t`, t.t, ['What matters most', 'Second', 'If there is energy left…'][i])}${ck(`data-a="tog" data-x="${id}|top.${t.id}.d"`, t.d, 'Mark priority ' + (i + 1))}</li>`).join('')}</ul></section>
    <section class="c"><h2>Checklist <i>daily</i></h2>${leftover.length && k <= now ? `<p class="li"><span class="t">${leftover.length} left over from the day before.</span><button class="b o" data-a="bringOver">Bring over</button></p>` : ''}<ul>${d.list.map(i => row(id, 'list', i)).join('')}${tk.map(i => row('tasks', 'items', i)).join('')}</ul>${add(id, 'list', 'Something for this day')}</section>
    <section class="c"><h2>Agenda</h2>${events.map(e => `<button class="evr" ${evBtn(e)}><i style="background:${colorOf(e)}"></i><span><b>${esc(e.t)}</b><br><small>${esc(timeRange(e))}${e.rep === 'every' ? ` · every ${everyN(e.n)} days` : e.rep ? ' · repeats' : ''}${e.loc ? ' · ' + esc(e.loc) : ''}</small></span></button>`).join('') || '<p class="s">Nothing scheduled.</p>'}<button class="b o up2" data-a="slot" data-x="${k}">Add event</button></section>
    </div><div class="col">
    <section class="c"><h2>Habits <i>this week</i></h2>${get('habits')
      .items.filter(h => +h.g)
      .map(
        h =>
          `<div class="hab">${ck(`data-a="habits" data-x="${k}|${h.id}"`, d.habits[h.id], h.n)}<div class="t">${esc(h.n)} <small>${habN(h.id, k)} of ${+h.g}</small>${bar((habN(h.id, k) / h.g) * 100)}</div></div>`
      )
      .join('')}</section>
    <section class="c r"><h2>Mood <i>&amp; wellness</i></h2>${chips('mood', MOODS, x => d.mood.includes(x))}
      <h3 class="up3">Water <small>${d.water || 0} of 8 glasses</small></h3><div class="drops">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button data-a="water" data-x="${n}" aria-pressed="${(d.water || 0) >= n}" aria-label="${n} glasses"></button>`).join('')}</div>
      <h3 class="up3">Hours of sleep</h3><div class="step"><button data-a="sleep" data-x="-0.5" aria-label="Less">−</button><b>${d.sleep != null ? d.sleep + ' h' : '– h'}</b><button data-a="sleep" data-x="0.5" aria-label="More">+</button></div></section>
    <section class="c"><h2>Close <i>the day</i></h2><p class="s">Set the top 3 for ${k === now ? 'tomorrow' : esc(dayName(next))} and rest your mind.</p>${T.top.map((t, i) => inp('d_' + next, `top.${t.id}.t`, t.t, `Priority ${i + 1}`)).join('')}${openItems(k).length && k >= now ? `<button class="b o up2" data-a="carryOver">Move what is left to the next day</button>` : ''}</section>
    </div></div>`
    );
  },
  home() {
    const F = ['planner', 'goals', 'study', 'finance', 'wellness', 'habits', 'meals', 'hobbies', 'travels', 'ideas'];
    const n = openItems(today()).length,
      s = get('study')
        .items.filter(x => x.date >= today())
        .sort((a, b) => a.date.localeCompare(b.date))[0];
    return (
      hd('Headquarters', plannerYear(), 'leopard', '', 'big') +
      `<div class="wrap two">
    <section class="wide fold" aria-label="Sections">${F.map(v => `<button data-a="go" data-x="${v}" style="${cover(v)}"><span>${TITLES[v]}</span></button>`).join('')}</section>
    ${yearItems('goals', plannerYear()).length ? '' : `<section class="c wide"><h2>Your ${plannerYear()} <i>goals</i></h2><p>A new year, a clean page. Write one now or come back whenever you like.</p><button class="b up2" data-a="nav" data-x="goals|year">Set my goals</button></section>`}
    <section class="c d sum"><b>${n}</b><p class="t">${n === 1 ? 'thing' : 'things'} left today<br><button class="b o up1" data-a="go" data-x="today">Open today</button></p></section>
    ${s ? `<section class="c r sum"><b>${diff(today(), s.date)}</b><p class="t">days until ${esc(s.n)}<br><button class="b up1" data-a="go" data-x="study">See my plan</button></p></section>` : ''}${mode === 'db' ? '<section class="c wide"><h2>Home screen <i>widgets</i></h2><p class="s">Log expenses in seconds and see your calendar from your iPhone or iPad home screen.</p><a class="b up2" href="/widgets">Install widgets</a></section>' + `<section class="c wide"><h2>Planner <i>notifications</i></h2>${backend.notifications.supported ? `<p class="s">${backend.notifications.on ? 'On for this device.' : 'Expenses notify you with the planner icon instead of the Scriptable one.'}</p><button class="b ${backend.notifications.on ? 'o' : ''} up2" data-a="notifications">${backend.notifications.on ? 'Turn off' : 'Turn on'}</button>` : '<p class="s">To turn them on, open the planner from its home screen icon, not from Safari.</p>'}</section>` : ''}</div>`
    );
  },
  planner() {
    const T = {week: 'Week', month: 'Month', year: 'Year', tasks: 'Tasks'};
    const y = st.m.slice(0, 4),
      w = week(st.day);
    const h =
      st.tab === 'week'
        ? ['Week', `${shortDate(w[0])} – ${shortDate(w[6])}`, pager('wk', 'This week')]
        : st.tab === 'month'
          ? [y, monthName(st.m), pager('mon', 'This month')]
          : st.tab === 'year'
            ? ['My year', y, pager('yr', 'This year')]
            : ['All my', 'Tasks', ''];
    return (
      hd(h[0], h[1], 'lace', '', '', h[2]) +
      `<div class="tabs">${Object.entries(T)
        .map(([k, v]) => `<button data-a="tab" data-x="${k}" aria-pressed="${st.tab === k}">${v}</button>`)
        .join('')}</div><div class="wrap">${X[st.tab]()}</div>`
    );
  },
  charts() {
    const y = st.m.slice(0, 4),
      wholeYear = st.gp === 'year',
      c = st.gc,
      ms = MONTHS.map((_, i) => `${y}-${String(i + 1).padStart(2, 0)}`),
      entriesOf = m => monthEntries(m).filter(e => e.cur === c && (st.gf || !e.fixed));
    const L = wholeYear ? ms.flatMap(entriesOf) : entriesOf(st.m),
      T = sumOf(L),
      pm = plusM(st.m, -1),
      previous = sumOf(entriesOf(pm)),
      tm = ms.map(m => sumOf(entriesOf(m))),
      mx = Math.max(...tm),
      active = tm.filter(Boolean).length;
    const bars = (field, emptyText) => {
      const g = {};
      L.forEach(e => (g[e[field]] ??= []).push(e));
      const o = Object.entries(g)
        .map(([n, l]) => [n, l, sumOf(l)])
        .sort((a, b) => b[2] - a[2]);
      return (
        o
          .map(([n, l, v]) => {
            const k = field + '|' + n,
              ab = st.gx === k;
            return `<div class="gb"><button data-a="gx" data-x="${esc(k)}" aria-expanded="${ab}"><span class="gl"><span>${esc(n)}</span><span><b>${$$(v, c)}</b> <small>${Math.round((v / T) * 100) || '<1'}%</small></span></span><span class="gr"><i style="width:${Math.max(1, (v / o[0][2]) * 100)}%"></i></span></button>${
              ab
                ? `<ul>${l
                    .sort((a, b) => b.n - a.n)
                    .slice(0, 8)
                    .map(
                      e =>
                        `<li><span>${esc(e.t)} <small>${e.fixed ? monthName(e.date).toLowerCase() : shortDate(e.date)}</small></span><span>${$$(e.n, c)}</span></li>`
                    )
                    .join('')}${l.length > 8 ? `<li class="s">and ${l.length - 8} more</li>` : ''}</ul>`
                : ''
            }</div>`;
          })
          .join('') || `<p class="s">${emptyText}</p>`
      );
    };
    return `<div class="wrap two"><div class="fil wide"><div class="chips">${[
      ['month', monthName(st.m)],
      ['year', 'All of ' + y]
    ]
      .map(([k, t]) => `<button data-a="gp" data-x="${k}" aria-pressed="${st.gp === k}">${t}</button>`)
      .join(
        ''
      )}</div><div class="chips">${['USD', 'EUR'].map(x => `<button data-a="gc" data-x="${x}" aria-pressed="${c === x}">${x === 'USD' ? 'US dollars' : 'Euros'}</button>`).join('')}<button data-a="gf" aria-pressed="${st.gf}">Fixed bills</button></div></div>
    <section class="c d wide"><h2>${wholeYear ? 'Spent <i>in ' + y + '</i>' : 'Spent <i>in ' + monthName(st.m) + '</i>'}</h2><p class="tot">${$$(T, c)}</p><p class="s">${wholeYear ? (active ? `${$$(Math.round(T / active), c)} on average per month with expenses.` : 'No expenses this year yet.') : previous ? `You spent ${$$(previous, c)} in ${monthName(pm)}${st.gf ? '' : ', not counting fixed bills'}.` : L.length === 1 ? '1 expense logged.' : `${L.length} expenses logged.`}</p></section>
    <section class="c"><h2>Where does it <i>go?</i></h2>${bars('cat', 'Your categories will show up here once you log expenses.')}</section>
    <section class="c"><h2>How do you <i>pay?</i></h2>${bars('method', 'This will show how much you pay with each method.')}${L.some(e => e.method === 'Not set') ? '<p class="s up2">To fill in "Not set", tap the expense under Transactions.</p>' : ''}</section>
    <section class="c wide"><h2>Month by <i>month</i></h2>${mx ? `<div class="cols" style="--mx:'${compact(mx, c)}'">${tm.map((v, i) => `<button data-a="gm" data-x="${ms[i]}" class="${ms[i] === st.m && !wholeYear ? 'on' : ''}" aria-label="${MONTHS[i]}: ${$$(v, c)}" data-tip="${MONTHS[i]}: ${$$(v, c)}"><span><i style="height:${v ? Math.max(2, (v / mx) * 100) : 0}%"></i></span>${MONTHS[i].slice(0, 1)}</button>`).join('')}</div><details><summary>See the numbers</summary><table><tbody>${tm.map((v, i) => (v ? `<tr><th scope="row">${MONTHS[i]}</th><td>${$$(v, c)}</td></tr>` : '')).join('')}</tbody></table></details>` : '<p class="s">No expenses in ' + (c === 'USD' ? 'US dollars' : 'euros') + ' this year yet.</p>'}</section></div>`;
  },
  finance() {
    const ft = `<div class="tabs">${[
      ['', 'Overview'],
      ['charts', 'Charts']
    ]
      .map(([k, t]) => `<button data-a="ft" data-x="${k}" aria-pressed="${st.ft === k}">${t}</button>`)
      .join('')}</div>`;
    if (st.ft)
      return (
        (st.gp === 'year'
          ? hd('My spending', st.m.slice(0, 4), '', '', '', pager('yr', 'This year'))
          : hd('My spending', monthName(st.m), '', st.m.slice(0, 4), '', pager('mon', 'This month'))) +
        ft +
        P.charts()
      );
    const m = st.m,
      M = get('m_' + m),
      B = get('bills').items,
      tot = {USD: 0, EUR: 0},
      by = {USD: {}, EUR: {}};
    const sum = (c, cat, n) => {
      tot[c] += n;
      by[c][cat] = (by[c][cat] || 0) + n;
    };
    M.exp.forEach(e => sum(e.cur === 'EUR' ? 'EUR' : 'USD', e.cat, e.n));
    B.forEach(b => {
      const p = M.bills[b.id];
      if (p?.paid && !b.x) sum(b.cur === 'EUR' ? 'EUR' : 'USD', 'Fixed bills', num(billAmount(b.id, m).v));
    });
    const due = {USD: 0, EUR: 0};
    B.forEach(b => {
      if (!M.bills[b.id]?.paid) due[b.cur === 'EUR' ? 'EUR' : 'USD'] += num(billAmount(b.id, m).v);
    });
    const dueText = ['USD', 'EUR']
      .filter(c => due[c])
      .map(c => $$(due[c], c))
      .join(' and ');
    return (
      hd('Finance', monthName(m), '', m.slice(0, 4), '', pager('mon', 'This month')) +
      ft +
      `<div class="wrap two"><div class="col">
    <section class="c d"><h2>Spent <i>this month</i></h2><p class="tot">${$$(tot.USD, 'USD')}</p><p class="tot">${$$(tot.EUR, 'EUR')}</p><button class="b up2" data-a="quick" data-x="expense">Log an expense</button> <button class="b o up2" data-a="ft" data-x="charts">See charts</button></section>
    <section class="c"><h2>By category</h2>${
      ['USD', 'EUR']
        .flatMap(c =>
          Object.entries(by[c])
            .sort((a, b) => b[1] - a[1])
            .map(([n, v]) => `<div class="cat"><p><span>${esc(n)}</span><span>${$$(v, c)}</span></p>${bar((v / tot[c]) * 100)}</div>`)
        )
        .join('') || '<p class="s">Log your first expense to see where the money goes.</p>'
    }</section>
    <section class="c" id="transactions"><h2>Transactions</h2><ul>${
      M.exp
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          e =>
            `<li class="li ex"><button class="t expense" data-a="expense" data-x="${m}|${esc(e.id)}" aria-label="Edit ${esc(e.t || e.cat)}">${esc(e.t || e.cat)}<br><small>${shortDate(e.date)} · ${esc(e.cat)}${e.method ? ' · ' + esc(e.method) : ''}</small></button><b>${$$(e.n, e.cur)}</b>${del('m_' + m, 'exp.' + e.id)}</li>`
        )
        .join('') || '<li class="s">Nothing logged this month yet.</li>'
    }</ul></section>
    </div><div class="col">
    <section class="c" id="bills"><h2>Upcoming <i>bills</i></h2><p class="s">${B.filter(b => M.bills[b.id]?.paid).length} of ${B.length} paid${dueText ? ` · ${dueText} to go` : ''}</p>${B.map(
      b => {
        const p = M.bills[b.id] || {},
          a = billAmount(b.id, m);
        return `<div class="bill ${p.paid ? 'done' : ''}">${ck(`data-a="payBill" data-x="${m}|${b.id}"`, p.paid, 'Paid ' + b.n)}${inp('bills', `items.${b.id}.n`, b.n, 'Name')}${inp('m_' + m, `bills.${b.id}.amt`, a.v, 'Amount', `inputmode="decimal" data-r ${a.h ? 'class="her"' : ''}`)}<button class="s" data-a="bcur" data-x="${b.id}" aria-label="Currency: ${b.cur}. Switch">${b.cur === 'EUR' ? 'EUR' : 'USD'}</button>${del('bills', 'items.' + b.id)}</div>`;
      }
    ).join(
      ''
    )}${add('bills', 'items', 'Another bill or subscription')}<p class="s up2">Grey amounts come from the month before. If one changed, edit it and it applies from this month on. The credit card bill is left out of the total, so nothing is counted twice.</p></section>
    <section class="c r" id="savings"><h2>My <i>savings</i></h2>${get('savings')
      .items.map(
        s =>
          `<div class="gap3"><div class="li">${inp('savings', `items.${s.id}.t`, s.t, 'Goal')}${del('savings', 'items.' + s.id)}</div><div class="amt">${inp('savings', `items.${s.id}.have`, s.have, 'Saved', 'inputmode="decimal" data-r')}<span>of ${$$(num(s.goal), s.cur)}</span></div>${bar((num(s.have) / num(s.goal)) * 100)}</div>`
      )
      .join(
        ''
      )}${add('savings', 'items', 'What are you saving for?', '<input id="sv-g" class="n" name="goal" data-k inputmode="decimal" placeholder="Target" aria-label="Target" required><select id="sv-c" class="n" name="cur" aria-label="Currency"><option>USD<option>EUR</select>', 'w')}</section></div></div>`
    );
  },
  habits() {
    const m = st.m,
      n = daysIn(m),
      off = (D(m).getDay() + 6) % 7,
      H = get('habits').items,
      k0 = today();
    return (
      hd('Habit', 'Tracker', 'fur', `${monthName(m)} ${m.slice(0, 4)}`, '', pager('mon', 'This month')) +
      `<div class="wrap two top">${H.map(h => {
        const o = st.ho[h.id],
          c = habN(h.id, k0),
          mm = Object.keys(docs).filter(d => d.startsWith('d_' + m) && docs[d].habits?.[h.id]).length;
        return `<section class="c acc"><div class="hab">${+h.g ? ck(`data-a="habits" data-x="${k0}|${h.id}"`, docs['d_' + k0]?.habits?.[h.id], h.n + ' today') : ''}<button class="t ah" data-a="acc" data-x="${h.id}" aria-expanded="${!!o}"><span><b>${esc(h.n)}</b><br><small>${+h.g ? `${c} of ${+h.g} this week · ${mm} in ${monthName(m)}` : 'Paused, no guilt'}</small>${+h.g ? bar((c / h.g) * 100) : ''}</span><span class="cv"></span></button></div>${
          o
            ? `<div class="hr">${inp('habits', `items.${h.id}.n`, h.n, 'Habit')}<select id="hg-${h.id}" data-e="habits|items.${h.id}.g" data-r aria-label="Weekly target">${[0, 1, 2, 3, 4, 5, 6, 7].map(g => `<option value="${g}" ${+h.g === g ? 'selected' : ''}>${g ? g + ' × week' : 'Paused'}</option>`).join('')}</select>${del('habits', 'items.' + h.id)}</div><div class="hm">${'<span></span>'.repeat(off)}${Array.from(
                {length: n},
                (_, i) => {
                  const k = `${m}-${String(i + 1).padStart(2, 0)}`;
                  return `<button data-a="habits" data-x="${k}|${h.id}" aria-pressed="${!!docs['d_' + k]?.habits?.[h.id]}">${i + 1}</button>`;
                }
              ).join('')}</div>`
            : ''
        }</section>`;
      }).join(
        ''
      )}<section class="c r"><h2>A new <i>habit</i></h2>${add('habits', 'items', 'Reading, skincare, stretching…')}</section></div>`
    );
  },
  study() {
    return (
      hd('My', 'Studies', 'blossoms') +
      `<div class="wrap two">${get('study')
        .items.map(s => {
          const dn = s.topics.filter(t => t.d).length,
            wk = week(today()),
            mins = s.min.filter(x => wk.includes(x.date)).reduce((a, x) => a + x.n, 0),
            left = s.date ? diff(today(), s.date) : null;
          return `<section class="c d" id="course-${esc(s.id)}"><div class="li">${inp('study', `items.${s.id}.n`, s.n, 'Name')}${del('study', 'items.' + s.id)}</div>${left != null ? `<div class="sum up2"><b>${Math.max(0, left)}</b><p class="t">${left > 0 ? `days, about ${Math.max(1, Math.round(left / 7))} weeks` : left === 0 ? 'It is today!' : 'Already past'}</p></div>` : ''}<label class="s">Exam or due date${inp('study', `items.${s.id}.date`, s.date, 'Date', 'type="date" data-r')}</label><p class="up3 gap1">You studied <b>${Math.floor(mins / 60)} h ${mins % 60} min</b> this week</p><div class="chips">${[25, 50, 90].map(n => `<button data-a="min" data-x="${s.id}|${n}">+${n} min</button>`).join('')}</div></section><section class="c"><h2>Study <i>plan</i></h2><p class="s">${dn} of ${s.topics.length} done</p>${bar((dn / s.topics.length) * 100)}<ul>${s.topics.map(t => row('study', `items.${s.id}.topics`, t)).join('')}</ul>${add('study', `items.${s.id}.topics`, 'Topic or step')}</section>`;
        })
        .join(
          ''
        )}<section class="c r wide"><h2>Start <i>something new</i></h2>${add('study', 'items', 'Course, degree or certification', '<input id="st-d" type="date" name="date" data-k aria-label="Date">', 'w')}</section></div>`
    );
  },
  goals() {
    const y = st.gy,
      it = yearItems('goals', y),
      T = {year: 'My year', month: 'By month', vision: 'Vision board'},
      g = st.gt;
    const list = n =>
        `<ul>${it
          .filter(i => i.g === n)
          .map(i => row('goals', 'items', i))
          .join('')}</ul>`,
      form = n =>
        `<form class="add" data-add="goals|items"><input type="hidden" name="g" value="${n}"><input type="hidden" name="y" value="${y}"><input id="go-${n.replace(' ', '')}" name="t" data-k required placeholder="I want to…" aria-label="Goal for ${n}" autocomplete="off"><button class="b">Add</button></form>`;
    const B = {
      year: () =>
        `<section class="c d wide"><h2>In ${y} <i>I want to</i></h2>${list('My year') === '<ul></ul>' ? '<p class="s">What would you like to be able to say in December?</p>' : list('My year')}${form('My year')}</section>`,
      month: () => MONTHS.map(n => `<section class="c"><h2>${n}</h2>${list(n)}${form(n)}</section>`).join(''),
      vision: () =>
        `<section class="c wide"><h2>Add <i>to the board</i></h2>${assets || mode === 'local' ? '<label class="b up">Upload photos<input id="vb" type="file" accept="image/*" multiple></label>' : '<p class="s">Photos are not available in this view, but you can add phrases.</p>'}${add('vision', 'items', 'Or a phrase that inspires you', `<input type="hidden" name="y" value="${y}">`)}</section><div class="vb wide">${yearItems(
          'vision',
          y
        )
          .reverse()
          .map(
            i =>
              `<figure class="${i.img || i.src ? '' : 'fr'}">${i.img || i.src ? `<img src="${esc(i.img ? '/photo/' + i.img : i.src)}" alt="Vision board picture" loading="lazy">` : `<p>${esc(i.t)}</p>`}<button class="x" data-a="vdel" data-x="${i.id}" aria-label="Remove">×</button></figure>`
          )
          .join('')}</div>`
    };
    return (
      hd('My goals', y, 'petals', 'Few, clear and yours.', '', pager('gy', plannerYear())) +
      `<div class="tabs">${Object.entries(T)
        .map(([k, v]) => `<button data-a="gt" data-x="${k}" aria-pressed="${g === k}">${v}</button>`)
        .join('')}</div><div class="wrap two">${B[g]()}</div>`
    );
  },
  wellness() {
    const w = week(st.day),
      id = 'd_' + today(),
      d = get(id),
      R = get('routines').items;
    return (
      hd('Mood &amp;', 'Wellness', 'fur', `${shortDate(w[0])} – ${shortDate(w[6])}`, '', pager('wk', 'This week')) +
      `<div class="wrap two"><section class="c"><h2>Your <i>week</i></h2>${w
        .map(k => {
          const x = docs['d_' + k] || {};
          return `<div class="wl"><span>${dayName(k).slice(0, 3)} ${+k.slice(8)}</span><span>${(x.mood || []).map(esc).join(', ') || '<span class="s">No mood logged</span>'}<br><small>${x.sleep != null ? x.sleep + ' h of sleep' : 'Sleep not logged'} · ${x.water || 0} glasses</small></span></div>`;
        })
        .join('')}<button class="b o up2" data-a="go" data-x="today">Log today</button></section><div class="col" id="routines">${[
        'Morning',
        'Evening'
      ]
        .map(
          g =>
            `<section class="c ${g === 'Evening' ? 'd' : 'r'}"><h2>${g} <i>routine</i></h2><ul>${R.filter(r => r.g === g)
              .map(
                r =>
                  `<li class="li ${d.routines[r.id] ? 'done' : ''}">${ck(`data-a="tog" data-x="${id}|routines.${r.id}"`, d.routines[r.id], r.t)}${inp('routines', `items.${r.id}.t`, r.t, 'Step')}${del('routines', 'items.' + r.id)}</li>`
              )
              .join(
                ''
              )}</ul><form class="add" data-add="routines|items"><input type="hidden" name="g" value="${g}"><input id="ru-${g === 'Evening' ? 'n' : 'm'}" name="t" data-k required placeholder="A step of your routine" aria-label="Routine step" autocomplete="off"><button class="b">Add</button></form></section>`
        )
        .join('')}</div></div>`
    );
  },
  meals() {
    const w = week(st.day),
      id = 'w_' + w[0],
      o = get(id);
    return (
      hd('Meal', 'Planner', 'lace', `${shortDate(w[0])} – ${shortDate(w[6])}`, '', pager('wk', 'This week')) +
      `<div class="wrap two">${w.map((k, i) => `<section class="c"><h2>${dayName(k)} <i>${+k.slice(8)}</i></h2>${inp(id, `${'mtwhfsu'[i]}.a`, o['mtwhfsu'[i]]?.a, 'Lunch')}${inp(id, `${'mtwhfsu'[i]}.c`, o['mtwhfsu'[i]]?.c, 'Dinner')}</section>`).join('')}<section class="c r"><h2>Shopping <i>list</i></h2><ul>${(o.groceries || []).map(i => row(id, 'groceries', i)).join('')}</ul>${add(id, 'groceries', 'What is missing')}</section></div>`
    );
  },
  hobbies() {
    const G = ['15 minutes', 'An hour', 'An afternoon'],
      it = get('hobbies').items;
    return (
      hd('Time', 'For me', 'vinyl', 'A menu of nice things, so you do not end up scrolling.') +
      `<div class="wrap two"><section class="c d wide"><h2>What shall I <i>do?</i></h2><p class="lead" id="pick">${esc(st.pick || (it.length ? 'Let the planner choose for you.' : 'Add some ideas and the planner will choose for you.'))}</p>${it.length ? '<button class="b up2" data-a="pick">Pick an idea</button>' : ''}</section>${G.map(
        g =>
          `<section class="c"><h2>I have <i>${g.toLowerCase()}</i></h2><ul>${it
            .filter(i => i.g === g)
            .map(i => `<li class="li">${inp('hobbies', `items.${i.id}.t`, i.t, 'Idea')}${del('hobbies', 'items.' + i.id)}</li>`)
            .join(
              ''
            )}</ul><form class="add" data-add="hobbies|items"><input type="hidden" name="g" value="${g}"><input id="ho-${g.length}" name="t" data-k required placeholder="Something you enjoy" aria-label="Idea for ${g}" autocomplete="off"><button class="b">Add</button></form></section>`
      ).join('')}</div>`
    );
  },
  travels() {
    const L = get('travels').items.sort((a, b) => (a.date || '9').localeCompare(b.date || '9')),
      t = L.find(x => x.id === st.trip);
    const when = t => {
      const n = t.date ? diff(today(), t.date) : null;
      return n == null ? 'No date yet' : n > 0 ? `${n} days to go` : today() <= (t.to || t.date) ? 'It is now!' : 'Been there';
    };
    const dates = t => (t.date ? shortDate(t.date) + (t.to ? ' – ' + shortDate(t.to) : '') : '');
    if (!t)
      return (
        hd('My', 'Travels', 'safari') +
        `<div class="wrap two"><section class="c r wide"><h2>Next <i>destination</i></h2>${add('travels', 'items', 'Where to?', '<label class="s dt">From<input id="tr-d" type="date" name="date" data-k></label><label class="s dt">To<input id="tr-h" type="date" name="to" data-k></label>', 'w')}</section>${L.map(t => `<button class="c trip" data-a="nav" data-x="travels|${t.id}"><h2>${esc(t.t)}</h2><p>${esc([dates(t), t.loc].filter(Boolean).join(' · '))}</p><p class="s">${when(t)}</p></button>`).join('')}</div>`
      );
    const b = `items.${t.id}`,
      sum = {USD: 0, EUR: 0};
    (t.cost || []).forEach(c => {
      sum[c.cur === 'EUR' ? 'EUR' : 'USD'] += num(c.n);
    });
    const bc = t.bcur === 'EUR' ? 'EUR' : 'USD',
      bud = num(t.bud),
      oc = bc === 'EUR' ? 'USD' : 'EUR';
    const links = (l, map) =>
      (t[l] || [])
        .map(
          i =>
            `<li class="li">${txt('travels', `${b}.${l}.${i.id}.t`, i.t)}<a class="b o" target="_blank" rel="noopener" href="${esc(safe(i.url) || maps(i.t + ' ' + (t.loc || t.t)))}">${i.url ? linkLabel(i.url) : 'Maps'}</a>${del('travels', `${b}.${l}.${i.id}`)}</li>`
        )
        .join('');
    return (
      hd(
        dates(t) || 'My trip',
        esc(t.t),
        'safari',
        when(t),
        '',
        '<div class="mv"><button data-a="nav" data-x="travels">‹ All</button></div>'
      ) +
      `<div class="wrap two"><div class="col">
    <section class="c"><h2>The <i>trip</i></h2><div class="li">${inp('travels', `${b}.t`, t.t, 'Destination')}${del('travels', b)}</div><div class="add"><label class="s dt">From${inp('travels', `${b}.date`, t.date, 'From', 'type="date" data-r')}</label><label class="s dt">To${inp('travels', `${b}.to`, t.to, 'To', `type="date" data-r min="${esc(t.date)}"`)}</label></div><div class="li">${inp('travels', `${b}.loc`, t.loc, 'Location or lodging', 'data-r')}<a class="b o" target="_blank" rel="noopener" href="${esc(maps(t.loc || t.t))}">Maps</a></div></section>
    <section class="c"><h2>Places <i>to go</i></h2><ul>${links('places')}</ul>${add('travels', `${b}.places`, 'Café, museum, viewpoint…', '<input id="tp-u" name="url" data-k inputmode="url" placeholder="Google Maps link (optional)" aria-label="Google Maps link" autocomplete="off">', 'w')}</section>
    <section class="c"><h2>Reels <i>&amp; tiktoks</i></h2><ul>${links('links')}</ul><form class="add w" data-add="travels|${b}.links"><input id="tl-u" name="url" data-k required inputmode="url" placeholder="Paste the link" aria-label="Link" autocomplete="off"><input id="tl-t" name="t" data-k placeholder="Note (optional)" aria-label="Note" autocomplete="off"><button class="b">Save</button></form></section>
    </div><div class="col"><section class="c d"><h2>Budget</h2><p class="tot">${$$(sum[bc], bc)}</p>${bud ? `<p class="s">${sum[bc] <= bud ? `${$$(bud - sum[bc], bc)} left` : `${$$(sum[bc] - bud, bc)} over budget`}</p>${bar((sum[bc] / bud) * 100)}` : ''}${sum[oc] ? `<p class="s up1">Plus ${$$(sum[oc], oc)}</p>` : ''}<div class="li">${inp('travels', `${b}.bud`, t.bud, 'Total budget', 'inputmode="decimal" data-r')}<select id="tb-c" class="cu" data-e="travels|${b}.bcur" data-r aria-label="Currency">${['USD', 'EUR'].map(c => `<option ${c === bc ? 'selected' : ''}>${c}`).join('')}</select></div><ul>${(t.cost || []).map(c => `<li class="li"><span class="t">${esc(c.t)}</span><b>${$$(num(c.n), c.cur)}</b>${del('travels', `${b}.cost.${c.id}`)}</li>`).join('')}</ul>${add('travels', `${b}.cost`, 'Flights, hotel, food…', '<input id="tc-n" class="n" name="n" data-k inputmode="decimal" placeholder="Amount" aria-label="Amount" required><select id="tc-c" class="n" name="cur" aria-label="Currency"><option>USD<option>EUR</select>', 'w')}</section>
    <section class="c r"><h2>Tips</h2><ul>${(t.tips || []).map(i => `<li class="li">${txt('travels', `${b}.tips.${i.id}.t`, i.t)}${del('travels', `${b}.tips.${i.id}`)}</li>`).join('')}</ul>${add('travels', `${b}.tips`, 'Something to remember')}</section>
    <section class="c"><h2>Packing <i>and to-dos</i></h2><ul>${(t.pack || []).map(i => row('travels', `${b}.pack`, i)).join('')}</ul>${add('travels', `${b}.pack`, 'Passport, bookings…')}</section></div></div>`
    );
  },
  ideas() {
    return (
      hd('Brain', 'Dump', 'fur', 'Get it out of your head. Decide later.') +
      `<div class="wrap"><section class="c">${add('dump', 'items', 'Whatever is on your mind')}<ul>${
        get('dump')
          .items.slice()
          .reverse()
          .map(
            i =>
              `<li style="border-bottom:1px solid var(--line);padding:8px 0"><div class="li">${inp('dump', `items.${i.id}.t`, i.t, 'Idea')}${del('dump', 'items.' + i.id)}</div><div class="chips"><button data-a="convert" data-x="${i.id}|today">Do today</button><button data-a="convert" data-x="${i.id}|tomorrow">Tomorrow</button><button data-a="convert" data-x="${i.id}|">To tasks</button></div></li>`
          )
          .join('') || '<li class="s up2">Nothing on your mind. How peaceful.</li>'
      }</ul></section></div>`
    );
  }
};
/* ---------- planner tabs ---------- */
/* a circle for days with plans and a heart for today; work is left out, or it would mark almost every day */
const yearDay = (k, n) => {
  const mark = k === today() ? 'now' : agenda(k).some(e => e.cat !== 'Work') ? 'e' : '';
  return `<i class="${mark}">${n}</i>`;
};
const X = {
  week: () => {
    const w = week(st.day),
      P2 = w
        .map(k => {
          const d = get('d_' + k);
          return [k, [...d.top.filter(t => t.t), ...d.list, ...get('tasks').items.filter(t => t.date === k)]];
        })
        .filter(x => x[1].length);
    return `<section class="c gp"><div class="strip">${w.map(k => `<button data-a="sel" data-x="${k}" aria-pressed="${k === st.day}"><small>${dayName(k).slice(0, 1)}</small><b>${+k.slice(8)}</b>${agenda(k).length ? '<em></em>' : ''}</button>`).join('')}</div>${grid(w)}<p class="s up2">Tap an empty slot to create an event.</p></section><section class="c"><h2>This week's <i>to-dos</i></h2>${P2.map(([k, l]) => `<button class="wk ${k === today() ? 'now' : ''}" data-a="open" data-x="${k}"><span><small>${dayName(k).slice(0, 3)}</small><b>${+k.slice(8)}</b></span><span>${l.map(t => `<p class="${t.d ? 'done' : ''}"><span class="t">${esc(t.t)}</span></p>`).join('')}</span></button>`).join('') || '<p class="s">A clear week.</p>'}</section>`;
  },
  month: () => {
    const m = st.m,
      off = (D(m).getDay() + 6) % 7;
    return `<section class="c"><div class="mo">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(off)}${Array.from(
      {length: daysIn(m)},
      (_, i) => {
        const k = `${m}-${String(i + 1).padStart(2, 0)}`,
          a = [
            ...agenda(k),
            ...get('tasks').items.filter(t => t.date === k && !t.d),
            ...(docs['d_' + k]?.top || []).filter(t => t.t && !t.d)
          ];
        return `<button class="${k === today() ? 'now' : ''}" data-a="open" data-x="${k}" aria-label="${monthName(m)} ${i + 1}, ${a.length} entries">${i + 1}${
          a.length
            ? `<span class="dots">${a
                .slice(0, 3)
                .map(e => `<em style="background:${colorOf(e)}"></em>`)
                .join('')}</span>`
            : ''
        }${a
          .slice(0, 3)
          .map(e => `<q style="color:${k === today() ? '#fff' : colorOf(e)}">${e.h ? esc(e.h) + ' ' : ''}${esc(e.t)}</q>`)
          .join('')}</button>`;
      }
    ).join('')}</div></section>`;
  },
  year: () =>
    `<div class="yr">${MONTHS.map((n, i) => {
      const m = `${st.m.slice(0, 4)}-${String(i + 1).padStart(2, 0)}`;
      return `<button data-a="month" data-x="${m}"><h3>${n}</h3><div>${'<span></span>'.repeat((D(m).getDay() + 6) % 7)}${Array.from({length: daysIn(m)}, (_, j) => yearDay(`${m}-${String(j + 1).padStart(2, 0)}`, j + 1)).join('')}</div></button>`;
    }).join('')}</div>`,
  tasks: () => {
    const it = get('tasks').items,
      G = [
        ['Scheduled', it.filter(t => !t.d && t.date).sort((a, b) => a.date.localeCompare(b.date))],
        ['No rush', it.filter(t => !t.d && !t.date)],
        ['Done', it.filter(t => t.d)]
      ];
    return `<section class="c">${add('tasks', 'items', 'New task', '<input id="tk-d" type="date" name="date" data-k aria-label="Date">', 'w')}</section>${
      G.filter(g => g[1].length)
        .map(
          ([n, l]) =>
            `<section class="c"><h2>${n}</h2><ul>${l.map(t => row('tasks', 'items', t).replace('</li>', t.date ? `<small>${shortDate(t.date)}</small></li>` : '</li>')).join('')}</ul></section>`
        )
        .join('') || '<p class="s">No tasks for now.</p>'
    }`;
  }
};
