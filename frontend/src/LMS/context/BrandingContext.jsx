import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Smartphone, RefreshCw, X, AlertCircle } from 'lucide-react';

const BrandingContext = createContext(null);

const DEFAULT_BRANDING = {
  appName: 'MW Learn - Tuition Platform',
  shortName: 'MW Learn',
  description: 'Mobile-first Tuition Learning Management System',
  version: '1.0',
  logoUrl: '/lms/icons/logo.png',
  faviconUrl: '/lms/icons/favicon.png',
  icon192Url: '/lms/icons/icon-192.png',
  icon512Url: '/lms/icons/icon-512.png',
  pwaAppId: '/lms/',
  iosNotice:
    'On iOS (iPhone/iPad), Apple requires removing the existing Home Screen icon and tapping "Add to Home Screen" again to receive the new app icon.',
};

export function BrandingProvider({ children }) {
  const [branding, setBranding] = useState(DEFAULT_BRANDING);
  const [showIosNotice, setShowIosNotice] = useState(false);

  // Sync favicon and apple touch icons in document head dynamically
  const syncDocumentIcons = useCallback((brandData) => {
    if (typeof document === 'undefined') return;

    try {
      const v = brandData.version || Date.now();
      const favUrl = brandData.faviconUrl || `/lms/icons/favicon.png?v=${v}`;
      const appleUrl = brandData.icon512Url || `/lms/icons/icon-512.png?v=${v}`;

      // Update Favicon links
      let favLink = document.querySelector("link[rel*='icon']");
      if (favLink) {
        favLink.href = favUrl;
      }

      // Update Apple Touch Icon link
      let appleLink = document.querySelector("link[rel='apple-touch-icon']");
      if (appleLink) {
        appleLink.href = appleUrl;
      }
    } catch (e) {
      // Quiet fail if restricted head access
    }
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const res = await fetch('/api/branding', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setBranding((prev) => ({ ...prev, ...data }));
      syncDocumentIcons(data);

      // Tell Service Worker to purge any stale cached icons
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'PURGE_ICON_CACHE',
          version: data.version,
        });
      }

      // Check iOS standalone limitation
      if (typeof window !== 'undefined') {
        const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const isStandalone =
          Boolean(window.navigator.standalone) ||
          window.matchMedia?.('(display-mode: standalone)').matches;

        if (isIos && isStandalone) {
          const storedVersion = localStorage.getItem('mw_pwa_icon_version');
          if (storedVersion && storedVersion !== String(data.version)) {
            setShowIosNotice(true);
          }
          localStorage.setItem('mw_pwa_icon_version', String(data.version));
        }
      }
    } catch (err) {
      // Offline fallback: keep default branding
    }
  }, [syncDocumentIcons]);

  useEffect(() => {
    refreshBranding();
  }, [refreshBranding]);

  return (
    <BrandingContext.Provider
      value={{
        branding,
        refreshBranding,
        showIosNotice,
        dismissIosNotice: () => setShowIosNotice(false),
      }}
    >
      {children}
      {showIosNotice && (
        <IosIconUpdateModal
          onClose={() => setShowIosNotice(false)}
          noticeText={branding.iosNotice}
          logoUrl={branding.logoUrl}
        />
      )}
    </BrandingContext.Provider>
  );
}

export function useBranding() {
  const context = useContext(BrandingContext);
  return context || { branding: DEFAULT_BRANDING, refreshBranding: () => {} };
}

/**
 * Helpful iOS Guidance Modal
 * Gracefully informs iOS users about Apple's Home Screen icon re-add requirement
 */
function IosIconUpdateModal({ onClose, noticeText, logoUrl }) {
  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-6 text-white shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-800/80 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 flex items-center justify-center">
            <div className="absolute -inset-2 rounded-2xl bg-blue-600/30 blur-md animate-pulse" />
            <img
              src={logoUrl || '/lms/icons/logo.png'}
              alt="MW Learn"
              className="relative w-16 h-16 rounded-2xl object-contain bg-slate-950 p-1 border border-white/10"
            />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-2">
            <Smartphone className="w-3.5 h-3.5" />
            iOS Home Screen Notice
          </span>

          <h3 className="text-lg font-bold text-white mb-2">New App Icon Available!</h3>
          <p className="text-xs text-slate-300 leading-relaxed mb-4 text-left bg-slate-800/60 p-3 rounded-2xl border border-slate-700/50">
            {noticeText ||
              'On iPhone & iPad, Apple saves icons directly to iOS and does not auto-refresh already installed Home Screen bookmarks.'}
          </p>

          <div className="w-full text-left text-xs text-slate-400 space-y-1.5 mb-5 px-1">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">
                1
              </span>
              <span>Remove the old icon from your Home Screen.</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">
                2
              </span>
              <span>Open in Safari & tap <strong>Share</strong>.</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">
                3
              </span>
              <span>Tap <strong>Add to Home Screen</strong> to get the new icon.</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-colors shadow-lg shadow-blue-600/30"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export default BrandingContext;
