/* Made-up data for ?demo, always around today's date. */
function demoDocs() {
  const now = today(),
    month = now.slice(0, 7),
    lastMonth = plusM(month, -1),
    start = monday(now);
  const item = (t, more = {}) => ({id: uid(), t, ...more});
  const expense = (date, n, cat, t, method, cur = 'USD') => ({id: uid(), date, n, cat, t, method, cur});
  const dayOf = (m, d) => `${m}-${String(Math.min(d, daysIn(m))).padStart(2, '0')}`;
  /* early in January the goals are last year's, to show how a year begins */
  const goalYear = now.slice(5, 8) === '01-' && +now.slice(8) < 8 ? +now.slice(0, 4) - 1 : plannerYear();
  const demo = {
    events: {
      items: [
        item('Work', {cat: 'Work', date: plus(start, -28), h: '09:00', h2: '17:00', rep: 'week', days: [1, 2, 3, 4, 5]}),
        item('Dance class', {cat: 'Exercise', date: plus(start, -28), h: '19:00', h2: '20:30', rep: 'week', days: [2, 4], loc: 'Studio 5'}),
        item('Brunch with friends', {cat: 'Social', date: plus(start, 5), h: '11:00', h2: '13:00', rep: ''}),
        item('Dentist', {cat: 'Health', date: plus(start, 2), h: '17:30', h2: '18:30', rep: ''}),
        item('Water the plants', {cat: 'Personal', date: start, rep: 'every', n: 3})
      ]
    },
    tasks: {
      items: [
        item('Renew passport', {date: plus(now, 4)}),
        item('Book train tickets', {date: plus(now, 1)}),
        item('Print photos', {date: ''})
      ]
    },
    study: {
      items: [
        {
          id: 'course',
          n: 'Italian B1 exam',
          date: plus(now, 60),
          min: [{id: 'a', date: now, n: 50}],
          topics: [item('Past tenses', {d: true}), item('Listening practice', {d: true}), item('Mock exam'), item('Speaking practice')]
        }
      ]
    },
    goals: {
      items: [
        item('Read 20 books', {y: goalYear, g: 'My year'}),
        item('Save for a trip to Italy', {y: goalYear, g: 'My year'}),
        item('Dance twice a week', {y: goalYear, g: 'My year', d: true})
      ]
    },
    vision: {
      items: [
        item('More sun, less scrolling', {y: goalYear}),
        item('Dance like nobody is watching', {y: goalYear}),
        item('Slow mornings', {y: goalYear})
      ]
    },
    savings: {items: [item('Trip to Italy', {goal: '3000', have: '1850', cur: 'USD'})]},
    hobbies: {
      items: [
        item('Water the plants and put a record on', {g: '15 minutes'}),
        item('Paint with watercolours', {g: 'An hour'}),
        item('Visit a museum', {g: 'An afternoon'})
      ]
    },
    travels: {
      items: [
        {
          id: 'italy',
          t: 'Florence',
          date: plus(now, 95),
          to: plus(now, 104),
          loc: 'Oltrarno',
          bud: '2400',
          bcur: 'USD',
          cost: [item('Flights', {n: '780', cur: 'USD'}), item('Hotel', {n: '640', cur: 'USD'})],
          places: [item('Uffizi Gallery'), item('Piazzale Michelangelo')],
          tips: [item('Book the Uffizi early')],
          pack: [item('Passport'), item('Comfortable shoes', {d: true})]
        }
      ]
    },
    routines: {items: [item('Stretch', {g: 'Morning'}), item('Skincare', {g: 'Evening'}), item('Read in bed', {g: 'Evening'})]},
    dump: {items: [item('Gift idea for mum: pottery class'), item('Learn to make gnocchi')]}
  };
  const spent = scale =>
    [
      [2, 84, 'Groceries', 'Corner market', 'Debit card'],
      [3, 6.5, 'Eating out', 'Café Rosa', 'Apple Pay'],
      [5, 42, 'Transport', 'Train pass', 'Apple Pay'],
      [7, 58, 'Clothes & beauty', 'Vintage shop', 'Credit card'],
      [9, 71, 'Groceries', 'Corner market', 'Debit card'],
      [11, 36, 'Eating out', 'Trattoria Lena', 'Cash'],
      [13, 24, 'Fun', 'Cinema', 'Credit card'],
      [16, 45, 'Sports', 'Dance classes', 'Bank transfer'],
      [19, 63, 'Groceries', 'Green grocer', 'Apple Pay'],
      [22, 29, 'Health', 'Pharmacy', 'Debit card']
    ].map(([d, n, ...rest]) => [d, Math.round(n * scale * 100) / 100, ...rest]);
  [
    [month, 1],
    [lastMonth, 1.2],
    [plusM(month, -2), 0.8],
    [plusM(month, -3), 1.05]
  ].forEach(([m, scale]) => {
    demo['m_' + m] = {
      exp: spent(scale).map(([d, ...rest]) => expense(dayOf(m, d), ...rest)),
      bills: {rent: {paid: true, amt: '950'}, net: {paid: true, amt: '40'}, tv: {paid: m !== month, amt: '16'}, phone: {amt: '25'}}
    };
  });
  for (let i = 0; i < 28; i++) {
    const weekday = i % 7;
    demo['d_' + plus(now, -i)] = {
      top: ['a', 'b', 'c'].map(id => ({id, t: ''})),
      list: [],
      ev: [],
      routines: {},
      habits: {move: [1, 3, 5].includes(weekday), walk: [0, 4].includes(weekday), read: weekday !== 2},
      mood: [['Calm', 'Happy', 'Energetic', 'Inspired'][i % 4]],
      water: 4 + (i % 4),
      sleep: 7 + (i % 3) * 0.5
    };
  }
  Object.assign(demo['d_' + now], {
    int: 'light and present',
    top: [
      {id: 'a', t: 'Finish the portfolio page', d: true},
      {id: 'b', t: 'Practise listening'},
      {id: 'c', t: 'Call grandma'}
    ],
    list: [item('Buy flowers'), item('Reply to Lena', {d: true})]
  });
  return demo;
}
