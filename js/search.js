/**
 * Header search modal (static port of the store's Livewire search).
 * Searches window.ThemeData in the browser: min 2 chars, 10 hits per tab, a tab per entity.
 */
(function () {
  'use strict';

  var MIN_KEYWORD = 2;
  var LIMIT = 10;
  var data = window.ThemeData || {};
  var tables = data.tables || {};

  // One entry per searchable entity: which fields match, and how a hit renders.
  var GROUPS = {
    users: {
      label: 'Users',
      rows: data.users || [],
      fields: ['name', 'email', 'username', 'role'],
      href: function () { return 'users.html'; },
      title: function (u) { return u.name; },
      sub: function (u) { return u.email + ' · ' + u.role; },
    },
    orders: {
      label: 'Orders',
      rows: tables.orders || [],
      fields: ['id', 'customer', 'product'],
      href: function () { return 'orders.html'; },
      title: function (o) { return o.id; },
      sub: function (o) { return o.date + ' · ' + o.customer + ' · ' + o.amount; },
      mono: true,
    },
    projects: {
      label: 'Projects',
      rows: tables.projects || [],
      fields: ['name', 'owner'],
      href: function () { return 'projects.html'; },
      title: function (p) { return p.name; },
      sub: function (p) { return p.owner + ' · due ' + p.due; },
    },
  };

  var input = document.getElementById('search_keyword');
  var results = document.getElementById('search_results');
  var clearBtn = document.querySelector('[data-search-clear]');
  if (!input || !results) return;

  var active = 'users';
  var timer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function message(text) {
    results.innerHTML = '<p class="py-9 text-center text-sm text-secondary-foreground">' + esc(text) + '</p>';
  }

  function search(keyword) {
    var needle = keyword.toLowerCase();
    var hits = {};
    Object.keys(GROUPS).forEach(function (name) {
      var group = GROUPS[name];
      hits[name] = group.rows.filter(function (row) {
        return group.fields.some(function (f) {
          return String(row[f] == null ? '' : row[f]).toLowerCase().indexOf(needle) !== -1;
        });
      });
    });
    return hits;
  }

  function render() {
    var keyword = input.value.trim();
    clearBtn && clearBtn.classList.toggle('hidden', input.value === '');

    if (keyword.length < MIN_KEYWORD) return message('Type at least ' + MIN_KEYWORD + ' characters.');

    var hits = search(keyword);
    var names = Object.keys(hits).filter(function (n) { return hits[n].length; });
    if (!names.length) return message('No results found.');
    if (names.indexOf(active) === -1) active = names[0];

    var tabs = names.map(function (name) {
      var on = name === active;
      return '<button type="button" data-search-tab="' + name + '" class="-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium ' +
        (on ? 'border-primary text-primary' : 'border-transparent text-secondary-foreground hover:text-foreground') + '">' +
        esc(GROUPS[name].label) +
        ' <span class="kt-badge kt-badge-sm ' + (on ? 'kt-badge-light kt-badge-primary' : 'kt-badge-outline') + '">' + hits[name].length + '</span></button>';
    }).join('');

    var group = GROUPS[active];
    var items = hits[active].slice(0, LIMIT).map(function (row) {
      return '<a class="flex flex-col rounded-lg px-2.5 py-2 hover:bg-accent/60" href="' + esc(group.href(row)) + '">' +
        '<span class="text-sm font-semibold text-foreground' + (group.mono ? ' font-mono' : '') + '">' + esc(group.title(row)) + '</span>' +
        '<span class="text-2sm text-muted-foreground">' + esc(group.sub(row)) + '</span></a>';
    }).join('');

    results.innerHTML = '<div class="mb-4 flex overflow-x-auto border-b border-border">' + tabs + '</div>' +
      '<div class="max-h-[350px] overflow-y-auto">' + items + '</div>';
  }

  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(render, 300);
  });

  results.addEventListener('click', function (event) {
    var tab = event.target.closest('[data-search-tab]');
    if (!tab) return;
    event.stopPropagation();
    active = tab.getAttribute('data-search-tab');
    render();
  });

  clearBtn && clearBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    input.value = '';
    render();
    input.focus();
  });

  // ⌘K on macOS, Ctrl+K elsewhere (html.os-mac is set in base.njk), or "/" outside a field.
  var isMac = document.documentElement.classList.contains('os-mac');
  // Header search button tooltip shows the OS shortcut.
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
