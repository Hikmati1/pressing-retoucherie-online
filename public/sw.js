// Service worker minimal (t135) : rend l'application admin installable
// sur Android/Chrome. Aucune mise en cache : tout passe en direct,
// le site se comporte exactement comme avant.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => e.respondWith(fetch(e.request)))
