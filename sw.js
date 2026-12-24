const CACHE_NAME = "brat-animator-v52-song-from-video";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./terms.html",
  "./privacy.html",
  "./assets/css/legal.css",
  "./assets/css/style.css",
  "./assets/css/editor-v5.css",
  "./vendor/7css/7.scoped.css",
  "./assets/css/studio-win7.css",
  "./assets/css/win7-editor.css",
  "./assets/css/studio-steps.css",
  "./assets/css/home.css",
  "./assets/css/phone.css",
  "./assets/css/timeline-editor.css",
  "./assets/css/studio-aero-polish.css",
  "./assets/css/win7-boot.css",
  "./assets/css/win7-desktop-polish.css",
  "./assets/js/core.js",
  "./vendor/js-yaml.min.js",
  "./assets/js/lyrics.js",
  "./assets/js/lyrics-sources.js",
  "./assets/js/timing.js",
  "./assets/js/media.js",
  "./assets/js/export.js",
  "./assets/js/export-plan.js",
  "./assets/js/export-engine.js",
  "./assets/js/multitrack.js",
  "./assets/js/video-composer.js",
  "./assets/js/audio-mixer.js",
  "./assets/js/timeline-core.js",
  "./assets/js/i18n.js",
  "./assets/js/i18n-steps.js",
  "./assets/js/local-workspace.js",
"./assets/js/app.js",
  "./assets/js/multitrack-ui.js",
  "./assets/js/motion.js",
  "./assets/js/video-security.js",
  "./assets/js/kinetic.js",
  "./assets/js/poster.js",
  "./assets/js/reactive.js",
  "./assets/js/scene3d.js",
  "./assets/js/scene3d-scenes.js",
  "./assets/js/scene3d-moods.js",
  "./assets/js/scene3d-stages.js",
  "./assets/js/scene3d-view.js",
  "./assets/js/flow-lyrics.js",
  "./assets/js/video-types.js",
  "./assets/js/demo-song.js",
  "./assets/js/home-hero.js",
  "./assets/js/start-link.js",
  "./assets/fonts/scene3d/Unbounded-Latin.woff2",
  "./assets/fonts/scene3d/Unbounded-Cyrillic.woff2",
  "./assets/fonts/scene3d/Anton-Latin.woff2",
  "./assets/fonts/poster/InterTight-BlackItalic.woff2",
  "./assets/fonts/poster/StintUltraCondensed-Regular.woff2",
  "./assets/fonts/poster/YoungSerif-Regular.woff2",
  "./assets/fonts/poster/Allura-Regular.woff2",
  "./assets/fonts/poster/RobotoCondensed-Regular.woff2",
  "./assets/fonts/flow/InterDisplay-Bold.woff2",
  "./assets/js/lyrics-case.js",
  "./assets/js/project-assets.js",
  "./assets/js/editor-v5.js",
  "./assets/js/editor-layout.js",
  "./assets/js/editor-steps.js",
  "./assets/js/lyrics-spread.js",
  "./assets/js/timeline-editor.js",
  "./assets/js/italian-ui.js",
"./assets/js/supabase-config.js",
"./assets/js/auth-client.js",
  "./assets/js/bratcode.js",
  "./assets/js/backup-reminders.js",
"./assets/js/sound-hub.js",
  "./assets/js/studio-dashboard.js",
  "./assets/js/studio-help.js",
  "./assets/js/win7-shell.js",
  "./assets/js/win7-start-menu.js",
  "./assets/js/win7-window-menu.js",
  "./assets/js/win7-boot.js",
  "./assets/js/tiktok-config.js",
  "./assets/js/tiktok-login.js",
  "./assets/js/tiktok-link.js",
  "./assets/js/sound-hub-ui.js",
  "./assets/js/win7-sound-pack.js",
  "./assets/js/win7-assets.js",
  "./assets/js/dashboard-audio.js",
  "./assets/js/export-preflight.js",
  "./assets/js/editor-tabs.js",
  "./assets/js/editor-window.js",
  "./vendor/mp4-muxer.mjs",
  "./vendor/fflate.min.js",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./social-preview.png",
  "./site.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_ASSETS.map((url) => new URL(url, self.registration.scope).href)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("brat-animator-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);

  if (requestUrl.origin !== self.location.origin || event.request.method !== "GET") {
    return;
  }
  // Players ask for films in pieces: the browser serves those better by itself.
  // The 3D models, on the other hand, are kept below after their first use.
  if (event.request.headers?.has("range")) {
    return;
  }

  // HTML navigations and public auth configuration must not remain stuck
  // behind old cache-first responses after the site has been updated.
  const freshFirst = event.request.mode === "navigate"
    || requestUrl.pathname.endsWith("/assets/js/supabase-config.js")
    || requestUrl.pathname.endsWith("/assets/js/tiktok-config.js");
  if (freshFirst) {
    event.respondWith(
      fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.open(CACHE_NAME).then(cache => cache.match(event.request));
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          return caches.open(CACHE_NAME).then(cache => cache.match(new URL("./index.html", self.registration.scope).href));
        }
        return Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(event.request))
      .then((cached) => cached || fetch(event.request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
        }
        return response;
      }))
  );
});
