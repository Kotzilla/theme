/**
 * Analytics controls (pages/analytics.njk). All data is pre-built in window.ThemeData.analytics.
 *
 * State = period (buttons) × group (Group by select) × category × region (card selects).
 * Every change recomputes the view and swaps it in place:
 *   [data-bind="path"]   → textContent
 *   [data-delta="path"]  → ▲/▼ change pill
 *   [data-bars="path"]   → bars: hidden when filtered out, sized/tinted against the visible max
 *                          (same maths as columnBars / rowBars in theme/views/macros/ui.njk)
 * The Spend by Category line is ThemeData.analytics.currentChart, rendered by demo.js.
 */
(function () {
  'use strict';

  var analytics = (window.ThemeData || {}).analytics;
  if (!analytics) return;

  var defaults = analytics.defaults || {};
  var state = {
    period: analytics.default,
    group: defaults.group || 'Monthly',
    category: defaults.category,
    region: defaults.region,
  };

  function get(obj, path) {
    return path.split('.').reduce(function (o, key) { return o == null ? o : o[key]; }, obj);
  }

  function each(selector, fn) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  function parseMoney(text) {
    return Number(String(text).replace(/[^0-9.-]/g, ''));
  }

  function money(n) {
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Scale a money block ({ value, delta }) by a share, e.g. the Software slice of spend.
  function scaleBlock(block, share) {
    if (share === 1) return block;
    return {
      value: money(parseMoney(block.value) * share),
      delta: { up: block.delta.up, value: money(parseMoney(block.delta.value) * share) },
    };
  }

  function shareOf(list, key, value) {
    for (var i = 0; i < list.length; i += 1) if (list[i][key] === value) return list[i];
    return null;
  }

  // The current view: the period's data with the dropdown filters applied.
  function view() {
    var period = analytics.periods[state.period];
    var out = Object.assign({}, period);

    var category = shareOf(analytics.categories || [], 'label', state.category);
    out.category = scaleBlock(period.category, category ? category.share : 1);

    var allowed = (analytics.regions || {})[state.region];
    var bars = period.totalSpend.bars.map(function (b) {
      return { label: b.label, value: b.value, hidden: !!allowed && allowed.indexOf(b.label) === -1 };
    });
    var sum = function (list) { return list.reduce(function (t, b) { return t + (b.hidden ? 0 : b.value); }, 0); };
    var regionShare = sum(bars) / sum(period.totalSpend.bars);
    // Copy: scaleBlock returns the original object when share is 1, which must stay untouched.
    out.totalSpend = Object.assign({}, scaleBlock(period.totalSpend, regionShare), { bars: bars });
    return out;
  }

  // Last N points of the year at the chosen grouping, scaled to the chosen category.
  function chart() {
    var series = analytics.series[state.group];
    var n = analytics.periods[state.period].points[state.group];
    var category = shareOf(analytics.categories || [], 'label', state.category);
    var share = category ? category.share : 1;
    return {
      categories: series.labels.slice(-n),
      series: [{ name: state.category || 'Spend', data: series.data.slice(-n).map(function (v) { return Math.round(v * share); }) }],
    };
  }

  function setPill(el, d) {
    el.className = d.up ? 'delta-up' : 'delta-down';
    el.textContent = '';
    var arrow = document.createElement('span');
    arrow.className = 'text-[0.6rem]';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = d.up ? '▲' : '▼';
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = d.up ? ' increase' : ' decrease';
    el.append(arrow, d.value, sr);
  }

  function setBars(container, bars) {
    var visible = bars.filter(function (b) { return !b.hidden; });
    var max = Math.max.apply(null, visible.map(function (b) { return b.value; }));
    var min = Number(container.getAttribute('data-bars-min')) || 0;
    var prop = container.getAttribute('data-bars-axis') === 'x' ? 'width' : 'height';
    var items = container.querySelectorAll('[data-bar]');
    bars.forEach(function (b, i) {
      var item = items[i];
      if (!item) return;
      item.classList.toggle('hidden', !!b.hidden);
      if (b.hidden) return;
      var fill = item.querySelector('[data-bar-fill]');
      var label = item.querySelector('[data-bar-label]');
      var ratio = b.value / max;
      fill.style[prop] = Math.max(Math.round(ratio * 100), min) + '%';
      fill.style.background = 'color-mix(in oklab, var(--primary) ' + Math.round(8 + 24 * ratio) + '%, transparent)';
      fill.textContent = b.value + 'k';
      if (label) {
        label.textContent = b.label;
        label.title = b.label;
      }
    });
  }

  function apply(render) {
    var data = view();
    each('[data-bind]', function (el) {
      var value = get(data, el.getAttribute('data-bind'));
      if (value != null) el.textContent = value;
    });
    each('[data-delta]', function (el) {
      var d = get(data, el.getAttribute('data-delta'));
      if (d) setPill(el, d);
    });
    each('[data-bars]', function (el) {
      var bars = get(data, el.getAttribute('data-bars'));
      if (bars) setBars(el, bars);
    });
    analytics.current = state.period;
    analytics.currentChart = chart();
    analytics.currentPerformance = data.performance;
    analytics.currentSalesDonut = data.salesDonut;
    analytics.currentTargetGauge = data.targetGauge;
    if (render !== false && window.ThemeRender) window.ThemeRender.all();
  }

  // Period buttons (demo.js toggles which one looks active)
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-period-switch] [data-segment]');
    if (!button) return;
    state.period = button.getAttribute('data-segment');
    apply();
  });

  // Dropdowns: <select data-filter="group|category|region">
  document.addEventListener('change', function (event) {
    var key = event.target.getAttribute && event.target.getAttribute('data-filter');
    if (!key || !(key in state)) return;
    state[key] = event.target.value;
    apply();
  });

  // Initial charts. demo.js renders charts on DOMContentLoaded, after this runs.
  var initialPeriod = analytics.periods[state.period];
  analytics.currentChart = chart();
  analytics.currentPerformance = initialPeriod && initialPeriod.performance;
  analytics.currentSalesDonut = initialPeriod && initialPeriod.salesDonut;
  analytics.currentTargetGauge = initialPeriod && initialPeriod.targetGauge;

  window.ThemeAnalytics = { state: state, apply: apply, view: view, chart: chart };
})();
