const CACHE = 'calculadora-price-v1'
const SCOPE = self.registration.scope

// Matches Vite build output such as /calculadora-price/assets/index-AbCd1234.js
const BUILD_ASSET = /assets\/[\w.-]+-[\w-]{8}\.\w+/g
// Dynamic import() of lazy chunks is emitted relative to the importing file,
// e.g. import(`./charts-Ca2NGGVf.js`) inside assets/index-*.js.
const RELATIVE_CHUNK = /\.\/[\w.-]+-[\w-]{8}\.js/g

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll([SCOPE, `${SCOPE}manifest.webmanifest`, `${SCOPE}icon.svg`]))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => pruneStaleAssets())
      .then(() => self.clients.claim())
  )
})

// Refs are resolved against the scope, so both "assets/x" and "/calculadora-price/assets/x" work.
// Relative refs ("./x.js") are resolved against the URL of the file that contains them.
function assetRefs(text, base = SCOPE) {
  const refs = [...text.matchAll(BUILD_ASSET)].map(match => new URL(match[0], SCOPE).href)
  for (const match of text.matchAll(RELATIVE_CHUNK)) refs.push(new URL(match[0], base).href)
  return refs
}

// Build assets are cached on demand and keep their hashed names, so files from
// older deploys would pile up forever. Remove cached build assets that the
// current version (page HTML plus the assets it references, e.g. the solver
// worker) no longer uses. Any network failure aborts the cleanup and leaves the
// cache as is, so offline use keeps working.
async function pruneStaleAssets(pageResponse) {
  try {
    const page = pageResponse ?? (await fetch(SCOPE, { cache: 'no-cache' }))
    if (!page.ok || page.redirected) return
    const keep = new Set([SCOPE, `${SCOPE}manifest.webmanifest`, `${SCOPE}icon.svg`])
    const queue = assetRefs(await page.text())
    while (queue.length) {
      const url = queue.pop()
      if (keep.has(url)) continue
      keep.add(url)
      const response = await fetch(url, { cache: 'no-cache' })
      if (!response.ok) return
      const type = response.headers.get('content-type') || ''
      if (/javascript|css/.test(type)) queue.push(...assetRefs(await response.text(), url))
    }
    if (keep.size <= 3) return
    const assetsPath = new URL('assets/', SCOPE).pathname
    const cache = await caches.open(CACHE)
    for (const request of await cache.keys()) {
      const url = new URL(request.url)
      if (url.origin !== self.location.origin || !url.pathname.startsWith(assetsPath)) continue
      if (!keep.has(url.href)) await cache.delete(request)
    }
  } catch {
    // Offline or unreachable: keep everything so the app still works offline.
  }
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Each page has its own HTML (/calculadora-price/tabela-sac/…), cached by path
    // without the query. Offline, an uncached page falls back to the home page:
    // the app picks the screen from the path, so it still works.
    const url = new URL(request.url)
    const pageKey = url.origin + url.pathname + (url.pathname.endsWith('/') || url.pathname.includes('.') ? '' : '/')
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone()
            const forPrune = response.clone()
            event.waitUntil(
              caches
                .open(CACHE)
                .then(cache => cache.put(pageKey, copy))
                .then(() => (pageKey === SCOPE ? pruneStaleAssets(forPrune) : pruneStaleAssets()))
            )
          }
          return response
        })
        .catch(() => caches.match(pageKey).then(cached => cached || caches.match(SCOPE)))
    )
    return
  }

  // Build assets carry a content hash in their name, so cache-first is safe.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put(request, copy))
        }
        return response
      })
    })
  )
})
