// BoardPlus service worker: makes the site installable as an app (Windows, Mac, Chromebook, Android).
// It does not cache the board: every request goes to the network, so updates always arrive at once.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
