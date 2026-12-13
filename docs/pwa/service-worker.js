const OFFLINE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Offline — ADI Docs</title>
</head>
<body>
  <main>
    <h1>You're offline</h1>
    <p>Reconnect to load this documentation page, then reload to try again.</p>
  </main>
</body>
</html>
`

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.mode !== 'navigate' || request.method !== 'GET' ||
      new URL(request.url).origin !== self.location.origin)
    return

  event.respondWith(fetch(request).catch(() => new Response(OFFLINE, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  })))
})
