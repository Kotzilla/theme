/**
 * Global Facebook-style Bottom Chat Dock
 * - Single (DM) & Group (Channel) mini chat windows docked bottom-right
 * - Responsive slot limit: 3 open on xl (>=1280px), 2 on lg (>=1024px), 1 on smaller screens
 * - FIFO overflow: opening more than maxOpen collapses the oldest box into a floating Chat Head bubble
 * - Bubble stack caps at 4 visible bubbles; extras roll into a +N overflow menu
 * - Persists open & minimized thread IDs in sessionStorage across page navigation
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'kotzilla-chat-dock-v1';
  var MAX_VISIBLE_BUBBLES = 4;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function nowTime() {
    var d = new Date();
    var hh = (d.getHours() < 10 ? '0' : '') + d.getHours();
    var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    return hh + ':' + mm;
  }

  function getMaxOpen() {
    var w = window.innerWidth;
    if (w >= 1280) return 3;
    if (w >= 1024) return 2;
    return 1;
  }

  function initChatDock() {
    var dock = document.querySelector('[data-chat-dock]');
    var chat = window.ThemeData && window.ThemeData.chat;
    if (!dock || !chat) return;

    var windowsEl = dock.querySelector('[data-dock-windows]');
    var bubblesEl = dock.querySelector('[data-dock-bubbles]');
    var panelEl = dock.querySelector('[data-dock-panel]');
    var dirEl = dock.querySelector('[data-dock-directory]');
    var searchEl = dock.querySelector('[data-dock-search]');
    var launcherBtn = dock.querySelector('[data-dock-launcher]');
    var panelCloseBtn = dock.querySelector('[data-dock-panel-close]');
    var totalUnreadEl = dock.querySelector('[data-dock-total-unread]');
    var overflowPanel = dock.querySelector('[data-dock-overflow-panel]');
    var overflowList = dock.querySelector('[data-dock-overflow-list]');
    var tabBtns = dock.querySelectorAll('[data-dock-tab]');

    var me = (window.ThemeData.users && window.ThemeData.users[0]) || { name: 'You', initials: 'YO', tone: 'primary' };
    var memberCount = (chat.members && chat.members.length) ? chat.members.length + 1 : 8;

    // Build thread lookup (DMs + Group Channels)
    var threads = {};
    var threadOrder = [];
    var allRaw = [].concat(chat.dms || [], chat.channels || []);
    allRaw.forEach(function (t) {
      if (!t || !t.id) return;
      threads[t.id] = {
        id: t.id,
        kind: t.kind === 'channel' ? 'channel' : 'dm',
        name: t.name,
        initials: t.initials || (t.name || '#').slice(0, 2).toUpperCase(),
        tone: t.tone || 'primary',
        status: t.status || 'online',
        topic: t.topic || '',
        lastMsg: t.lastMsg || '',
        lastTime: t.lastTime || '',
        unread: Number(t.unread) || 0,
        messages: (t.messages || []).slice(),
      };
      threadOrder.push(t.id);
    });

    // State: openIds (oldest -> newest) & minimizedIds (chat heads)
    var openIds = [];
    var minimizedIds = [];
    var activeTab = 'all';
    var searchQuery = '';

    // Restore from sessionStorage
    try {
      var saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.openIds)) {
        openIds = saved.openIds.filter(function (id) { return !!threads[id]; });
      }
      if (saved && Array.isArray(saved.minimizedIds)) {
        minimizedIds = saved.minimizedIds.filter(function (id) { return !!threads[id] && openIds.indexOf(id) === -1; });
      }
    } catch (_) {}

    function persist() {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ openIds: openIds, minimizedIds: minimizedIds }));
      } catch (_) {}
    }

    function enforceSlotLimit() {
      var limit = getMaxOpen();
      while (openIds.length > limit) {
        var bumped = openIds.shift(); // FIFO: collapse oldest open chat box
        if (bumped && minimizedIds.indexOf(bumped) === -1) {
          minimizedIds.unshift(bumped);
        }
      }
    }

    function openThread(id) {
      var t = threads[id];
      if (!t) return;
      t.unread = 0;

      // Remove from minimized if present
      var mIdx = minimizedIds.indexOf(id);
      if (mIdx !== -1) minimizedIds.splice(mIdx, 1);

      // Move to newest open slot if already open, else append
      var oIdx = openIds.indexOf(id);
      if (oIdx !== -1) {
        openIds.splice(oIdx, 1);
      }
      openIds.push(id);

      enforceSlotLimit();
      persist();
      renderAll();

      // Focus input of newly opened box
      setTimeout(function () {
        var inp = windowsEl && windowsEl.querySelector('[data-dock-input="' + id + '"]');
        if (inp) inp.focus();
      }, 40);
    }

    function minimizeThread(id) {
      var idx = openIds.indexOf(id);
      if (idx !== -1) openIds.splice(idx, 1);
      if (minimizedIds.indexOf(id) === -1) minimizedIds.unshift(id);
      persist();
      renderAll();
    }

    function closeThread(id) {
      var oIdx = openIds.indexOf(id);
      if (oIdx !== -1) openIds.splice(oIdx, 1);
      var mIdx = minimizedIds.indexOf(id);
      if (mIdx !== -1) minimizedIds.splice(mIdx, 1);
      persist();
      renderAll();
    }

    function updateUnreadBadge() {
      if (!totalUnreadEl) return;
      var total = threadOrder.reduce(function (sum, id) { return sum + (threads[id].unread || 0); }, 0);
      totalUnreadEl.textContent = total > 9 ? '9+' : String(total);
      totalUnreadEl.classList.toggle('hidden', total === 0);
      totalUnreadEl.classList.toggle('inline-flex', total > 0);
    }

    function renderDirectory() {
      if (!dirEl) return;
      var list = threadOrder
        .map(function (id) { return threads[id]; })
        .filter(function (t) {
          if (activeTab !== 'all' && t.kind !== activeTab) return false;
          if (searchQuery) {
            var hay = (t.name + ' ' + t.lastMsg + ' ' + t.topic).toLowerCase();
            if (hay.indexOf(searchQuery) === -1) return false;
          }
          return true;
        });

      if (!list.length) {
        dirEl.innerHTML = '<div class="p-6 text-center text-xs text-muted-foreground">No matching chats found.</div>';
        return;
      }

      dirEl.innerHTML = list.map(function (t) {
        var isGroup = t.kind === 'channel';
        var avatar = isGroup
          ? '<span class="icon-box-primary size-9 rounded-xl text-base shrink-0"><i class="ti ti-users-group"></i></span>'
          : '<span class="relative shrink-0 size-9 rounded-full tone-' + escapeHtml(t.tone) + ' tone-soft font-semibold text-xs inline-flex items-center justify-center">' +
              escapeHtml(t.initials) +
              '<span class="absolute bottom-0 end-0 size-2.5 rounded-full ring-2 ring-card ' + (t.status === 'online' ? 'bg-success' : 'bg-warning') + '"></span>' +
            '</span>';
        var title = isGroup ? '#' + t.name : t.name;
        var badge = t.unread > 0
          ? '<span class="badge-solid-primary text-[10px] shrink-0">' + t.unread + '</span>'
          : '<span class="text-[10px] text-muted-foreground shrink-0">' + escapeHtml(t.lastTime) + '</span>';

        return (
          '<button type="button" class="w-full text-left px-3.5 py-2.5 hover:bg-muted/50 transition-colors flex items-center gap-3 cursor-pointer" data-dock-open="' + escapeHtml(t.id) + '">' +
            avatar +
            '<div class="min-w-0 grow">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<span class="text-xs font-semibold text-heading truncate">' + escapeHtml(title) + '</span>' +
                badge +
              '</div>' +
              '<div class="flex items-center gap-1.5 mt-0.5">' +
                (isGroup ? '<span class="text-[10px] font-medium text-primary shrink-0">Group</span>' : '') +
                '<span class="text-[11px] text-muted-foreground truncate">' + escapeHtml(t.lastMsg || t.topic) + '</span>' +
              '</div>' +
            '</div>' +
          '</button>'
        );
      }).join('');

      dirEl.querySelectorAll('[data-dock-open]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openThread(btn.getAttribute('data-dock-open'));
          if (panelEl) panelEl.classList.add('hidden');
        });
      });
    }

    function renderMessageBubble(m, isGroup) {
      var imgs = '';
      if (m.images && m.images.length) {
        imgs = '<div class="mt-1.5 grid grid-cols-' + Math.min(m.images.length, 3) + ' gap-1">' +
          m.images.map(function (im) {
            return '<img src="' + escapeHtml(im.url) + '" alt="' + escapeHtml(im.title || 'Photo') + '" data-lightbox="' + escapeHtml(im.url) + '" data-lightbox-caption="' + escapeHtml(im.title || '') + '" class="h-14 w-full rounded-lg object-cover cursor-zoom-in border border-white/15">';
          }).join('') +
        '</div>';
      }
      var ref = '';
      if (m.ref) {
        ref = '<a href="' + escapeHtml(m.ref.url || '#') + '" class="mt-1.5 flex items-center gap-1.5 rounded-lg bg-black/15 px-2 py-1 text-[11px] underline-offset-2 hover:underline">' +
          '<i class="ti ti-link text-xs"></i><span>' + escapeHtml(m.ref.title) + '</span></a>';
      }

      if (m.mine) {
        return (
          '<div class="flex flex-col items-end">' +
            '<div class="max-w-[82%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3 py-2 text-xs leading-relaxed shadow-xs">' +
              escapeHtml(m.text) + ref + imgs +
            '</div>' +
            '<span class="text-[10px] text-muted-foreground mt-0.5 pe-1">' + escapeHtml(m.time) + '</span>' +
          '</div>'
        );
      }

      return (
        '<div class="flex items-end gap-2">' +
          '<span class="shrink-0 size-6 rounded-full tone-' + escapeHtml(m.tone || 'neutral') + ' tone-soft text-[10px] font-semibold inline-flex items-center justify-center">' + escapeHtml(m.initials || '??') + '</span>' +
          '<div class="max-w-[80%]">' +
            (isGroup ? '<div class="text-[10px] font-medium text-muted-foreground mb-0.5 ps-1">' + escapeHtml(m.from) + '</div>' : '') +
            '<div class="rounded-2xl rounded-bl-sm bg-muted text-foreground px-3 py-2 text-xs leading-relaxed">' +
              escapeHtml(m.text) + ref + imgs +
            '</div>' +
            '<span class="block text-[10px] text-muted-foreground mt-0.5 ps-1">' + escapeHtml(m.time) + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    function renderWindows() {
      if (!windowsEl) return;
      windowsEl.innerHTML = openIds.map(function (id) {
        var t = threads[id];
        if (!t) return '';
        var isGroup = t.kind === 'channel';
        var title = isGroup ? '#' + t.name : t.name;
        var subtitle = isGroup
          ? 'Group · ' + memberCount + ' members'
          : (t.status === 'online' ? 'Active now' : 'Away');

        var headerAvatar = isGroup
          ? '<span class="icon-box-primary size-8 rounded-xl text-sm shrink-0"><i class="ti ti-users-group"></i></span>'
          : '<span class="relative shrink-0 size-8 rounded-full tone-' + escapeHtml(t.tone) + ' tone-soft font-semibold text-xs inline-flex items-center justify-center">' +
              escapeHtml(t.initials) +
              '<span class="absolute bottom-0 end-0 size-2 rounded-full ring-2 ring-card ' + (t.status === 'online' ? 'bg-success' : 'bg-warning') + '"></span>' +
            '</span>';

        var msgsHtml = t.messages.map(function (m) { return renderMessageBubble(m, isGroup); }).join('');

        return (
          '<div class="w-[316px] max-w-[calc(100vw-5.5rem)] h-[405px] rounded-t-2xl border border-b-0 border-border bg-card shadow-2xl flex flex-col overflow-hidden" data-dock-win="' + escapeHtml(t.id) + '">' +
            '<!-- Header (click to minimize) -->' +
            '<div class="shrink-0 flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 bg-card">' +
              '<button type="button" class="flex items-center gap-2.5 min-w-0 grow text-left cursor-pointer" data-dock-min="' + escapeHtml(t.id) + '" title="Minimize to chat head">' +
                headerAvatar +
                '<div class="min-w-0">' +
                  '<div class="text-xs font-semibold text-heading truncate">' + escapeHtml(title) + '</div>' +
                  '<div class="text-[10px] text-muted-foreground truncate">' + escapeHtml(subtitle) + '</div>' +
                '</div>' +
              '</button>' +
              '<div class="flex items-center gap-0.5 shrink-0">' +
                '<a href="chat.html" class="kt-btn kt-btn-xs kt-btn-icon kt-btn-ghost size-7" title="Open in full chat"><i class="ti ti-arrows-maximize text-xs"></i></a>' +
                '<button type="button" class="kt-btn kt-btn-xs kt-btn-icon kt-btn-ghost size-7" data-dock-min="' + escapeHtml(t.id) + '" title="Minimize"><i class="ti ti-minus text-sm"></i></button>' +
                '<button type="button" class="kt-btn kt-btn-xs kt-btn-icon kt-btn-ghost size-7" data-dock-close="' + escapeHtml(t.id) + '" title="Close"><i class="ti ti-x text-sm"></i></button>' +
              '</div>' +
            '</div>' +
            '<!-- Messages -->' +
            '<div class="grow overflow-y-auto custom-scroll p-3 flex flex-col gap-2.5" data-dock-scroll="' + escapeHtml(t.id) + '">' +
              msgsHtml +
            '</div>' +
            '<!-- Composer -->' +
            '<form class="shrink-0 border-t border-border p-2.5 flex items-center gap-1.5 bg-card" data-dock-form="' + escapeHtml(t.id) + '">' +
              '<input type="text" class="kt-input kt-input-sm grow text-xs" placeholder="Message ' + escapeHtml(title) + '…" data-dock-input="' + escapeHtml(t.id) + '" autocomplete="off">' +
              '<button type="submit" class="kt-btn kt-btn-sm kt-btn-icon kt-btn-primary shrink-0" aria-label="Send"><i class="ti ti-send text-sm"></i></button>' +
            '</form>' +
          '</div>'
        );
      }).join('');

      // Bind window events + auto-scroll to bottom
      windowsEl.querySelectorAll('[data-dock-scroll]').forEach(function (el) {
        el.scrollTop = el.scrollHeight;
      });
      windowsEl.querySelectorAll('[data-dock-min]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          minimizeThread(btn.getAttribute('data-dock-min'));
        });
      });
      windowsEl.querySelectorAll('[data-dock-close]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          closeThread(btn.getAttribute('data-dock-close'));
        });
      });
      windowsEl.querySelectorAll('[data-dock-form]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var id = form.getAttribute('data-dock-form');
          var input = form.querySelector('[data-dock-input]');
          var text = input && input.value.trim();
          if (!text || !threads[id]) return;
          var t = threads[id];
          var time = nowTime();
          t.messages.push({ from: me.name, initials: me.initials, tone: me.tone, time: time, mine: true, text: text });
          t.lastMsg = text;
          t.lastTime = time;
          renderWindows();
          renderDirectory();

          // Simulated quick reply
          setTimeout(function () {
            var replyText = t.kind === 'channel'
              ? 'Got it — noted for #' + t.name + '!'
              : 'Thanks! Looking into that right now.';
            var sender = t.kind === 'channel'
              ? { name: (chat.members && chat.members[0] ? chat.members[0].name : 'Teammate'), initials: (chat.members && chat.members[0] ? chat.members[0].initials : 'TM'), tone: 'info' }
              : { name: t.name, initials: t.initials, tone: t.tone };
            t.messages.push({ from: sender.name, initials: sender.initials, tone: sender.tone, time: nowTime(), text: replyText });
            t.lastMsg = replyText;
            t.lastTime = nowTime();
            if (openIds.indexOf(id) === -1) t.unread = (t.unread || 0) + 1;
            renderAll();
          }, 850);
        });
      });
    }

    function renderBubbles() {
      if (!bubblesEl) return;
      var visible = minimizedIds.slice(0, MAX_VISIBLE_BUBBLES);
      var extra = minimizedIds.slice(MAX_VISIBLE_BUBBLES);

      var html = '';
      if (extra.length > 0) {
        html +=
          '<button type="button" class="size-10 rounded-full bg-card border border-border text-heading font-bold text-xs shadow-lg hover:border-primary hover:text-primary transition-colors inline-flex items-center justify-center cursor-pointer" data-dock-overflow-btn title="' + extra.length + ' more minimized chats">' +
            '+' + extra.length +
          '</button>';
      }

      html += visible.map(function (id) {
        var t = threads[id];
        if (!t) return '';
        var isGroup = t.kind === 'channel';
        var label = isGroup ? '#' + t.name : t.name;
        var inner = isGroup
          ? '<i class="ti ti-users-group text-base"></i>'
          : escapeHtml(t.initials);
        var unreadDot = t.unread > 0
          ? '<span class="absolute -top-0.5 -start-0.5 size-4 rounded-full bg-destructive text-white text-[9px] font-bold inline-flex items-center justify-center ring-2 ring-background">' + t.unread + '</span>'
          : '';
        var onlineDot = !isGroup
          ? '<span class="absolute bottom-0 end-0 size-2.5 rounded-full ring-2 ring-background ' + (t.status === 'online' ? 'bg-success' : 'bg-warning') + '"></span>'
          : '';

        return (
          '<div class="relative group">' +
            '<button type="button" class="size-11 rounded-full tone-' + escapeHtml(t.tone) + ' tone-solid shadow-lg hover:scale-105 transition-transform font-semibold text-xs inline-flex items-center justify-center ring-2 ring-background cursor-pointer" data-dock-restore="' + escapeHtml(t.id) + '" title="' + escapeHtml(label) + '">' +
              inner +
              onlineDot +
              unreadDot +
            '</button>' +
            '<button type="button" class="hidden group-hover:inline-flex absolute -top-1 -end-1 size-4 rounded-full bg-card border border-border text-muted-foreground hover:text-destructive items-center justify-center shadow-sm cursor-pointer" data-dock-close-bubble="' + escapeHtml(t.id) + '" aria-label="Close ' + escapeHtml(label) + '">' +
              '<i class="ti ti-x text-[10px]"></i>' +
            '</button>' +
          '</div>'
        );
      }).join('');

      bubblesEl.innerHTML = html;

      bubblesEl.querySelectorAll('[data-dock-restore]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openThread(btn.getAttribute('data-dock-restore'));
        });
      });
      bubblesEl.querySelectorAll('[data-dock-close-bubble]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          closeThread(btn.getAttribute('data-dock-close-bubble'));
        });
      });

      var overflowBtn = bubblesEl.querySelector('[data-dock-overflow-btn]');
      if (overflowBtn && overflowPanel && overflowList) {
        overflowList.innerHTML = extra.map(function (id) {
          var t = threads[id];
          if (!t) return '';
          var title = t.kind === 'channel' ? '#' + t.name : t.name;
          return (
            '<div class="flex items-center justify-between gap-2 px-3 py-2 hover:bg-muted/50">' +
              '<button type="button" class="text-xs font-medium text-heading truncate grow text-left cursor-pointer" data-dock-restore="' + escapeHtml(t.id) + '">' + escapeHtml(title) + '</button>' +
              '<button type="button" class="text-muted-foreground hover:text-destructive cursor-pointer" data-dock-close-bubble="' + escapeHtml(t.id) + '"><i class="ti ti-x text-xs"></i></button>' +
            '</div>'
          );
        }).join('');
        overflowList.querySelectorAll('[data-dock-restore]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            overflowPanel.classList.add('hidden');
            openThread(btn.getAttribute('data-dock-restore'));
          });
        });
        overflowList.querySelectorAll('[data-dock-close-bubble]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            closeThread(btn.getAttribute('data-dock-close-bubble'));
          });
        });
        overflowBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          overflowPanel.classList.toggle('hidden');
        });
      } else if (overflowPanel) {
        overflowPanel.classList.add('hidden');
      }
    }

    function renderAll() {
      enforceSlotLimit();
      updateUnreadBadge();
      renderDirectory();
      renderWindows();
      renderBubbles();
    }

    // Launcher toggle
    if (launcherBtn && panelEl) {
      launcherBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (overflowPanel) overflowPanel.classList.add('hidden');
        panelEl.classList.toggle('hidden');
        if (!panelEl.classList.contains('hidden') && searchEl) {
          setTimeout(function () { searchEl.focus(); }, 30);
        }
      });
    }
    if (panelCloseBtn && panelEl) {
      panelCloseBtn.addEventListener('click', function () {
        panelEl.classList.add('hidden');
      });
    }

    // Close popovers on outside click
    document.addEventListener('click', function (e) {
      if (panelEl && !panelEl.classList.contains('hidden') && !dock.contains(e.target)) {
        panelEl.classList.add('hidden');
      }
      if (overflowPanel && !overflowPanel.classList.contains('hidden') && !dock.contains(e.target)) {
        overflowPanel.classList.add('hidden');
      }
    });

    // Search & filter tabs
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        searchQuery = searchEl.value.trim().toLowerCase();
        renderDirectory();
      });
    }
    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-dock-tab') || 'all';
        tabBtns.forEach(function (b) {
          var on = b === btn;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('kt-btn-primary', on);
          b.classList.toggle('kt-btn-outline', !on);
        });
        renderDirectory();
      });
    });

    // Responsive reflow when window resizes
    window.addEventListener('resize', function () {
      var before = openIds.length;
      enforceSlotLimit();
      if (openIds.length !== before) {
        persist();
        renderWindows();
        renderBubbles();
      }
    });

    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatDock);
  } else {
    initChatDock();
  }
})();
