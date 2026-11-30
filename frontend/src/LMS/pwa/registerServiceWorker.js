/**
 * PWA Service Worker Registration
 * Handles background updates silently and efficiently without reload loops.
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', async () => {
    try {
      const swUrl = '/lms/sw.js';

      const registration = await navigator.serviceWorker.register(swUrl, {
        scope: '/lms/',
      });

      console.log('[MW Learn PWA] Service Worker registered:', registration.scope);

      if (registration) {
        // Silently check for updates on startup
        registration.update().catch(() => {});

        // Re-check for updates whenever the user switches back to the app/tab
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });

        // Detect when a new service worker version is downloaded
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (installingWorker) {
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('[MW Learn PWA] New update ready. Activating silently...');
                installingWorker.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          }
        });
      }
    } catch (err) {
      console.warn('[MW Learn PWA] Service Worker notice:', err);
    }
  });
}

export default registerServiceWorker;
