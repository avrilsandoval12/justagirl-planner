/* Talks to the server. Everything is kept on the device first and synced when there is a connection. */
window.backend = (() => {
  const KEY = 'planner-sync';
  const POLL = 20000;
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* base: last version shared with the server; dirty: documents still to be sent */
  let state = { docs: {}, base: {}, revs: {}, dirty: {}, rev: 0, ready: false };
  try {
    state = { ...state, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {}

  let listener = null;
  let running = false;
  let again = false;
  let offline = false;
  let soon;

  const keep = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };
  const emit = () => listener?.(state.docs);

  const badge = document.createElement('div');
  badge.id = 'offline';
  badge.setAttribute('role', 'status');
  badge.hidden = true;
  document.body.append(badge);
  const showBadge = () => {
    badge.hidden = !offline;
    badge.textContent = Object.keys(state.dirty).length ? 'Offline: saved on this device' : 'Offline';
  };

  async function request(path, options = {}) {
    const response = await fetch(path, { ...options, signal: AbortSignal.timeout(20000) });
    if (response.status === 401) {
      location.href = '/login';
      throw new Error('session');
    }
    return response;
  }

  async function pull() {
    const response = await request(`/api/docs?since=${state.rev}`);
    if (!response.ok) throw new Error(response.status);
    const { rev, docs } = await response.json();
    let changed = !state.ready;
    for (const doc of docs) {
      if (state.revs[doc.id] >= doc.rev) continue;
      state.docs[doc.id] = state.dirty[doc.id] ? mergeDocs(state.base[doc.id], state.docs[doc.id], doc.data) : doc.data;
      state.base[doc.id] = doc.data;
      state.revs[doc.id] = doc.rev;
      changed = true;
    }
    state.rev = Math.max(state.rev, rev);
    state.ready = true;
    return changed;
  }

  async function push(id) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const sent = clone(state.docs[id]);
      const response = await request(`/api/docs/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rev: state.revs[id] || 0, data: sent })
      });
      if (response.status === 409) {
        const theirs = await response.json();
        state.docs[id] = mergeDocs(state.base[id], state.docs[id], theirs.data);
        state.base[id] = theirs.data;
        state.revs[id] = theirs.rev;
        continue;
      }
      if (!response.ok) throw new Error(response.status);
      state.revs[id] = (await response.json()).rev;
      state.base[id] = sent;
      if (same(state.docs[id], sent)) {
        delete state.dirty[id];
        return;
      }
    }
  }

  async function sync() {
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      const before = clone(state.docs);
      const changed = await pull();
      for (const id of Object.keys(state.dirty)) await push(id);
      offline = false;
      keep();
      if (changed || !same(before, state.docs)) emit();
    } catch {
      offline = true;
      keep();
    }
    running = false;
    showBadge();
    if (again) {
      again = false;
      sync();
    }
  }

  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const notifications = {
    supported,
    on: false,
    async check() {
      if (supported) {
        const registration = await navigator.serviceWorker.getRegistration();
        this.on = Notification.permission === 'granted' && !!(await registration?.pushManager.getSubscription());
      }
      return this.on;
    },
    async enable() {
      if ((await Notification.requestPermission()) !== 'granted') throw new Error('permission');
      const { pushManager } = await navigator.serviceWorker.ready;
      const { key } = await (await request('/api/push')).json();
      const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const subscription =
        (await pushManager.getSubscription()) || (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
      const response = await request('/api/push', { method: 'POST', body: JSON.stringify(subscription) });
      if (!response.ok) throw new Error('server');
      this.on = true;
      return (await response.json()).push;
    },
    async disable() {
      const { pushManager } = await navigator.serviceWorker.ready;
      const subscription = await pushManager.getSubscription();
      if (subscription) {
        await request('/api/push', { method: 'DELETE', body: JSON.stringify(subscription) });
        await subscription.unsubscribe();
      }
      this.on = false;
    }
  };

  return {
    notifications,

    /* False on a plain static host: the planner then keeps its data in the browser. */
    async available() {
      if (state.ready) return true;
      try {
        const response = await fetch('/api/docs?since=0');
        return (response.headers.get('content-type') || '').includes('application/json');
      } catch {
        return false;
      }
    },

    start(onChange) {
      listener = onChange;
      if (state.ready) emit();
      sync();
      setInterval(() => document.hidden || sync(), POLL);
      addEventListener('online', sync);
      addEventListener('focus', sync);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden || Object.keys(state.dirty).length) sync();
      });
      navigator.serviceWorker?.register('/sw.js').catch(() => {});
    },

    async save(id, data) {
      state.docs[id] = clone(data);
      state.dirty[id] = 1;
      const kept = keep();
      clearTimeout(soon);
      soon = setTimeout(sync, 250);
      if (!kept) await sync();
    },

    photos: {
      async upload(blob) {
        const response = await request('/api/photo', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob });
        if (!response.ok) throw new Error('photo');
        return response.json();
      },
      delete: (id) => request(`/photo/${encodeURIComponent(id)}`, { method: 'DELETE' })
    }
  };
})();
