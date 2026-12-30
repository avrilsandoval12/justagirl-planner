import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

/** Loads the browser scripts, which share one global scope, and hands back some of their names. */
function load(files, names, search = '') {
  const element = { addEventListener() {}, querySelectorAll: () => [] };
  const context = vm.createContext({
    location: { search },
    URLSearchParams,
    document: { querySelector: () => element },
    localStorage: { getItem: () => null }
  });
  const code = files.map((file) => readFileSync(new URL(`../public/js/${file}.js`, import.meta.url), 'utf8')).join('\n');
  return vm.runInContext(`${code}\n;({ ${names.join(', ')} })`, context);
}

const { hits, num, plus } = load(['dates', 'store', 'money', 'ui', 'calendar'], ['hits', 'num', 'plus']);
const { mergeDocs } = load(['merge'], ['mergeDocs']);
const datesOf = (event, from, days) => Array.from({ length: days }, (_, i) => plus(from, i)).filter((day) => hits(event, day));

test('an event repeats on the chosen weekdays, except on skipped days', () => {
  const dance = { date: '2027-01-05', rep: 'week', days: [2, 4], skip: ['2027-01-12'], until: '2027-01-20' };
  assert.deepEqual(datesOf(dance, '2027-01-01', 31), ['2027-01-05', '2027-01-07', '2027-01-14', '2027-01-19']);
});

test('an event repeats every other week', () => {
  assert.deepEqual(datesOf({ date: '2027-01-04', rep: 'week2', days: [1] }, '2027-01-01', 40), ['2027-01-04', '2027-01-18', '2027-02-01']);
});

test('an event repeats every few days, across months', () => {
  assert.deepEqual(datesOf({ date: '2027-01-26', rep: 'every', n: 5 }, '2027-01-20', 20), ['2027-01-26', '2027-01-31', '2027-02-05']);
});

test('amounts are read with either decimal separator', () => {
  assert.deepEqual(['4,500', '4,500.50', '4.500,50', '20.5', '$ 12', ''].map(num), [4500, 4500.5, 4500.5, 20.5, 12, 0]);
});

const list = (...items) => ({ items: items.map(([id, t]) => ({ id, t })) });
const plain = (value) => JSON.parse(JSON.stringify(value));

test('items added on two devices are both kept', () => {
  const merged = mergeDocs(list(['a', 'A']), list(['a', 'A'], ['b', 'B']), list(['a', 'A'], ['c', 'C']));
  assert.deepEqual(
    plain(merged)
      .items.map((x) => x.id)
      .sort(),
    ['a', 'b', 'c']
  );
});

test('an item deleted on one device stays deleted', () => {
  const merged = mergeDocs(list(['a', 'A'], ['b', 'B']), list(['a', 'A2'], ['b', 'B']), list(['a', 'A']));
  assert.deepEqual(plain(merged), list(['a', 'A2']));
});

test('goals belong to a year, and older ones without a year belong to the first', () => {
  const inYear = load(['dates', 'store', 'money', 'ui', 'calendar', 'year'], ['yearItems', 'plannerYear', 'docs'], '?demo&on=2028-01-01');
  inYear.docs.goals = { items: [{ id: 'a' }, { id: 'b', y: 2027 }, { id: 'c', y: 2028 }] };
  const ids = (year) => plain(inYear.yearItems('goals', year)).map((goal) => goal.id);
  assert.equal(inYear.plannerYear(), 2028);
  assert.deepEqual([ids(2027), ids(2028), ids(2029)], [['a', 'b'], ['c'], []]);
});

test('before 2027 the planner is already about 2027', () => {
  assert.equal(load(['dates'], ['plannerYear'], '?demo&on=2026-12-30').plannerYear(), 2027);
});
