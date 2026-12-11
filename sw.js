// ============================================================================
// Service Worker for 富士見高校附属病院 臨床・看護実習
// - Enables offline play on iPad Safari / Chrome after first visit via HTTPS
// - Network-first for HTML/CSS/JS so teacher updates propagate immediately
// - Safe with Safari MP3 Range (206) requests (never passes 206 to cache.put)
// ============================================================================
const CACHE_NAME = 'fujimi-hospital-v10-20261206';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/pause.js',
  './js/data-core.js',
  './js/data-cards.js',
  './js/choice-reasons.js',
  './js/card-art.js',
  './js/avatar.js',
  './js/audio.js',
  './js/labs.js',
  './js/battle.js',
  './js/patrol.js',
  './js/gacha.js',
  './js/dojo.js',
  './js/clinic.js',
  './js/app.js',
  './assets/video/opening.mp4',
  './assets/images/bg_clinic.jpg',
  './assets/images/hero_lobby.jpg',
  './assets/images/fujijika_normal.jpg',
  './assets/images/fujijika_happy.jpg',
  './assets/images/fujijika_worried.jpg',
  './assets/images/fujijika_exam_cheer.jpg',
  './assets/images/intern_immunity_study.jpg',
  './assets/images/boss_1_bacteria.jpg',
  './assets/images/boss_2_inflame.jpg',
  './assets/images/boss_3_virus.jpg',
  './assets/images/boss_4_mutant.jpg',
  './assets/images/boss_5_allergen.jpg',
  './assets/images/boss_6_clump.jpg',
  './assets/images/boss_exam_super.jpg',
  './assets/images/cards/c_fujijika.jpg',
  './assets/images/cards/c_mast.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Let Safari / Chrome audio Range (206) requests pass straight through cleanly
  if (req.headers.get('range')) {
    event.respondWith(
      fetch(req).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      })
    );
    return;
  }

  const isCodeOrDoc =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.webmanifest');

  if (isCodeOrDoc) {
    // Network-first: students online get teacher updates right away; offline falls back to cache
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // Cache-first for static images & full-file BGM downloads
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        }
        return res;
      });
    })
  );
});
