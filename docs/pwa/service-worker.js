/**
 * Caches the Sphinx docs hosted on this origin, one /<repository>/ each:
 * - pages: network first, or straight from the cache when the repository
 *   sitemap.xml lastmod shows it unchanged since cached.
 * - _static/*?v=<checksum>: cache first, shared across repositories.
 * - other _static, metadata, search index: stale while revalidate.
 * - _images: cache first.
 * Pages neither online nor cached redirect to the offline page.
 * Doxygen is not cached.
 * The landing page build replaces the placeholders below.
 */
const REVISION = '__REVISION__'
const OFFLINE = '__OFFLINE__'

const PREFIX = 'adi-docs-'
const CACHE = {
  offline: `${PREFIX}offline-${REVISION}`,
  pages: `${PREFIX}pages`,
  assets: `${PREFIX}assets`,
  images: `${PREFIX}images`,
}
const LIMIT = {
  [CACHE.pages]: 300,
  [CACHE.assets]: 300,
  [CACHE.images]: 300,
}
const TIMEOUT = 3000
const SITEMAP_TTL = 10 * 60 * 1000
// Loaded at runtime by app.umd.js, so absent from the offline page markup.
const RUNTIME = [
  '/_static/language_data.js',
  '/doctools/_static/extra.umd.js',
  '/doctools/_static/extra.min.css',
  '/doctools/metadata.json',
]
const PAGE = /(\/|\.html|\/[^./]+)$/
const STATIC = /\.(js|css|json|woff2?|ttf|svg|png|jpe?g|gif|webp|ico)$/
const DATA = /\/(metadata|collection|tags)\.json$|\/searchindex\.js$/

self.addEventListener('install', event => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  const keep = new Set(Object.values(CACHE))
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(key => key.startsWith(PREFIX) && !keep.has(key))
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin ||
      request.headers.has('range'))
    return

  if (request.mode === 'navigate') {
    if (request.destination === 'document')
      event.respondWith(url.pathname === OFFLINE ? offline_page(request) : page(event, url, true))
  } else if (request.destination === '' && PAGE.test(url.pathname) &&
             !url.pathname.includes('/_'))
    event.respondWith(page(event, url, false))
  else if (url.pathname.includes('/_images/'))
    event.respondWith(cache_first(event, request.url, CACHE.images))
  else if (url.pathname.includes('/_static/') && url.searchParams.has('v'))
    event.respondWith(cache_first(event, asset_key(url), CACHE.assets))
  else if ((url.pathname.includes('/_static/') && STATIC.test(url.pathname)) ||
           DATA.test(url.pathname))
    event.respondWith(stale_while_revalidate(event, CACHE.assets))
})

async function precache () {
  const cache = await caches.open(CACHE.offline)
  const response = await fetch(OFFLINE, { cache: 'reload' })
  if (!response.ok)
    throw new Error(`Cannot precache ${OFFLINE}: ${response.status}`)
  const html = await response.clone().text()
  await cache.put(OFFLINE, response)

  const base = new URL(OFFLINE, location.origin)
  const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(match => new URL(match[1].replaceAll('&amp;', '&'), base))
    .filter(url => url.origin === location.origin && url.pathname.includes('/_static/'))
  urls.push(...RUNTIME.map(path => new URL(path, location.origin)))
  const nested = await Promise.allSettled(urls.map(url => precache_asset(cache, url)))
  await Promise.allSettled(nested.flatMap(result => result.value ?? [])
    .map(url => precache_asset(cache, url)))
}

/**
 * Returns the same origin url() a stylesheet references, such as the logo
 * and fonts, to precache as well.
 */
async function precache_asset (cache, url) {
  const asset = await fetch(url, { cache: 'reload' })
  if (!cacheable(asset))
    return []
  const css = url.pathname.endsWith('.css') ? await asset.clone().text() : ''
  await cache.put(asset_key(url), asset)
  return [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)]
    .filter(([, , ref]) => !ref.startsWith('data:'))
    .map(([, , ref]) => new URL(ref, url))
    .filter(ref => ref.origin === location.origin)
}

/**
 * Sphinx ?v= is a checksum of the file content, so every repository's copy
 * of a theme file shares one entry.
 */
function asset_key (url) {
  const at = url.pathname.indexOf('/_static/')
  if (at === -1 || !url.searchParams.has('v'))
    return url.href
  return `${url.origin}${url.pathname.slice(at)}?v=${url.searchParams.get('v')}`
}

function page_key (url) {
  return url.origin + url.pathname.replace(/\/index\.html$/, '/')
}

function cacheable (response) {
  return response.ok && response.type === 'basic'
}

function timeout (promise, ms) {
  return Promise.race([promise, new Promise((_, reject) =>
    setTimeout(() => reject(new Error('timeout')), ms))])
}

async function store (name, key, response) {
  const cache = await caches.open(name)
  await cache.put(key, response)
  const keys = await cache.keys()
  const excess = keys.length - LIMIT[name]
  // Cache keys keep insertion order, and put moves an entry to the end.
  if (excess > 0)
    await Promise.all(keys.slice(0, excess).map(key => cache.delete(key)))
}

async function cache_first (event, key, name) {
  const cached = await caches.match(key)
  if (cached)
    return cached
  const response = await fetch(event.request)
  if (cacheable(response))
    event.waitUntil(store(name, key, response.clone()))
  return response
}

async function stale_while_revalidate (event, name) {
  const request = event.request
  const cached = await (await caches.open(name)).match(request) ??
                 await caches.match(request)
  const network = fetch(request).then(response => {
    if (cacheable(response))
      event.waitUntil(store(name, request.url, response.clone()))
    return response
  })
  if (!cached)
    return network
  event.waitUntil(network.catch(() => {}))
  return cached
}

async function offline_page (request) {
  return await caches.match(OFFLINE, { cacheName: CACHE.offline }) ??
         fetch(request)
}

async function offline_redirect (url) {
  if (!await caches.match(OFFLINE, { cacheName: CACHE.offline }))
    return Response.error()
  return Response.redirect(`${OFFLINE}?from=${encodeURIComponent(url.pathname + url.search)}`, 302)
}

async function page (event, url, navigation) {
  const key = page_key(url)
  const pages = await caches.open(CACHE.pages)
  const cached = await pages.match(key)
  if (cached && await unchanged(url, cached))
    return cached

  const network = fetch(event.request).then(response => ({ response, copy: response.clone() }))
  event.waitUntil(network.then(({ response, copy }) => update(pages, key, response, copy))
    .catch(() => {}))
  const fresh = network.then(({ response }) =>
    cached && response.status >= 500 ? cached : response)

  if (!cached)
    return fresh.catch(() => navigation ? offline_redirect(url) : Response.error())
  return timeout(fresh, TIMEOUT).catch(() => cached)
}

async function update (pages, key, response, copy) {
  if (response.status === 404 || response.status === 410) {
    copy.body?.cancel()
    return pages.delete(key)
  }
  if (!cacheable(response) || !response.headers.get('content-type')?.includes('text/html'))
    return copy.body?.cancel()

  if (copy.redirected)
    key = page_key(new URL(copy.url))
  const html = await copy.text()
  if (/<meta name="generator" content="Doxygen/.test(html))
    return pages.delete(key)
  if (!/<\/html>\s*$/i.test(html))
    return
  const headers = new Headers(copy.headers)
  headers.delete('content-encoding')
  headers.delete('content-length')
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim() ?? ''
  const repository = html.match(/<meta name="repository" content="([^"]*)"/)?.[1] ?? ''
  headers.set('x-doc-title', encodeURIComponent(title))
  headers.set('x-doc-repository', encodeURIComponent(repository))
  await store(CACHE.pages, key, new Response(html, {
    status: copy.status, statusText: copy.statusText, headers
  }))
}

/**
 * The sitemap lastmod is the day the built page last changed, so a page
 * cached on a later day is current. Same day is unknown, as it may have
 * changed after caching.
 */
async function unchanged (url, cached) {
  const repository = url.pathname.split('/')[1]
  const cached_at = new Date(cached.headers.get('date') ?? NaN)
  if (!repository || isNaN(cached_at))
    return false
  const lastmod = (await sitemap(repository))?.get(url.pathname.replace(/\/index\.html$/, '/'))
  return lastmod !== undefined && lastmod < cached_at.toISOString().slice(0, 10)
}

const sitemaps = new Map()

function sitemap (repository) {
  const entry = sitemaps.get(repository)
  if (entry && Date.now() - entry.at < SITEMAP_TTL)
    return entry.lastmod
  const lastmod = timeout(fetch(`/${repository}/sitemap.xml`, { cache: 'no-cache' }), TIMEOUT)
    .then(response => response.ok ? response.text() : '')
    .then(parse_sitemap)
    .catch(() => undefined)
  sitemaps.set(repository, { at: Date.now(), lastmod })
  return lastmod
}

function parse_sitemap (xml) {
  const lastmod = new Map()
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = entry.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1]
    const modified = entry.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1]
    if (!loc || !modified)
      continue
    try {
      lastmod.set(new URL(loc.replaceAll('&amp;', '&')).pathname, modified.slice(0, 10))
    } catch {}
  }
  return lastmod.size ? lastmod : undefined
}
