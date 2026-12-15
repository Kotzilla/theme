/**
 * Notification drawer: full-width animated segmented tabs, invite Accept/Decline
 * actions, and mark read / mark all read (in-memory only — demo resets on reload).
 */
(function () {
  'use strict';

  var drawer = document.getElementById('notifications_drawer');
  if (!drawer) return;

  var dot = document.querySelector('[data-unread-dot]');
  var markAllBtn = drawer.querySelector('[data-mark-all-read]');
  var tablist = drawer.querySelector('[data-notif-tablist]');
  var pill = drawer.querySelector('[data-notif-pill]');
  var tabs = drawer.querySelectorAll('[data-notif-tab]');
  var rows = drawer.querySelectorAll('[data-notification]');
  var emptyEl = drawer.querySelector('[data-notif-empty]');

  var ACTIVE_TAB = ['font-semibold', 'text-heading'];
  var INACTIVE_TAB = ['font-medium', 'text-muted-foreground', 'hover:text-heading'];
  var currentCategory = 'all';
  var pillReady = false;

  function positionPill(animate) {
    if (!pill || !tablist) return;
    var activeTab = tablist.querySelector('[data-notif-tab="' + currentCategory + '"]');
    if (!activeTab || !activeTab.offsetWidth) return;

    if (!animate) {
      pill.style.transition = 'none';
      pill.style.width = activeTab.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + activeTab.offsetLeft + 'px)';
      // Force reflow before re-enabling transition
      void pill.offsetWidth;
      pill.style.transition = '';
      pillReady = true;
      return;
    }

    pill.style.width = activeTab.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + activeTab.offsetLeft + 'px)';
  }

  function markRead(row) {
    if (!row) return;
    row.removeAttribute('data-unread');
    var btn = row.querySelector('[data-mark-read]');
    if (btn) btn.remove();
  }

  function setTab(category) {
    currentCategory = category;
    Array.prototype.forEach.call(tabs, function (tab) {
      var active = tab.getAttribute('data-notif-tab') === category;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      ACTIVE_TAB.forEach(function (c) { tab.classList.toggle(c, active); });
      INACTIVE_TAB.forEach(function (c) { tab.classList.toggle(c, !active); });
    });

    positionPill(pillReady);

    var visible = 0;
    Array.prototype.forEach.call(rows, function (row) {
      var match = category === 'all' || row.getAttribute('data-notif-category') === category;
      row.style.display = match ? '' : 'none';
      if (match) visible += 1;
    });

    if (emptyEl) {
      emptyEl.style.display = visible === 0 ? 'flex' : 'none';
    }
  }

  function handleInvite(btn) {
    var action = btn.getAttribute('data-invite-btn');
    var wrap = btn.closest('[data-invite-actions]');
    var row = btn.closest('[data-notification]');
    if (!wrap) return;

    var accepted = action === 'accept';
    var badge = document.createElement('span');
    badge.className = accepted
      ? 'inline-flex items-center gap-1 rounded-lg badge-success px-2.5 py-1 text-xs font-medium'
      : 'inline-flex items-center gap-1 rounded-lg badge-neutral px-2.5 py-1 text-xs font-medium';
    badge.innerHTML = accepted
      ? '<i class="ti ti-check text-sm"></i><span>Accepted</span>'
      : '<i class="ti ti-x text-sm"></i><span>Declined</span>';

    wrap.textContent = '';
    wrap.appendChild(badge);
    markRead(row);
  }

  function sync() {
    var unread = drawer.querySelectorAll('[data-unread]').length > 0;
    if (dot) dot.classList.toggle('hidden', !unread);
    if (markAllBtn) {
      markAllBtn.disabled = !unread;
      markAllBtn.classList.toggle('opacity-40', !unread);
    }
  }

  drawer.addEventListener('click', function (event) {
    var tab = event.target.closest('[data-notif-tab]');
    if (tab) {
      setTab(tab.getAttribute('data-notif-tab'));
      return;
    }

    var inviteBtn = event.target.closest('[data-invite-btn]');
    if (inviteBtn) {
      handleInvite(inviteBtn);
      sync();
      return;
    }

    var one = event.target.closest('[data-mark-read]');
    if (one) {
      markRead(one.closest('[data-notification]'));
      sync();
      return;
    }

    if (event.target.closest('[data-mark-all-read]')) {
      Array.prototype.forEach.call(drawer.querySelectorAll('[data-unread]'), markRead);
      sync();
    }
  });

  // Position the sliding pill as soon as the drawer opens or resizes
  if (tablist && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(function () {
      positionPill(false);
    }).observe(tablist);
  } else {
    window.addEventListener('resize', function () { positionPill(false); });
  }

  sync();
})();
