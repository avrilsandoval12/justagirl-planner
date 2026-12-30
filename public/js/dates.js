/* ---------- dates (always local) ---------- */
const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`;
const D = k => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
/* ?demo shows made-up data; adding &on=2028-01-01 shows it as if it were that day */
const DEMO = new URLSearchParams(location.search).has('demo');
const DEMO_DAY = DEMO && (location.search.match(/[?&]on=(\d{4}-\d\d-\d\d)/) || [])[1];
const today = () => DEMO_DAY || key(new Date());
/* the planner starts in 2027: before that date it is already about the year ahead */
const FIRST_YEAR = 2027;
const plannerYear = () => Math.max(FIRST_YEAR, +today().slice(0, 4));
const plus = (k, n) => {
  const d = D(k);
  d.setDate(d.getDate() + n);
  return key(d);
};
const plusM = (m, n) => {
  const d = D(m);
  d.setMonth(d.getMonth() + n);
  return key(d).slice(0, 7);
};
const monday = k => plus(k, -((D(k).getDay() + 6) % 7));
const week = k => [0, 1, 2, 3, 4, 5, 6].map(i => plus(monday(k), i));
const daysIn = m => {
  const [y, n] = m.split('-').map(Number);
  return new Date(y, n, 0).getDate();
};
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthName = m => MONTHS[+m.slice(5, 7) - 1],
  dayName = k => DAYS[D(k).getDay()];
const shortDate = k => `${monthName(k).slice(0, 3)} ${+k.slice(8)}`;
