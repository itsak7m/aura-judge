// Keeps the app working without internet. Online, the newest version always wins.
const CACHE = 'aura-1';
const SHELL = ['./', 'css/style.css', 'js/app.js', 'js/cases.js', 'js/install.js', 'js/judge.js', 'js/share.js', 'js/stage.js', 'js/words.js', 'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Cairo:wght@900&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap';
const isFont = (url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);

async function keepFonts(cache) {
  const css = await fetch(FONTS); if (!css.ok) return;
  await cache.put(FONTS, css.clone());
  const files = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
  await Promise.allSettled(files.map((f) => cache.add(f)));
}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => { await c.addAll(SHELL); await keepFonts(c).catch(() => {}); }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('aura-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e, mine = request.url.startsWith(self.registration.scope);
  if (request.method !== 'GET' || (!mine && !isFont(request.url))) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(request, { ignoreSearch: mine });
    if (!mine && saved) return saved;
    try {
      const fresh = await fetch(request);
      if (fresh.ok) cache.put(request, fresh.clone());
      return fresh;
    } catch (err) {
      const back = saved ?? (request.mode === 'navigate' ? await cache.match('./') : null);
      if (back) return back;
      throw err;
    }
  })());
});
