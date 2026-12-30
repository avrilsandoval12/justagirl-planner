# My Planner 2027

An all-in-one life planner that installs on your phone, works offline and keeps your data in your own Cloudflare account.

![Three phone screens: the daily page, the folders on the home screen and the spending charts](docs/phones.png)

## Why I made it

I needed to get organised, and I wanted one place for all of it: my days, my work, my studies, my habits, my trips and my money, instead of a different app for each.

Money was the hardest part. I never managed to keep track of what I spent, because writing it down always felt like a waste of time. So logging an expense had to take seconds, or happen by itself.

I also wanted it to look like mine. A planner only helps if you want to open it, so this one is pink, with calligraphy, flowers and animal print, and every section can wear your own colours and photos.

The goal is simple: get things out of my head, make room for good habits and hobbies, and enjoy using it every day.

## What makes it different

- **It works from your home screen.** Widgets for iPhone and iPad log an expense in three taps, even offline, and show your calendar and to-dos.
- **It notices when you pay.** With Apple's Shortcuts app, an Apple Pay payment becomes an expense by itself, with its category and payment method. The same goes for payments your bank tells you about in a notification. The planner never sees your card: Shortcuts only passes on the amount, the shop and the name of the card.
- **It lives with Apple Reminders.** Tick something off in either place, or add it with Siri.
- **It is yours.** One password, your own Cloudflare account, no ads and no tracking.

## What it does

- **Daily page.** An intention, a top 3, a checklist, the day's agenda, habits, mood, water and sleep. Closing the day sets tomorrow's priorities.
- **Calendar.** Events repeat daily, weekly, every other week, monthly, yearly or every few days. Editing one asks whether to change only that one, the following ones or all of them.
- **Money.** Expenses in two currencies, bills that carry their amount over to the next month, savings goals, and charts by category, payment method and month.
- **Habits without guilt.** Weekly targets instead of streaks that reset to zero.
- **Studies and trips.** Exam countdowns and study plans; places, links, budgets and packing lists.
- **Folders to make your own.** Each section has a cover: a texture, a colour or your own photo.
- **A fresh start every year.** On January 1st it looks back at the year, asks which unfinished goals to bring along and invites you to write new ones, or to skip it and do it later. Goals and the vision board start clean, and past years stay a tap away. Your calendar, habits, bills and savings carry on.

The widgets and automations use the free app [Scriptable](https://apps.apple.com/app/id1405459188) and Apple's Shortcuts. The planner installs them step by step.

![The week view on a computer, with the side menu](docs/week.png)

## Try it

Serve the `public` folder with any static server and add `?demo` to the address. The demo uses made-up data and saves nothing. Add `?demo&on=2028-01-01` to see how a year begins.

```
npx serve public
```

Without `?demo`, and without the server, the planner keeps its data in that browser.

## Run your own

You need [Node](https://nodejs.org) 22.19 or later and a free [Cloudflare](https://www.cloudflare.com) account.

```
npm install
npx wrangler login
npm run deploy
npm run password
```

The first deploy creates the database. The last command sets the password you sign in with, which needs at least 10 characters.

Then open the address on your phone and add it to the home screen. The widgets and their instructions are at the bottom of the home page.

To work on it locally, create a `.dev.vars` file with `PASSWORD="a-local-password"` and run `npm run dev`.

## How it works

| Folder     | Contents                                                              |
| ---------- | --------------------------------------------------------------------- |
| `public/`  | The app: HTML, CSS and JavaScript with no framework and no build step |
| `src/`     | The server, a Cloudflare Worker with a D1 database                    |
| `widgets/` | The Scriptable scripts                                                |
| `scripts/` | Draws the cover textures                                              |
| `test/`    | Tests, run with `npm test`                                            |

**Sync.** The planner is a set of small JSON documents, each with a revision number. Changes are kept on the device first and sent when there is a connection. If two devices changed the same document, a three-way merge joins both sets of changes, item by item.

**Sign-in.** There are no user accounts, only one password. Sessions and widget keys are derived from it, so changing it signs every device out. Sign-in attempts are limited.

**Narrow keys.** Each widget has its own key. The expenses one can add an expense but not read any, and the calendar one never sees money or mood.

**Notifications.** Web push is implemented from the standards (RFC 8291 and RFC 8292) with the Web Crypto API, and checked against the example in the specification.

## Make it yours

- Categories, payment methods, default habits and bills: `public/js/store.js`. The expense widget has its own copy of the categories.
- Currencies: US dollars and euros by default, in `public/js/money.js`, `src/expenses.js` and `widgets/expenses.js.txt`.
- Colours and fonts: the first lines of `public/app.css`.
- Phrases that identify a payment in a bank notification: `widgets/expenses.js.txt`. Banks word them differently, so expect to adjust them.

## Limits

- It is made for one person. Everyone who has the password sees everything.
- iOS decides when widgets refresh, so a change may take a while to show.
- There is no export or backup yet.

## Credits

The code was written with [Claude Code](https://claude.com/claude-code). The textures are original drawings generated by `scripts/textures.py`.

The fonts load from Google Fonts and are not part of this repository. Federo, Jost and Pinyon Script are licensed under the SIL Open Font License 1.1.

This is an independent project. It is not affiliated with, sponsored or endorsed by Apple, Scriptable, Cloudflare or any other company mentioned. Apple Pay, iPhone, iPad and Siri are trademarks of Apple Inc. All other names belong to their owners and are used only to describe what the planner works with.

## License

Copyright 2026 Avril Sandoval. Released under the [PolyForm Noncommercial License 1.0.0](LICENSE.md): you may use, change and share it for any noncommercial purpose, as long as you keep the copyright notice. Commercial use is not allowed.
