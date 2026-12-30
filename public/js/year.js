/* ---------- a new year ---------- */
/* Goals and the vision board belong to a year. Everything else either carries on (events, habits, bills,
   savings, studies, trips) or is already kept by date (days, months of expenses), so nothing is deleted. */
const yearOf = item => +item.y || FIRST_YEAR;
const yearItems = (doc, year) => get(doc).items.filter(item => yearOf(item) === year);

function yearInReview(year) {
  const goals = yearItems('goals', year),
    days = Object.keys(docs).filter(id => id.startsWith('d_' + year));
  const ticks = days.reduce((n, id) => n + Object.values(docs[id].habits || {}).filter(Boolean).length, 0);
  return {goals, done: goals.filter(g => g.d).length, ticks, any: goals.length + days.length > 0};
}

/* Opens once a year. Later in the year it only appears to people who used the planner the year before. */
function welcomeYear() {
  const year = +today().slice(0, 4),
    last = yearInReview(year - 1);
  if (year < FIRST_YEAR || get('settings').welcomed >= year || sheet.open) return;
  if (today().slice(5, 7) !== '01' && !last.any) return;

  const pending = last.goals.filter(g => !g.d && g.g === 'My year'),
    already = yearItems('goals', year).length;
  const review = [
    last.goals.length && `${last.done} of ${last.goals.length} goals reached`,
    last.ticks && `${last.ticks} habits ticked off`
  ].filter(Boolean);
  sheetBody.innerHTML = `<div class="ny" style="${cover('goals')}"><p class="sc">Happy new year</p><h1>${year}</h1></div>
    ${review.length ? `<p class="up3">In ${year - 1}: ${review.join(' and ')}. Well done.</p>` : ''}
    <form id="ny" data-year="${year}">
      ${pending.length ? `<h2>Bring <i>along?</i></h2><ul>${pending.map(g => `<li class="li">${ck(`data-a="bring" data-id="${esc(g.id)}"`, false, 'Bring ' + g.t)}<span class="t">${esc(g.t)}</span></li>`).join('')}</ul>` : ''}
      <h2>${already ? 'Anything' : 'This year'} <i>${already ? 'to add?' : 'I want to'}</i></h2>
      ${already ? `<p class="s">You already have ${already} ${already === 1 ? 'goal' : 'goals'} for ${year}.</p>` : ''}
      ${['Something that matters to me', 'Something to enjoy', 'Something to learn'].map((hint, i) => `<input name="goal" id="ny-${i}" placeholder="${hint}" aria-label="Goal ${i + 1}" autocomplete="off">`).join('')}
      <button class="b">Start ${year}</button>
      <button type="button" class="b o" data-a="later">Skip for now</button>
      <p class="s">Your calendar, habits, bills and savings carry on. Last year stays in Goals.</p>
    </form>`;
  sheet.addEventListener('close', () => mut('settings', o => (o.welcomed = year)), {once: true});
  sheet.showModal();
  sheetBody.scrollTop = 0;
}

function startYear(form) {
  const year = +form.dataset.year;
  const kept = [...form.querySelectorAll('[data-a=bring][aria-pressed=true]')].map(b => b.dataset.id);
  const written = new FormData(form).getAll('goal').map(text => text.trim());
  const carried = yearItems('goals', year - 1).filter(g => kept.includes(g.id));
  const texts = [...carried.map(g => g.t), ...written].filter(Boolean);
  if (texts.length) mut('goals', o => texts.forEach(t => o.items.push({id: uid(), t, g: 'My year', y: year})));
  sheet.close();
  toast(texts.length ? `${texts.length} ${texts.length === 1 ? 'goal' : 'goals'} for ${year}. Enjoy the year.` : `Happy ${year}`);
  render();
}
