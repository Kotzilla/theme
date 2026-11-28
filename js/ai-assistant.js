/**
 * Header AI assistant (partials/ai-drawer.njk). Demo only: canned replies, nothing leaves the
 * browser and nothing is saved. The status line under the name cycles through silly "busy"
 * states while idle, and shows Thinking… / Typing… while it "answers".
 */
(function () {
  'use strict';

  function init() {
    var root = document.querySelector('[data-ai]');
    if (!root) return;
    var log = root.querySelector('[data-ai-log]');
    var scroller = root.querySelector('[data-ai-scroll]');
    var statusEl = root.querySelector('[data-ai-status]');
    var dots = statusEl.previousElementSibling;
    var input = root.querySelector('[data-ai-input]');
    var form = root.querySelector('[data-ai-form]');
    var suggestBox = root.querySelector('[data-ai-suggest]');
    var name = root.getAttribute('data-ai-name') || 'Kotzilla';

    var IDLE = ['Online', 'Hallucinating…', 'Thinking…', 'Consulting the rubber duck…', 'Reticulating splines…',
      'Reading your dashboard…', 'Counting tokens…', 'Pretending to be busy…'];
    var SUGGEST = ['Summarize today’s orders', 'How do I change the theme colour?', 'Write a product description', 'Tell me a joke'];
    var FALLBACK = [
      'Great question. I am 97% sure the answer is “it depends”, and 3% sure it is 42.',
      'I looked into it very carefully for 0.4 seconds. My professional advice: add more cards.',
      'I could be hallucinating, but have you tried turning the sidebar off and on again?',
      'Noted! I have added that to the roadmap I just made up.',
    ];

    var busy = false;
    var idleIndex = 0;
    var fallbackIndex = 0;

    function setStatus(text) {
      statusEl.textContent = text;
      dots.style.display = text === 'Online' ? 'none' : ''; // dots only while "working"
    }
    setStatus('Online');
    setInterval(function () { // shortcut: cycles even while the drawer is closed; cheap, no layout work
      if (busy) return;
      idleIndex = (idleIndex + 1) % IDLE.length;
      setStatus(IDLE[idleIndex]);
    }, 2600);

    function bubble(who, text) {
      var li = document.createElement('li');
      var mine = who === 'me';
      li.className = 'flex items-end gap-2' + (mine ? ' justify-end' : '');
      if (!mine) {
        li.innerHTML = '<span class="ai-orb anim-ai-hue size-7 text-[8px]" aria-hidden="true"><span class="ai-orb-prompt">&gt;<span class="anim-caret">_</span></span></span>';
      }
      var b = document.createElement('div');
      b.className = 'max-w-[80%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm ' +
        (mine ? 'rounded-ee-sm bg-primary text-primary-foreground' : 'rounded-es-sm bg-muted text-foreground');
      b.textContent = text;
      li.appendChild(b);
      log.appendChild(li);
      scroller.scrollTop = scroller.scrollHeight;
    }

    function answer(q) {
      var data = window.ThemeData || {};
      var t = q.toLowerCase();
      if (/\b(hi|hello|hey|สวัสดี)\b/.test(t)) return 'Hi! I am the ' + name + ' demo assistant. I answer instantly and occasionally correctly.';
      if (/order/.test(t)) {
        var orders = (data.tables && data.tables.orders) || [];
        return orders.length
          ? 'You have ' + orders.length + ' orders in the demo data. The latest is ' + (orders[0].id || '#1') + '. Open Orders for the full list.'
          : 'I could not find any orders. Either business is quiet or I am hallucinating again.';
      }
      if (/colou?r|theme|dark|preset/.test(t)) return 'Click the cog in the header: 11 primary colours, 13 presets, dark mode, sidebar and header styles. I would pick purple, but I am biased.';
      if (/description|write|copy/.test(t)) return 'Meet the keyboard that types your emails before you think of them. Hot-swappable, whisper-quiet, and 12% more productive than you (source: me).';
      if (/joke/.test(t)) return 'Why did the dashboard break up with the spreadsheet? It needed more space… and fewer cells.';
      return FALLBACK[fallbackIndex++ % FALLBACK.length];
    }

    function ask(q) {
      q = q.trim();
      if (!q || busy) return;
      bubble('me', q);
      busy = true;
      setStatus('Thinking…');
      setTimeout(function () { setStatus('Typing…'); }, 900);
      setTimeout(function () {
        bubble('ai', answer(q));
        busy = false;
        setStatus('Online');
      }, 1700);
    }

    function reset() {
      log.innerHTML = '';
      bubble('ai', 'Hi, I am ' + name + ' AI. Ask me about your orders, the theme cog, or anything at all. I am a demo, so expect confident nonsense.');
      suggestBox.innerHTML = '';
      SUGGEST.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'badge-primary cursor-pointer hover:opacity-80';
        b.textContent = s;
        b.addEventListener('click', function () { ask(s); });
        suggestBox.appendChild(b);
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      ask(input.value);
      input.value = '';
      input.style.height = '';
    });
    // Own auto-grow: demo.js [data-autosize] measures on page load, while the drawer is hidden (height → 2px)
    input.addEventListener('input', function () {
      input.style.height = 'auto';
      input.style.height = input.scrollHeight + 'px';
    });
    input.addEventListener('keydown', function (e) { // Enter sends, Shift+Enter adds a line
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    root.querySelector('[data-ai-clear]').addEventListener('click', reset);
    reset();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
