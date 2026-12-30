// Entry point: routes every request. Needs the PASSWORD secret (10 characters or more).
import { isSignedIn, keyFor, hasKey, signIn } from './auth.js';
import { createTables, readChanges, saveDoc } from './docs.js';
import { addExpense, askAboutExpense } from './expenses.js';
import { json } from './http.js';
import { signInPage, widgetsPage } from './pages.js';
import { deletePhoto, readPhoto, savePhoto } from './photos.js';
import { subscribe, unsubscribe, vapidKeys } from './push.js';
import { todos } from './todos.js';
import { agendaForWidget } from './widget-data.js';

const PUBLIC_FILES = new Set(['/manifest.webmanifest', '/icon-180.png', '/icon-512.png', '/img/leopard.svg', '/sw.js']);

const SECURITY_HEADERS = {
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data: blob:",
    "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; '),
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-robots-tag': 'noindex, nofollow'
};

// Requests from Scriptable carry their own narrow key instead of a session cookie.
const WIDGET_ROUTES = {
  'GET /api/widget': ['agenda', agendaForWidget],
  'GET /api/todos': ['todos', todos],
  'POST /api/todos': ['todos', todos],
  'POST /api/expense': ['expenses', addExpense],
  'POST /api/ask': ['expenses', askAboutExpense]
};

async function route(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  if (PUBLIC_FILES.has(path) && method === 'GET') return env.ASSETS.fetch(req);
  if (!env.PASSWORD || env.PASSWORD.length < 10) {
    return signInPage('Set the PASSWORD secret in Cloudflare first: 10 characters or more.', { form: false });
  }

  const widgetRoute = WIDGET_ROUTES[`${method} ${path}`];
  if (widgetRoute) {
    const [scope, handler] = widgetRoute;
    if (!(await hasKey(req, env, scope))) return json({ error: 'key' }, 401);
    await createTables(env.DB);
    return handler(req, url, env);
  }

  if (method !== 'GET' && method !== 'HEAD' && req.headers.get('origin') !== url.origin) return json({ error: 'origin' }, 403);
  await createTables(env.DB);
  if (path === '/login') return method === 'POST' ? signIn(req, env) : signInPage();

  if (!(await isSignedIn(req, env))) {
    if (path.startsWith('/api/') || path.startsWith('/photo/')) return json({ error: 'session' }, 401);
    return Response.redirect(`${url.origin}/login`, 302);
  }

  if (path === '/widgets' && method === 'GET') {
    const [agenda, expenses, reminders] = await Promise.all(['agenda', 'expenses', 'todos'].map((s) => keyFor(env, s)));
    return widgetsPage(url.origin, { agenda, expenses, todos: reminders });
  }
  if (path === '/api/push') {
    if (method === 'GET') return json({ key: (await vapidKeys(env.DB)).pub });
    if (method === 'POST') return subscribe(req, url, env);
    if (method === 'DELETE') return unsubscribe(req, env);
  }
  if (path === '/api/docs' && method === 'GET') return readChanges(url, env);
  const doc = path.match(/^\/api\/docs\/([\w-]{1,60})$/);
  if (doc && method === 'PUT') return saveDoc(doc[1], req, env);

  if (path === '/api/photo' && method === 'POST') return savePhoto(req, env);
  const photo = path.match(/^\/photo\/([\w-]{1,60})$/);
  if (photo && method === 'GET') return readPhoto(photo[1], env);
  if (photo && method === 'DELETE') return deletePhoto(photo[1], env);

  if (path.startsWith('/api/') || (method !== 'GET' && method !== 'HEAD')) return json({ error: 'route' }, 404);
  return env.ASSETS.fetch(req);
}

export default {
  async fetch(req, env) {
    let res;
    try {
      res = await route(req, env);
    } catch (error) {
      console.error(error);
      res = json({ error: 'server' }, 500);
    }
    res = new Response(res.body, res);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.headers.set(name, value);
    return res;
  }
};
