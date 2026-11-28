/**
 * Notification drawer (static port of the store's Livewire drawer).
 * Mark read / mark all read only change the page — the demo resets on reload.
 */
(function () {
  'use strict';

  var drawer = document.getElementById('notifications_drawer');
  if (!drawer) return;

  var dot = document.querySelector('[data-unread-dot]');
  var markAllWrap = drawer.querySelector('[data-mark-all-wrap]');

  function markRead(row) {
    row.removeAttribute('data-unread');
    row.classList.remove('bg-primary/5', 'hover:bg-primary/10');
    row.classList.add('hover:bg-accent/40');
    var btn = row.querySelector('[data-mark-read]');
    if (btn) btn.remove();
  }

  function sync() {
    var unread = drawer.querySelectorAll('[data-unread]').length > 0;
    if (dot) dot.classList.toggle('hidden', !unread);
    if (markAllWrap) markAllWrap.classList.toggle('hidden', !unread);
  }

  drawer.addEventListener('click', function (event) {
    var one = event.target.closest('[data-mark-read]');
    if (one) markRead(one.closest('[data-notification]'));
    if (event.target.closest('[data-mark-all-read]')) {
      Array.prototype.forEach.call(drawer.querySelectorAll('[data-unread]'), markRead);
    }
    sync();
  });

  sync();
})();
