// The two pages the server draws itself: signing in and installing the widgets.
import agendaScript from '../widgets/planner.js.txt';
import expensesScript from '../widgets/expenses.js.txt';
import todosScript from '../widgets/todos.js.txt';
import { html } from './http.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Federo&family=Jost:wght@400;500&family=Pinyon+Script&display=swap';
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = (title, style, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Planner">
<link rel="stylesheet" href="${FONTS}">
<style>
* { box-sizing: border-box }
body { margin: 0; color: #2b0e18; font: 17px/1.5 Jost, system-ui, sans-serif }
main { background: #fff7f5; border-radius: 6px 28px 6px 28px }
h1 { font: 400 46px/1 Federo, serif; margin: 0 0 20px }
h1 i { display: block; font: 400 44px/.8 "Pinyon Script", cursive; color: #b83e63 }
button { min-height: 48px; padding: 0 24px; border: 0; border-radius: 24px; background: #b83e63; color: #fff; font: 500 17px Jost, sans-serif }
${style}
</style>
</head>
<body><main>${body}</main></body>
</html>`;

export function signInPage(message = '', { form = true } = {}) {
  const style = `
body { min-height: 100dvh; display: grid; place-items: center; padding: 20px; background: #4a1628 url(/img/leopard.svg) center/cover }
main { width: 100%; max-width: 380px; padding: 34px 26px }
input { width: 100%; min-height: 48px; font: inherit; border: 0; border-bottom: 1px solid #d98a9e; background: none; margin: 4px 0 18px }
button { width: 100% }`;
  const fields = `<form method="post" action="/login">
<input name="user" value="planner" autocomplete="username" hidden>
<label for="password">Your password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
<button>Sign in</button></form>`;
  const body = `<h1><i>My planner</i>${Math.max(2027, new Date().getFullYear())}</h1>${message ? `<p role="alert">${message}</p>` : ''}${form ? fields : ''}`;
  return html(page('My Planner 2027', style, body), !form ? 503 : message ? 401 : 200);
}

const script = (id, title, about, name, code) => `<section>
<h2>${title}</h2><p>${about}</p>
<button data-copy="${id}">Copy code</button>
<textarea id="${id}" readonly aria-label="Code: ${title}">${escapeHtml(code)}</textarea>
<p>Name it <b>${name}</b> in Scriptable.</p></section>`;

export function widgetsPage(origin, keys) {
  const fill = (code, key) => code.replace('__URL__', origin).replace('__KEY__', key);
  const style = `
body { background: #f3d3d9; padding: calc(20px + env(safe-area-inset-top)) 16px 40px }
main { max-width: 620px; margin: auto; padding: 26px 22px }
h1 { margin-top: 14px } h2 { font: 400 26px/1.1 Federo, serif; margin: 0 0 6px }
section { background: #f8dfe3; border-radius: 4px 18px 4px 18px; padding: 18px; margin-bottom: 14px }
section p { margin: 0 0 6px } ol { padding-left: 22px; margin: 0 0 18px } li { margin-bottom: 10px }
a { color: #b83e63 } section button { display: block; margin: 10px 0 }
textarea { width: 100%; height: 62px; font: 13px monospace; border: 1px solid #e6bcc5; border-radius: 10px; padding: 8px; background: #fff }`;
  const body = `<a href="/">Back to the planner</a><h1><i>My</i>Widgets</h1>
${script('expenses', 'Quick expenses', 'Tap the category, type the amount, done.', 'Expense', fill(expensesScript, keys.expenses))}
${script('todos', 'To-dos in Reminders', 'Your tasks, top 3 and checklist, in a Reminders list called Planner. Install it on one device only.', 'Todos', fill(todosScript, keys.todos))}
${script('agenda', 'Calendar and to-dos', 'The month and today on your home screen.', 'Planner', fill(agendaScript, keys.agenda))}
<h2>Installing them</h2>
<ol><li>Get <a href="https://apps.apple.com/app/id1405459188">Scriptable</a>, free on the App Store.</li>
<li>Copy the code. In Scriptable tap <b>+</b>, paste it, give it the name shown and press play. Allow what it asks for.</li>
<li>Touch and hold the home screen, add a <b>Scriptable</b> widget, then edit it and choose the script. Quick expenses works best in the medium size.</li></ol>
<h2>Keeping Reminders in sync</h2>
<p>In <b>Shortcuts → Automation → + → App</b>, choose Reminders, <b>Is Opened</b>, <b>Is Closed</b> and <b>Run Immediately</b>. Add <b>Run Script</b> with <b>Todos</b>, and turn off <b>Run In App</b> and <b>Show When Run</b>.</p>
<h2>Logging Apple Pay by itself</h2>
<p>In <b>Shortcuts → Automation → +</b>, choose <b>Transaction</b> (or <b>Wallet</b>), your cards and <b>Run Immediately</b>. Add a <b>Text</b> action with <b>Amount|Merchant|Card or Pass</b>, each taken from <b>Shortcut Input</b>. Then add <b>Run Script</b> with <b>Expense</b> and that text as its parameter.</p>
<h2>Logging payments from bank notifications</h2>
<p>From iOS 27: choose <b>Notification</b> and your bank's app. The <b>Text</b> is <b>notice|My bank|</b> followed by <b>Title</b>, <b>Subtitle</b> and <b>Body</b> from <b>Shortcut Input</b>. Then run <b>Expense</b> as above.</p>
<p>Each script carries a personal key. Do not share them.</p>
<script src="/js/copy.js"></script>`;
  return html(page('Planner widgets', style, body));
}
