// Planline - service worker: aplikacja otwiera się także bez sieci.
// Dane (API, WebSocket) nigdy nie są buforowane.
const CACHE = 'planline-v1'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).catch(() => {}))
})
// pierwsze otwarcie ładuje pliki, zanim service worker zacznie działać - strona podaje ich listę do zapisania
self.addEventListener('message', (e) => {
  const urls = Array.isArray(e.data?.cache) ? e.data.cache.filter((u) => typeof u === 'string' && new URL(u, location.origin).origin === location.origin && !new URL(u, location.origin).pathname.startsWith('/api')) : []
  if (urls.length) e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.add(u).catch(() => {})))))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api') || url.pathname.startsWith('/ws')) return

  const put = (res) => {
    if (res.ok) {
      const copy = res.clone()
      caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? '/' : req, copy))
    }
    return res
  }
  // strona: najpierw sieć (zawsze świeża wersja), bez sieci - ostatnia zapisana
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(put).catch(() => caches.match('/').then((r) => r || Response.error())))
    return
  }
  // pliki z /assets mają skrót w nazwie - nie zmieniają się, więc bierzemy je z pamięci
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(put)))
    return
  }
  e.respondWith(fetch(req).then(put).catch(() => caches.match(req).then((r) => r || Response.error())))
})

// --- powiadomienia push ---
self.addEventListener('push', (e) => {
  let note = {}
  try {
    note = e.data ? e.data.json() : {}
  } catch {
    /* pusta albo nieczytelna treść - pokazujemy ogólne powiadomienie */
  }
  e.waitUntil(
    self.registration.showNotification(note.title || 'Planline', {
      body: note.body || '',
      tag: note.tag,
      renotify: Boolean(note.tag),
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { open: note.open || null },
    }),
  )
})
// kliknięcie otwiera aplikację od razu na właściwej rozmowie albo liście zadań
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const open = e.notification.data && e.notification.data.open
  const target = open && open.report ? `/?report=${open.report === 'month' ? 'month' : 'week'}${/^\d{4}-\d{2}-\d{2}$/.test(open.at || '') ? `&at=${open.at}` : ''}` : open && open.taskId ? `/?task=${encodeURIComponent(open.taskId)}` : open && open.spaceId ? `/?open=${open.spaceId}.${open.tab === 'tasks' ? 'tasks' : Number(open.peer) || 0}` : '/'
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const page = list.find((c) => new URL(c.url).origin === location.origin)
      if (!page) return self.clients.openWindow(target)
      page.postMessage({ open })
      return page.focus()
    }),
  )
})
