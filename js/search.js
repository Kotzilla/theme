/**
 * Header search (⌘K / Ctrl+K / "/"): searches the whole template in the browser from window.ThemeData:
 * pages (sidebar menu), docs, people, orders, projects, products, articles, essays, invoices,
 * CRM contacts, tickets, dishes and emails. Every word must match; title hits rank first.
 * "All" shows the best 3 per group; a tab per group shows its 10 best. Arrow keys + Enter navigate.
 * Add a group: one entry in GROUPS (rows, fields with the title field first: a key or a function, href, title, sub).
 */
(function () {
  'use strict';

  var MIN_KEYWORD = 2;
  var LIMIT = 10;
  var PER_GROUP_ALL = 3;
  var data = window.ThemeData || {};
  var tables = data.tables || {};
  var lc = function (s) { return String(s == null ? '' : s).toLowerCase(); };

  // Pages from the sidebar menu (Lite rewrites Pro links in this data, so links stay right there too).
  var pages = [];
  var pageUrl = {};
  (data.menu || []).forEach(function (section) {
    (section.items || []).forEach(function (item) {
      (item.children || [item]).forEach(function (p) {
        if (!p.url) return;
        pages.push({ title: p.title, url: p.url, path: section.title + (item.children ? ' › ' + item.title : ''), icon: item.icon });
        pageUrl[p.url.split('/').pop()] = p.url;
      });
    });
  });
  // Entity pages link through the menu map when the page is in the menu (Lite: to the Pro demo).
  var link = function (file) { return pageUrl[file] || file; };
  var docs = [];
  (data.docsMenu || []).forEach(function (s) { (s.items || []).forEach(function (d) { docs.push({ title: d.title, desc: d.desc, url: d.url, path: s.title }); }); });
  var money = function (n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); };

  function closeModal() {
    var el = document.getElementById('search_modal');
    var modal = el && window.KTModal && window.KTModal.getInstance(el);
    if (modal && modal.hide) modal.hide();
  }

  // Instant command-palette actions (work anywhere via ⌘K / Ctrl+K).
  var ACTIONS = [
    {
      id: 'toggle-dark', title: 'Toggle Dark / Light Mode', sub: 'Appearance · Switch between dark and light theme',
      keywords: 'dark light theme mode night day appearance', icon: 'moon-stars', badge: 'Action',
      run: function () {
        var isDark = document.documentElement.classList.contains('dark');
        if (window.ThemeSettings) {
          window.ThemeSettings.apply('theme-preset', '');
          window.ThemeSettings.apply('mode', isDark ? '' : 'dark');
        }
      }
    },
    {
      id: 'open-customizer', title: 'Open Theme Customizer', sub: 'Appearance · Colors, 14 presets, layouts, radius & density',
      keywords: 'settings cog customizer palette skin layout', icon: 'palette', badge: 'Action',
      run: function () {
        var el = document.getElementById('theme_customizer');
        var drawer = el && window.KTDrawer && window.KTDrawer.getInstance(el);
        if (drawer && drawer.show) drawer.show();
      }
    },
    {
      id: 'share-theme-url', title: 'Copy Shareable Theme URL', sub: 'Appearance · Share current preset, color & layout via query params',
      keywords: 'share link url preset export copy', icon: 'link', badge: 'Action',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.shareUrl(); }
    },
    {
      id: 'copy-site-config', title: 'Copy SiteConfig Snippet', sub: 'Developer · Copy window.SiteConfig JSON for js/site-config.js',
      keywords: 'config json snippet export developer', icon: 'copy', badge: 'Action',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.copyConfig(); }
    },
    {
      id: 'toggle-rtl', title: 'Toggle RTL / LTR Direction', sub: 'Layout · Flip reading direction between LTR and RTL',
      keywords: 'rtl ltr arabic direction flip mirror', icon: 'text-direction-rtl', badge: 'Action',
      run: function () {
        var isRtl = document.documentElement.getAttribute('dir') === 'rtl';
        if (window.ThemeSettings) window.ThemeSettings.apply('dir', isRtl ? '' : 'rtl');
      }
    },
    {
      id: 'preset-tokyo', title: 'Preset: Tokyo Night', sub: 'Theme Preset · Deep indigo dark palette',
      keywords: 'preset tokyo night dark theme', icon: 'sparkles', badge: 'Preset',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.apply('theme-preset', 'tokyo-night'); }
    },
    {
      id: 'preset-slate', title: 'Preset: Corporate Slate', sub: 'Theme Preset · Clean light enterprise palette',
      keywords: 'preset corporate slate light theme', icon: 'sparkles', badge: 'Preset',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.apply('theme-preset', 'corporate-slate'); }
    },
    {
      id: 'preset-noir', title: 'Preset: Noir Gold', sub: 'Theme Preset · Obsidian & gold dark palette',
      keywords: 'preset noir gold dark theme', icon: 'sparkles', badge: 'Preset',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.apply('theme-preset', 'noir-gold'); }
    },
    {
      id: 'reset-theme', title: 'Reset Theme Settings', sub: 'Appearance · Restore SiteConfig defaults',
      keywords: 'reset default clear theme settings', icon: 'restore', badge: 'Action',
      run: function () { if (window.ThemeSettings) window.ThemeSettings.reset(); }
    },
    {
      id: 'quick-ai', title: 'Launch AI Studio Workspace', sub: 'Quick Jump · Full-page LLM chat, prompts & token usage',
      keywords: 'ai llm chat prompt studio assistant', icon: 'sparkles', badge: 'Jump',
      href: link('ai-studio.html')
    },
    {
      id: 'quick-invoice', title: 'Create New Invoice', sub: 'Quick Jump · Open live A4 Invoice Builder',
      keywords: 'new invoice billing create pdf', icon: 'file-plus', badge: 'Jump',
      href: link('invoice-builder.html')
    },
    {
      id: 'quick-wizard', title: 'Start Setup Wizard', sub: 'Quick Jump · Multi-step onboarding & form stepper',
      keywords: 'wizard onboarding stepper setup form', icon: 'list-check', badge: 'Jump',
      href: link('forms-wizard.html')
    }
  ];

  var GROUPS = [
    { id: 'actions', label: 'Actions', icon: 'bolt', rows: ACTIONS, fields: ['title', 'keywords', 'sub'],
      href: function (a) { return a.href || '#'; }, title: function (a) { return a.title; }, sub: function (a) { return a.sub; } },
    { id: 'pages', label: 'Pages', icon: 'layout-sidebar', rows: pages, fields: ['title', 'path'],
      href: function (p) { return p.url; }, title: function (p) { return p.title; }, sub: function (p) { return p.path; } },
    { id: 'docs', label: 'Docs', icon: 'book', rows: docs, fields: ['title', 'desc', 'path'],
      href: function (d) { return d.url; }, title: function (d) { return d.title; }, sub: function (d) { return d.desc; } },
    { id: 'users', label: 'Users', icon: 'user', rows: data.users || [], fields: ['name', 'email', 'username', 'role'],
      href: function () { return link('users.html'); }, title: function (u) { return u.name; }, sub: function (u) { return u.email + ' · ' + u.role; } },
    { id: 'orders', label: 'Orders', icon: 'receipt', rows: tables.orders || [], fields: ['id', 'customer', 'product'], mono: true,
      href: function () { return link('orders.html'); }, title: function (o) { return o.id; }, sub: function (o) { return o.customer + ' · ' + o.product + ' · ' + o.amount; } },
    { id: 'projects', label: 'Projects', icon: 'briefcase', rows: tables.projects || [], fields: ['name', 'owner'],
      href: function () { return link('projects.html'); }, title: function (p) { return p.name; }, sub: function (p) { return p.owner + ' · due ' + p.due; } },
    { id: 'products', label: 'Products', icon: 'package', rows: (data.apps && data.apps.products) || [], fields: ['name', 'sku', 'category', 'switch'],
      href: function (p) { return 'shop-product-' + lc(p.id) + '.html'; }, title: function (p) { return p.name; }, sub: function (p) { return p.sku + ' · ' + p.category + ' · ' + money(p.price); } },
    { id: 'articles', label: 'Articles', icon: 'news', rows: ((data.news && data.news.articles) || []).filter(function (a) { return a.status === 'Published'; }), fields: ['title', 'dek', 'cat'],
      href: function (a) { return 'news-article-' + lc(a.id) + '.html'; }, title: function (a) { return a.title; }, sub: function (a) { return a.dek; } },
    { id: 'essays', label: 'Essays', icon: 'feather', rows: (data.blog && data.blog.posts) || [], fields: ['title', 'excerpt', 'topic'],
      href: function (b) { return 'blog-post-' + lc(b.id) + '.html'; }, title: function (b) { return b.title; }, sub: function (b) { return b.excerpt; } },
    { id: 'invoices', label: 'Invoices', icon: 'file-invoice', rows: (data.invoices && data.invoices.list) || [], fields: ['id', function (i) { return i.client.name; }, 'status'], mono: true,
      href: function (i) { return 'invoice-' + lc(i.id) + '.html'; }, title: function (i) { return i.id; }, sub: function (i) { return i.client.name + ' · ' + money(i.total) + ' · ' + i.status; } },
    { id: 'contacts', label: 'Contacts', icon: 'address-book', rows: (data.crm && data.crm.contacts) || [], fields: ['name', 'company', 'email', 'stage'],
      href: function () { return link('crm-contacts.html'); }, title: function (c) { return c.name; }, sub: function (c) { return c.company + ' · ' + c.stage; } },
    { id: 'tickets', label: 'Tickets', icon: 'lifebuoy', rows: (data.helpdesk && data.helpdesk.tickets) || [], fields: ['subject', 'id', function (t) { return t.customer.name; }, 'status'],
      href: function () { return link('helpdesk.html'); }, title: function (t) { return t.subject; }, sub: function (t) { return t.id + ' · ' + t.customer.name + ' · ' + t.status; } },
    { id: 'dishes', label: 'Dishes', icon: 'tools-kitchen-2', rows: (data.restaurant && data.restaurant.dishes) || [], fields: ['name', 'desc', 'cat'],
      href: function () { return 'resto-menu.html'; }, title: function (d) { return d.name; }, sub: function (d) { return money(d.price) + ' · ' + d.desc; } },
    { id: 'properties', label: 'Properties', icon: 'home-search', rows: (data.maps && data.maps.properties) || [], fields: ['title', 'area', 'type', 'summary'],
      href: function (p) { return 'real-estate-detail-' + lc(p.id) + '.html'; }, title: function (p) { return p.title; }, sub: function (p) { return p.area + ' · ' + p.type + ' · ฿' + Number(p.priceThb).toLocaleString('en-US') + '/mo'; } },
    { id: 'emails', label: 'Emails', icon: 'mail', rows: (data.emails && data.emails.list) || [], fields: ['name', 'subject'],
      href: function (e) { return e.file; }, title: function (e) { return e.name; }, sub: function (e) { return e.subject; } },
  ];

  var input = document.getElementById('search_keyword');
  var results = document.getElementById('search_results');
  var clearBtn = document.querySelector('[data-search-clear]');
  if (!input || !results) return;

  var active = 'all';
  var cursor = -1;
  var timer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Wraps the first match of each word in <mark>; works on the raw text, escapes every piece.
  function highlight(text, words) {
    var s = String(text == null ? '' : text);
    var low = s.toLowerCase();
    var spans = [];
    words.forEach(function (w) {
      var i = low.indexOf(w);
      if (i !== -1) spans.push([i, i + w.length]);
    });
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var out = '';
    var at = 0;
    spans.forEach(function (sp) {
      if (sp[0] < at) return; // overlapping words: keep the first
      out += esc(s.slice(at, sp[0])) + '<mark class="rounded-sm bg-primary/15 text-inherit">' + esc(s.slice(sp[0], sp[1])) + '</mark>';
      at = sp[1];
    });
    return out + esc(s.slice(at));
  }

  // Every word must match some field. Title field (fields[0]) scores highest; prefix beats word-start beats contains.
  function score(group, row, words) {
    var total = 0;
    for (var w = 0; w < words.length; w++) {
      var best = 0;
      for (var f = 0; f < group.fields.length; f++) {
        var field = group.fields[f];
        var v = lc(typeof field === 'function' ? field(row) : row[field]); // functions reach nested values without touching ThemeData
        var i = v.indexOf(words[w]);
        if (i === -1) continue;
        var s = (i === 0 ? 3 : /[\s\-›·/(]/.test(v.charAt(i - 1)) ? 2 : 1) * (f === 0 ? 2 : 1);
        if (s > best) best = s;
      }
      if (!best) return 0;
      total += best;
    }
    return total;
  }

  function search(words) {
    var hits = {};
    GROUPS.forEach(function (g) {
      hits[g.id] = g.rows.map(function (row) { return { row: row, s: score(g, row, words) }; })
        .filter(function (h) { return h.s > 0; })
        .sort(function (a, b) { return b.s - a.s; });
    });
    return hits;
  }

  function message(text) {
    cursor = -1;
    input.removeAttribute('aria-activedescendant');
    results.innerHTML = '<p class="py-9 text-center text-sm text-secondary-foreground">' + esc(text) + '</p>';
  }

  function itemHtml(g, h, words, n) {
    var r = h.row;
    var iconName = (r.icon && (g.id === 'pages' || g.id === 'actions')) ? r.icon : g.icon;
    var badge = r.badge ? '<span class="ms-auto shrink-0 rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">' + esc(r.badge) + '</span>' : '';
    if (g.id === 'actions' && typeof r.run === 'function') {
      return '<button type="button" id="search_hit_' + n + '" role="option" aria-selected="false" data-search-hit data-search-action="' + esc(r.id) + '" class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start hover:bg-accent/60 aria-selected:bg-accent cursor-pointer">' +
        '<span class="icon-box-primary size-8 shrink-0 rounded-lg [&>i]:text-base"><i class="ti ti-' + iconName + '"></i></span>' +
        '<span class="flex min-w-0 flex-col">' +
          '<span class="truncate text-sm font-semibold text-foreground">' + (words.length ? highlight(g.title(r), words) : esc(g.title(r))) + '</span>' +
          '<span class="truncate text-2sm text-muted-foreground">' + (words.length ? highlight(g.sub(r), words) : esc(g.sub(r))) + '</span>' +
        '</span>' + badge + '</button>';
    }
    return '<a id="search_hit_' + n + '" role="option" aria-selected="false" data-search-hit class="flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-accent/60 aria-selected:bg-accent" href="' + esc(g.href(r)) + '">' +
      '<span class="icon-box-neutral size-8 shrink-0 rounded-lg [&>i]:text-base"><i class="ti ti-' + iconName + '"></i></span>' +
      '<span class="flex min-w-0 flex-col">' +
        '<span class="truncate text-sm font-semibold text-foreground' + (g.mono ? ' font-mono' : '') + '">' + (words.length ? highlight(g.title(r), words) : esc(g.title(r))) + '</span>' +
        '<span class="truncate text-2sm text-muted-foreground">' + (words.length ? highlight(g.sub(r), words) : esc(g.sub(r))) + '</span>' +
      '</span>' + badge + '</a>';
  }

  function renderQuickActions() {
    var g = GROUPS[0];
    var quick = ACTIONS.slice(0, 6);
    var body = '<div class="mb-2"><div class="flex items-center justify-between px-2.5 pb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Quick Actions <span class="font-normal normal-case tracking-normal">↑↓ navigate · ↵ run</span></div>' +
      quick.map(function (a, i) { return itemHtml(g, { row: a }, [], i); }).join('') + '</div>';
    results.innerHTML = '<div class="max-h-[380px] overflow-y-auto" role="listbox" aria-label="Quick actions">' + body + '</div>';
    move(0, true);
  }

  function render() {
    var keyword = input.value.trim();
    clearBtn && clearBtn.classList.toggle('hidden', input.value === '');
    if (keyword.length === 0) return renderQuickActions();
    if (keyword.length < MIN_KEYWORD) return message('Type at least ' + MIN_KEYWORD + ' characters.');

    var words = lc(keyword).split(/\s+/).filter(Boolean);
    var hits = search(words);
    // Groups with the strongest hit first; ties keep the GROUPS order (Pages first).
    var found = GROUPS.filter(function (g) { return hits[g.id].length; })
      .sort(function (a, b) { return (hits[b.id][0].s - hits[a.id][0].s) || (GROUPS.indexOf(a) - GROUPS.indexOf(b)); });
    if (!found.length) return message('No results for "' + keyword + '".');
    if (active !== 'all' && !hits[active].length) active = 'all';

    var total = found.reduce(function (n, g) { return n + hits[g.id].length; }, 0);
    var tab = function (id, label, count) {
      var on = id === active;
      return '<button type="button" data-search-tab="' + id + '" class="-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium ' +
        (on ? 'border-primary text-primary' : 'border-transparent text-secondary-foreground hover:text-foreground') + '">' + esc(label) +
        ' <span class="kt-badge kt-badge-sm ' + (on ? 'kt-badge-light kt-badge-primary' : 'kt-badge-outline') + '">' + count + '</span></button>';
    };
    var tabs = tab('all', 'All', total) + found.map(function (g) { return tab(g.id, g.label, hits[g.id].length); }).join('');

    var n = 0;
    var body;
    if (active === 'all') {
      body = found.map(function (g) {
        var more = hits[g.id].length - PER_GROUP_ALL;
        return '<div class="mb-3"><div class="flex items-center justify-between px-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">' + esc(g.label) +
          (more > 0 ? '<button type="button" data-search-tab="' + g.id + '" class="normal-case tracking-normal font-medium text-primary hover:underline">+' + more + ' more</button>' : '') + '</div>' +
          hits[g.id].slice(0, PER_GROUP_ALL).map(function (h) { return itemHtml(g, h, words, n++); }).join('') + '</div>';
      }).join('');
    } else {
      var g = GROUPS.filter(function (x) { return x.id === active; })[0];
      body = hits[g.id].slice(0, LIMIT).map(function (h) { return itemHtml(g, h, words, n++); }).join('');
    }

    results.innerHTML = '<div class="mb-3 flex overflow-x-auto border-b border-border" role="tablist">' + tabs + '</div>' +
      '<div class="max-h-[380px] overflow-y-auto" role="listbox" aria-label="Search results">' + body + '</div>';
    move(0, true);
  }

  // Keyboard cursor over the visible hits (aria-activedescendant keeps focus in the input).
  function move(to, absolute) {
    var hits = results.querySelectorAll('[data-search-hit]');
    if (!hits.length) return;
    cursor = absolute ? to : Math.max(0, Math.min(hits.length - 1, cursor + to));
    hits.forEach(function (el, i) { el.setAttribute('aria-selected', i === cursor ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', hits[cursor].id);
    if (!absolute) hits[cursor].scrollIntoView({ block: 'nearest' });
  }

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-controls', 'search_results');
  input.setAttribute('aria-expanded', 'true');

  input.addEventListener('input', function () {
    clearTimeout(timer);
    active = 'all';
    timer = setTimeout(render, 150);
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'Enter') {
      var hit = results.querySelector('[data-search-hit][aria-selected="true"]');
      if (hit) { event.preventDefault(); hit.click(); }
    }
  });

  results.addEventListener('click', function (event) {
    var act = event.target.closest('[data-search-action]');
    if (act) {
      var id = act.getAttribute('data-search-action');
      var item = ACTIONS.filter(function (a) { return a.id === id; })[0];
      closeModal();
      if (item && typeof item.run === 'function') item.run();
      return;
    }
    var t = event.target.closest('[data-search-tab]');
    if (!t) return;
    event.stopPropagation();
    active = t.getAttribute('data-search-tab');
    render();
    input.focus();
  });

  renderQuickActions();

  clearBtn && clearBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    input.value = '';
    render();
    input.focus();
  });

  // ⌘K on macOS, Ctrl+K elsewhere (html.os-mac is set in base.njk), or "/" outside a field.
  var isMac = document.documentElement.classList.contains('os-mac');
  var trigger = document.querySelector('[data-search-trigger]');
  if (trigger) trigger.title = 'Search (' + (isMac ? '⌘K' : 'Ctrl+K') + ')';
  document.addEventListener('keydown', function (event) {
    var combo = (event.key === 'k' || event.key === 'K') && (isMac ? event.metaKey : event.ctrlKey);
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable;
    if (!combo && !(event.key === '/' && !typing)) return;
    var modal = window.KTModal && window.KTModal.getInstance(document.getElementById('search_modal'));
    if (!modal) return;
    event.preventDefault();
    modal.show();
  });
})();
