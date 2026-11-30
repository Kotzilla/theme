/**
 * Lightweight client-side i18n loader + per-language font loader (10 languages).
 *
 * Works from file:// and HTTP with zero English-load overhead:
 * - Elements carry `data-i18n="<key>"`, `data-i18n-placeholder="<key>"`, or
 *   `data-i18n-title="<key>"`. Original English text is cached on first run so
 *   switching back to `en` is always lossless.
 * - Language packs live in `js/i18n/<lang>.js` and lazy-load via <script> only
 *   when a non-English language is active (0 KB on default English load).
 * - Non-Latin scripts lazy-inject a single Google Fonts stylesheet on demand
 *   and pair with native OS fallbacks in theme.css.
 */
(function () {
  'use strict';

  var LANGS = ['en', 'th', 'hi', 'ko', 'ja', 'zh', 'zh-TW', 'de', 'fr', 'ar'];

  var FONTS = {
    th: 'https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap',
    hi: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap',
    ko: 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap',
    ja: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&display=swap',
    zh: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&display=swap',
    'zh-TW': 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700&display=swap',
    ar: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap'
  };

  var DICT = (window.ThemeI18nDict = window.ThemeI18nDict || {});
  var pending = {};
  var currentLang = 'en';

  var scriptEl = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var rawSrc = scriptEl ? (scriptEl.getAttribute('src') || 'js/i18n.js') : 'js/i18n.js';
  var qIdx = rawSrc.indexOf('?');
  var query = qIdx !== -1 ? rawSrc.slice(qIdx) : '';
  var baseUrl = (qIdx !== -1 ? rawSrc.slice(0, qIdx) : rawSrc).replace(/i18n\.js$/, 'i18n/');

  function ensureFont(lang) {
    var href = FONTS[lang];
    if (!href) return;
    var id = 'i18n-font-' + lang;
    if (document.getElementById(id)) return;
    var link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function paint(map) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var key = el.getAttribute('data-i18n');
      if (!el.hasAttribute('data-i18n-en')) el.setAttribute('data-i18n-en', el.textContent);
      el.textContent = (map && map[key]) || el.getAttribute('data-i18n-en');
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-placeholder]'), function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      if (!el.hasAttribute('data-i18n-placeholder-en')) el.setAttribute('data-i18n-placeholder-en', el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', (map && map[key]) || el.getAttribute('data-i18n-placeholder-en'));
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-title]'), function (el) {
      var key = el.getAttribute('data-i18n-title');
      if (!el.hasAttribute('data-i18n-title-en')) el.setAttribute('data-i18n-title-en', el.getAttribute('title') || '');
      el.setAttribute('title', (map && map[key]) || el.getAttribute('data-i18n-title-en'));
    });
  }

  function loadPack(lang, cb) {
    if (DICT[lang]) {
      if (cb) cb();
      return;
    }
    if (pending[lang]) {
      if (cb) pending[lang].push(cb);
      return;
    }
    pending[lang] = cb ? [cb] : [];
    var s = document.createElement('script');
    s.src = baseUrl + lang + '.js' + query;
    s.async = true;
    var done = function () {
      var queue = pending[lang] || [];
      delete pending[lang];
      queue.forEach(function (fn) { fn(); });
    };
    s.onload = done;
    s.onerror = done;
    document.head.appendChild(s);
  }

  function apply(lang) {
    var code = LANGS.indexOf(lang) !== -1 ? lang : 'en';
    currentLang = code;
    document.documentElement.setAttribute('lang', code);
    ensureFont(code);

    if (code === 'en' || DICT[code]) {
      paint(code === 'en' ? null : DICT[code]);
      return;
    }

    loadPack(code, function () {
      if (currentLang === code) paint(DICT[code] || null);
    });
  }

  function t(key, fallback) {
    var map = currentLang !== 'en' ? DICT[currentLang] : null;
    return (map && map[key]) || fallback || key;
  }

  window.ThemeI18n = {
    langs: LANGS.slice(),
    apply: apply,
    t: t,
    get: function () { return document.documentElement.getAttribute('lang') || 'en'; }
  };

  var initial = document.documentElement.getAttribute('lang') || (window.SiteConfig && window.SiteConfig.lang) || 'en';
  var stored = window.ThemeStorage ? window.ThemeStorage.get('theme-lang') : null;
  if (stored) initial = stored;
  apply(initial);
})();
