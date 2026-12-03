/* Su-Tech uses its light palette in the browser and the Telegram Mini App. */
(() => {
  'use strict';
  const root = document.documentElement;
  const connected = new WeakSet();
  const background = '#ffffff';
  let telegram = null;

  try { window.localStorage?.removeItem('sutech:theme:v1'); } catch (_) { /* storage may be blocked */ }

  function refresh() {
    const host = telegram || window.Telegram?.WebApp;
    root.dataset.theme = 'light';
    root.style.colorScheme = 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    if (!host?.initData) return;
    const supports = version => host.isVersionAtLeast?.(version) === true;
    const set = (method, value) => {
      try { host[method]?.(value); } catch (_) { /* Older clients retain native chrome. */ }
    };
    if (supports('6.9')) set('setHeaderColor', background);
    if (supports('6.1')) set('setBackgroundColor', background);
    if (supports('7.10')) set('setBottomBarColor', background);
  }

  function connectTelegram(host = window.Telegram?.WebApp) {
    if (host) {
      telegram = host;
      if (host.initData && typeof host.onEvent === 'function' && !connected.has(host)) {
        host.onEvent('themeChanged', refresh);
        connected.add(host);
      }
    }
    refresh();
  }

  window.addEventListener('telegram-ready', () => connectTelegram());
  window.addEventListener('pageshow', refresh);
  window.SuTheme = Object.freeze({ connectTelegram, refresh });
  connectTelegram();
})();
