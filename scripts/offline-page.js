"use strict";

import { DOM } from '@shared/scripts/dom.js'

// Must match CACHE.pages in docs/pwa/service-worker.js.
const PAGES = 'adi-docs-pages'

const decode = html => new DOMParser().parseFromString(html, 'text/html').documentElement.textContent
const page_title = title => title.replace(/\s+\u2014\s+[^\u2014]*$/, '') || title

/**
 * Lists the pages the service worker saved, grouped by repository,
 * on the offline page (docs/offline.rst).
 */
export class OfflinePage {
  constructor (app) {
    this.parent = app
    this.$ = document.querySelector('.offline-pages')
    if (!this.$ || !('caches' in window))
      return

    this.retry()
    this.list()
    app.fetch?.then(() => this.list())
  }
  retry () {
    const from = new URLSearchParams(location.search).get('from')
    if (!from)
      return
    const url = new URL(from, location.origin)
    if (url.origin !== location.origin)
      return
    const link = DOM.new('a', {innerText: `Try ${url.pathname} again`, href: url.href})
    const p = this.$.previousElementSibling
    if (p?.tagName === 'P')
      p.append(' ', link)
    else
      this.$.before(link)
  }
  async list () {
    const pages = []
    if (await caches.has(PAGES)) {
      const cache = await caches.open(PAGES)
      for (const request of await cache.keys()) {
        const response = await cache.match(request)
        const url = new URL(request.url)
        const header = name => decodeURIComponent(response?.headers.get(name) ?? '')
        const title = page_title(decode(header('x-doc-title')))
        pages.push({
          repository: header('x-doc-repository') || url.pathname.split('/')[1],
          title: title || url.pathname,
          href: url.href
        })
      }
    }

    const repotoc = this.parent.state.metadata?.repotoc ?? {}
    const groups = new Map()
    for (const page of pages) {
      if (!groups.has(page.repository))
        groups.set(page.repository, [])
      groups.get(page.repository).push(page)
    }
    const sections = [...groups]
      .map(([repository, entries]) => [repotoc[repository]?.name ?? repository, entries])
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, entries]) => {
        const ul = DOM.new('ul')
        entries.sort((a, b) => a.title.localeCompare(b.title)).forEach(page => {
          const li = DOM.new('li')
          li.append(DOM.new('a', {innerText: page.title, href: page.href}))
          ul.append(li)
        })
        const section = DOM.new('section')
        section.append(DOM.new('h2', {innerText: name}), ul)
        return section
      })

    if (sections.length)
      this.$.replaceChildren(
        DOM.new('p', {innerText: 'The following pages are available to read from the cache:'}),
        ...sections
      )
  }
}
