/**
 * Appearance settings — the header cog (partials/theme-customizer.njk).
 *
 * Each setting is persisted via ThemeStorage (cookie-first, localStorage fallback)
 * and applied before paint by the head script in layouts/base.njk.
 *
 * The allowed values come from theme/data/theme-options.js (window.ThemeOptions),
 * the same file that builds the cog's buttons and the base.njk pre-paint script.
 * Settings: mode, theme-preset, theme-color, sidebar, sidebar-style, menu-active,
 * header-style, header-layout, content-width, card-skin, backdrop, radius, density, dir, lang.
 *
 * Buttons: <button data-setting="sidebar-style" data-value="card">.
 * ApexCharts bake colours in when they render, so re-render after a colour switch.
 */
(function () {
  'use strict';

  // Allowed *non-default* values per setting, from theme/data/theme-options.js (emitted by base.njk).
  // '' is the default (light, ltr, …) and is never listed, so the default button keeps its highlight.
  var SETTINGS = window.ThemeOptions.allowed;
  var LIGHT_PRESETS = window.ThemeOptions.lightPresets;
  var STORAGE = {
    'mode': 'theme-mode',
    'theme-preset': 'theme-preset',
    'theme-color': 'theme-color',
    'admin-skin': 'theme-admin-skin',
    'sidebar': 'theme-sidebar',
    'sidebar-style': 'theme-sidebar-style',
    'menu-active': 'theme-menu-active',
    'header-style': 'theme-header-style',
    'header-layout': 'theme-header-layout',
    'content-width': 'theme-content-width',
    'card-skin': 'theme-card-skin',
    'backdrop': 'theme-backdrop',
    'radius': 'theme-radius',
    'density': 'theme-density',
    'dir': 'theme-dir',
    'lang': 'theme-lang'
  };
  var FLAGS = {
    '': 'united-states.svg', th: 'thai.svg', hi: 'india.svg', ko: 'south-korea.svg', ja: 'japan.svg',
    zh: 'china.svg', 'zh-TW': 'taiwan.svg', de: 'germany.svg', fr: 'france.svg', ar: 'saudi-arabia.svg'
  };
  var root = document.documentElement;
  var LOCKED_BY_PRESET = '[data-setting="mode"], [data-setting="theme-color"], [data-setting="sidebar"], [data-theme-toggle]'; // their cog sections are hidden by CSS too

  function normalise(name, value) {
    return SETTINGS[name].indexOf(value) === -1 ? '' : value;
  }

  function paint(name, value) {
    if (name === 'mode') {
      var resolved = value === 'system'
        ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : (value || 'light');
      root.classList.remove('light', 'dark');
      root.classList.add(resolved);
      try { localStorage.setItem('kt-theme', resolved); } catch (e) {}
    } else if (name === 'dir') {
      root.setAttribute('dir', value || 'ltr');
    } else if (name === 'lang') {
      root.setAttribute('lang', value || 'en');
      Array.prototype.forEach.call(document.querySelectorAll('[data-lang-flag]'), function (el) {
        var file = FLAGS[value] || FLAGS[''];
        if (el.tagName === 'IMG') {
          var base = el.getAttribute('data-flag-base');
          if (base) el.setAttribute('src', base + file);
        } else {
          el.textContent = file;
        }
      });
    } else if (value) {
      root.setAttribute('data-' + name, value);
    } else {
      root.removeAttribute('data-' + name);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-setting="' + name + '"]'), function (button) {
      var on = (button.getAttribute('data-value') || '') === value;
      button.setAttribute('data-active', on ? 'true' : 'false');
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    // A preset sets its own palette and light/dark, so lock the controls it overrides (the header moon stays visible).
    if (name === 'theme-preset') {
      Array.prototype.forEach.call(document.querySelectorAll(LOCKED_BY_PRESET), function (el) {
        el.disabled = !!value;
      });
    }
  }

  function save(name, value) {
    if (window.ThemeStorage) {
      window.ThemeStorage.set(STORAGE[name], value);
      return;
    }
    try {
      if (value) localStorage.setItem(STORAGE[name], value);
      else localStorage.removeItem(STORAGE[name]);
    } catch (error) {
      /* private mode — ignore */
    }
  }

  function apply(name, value) {
    paint(name, value);
    save(name, value);
    if (name === 'dir' && window.KTDropdown && window.KTDropdown.hide) {
      window.KTDropdown.hide();
    }
    if (name === 'lang') {
      if (window.ThemeI18n && window.ThemeI18n.apply) window.ThemeI18n.apply(value || 'en');
      // Auto-switch direction when picking Arabic vs LTR languages.
      var autoDir = value === 'ar' ? 'rtl' : '';
      paint('dir', autoDir);
      save('dir', autoDir);
      if (window.KTDropdown && window.KTDropdown.hide) window.KTDropdown.hide();
    }
    if (name === 'theme-preset') {
      // Sync light/dark mode to match the preset (light presets vs dark presets) and clear custom primary + dark sidebar.
      if (value) {
        var presetMode = LIGHT_PRESETS.indexOf(value) !== -1 ? '' : 'dark';
        paint('mode', presetMode);
        save('mode', presetMode);
        paint('theme-color', '');
        save('theme-color', '');
        paint('sidebar', '');
        save('sidebar', '');
      }
    }
    if ((name === 'theme-color' || name === 'theme-preset' || name === 'admin-skin' || name === 'mode') && window.ThemeRender && window.ThemeRender.all) {
      window.ThemeRender.all();
    }
  }

  // The head script already set the attributes; sync the control UI only.
  Object.keys(SETTINGS).forEach(function (name) {
    var current;
    if (name === 'mode') {
      current = window.ThemeStorage ? window.ThemeStorage.get(STORAGE.mode) : '';
      if (!current && root.classList.contains('dark')) current = 'dark';
    } else if (name === 'dir') {
      current = root.getAttribute('dir');
    } else if (name === 'lang') {
      current = root.getAttribute('lang');
    } else {
      current = root.getAttribute('data-' + name);
    }
    paint(name, normalise(name, current));
  });

  // Stay in sync when the header moon/sun button ([data-theme-toggle]) toggles light/dark.
  document.addEventListener('click', function (event) {
    if (!event.target.closest) return;
    if (event.target.closest('[data-theme-toggle]')) {
      setTimeout(function () {
        paint('mode', root.classList.contains('dark') ? 'dark' : '');
      }, 0);
      return;
    }
    var button = event.target.closest('[data-setting]');
    if (button) {
      var name = button.getAttribute('data-setting');
      if (SETTINGS[name]) apply(name, normalise(name, button.getAttribute('data-value') || ''));
      return;
    }
    if (event.target.closest('[data-settings-share]')) {
      copyShareUrl();
      return;
    }
    if (event.target.closest('[data-settings-copy]')) {
      copyConfig();
      return;
    }
    if (event.target.closest('[data-settings-reset]')) {
      resetAll();
    }
  });

  function readSetting(k) {
    return window.ThemeStorage ? (window.ThemeStorage.get(STORAGE[k]) || '') : '';
  }

  function showToast(message, icon) {
    if (window.KTToast && typeof window.KTToast.show === 'function') {
      window.KTToast.show({
        message: message,
        variant: 'success',
        icon: '<i class="ti ' + (icon || 'ti-check') + ' text-lg"></i>',
        position: 'top-end'
      });
    }
  }

  function buildShareUrl() {
    var base = window.location.origin + window.location.pathname;
    var params = new URLSearchParams();
    var map = [
      ['preset', 'theme-preset'],
      ['mode', 'mode'],
      ['color', 'theme-color'],
      ['skin', 'admin-skin'],
      ['sidebar', 'sidebar'],
      ['sidebar-style', 'sidebar-style'],
      ['menu-active', 'menu-active'],
      ['header-style', 'header-style'],
      ['header-layout', 'header-layout'],
      ['content-width', 'content-width'],
      ['card-skin', 'card-skin'],
      ['backdrop', 'backdrop'],
      ['radius', 'radius'],
      ['density', 'density'],
      ['lang', 'lang'],
      ['dir', 'dir']
    ];
    map.forEach(function (pair) {
      var val = readSetting(pair[1]);
      if (val) params.set(pair[0], val);
    });
    var qs = params.toString();
    return qs ? (base + '?' + qs) : base;
  }

  function copyShareUrl() {
    var url = buildShareUrl();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(function () {});
    }
    showToast('Copied shareable theme URL to clipboard', 'ti-link');
    return url;
  }

  function copyConfig() {
    var snippet = 'window.SiteConfig = ' + JSON.stringify({
      mode: readSetting('mode') || 'light',
      preset: readSetting('theme-preset'),
      color: readSetting('theme-color'),
      adminSkin: readSetting('admin-skin'),
      sidebar: readSetting('sidebar'),
      sidebarStyle: readSetting('sidebar-style'),
      menuActive: readSetting('menu-active'),
      headerStyle: readSetting('header-style'),
      headerLayout: readSetting('header-layout'),
      contentWidth: readSetting('content-width'),
      cardSkin: readSetting('card-skin'),
      backdrop: readSetting('backdrop'),
      radius: readSetting('radius'),
      density: readSetting('density'),
      lang: readSetting('lang') || 'en',
      dir: readSetting('dir') || 'ltr'
    }, null, 2) + ';';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(snippet).catch(function () {});
    }
    showToast('Copied SiteConfig snippet for js/site-config.js', 'ti-copy');
    return snippet;
  }

  function resetAll() {
    var cfg = window.SiteConfig || {};
    var defaults = {
      'mode': cfg.mode === 'dark' || cfg.mode === 'system' ? cfg.mode : '',
      'theme-preset': cfg.preset || '',
      'theme-color': cfg.preset ? '' : (cfg.color || ''),
      'admin-skin': cfg.adminSkin || '',
      'sidebar': cfg.preset ? '' : (cfg.sidebar || ''),
      'sidebar-style': cfg.sidebarStyle || '',
      'menu-active': cfg.menuActive || '',
      'header-style': cfg.headerStyle || '',
      'header-layout': cfg.headerLayout || '',
      'content-width': cfg.contentWidth || '',
      'card-skin': cfg.cardSkin || '',
      'backdrop': cfg.backdrop || '',
      'radius': cfg.radius || '',
      'density': cfg.density || '',
      'lang': cfg.lang && cfg.lang !== 'en' ? cfg.lang : '',
      'dir': cfg.dir === 'rtl' || cfg.lang === 'ar' ? 'rtl' : ''
    };
    Object.keys(SETTINGS).forEach(function (name) {
      paint(name, normalise(name, defaults[name] || ''));
      save(name, '');
    });
    if (window.ThemeI18n && window.ThemeI18n.apply) window.ThemeI18n.apply(defaults.lang || 'en');
    if (window.ThemeRender && window.ThemeRender.all) window.ThemeRender.all();
  }

  function applyShell(btn) {
    if (!btn) return;
    var raw = btn.getAttribute('data-shell-config');
    if (!raw) return;
    var cfg;
    try { cfg = JSON.parse(raw); } catch (e) { return; }
    Object.keys(cfg).forEach(function (name) {
      if (!SETTINGS[name]) return;
      var val = normalise(name, cfg[name] || '');
      paint(name, val);
      save(name, val);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-layout-shell]'), function (el) {
      var on = el === btn;
      el.setAttribute('data-active', on ? 'true' : 'false');
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (window.ThemeRender && window.ThemeRender.all) window.ThemeRender.all();
    var label = btn.getAttribute('data-shell-label') || 'Layout shell';
    showToast('Applied ' + label, 'ti-layout-dashboard');
  }

  document.addEventListener('click', function (event) {
    var shellBtn = event.target.closest('[data-layout-shell]');
    if (shellBtn) {
      applyShell(shellBtn);
    }
  });

  window.ThemeSettings = {
    apply: function (name, value) {
      if (SETTINGS[name]) apply(name, normalise(name, value || ''));
    },
    applyShell: function (id) {
      var btn = document.querySelector('[data-layout-shell="' + id + '"]');
      if (btn) applyShell(btn);
    },
    reset: resetAll,
    shareUrl: copyShareUrl,
    copyConfig: copyConfig
  };
})();
