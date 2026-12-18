/**
 * Data-agnostic demo runtime.
 *
 * Knows nothing about Faker, Nunjucks or the build step — it only reads
 * window.ThemeData. Swap that object and reload to change every chart.
 */
(function () {
  'use strict';

  var data = window.ThemeData || {};
  var instances = [];

  function byId(id) {
    return document.getElementById(id);
  }

  function isDark() {
    return document.documentElement.classList.contains('dark');
  }

  // Colours come from the theme tokens in src/css/config.ktui.css,
  // so charts follow the palette and switch with dark mode.
  function token(name, fallback) {
    var value = window.getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
    return value || fallback;
  }

  function baseChart(type, height) {
    return {
      chart: {
        type: type,
        height: height,
        fontFamily: 'inherit',
        background: 'transparent',
        foreColor: token('muted-foreground', '#6D6777'),
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: false },
        parentHeightOffset: 0,
      },
      dataLabels: { enabled: false },
      legend: { show: false },
      grid: { show: false, padding: { top: -10, left: 0, right: 0, bottom: -10 } },
      xaxis: { labels: { show: false }, axisBorder: { show: false }, axisTicks: { show: false } },
      yaxis: { show: false },
      tooltip: { theme: isDark() ? 'dark' : 'light' },
    };
  }

  function render(id, options, cfg) {
    var target = byId(id);
    if (!target || !cfg || !window.ApexCharts) return null;
    options.series = cfg.series;
    options.xaxis.categories = cfg.categories || [];
    var chart = new window.ApexCharts(target, options);
    chart.render();
    return chart;
  }

  // Columns in a muted tone with the latest one highlighted in primary.
  function weeklyChart(cfg) {
    var options = baseChart('bar', 200);
    var data = (cfg && cfg.series[0].data) || [];
    options.colors = data.map(function (_, i) {
      return i === data.length - 3 ? token('primary', '#8C57FF') : token('muted', '#F1F0F2');
    });
    options.plotOptions = { bar: { distributed: true, columnWidth: '40%', borderRadius: 7, borderRadiusApplication: 'end' } };
    options.grid = { borderColor: token('border', '#E6E5E8'), strokeDashArray: 6, padding: { top: -10, left: 0, right: 0 } };
    options.xaxis.labels = { show: true, style: { fontSize: '13px' } };
    options.yaxis = { show: true, tickAmount: 4, labels: { formatter: function (v) { return Math.round(v) + 'k'; } } };
    options.states = { hover: { filter: { type: 'none' } } };
    return render('chart-weekly', options, cfg);
  }

  var alphaPx = null;
  function colorAlpha(color, alpha) {
    try {
      if (!alphaPx) alphaPx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      alphaPx.clearRect(0, 0, 1, 1);
      alphaPx.fillStyle = color;
      alphaPx.fillRect(0, 0, 1, 1);
      var px = alphaPx.getImageData(0, 0, 1, 1).data;
      return 'rgba(' + px[0] + ',' + px[1] + ',' + px[2] + ',' + alpha + ')';
    } catch (e) {
      return color;
    }
  }

  function profitChart(cfg) {
    var target = byId('chart-profit');
    if (!target || !cfg || !window.Chart) return null;
    var series = (cfg.series && cfg.series[0]) || {};
    var values = series.data || [];
    var labels = cfg.categories || values.map(function (_, i) { return String(i + 1); });
    var primary = token('primary', '#8C57FF');
    var card = token('card', isDark() ? '#18181B' : '#FFFFFF');
    var heading = token('heading', isDark() ? '#F3F4F6' : '#18181B');
    var border = token('border', isDark() ? '#2E2E34' : '#E6E5E8');
    var minVal = values.length ? Math.min.apply(null, values) : 0;
    var lastIdx = values.length - 1;

    return new window.Chart(target, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: series.name || 'Order Velocity',
          data: values,
          borderColor: primary,
          borderWidth: 2.5,
          tension: 0.42,
          fill: 'start',
          backgroundColor: function (ctx) {
            var area = ctx.chart.chartArea;
            if (!area) return colorAlpha(primary, 0.16);
            var g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
            g.addColorStop(0, colorAlpha(primary, 0.28));
            g.addColorStop(1, colorAlpha(primary, 0));
            return g;
          },
          pointRadius: values.map(function (_, i) { return i === lastIdx ? 4.5 : 0; }),
          pointHoverRadius: 5,
          pointBackgroundColor: card,
          pointBorderColor: primary,
          pointBorderWidth: 2.5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 6, right: 6, bottom: 2, left: 2 } },
        scales: {
          x: { display: false },
          y: { display: false, min: Math.floor(minVal * 0.65), grace: '10%' },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: card,
            titleColor: heading,
            bodyColor: heading,
            borderColor: border,
            borderWidth: 1,
            displayColors: false,
            padding: 8,
          },
        },
      },
    });
  }

  function sessionsChart(cfg) {
    var options = baseChart('bar', 90);
    options.colors = [token('success', '#56CA00')];
    options.plotOptions = { bar: { columnWidth: '35%', borderRadius: 4 } };
    return render('chart-sessions', options, cfg);
  }

  // Shared Chart.js look: theme font, card-coloured tooltip.
  function chartJsReady() {
    if (!window.Chart) return false;
    window.Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
    return true;
  }

  function chartTooltip(extra) {
    var heading = token('heading', '#2E263D');
    return Object.assign({
      backgroundColor: token('card', '#FFFFFF'),
      titleColor: heading,
      bodyColor: heading,
      borderColor: token('border', '#E6E5E8'),
      borderWidth: 1,
      padding: 8,
    }, extra || {});
  }

  // Smooth area line with hollow markers on a light square grid (analytics page).
  function categoryChart(cfg) {
    var target = byId('chart-category');
    if (!target || !cfg || !chartJsReady()) return null;
    var primary = token('primary', '#8C57FF');
    var card = token('card', '#FFFFFF');
    var border = token('border', '#E6E5E8');
    var muted = token('muted-foreground', '#6D6777');
    var values = cfg.series[0].data;
    var dense = values.length > 16; // weekly/daily: no point markers, fewer x labels
    var compact = function (v) { return v >= 1000 ? Math.round(v / 1000) + 'K' : Math.round(v); };
    return new window.Chart(target, {
      type: 'line',
      data: {
        labels: cfg.categories || [],
        datasets: [{
          label: cfg.series[0].name,
          data: values,
          borderColor: primary,
          borderWidth: dense ? 2 : 3,
          tension: 0.4,
          fill: 'start',
          backgroundColor: function (ctx) {
            var area = ctx.chart.chartArea;
            if (!area) return colorAlpha(primary, 0.12);
            var g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
            g.addColorStop(0, colorAlpha(primary, 0.22));
            g.addColorStop(0.95, colorAlpha(primary, 0));
            return g;
          },
          // Hollow markers on every other inner point, as before.
          pointRadius: values.map(function (_, i) { return !dense && i % 2 === 1 && i < values.length - 1 ? 5 : 0; }),
          pointHoverRadius: 6,
          pointBackgroundColor: card,
          pointBorderColor: primary,
          pointBorderWidth: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { left: 0, right: 8 } },
        scales: {
          x: {
            grid: { color: border },
            border: { display: false },
            ticks: { color: muted, font: { size: 12 }, maxRotation: 0, autoSkip: true, maxTicksLimit: dense ? 8 : 12 },
          },
          y: {
            grid: { color: border },
            border: { display: false },
            ticks: { color: muted, font: { size: 12 }, maxTicksLimit: 6, callback: compact },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: chartTooltip({
            callbacks: { label: function (c) { return ' ' + c.dataset.label + ': $' + Number(c.parsed.y).toLocaleString('en-US'); } },
          }),
        },
      },
    });
  }

  // Segmented buttons ([data-segmented] > [data-segment]): one active at a time. Demo only, data stays.
  document.addEventListener('click', function (event) {
    var seg = event.target.closest('[data-segment]');
    if (!seg) return;
    var group = seg.closest('[data-segmented]');
    Array.prototype.forEach.call(group.querySelectorAll('[data-segment]'), function (b) {
      var on = b === seg;
      b.classList.toggle('kt-btn-primary', on);
      b.classList.toggle('kt-btn-outline', !on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });

  // Analytics line: analytics.js computes it from the period, group-by and category filters.
  function analyticsChart() {
    return data.analytics && data.analytics.currentChart;
  }

  // Blend a hex colour toward black (amount < 0) or white (amount > 0) for monochrome shades.
  function shadeHex(hex, amount) {
    var clean = String(hex || '#8C57FF').replace('#', '').trim();
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#8C57FF';
    var num = parseInt(clean, 16);
    var mix = function (ch) {
      var target = amount >= 0 ? 255 : 0;
      return Math.round(ch + (target - ch) * Math.abs(amount));
    };
    var r = mix((num >> 16) & 255);
    var g = mix((num >> 8) & 255);
    var b = mix(num & 255);
    return '#' + [r, g, b].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  // Hexagon radar chart (pages/analytics.njk): borderless layered polygons with bottom legend
  function performanceRadarChart(cfg) {
    var target = byId('chart-performance-radar');
    if (!target || !cfg || !chartJsReady()) return null;
    var primary = token('primary', '#8C57FF');
    var colors = [primary, shadeHex(primary, 0.45)];
    var opacity = [0.95, 0.72];
    var border = token('border', '#E6E5E8');
    var muted = token('muted-foreground', '#6D6777');
    return new window.Chart(target, {
      type: 'radar',
      data: {
        labels: cfg.categories,
        datasets: cfg.series.map(function (s, i) {
          return {
            label: s.name,
            data: s.data,
            backgroundColor: colorAlpha(colors[i % 2], opacity[i % 2]),
            borderWidth: 0,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointBackgroundColor: colors[i % 2],
          };
        }),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { display: false, stepSize: 25 },
            grid: { color: border },
            angleLines: { color: border },
            pointLabels: { color: muted, font: { size: 13, weight: 500 } },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: muted, font: { size: 13, weight: 500 }, usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 18 },
          },
          tooltip: chartTooltip(),
        },
      },
    });
  }

  // Sales performance donut ring (pages/analytics.njk): monochrome shades of --primary.
  // The centre total is HTML in the page (data-bind="salesDonut.value").
  function salesDonutChart(cfg) {
    var target = byId('chart-sales-donut');
    if (!target || !cfg || !chartJsReady()) return null;
    var primary = token('primary', '#8C57FF');
    return new window.Chart(target, {
      type: 'doughnut',
      data: {
        labels: cfg.labels,
        datasets: [{
          data: cfg.series,
          backgroundColor: [shadeHex(primary, -0.26), primary, shadeHex(primary, 0.32), shadeHex(primary, 0.62)],
          borderColor: token('card', '#FFFFFF'),
          borderWidth: 3,
          hoverOffset: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        cutout: '72%',
        layout: { padding: 6 },
        plugins: {
          legend: { display: false },
          tooltip: chartTooltip({ callbacks: { label: function (c) { return ' ' + c.label + ': ' + c.parsed + '% share'; } } }),
        },
      },
    });
  }

  // Target completion semi-circle gauge (pages/analytics.njk). Value + label are HTML in the page.
  function targetGaugeChart(cfg) {
    var target = byId('chart-target-gauge');
    if (!target || !cfg || !chartJsReady()) return null;
    var primary = token('primary', '#8C57FF');
    var pct = Math.max(0, Math.min(100, cfg.percent));
    var track = token('muted', '#F1F0F2');
    return new window.Chart(target, {
      type: 'doughnut',
      data: {
        labels: ['Goal Achieved', 'Remaining'],
        datasets: [{
          data: [pct, 100 - pct],
          backgroundColor: function (ctx) {
            if (ctx.dataIndex === 1) return track;
            var area = ctx.chart.chartArea;
            if (!area) return primary;
            var g = ctx.chart.ctx.createLinearGradient(area.left, 0, area.right, 0);
            g.addColorStop(0, primary);
            g.addColorStop(1, shadeHex(primary, 0.35));
            return g;
          },
          borderWidth: 0,
          borderRadius: 20,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        rotation: -100,
        circumference: 200,
        cutout: '78%',
        events: [],
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
      },
    });
  }

  // Dashboard primary combo chart: Revenue ($k) smooth area + Orders column bars.
  function dashRevenueChart(cfg) {
    var target = byId('chart-dash-revenue');
    if (!target || !cfg || !window.ApexCharts) return null;
    var primary = token('primary', '#8C57FF');
    var info = token('info', '#0077B6');
    var border = token('border', '#E6E5E8');
    var muted = token('muted-foreground', '#6D6777');
    var chart = new window.ApexCharts(target, {
      chart: {
        type: 'line',
        height: 280,
        fontFamily: 'inherit',
        background: 'transparent',
        foreColor: muted,
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: false },
      },
      series: cfg.series,
      colors: [primary, shadeHex(info, isDark() ? 0.15 : 0.35)],
      stroke: { width: [3, 0], curve: 'smooth' },
      plotOptions: { bar: { columnWidth: '38%', borderRadius: 5, borderRadiusApplication: 'end' } },
      fill: {
        type: ['gradient', 'solid'],
        opacity: [1, 0.28],
        gradient: { shadeIntensity: 0, opacityFrom: 0.24, opacityTo: 0.02, stops: [0, 95] },
      },
      dataLabels: { enabled: false },
      legend: { show: false },
      grid: { borderColor: border, strokeDashArray: 4, padding: { top: 4, left: 6, right: 6, bottom: 0 } },
      xaxis: {
        categories: cfg.categories || [],
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: { style: { fontSize: '12px' } },
      },
      yaxis: [
        {
          tickAmount: 4,
          labels: { formatter: function (v) { return '$' + Math.round(v) + 'k'; }, style: { fontSize: '11px' } },
        },
        {
          opposite: true,
          tickAmount: 4,
          labels: { formatter: function (v) { return Math.round(v); }, style: { fontSize: '11px' } },
        },
      ],
      tooltip: { theme: isDark() ? 'dark' : 'light', shared: true, intersect: false },
    });
    chart.render();
    return chart;
  }

  // Dashboard channel mix donut chart: monochrome shades of --primary.
  function dashChannelsChart(cfg) {
    var target = byId('chart-dash-channels');
    if (!target || !cfg || !window.ApexCharts) return null;
    var primary = token('primary', '#8C57FF');
    var shades = [
      primary,
      shadeHex(primary, 0.28),
      shadeHex(primary, 0.52),
      shadeHex(primary, -0.24),
    ];
    var chart = new window.ApexCharts(target, {
      chart: {
        type: 'donut',
        height: 205,
        fontFamily: 'inherit',
        background: 'transparent',
        animations: { enabled: false },
      },
      series: cfg.series,
      labels: cfg.labels,
      colors: shades,
      stroke: { width: 3, colors: [token('card', '#FFFFFF')] },
      dataLabels: { enabled: false },
      legend: { show: false },
      plotOptions: {
        pie: {
          donut: {
            size: '74%',
            labels: {
              show: true,
              name: { show: true, fontSize: '11px', color: token('muted-foreground', '#6D6777') },
              value: {
                show: true,
                fontSize: '18px',
                fontWeight: 700,
                color: token('heading', '#2E263D'),
                formatter: function (v) { return v + '%'; },
              },
              total: {
                show: true,
                label: 'Annual Mix',
                fontSize: '11px',
                color: token('muted-foreground', '#6D6777'),
                formatter: function () { return cfg.total; },
              },
            },
          },
        },
      },
      tooltip: {
        theme: isDark() ? 'dark' : 'light',
        y: { formatter: function (v) { return v + '% of revenue'; } },
      },
    });
    chart.render();
    return chart;
  }

  function renderAll() {
    instances.forEach(function (chart) {
      if (chart && chart.destroy) chart.destroy();
    });
    var charts = data.charts || {};
    var dash = data.dashboard || {};
    var an = data.analytics || {};
    instances = [
      dashRevenueChart(dash.revenueChart),
      dashChannelsChart(dash.channels),
      weeklyChart(charts.weekly),
      profitChart(charts.profit),
      sessionsChart(charts.sessions),
      categoryChart(analyticsChart()),
      performanceRadarChart(an.currentPerformance),
      salesDonutChart(an.currentSalesDonut),
      targetGaugeChart(an.currentTargetGauge),
    ];
  }

  // Public seam: buyers can call ThemeRender.all() after swapping data.
  window.ThemeRender = { all: renderAll, toRows: toRows, csvCell: csvCell };

  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-theme-toggle]');
    if (!button) return;

    var next = isDark() ? 'light' : 'dark';
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(next);
    if (window.ThemeStorage) {
      window.ThemeStorage.set('theme-mode', next);
    } else {
      try { localStorage.setItem('theme-mode', next); } catch (error) {}
    }
    if (window.ThemeRender && window.ThemeRender.all) window.ThemeRender.all();
    else renderAll();
  });

  // Read-only demo: forms never submit, actions just say so.
  function demoToast() {
    if (window.KTToast) {
      window.KTToast.show({ message: 'Demo mode, nothing was saved.', variant: 'primary', position: 'top-end' });
    }
  }

  document.addEventListener('submit', function (event) {
    if (!event.target.matches('[data-demo-form]')) return;
    event.preventDefault();
    demoToast();
  });

  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-demo-action]')) demoToast();

    var toggle = event.target.closest('[data-password-toggle]');
    if (!toggle) return;
    var field = document.querySelector(toggle.getAttribute('data-password-toggle'));
    if (!field) return;
    var show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    var icon = toggle.querySelector('i');
    if (icon) icon.className = 'ti ' + (show ? 'ti-eye-off' : 'ti-eye');
  });

  // Card ⋮ menu actions (cardMenu macro in theme/views/macros/ui.njk).
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, key) { return o == null ? o : o[key]; }, obj);
  }

  // Rows from an array of objects (primitive fields only) or an ApexCharts { categories, series }.
  function toRows(value) {
    if (value && value.categories && value.series) {
      var header = ['label'].concat(value.series.map(function (s) { return s.name; }));
      return [header].concat(value.categories.map(function (label, i) {
        return [label].concat(value.series.map(function (s) { return s.data[i]; }));
      }));
    }
    if (!Array.isArray(value) || !value.length) return [];
    var UI_ONLY = ['icon', 'tone']; // styling fields, meaningless in a spreadsheet
    var keys = Object.keys(value[0]).filter(function (k) {
      return UI_ONLY.indexOf(k) === -1 && ['string', 'number', 'boolean'].indexOf(typeof value[0][k]) !== -1;
    });
    return [keys].concat(value.map(function (row) { return keys.map(function (k) { return row[k]; }); }));
  }

  function csvCell(v) {
    var text = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text; // stop spreadsheets running it as a formula
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function downloadCsv(name, rows) {
    var csv = rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = (name || 'export') + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function toast(message, variant, icon, appearance) {
    if (!window.KTToast) return;
    var opts = { message: message, variant: variant || 'primary', position: 'top-end' };
    if (icon) opts.icon = '<i class="ti ti-' + icon + ' text-lg"></i>';
    if (appearance) opts.appearance = appearance;
    window.KTToast.show(opts);
  }

  document.addEventListener('click', function (event) {
    var action = event.target.closest('[data-card-action]');
    if (!action) return;
    var kind = action.getAttribute('data-card-action');

    if (kind === 'refresh') {
      var card = action.closest('.kt-card');
      if (card) {
        card.classList.add('animate-pulse');
        setTimeout(function () {
          card.classList.remove('animate-pulse');
          renderAll();
          replayCardAnimations(card);
          toast('Up to date.', 'success');
        }, 700);
      }
    }

    if (kind === 'csv') {
      var rows = toRows(getPath(window.ThemeData || {}, action.getAttribute('data-csv')));
      if (rows.length) downloadCsv(action.getAttribute('data-csv-name'), rows);
      else toast('Nothing to export.', 'warning');
    }
  });

  // Live character counter: <textarea data-char-count id="x"> + <span data-char-count-for="x">
  document.addEventListener('input', function (event) {
    if (!event.target.matches('[data-char-count]')) return;
    var counter = document.querySelector('[data-char-count-for="' + event.target.id + '"]');
    if (counter) counter.textContent = event.target.value.length;
  });

  // Auto-size textarea + characters-left ring (ported from ~/Sites/store limitedTextarea, no Alpine):
  // <textarea id="x" class="kt-textarea auto-size" data-autosize maxlength="300"> grows with its text;
  // <span class="char-ring" data-char-ring-for="x"> fills up, then turns red and shows what is left (last 50).
  var RING_C = 50.27; // 2πr, r = 8
  function syncTextarea(ta) {
    if (ta.hasAttribute('data-autosize')) {
      ta.style.height = 'auto';
      ta.style.height = (ta.scrollHeight + 2) + 'px';
    }
    var ring = ta.id && document.querySelector('[data-char-ring-for="' + ta.id + '"]');
    var max = Number(ta.getAttribute('maxlength')) || 0;
    if (!ring || !max) return;
    var left = max - ta.value.length;
    var near = left <= Math.min(50, Math.round(max * 0.2));
    ring.classList.toggle('is-near', near);
    ring.title = left + ' characters left';
    var bar = ring.querySelector('[data-char-ring-bar]');
    if (bar) bar.setAttribute('stroke-dasharray', (Math.min(ta.value.length / max, 1) * RING_C).toFixed(2) + ' ' + RING_C);
    var text = ring.querySelector('[data-char-ring-left]');
    if (text) text.textContent = near ? left : '';
  }
  function syncAllTextareas() {
    document.querySelectorAll('textarea[data-autosize], textarea[id]').forEach(function (ta) {
      if (ta.hasAttribute('data-autosize') || document.querySelector('[data-char-ring-for="' + ta.id + '"]')) syncTextarea(ta);
    });
  }
  document.addEventListener('input', function (event) {
    if (event.target.matches && event.target.matches('textarea')) syncTextarea(event.target);
  });
  // form.reset() doesn't fire input: measure again once the values are back.
  document.addEventListener('reset', function () { setTimeout(syncAllTextareas, 0); });
  var resizeFrame;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(syncAllTextareas); // narrower box = more lines
  });
  syncAllTextareas();

  // Docs code example toggle + copy button (pages/typography.njk).
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    ta.remove();
    return Promise.resolve();
  }

  function getCodeDrawer() {
    var drawer = document.getElementById('kz_code_drawer');
    if (drawer) return drawer;
    drawer = document.createElement('div');
    drawer.id = 'kz_code_drawer';
    drawer.className = 'hidden kt-drawer kt-drawer-end top-5 bottom-5 end-5 w-[560px] max-w-[calc(100vw-2rem)] rounded-[15px] bg-card shadow-2xl z-50 flex flex-col overflow-hidden';
    drawer.setAttribute('data-kt-drawer', 'true');
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Code snippet');
    drawer.innerHTML =
      '<div class="flex items-center justify-between gap-3 border-b border-border px-5 py-4 shrink-0">' +
        '<div class="flex items-center gap-2.5 min-w-0">' +
          '<span class="icon-box-primary size-9 shrink-0"><i class="ti ti-code text-lg"></i></span>' +
          '<div class="min-w-0">' +
            '<div class="truncate text-sm font-semibold text-heading" data-cd-title>Code Snippet</div>' +
            '<div class="flex items-center gap-1.5 text-xs text-muted-foreground">' +
              '<span class="font-mono" data-cd-file></span>' +
              '<span class="badge-neutral text-[10px] py-0" data-cd-lang></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-heading transition-colors hover:bg-primary hover:text-primary-foreground cursor-pointer" data-kt-drawer-dismiss="true" aria-label="Close">' +
          '<i class="ti ti-x text-sm"></i>' +
        '</button>' +
      '</div>' +
      '<div class="grow overflow-y-auto kt-scrollable p-5" data-kt-scrollable="true">' +
        '<div class="code-block" data-cd-block></div>' +
      '</div>';
    document.body.appendChild(drawer);
    return drawer;
  }

  document.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-code-toggle]');
    if (toggle) {
      var panel = document.querySelector(toggle.getAttribute('data-code-toggle'));
      if (!panel) return;
      var srcBlock = panel.querySelector('.code-block');
      if (srcBlock && window.KTDrawer) {
        var drawer = getCodeDrawer();
        var card = toggle.closest('.kt-card');
        var cardTitle = card && card.querySelector('.kt-card-title');
        var fileName = srcBlock.querySelector('.code-block-name');
        var langBadge = srcBlock.querySelector('.code-block-lang');
        drawer.querySelector('[data-cd-title]').textContent = (cardTitle && cardTitle.textContent.trim()) || 'Code Snippet';
        drawer.querySelector('[data-cd-file]').textContent = (fileName && fileName.textContent.trim()) || '';
        drawer.querySelector('[data-cd-lang]').textContent = (langBadge && langBadge.textContent.trim()) || 'HTML';
        drawer.querySelector('[data-cd-block]').innerHTML = srcBlock.innerHTML;
        var inst = window.KTDrawer.getInstance(drawer) || new window.KTDrawer(drawer);
        if (inst && typeof inst.show === 'function') inst.show();
        return;
      }
      var open = panel.classList.toggle('hidden') === false;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.classList.toggle('text-primary', open);
      return;
    }

    var copyBtn = event.target.closest('[data-code-copy]');
    if (!copyBtn) return;
    var block = copyBtn.closest('.code-block');
    var codeEl = block && block.querySelector('pre code');
    if (!codeEl) return;
    copyText(codeEl.textContent).then(function () {
      var label = copyBtn.querySelector('span');
      var icon = copyBtn.querySelector('i');
      copyBtn.classList.add('is-copied');
      if (label) label.textContent = 'Copied';
      if (icon) icon.className = 'ti ti-check text-xs';
      toast('Code copied to clipboard.', 'success');
      setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
        if (icon) icon.className = 'ti ti-copy text-xs';
      }, 1600);
    });
  });

  // UI Elements page: live KTToast demo triggers & dismissible alerts.
  document.addEventListener('click', function (event) {
    var toastBtn = event.target.closest('[data-toast-demo]');
    if (toastBtn) {
      toast(
        toastBtn.getAttribute('data-toast-message') || 'Notification triggered.',
        toastBtn.getAttribute('data-toast-variant') || 'primary',
        toastBtn.getAttribute('data-toast-icon') || '',
        toastBtn.getAttribute('data-toast-appearance') || ''
      );
      return;
    }

    var dismissBtn = event.target.closest('[data-dismiss-alert]');
    if (dismissBtn) {
      var alertEl = dismissBtn.closest('[data-alert-item]');
      if (alertEl) alertEl.classList.add('hidden');
      var resetBtn = document.querySelector('[data-reset-alerts]');
      if (resetBtn) resetBtn.classList.remove('hidden');
      return;
    }

    var reset = event.target.closest('[data-reset-alerts]');
    if (reset) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-alert-item]'), function (el) {
        el.classList.remove('hidden');
      });
      reset.classList.add('hidden');
      return;
    }

    // Containers page: live width switcher for #content and [data-header]
    var modeBtn = event.target.closest('[data-container-mode]');
    if (modeBtn) {
      var mode = modeBtn.getAttribute('data-container-mode');
      var widths = {
        fixed: '1440px',
        compact: '1140px',
        narrow: '960px',
        fluid: '100%',
      };
      var maxW = widths[mode] || '1440px';
      var targets = [document.getElementById('content'), document.querySelector('[data-header]')];
      targets.forEach(function (el) {
        if (el) el.style.maxWidth = maxW;
      });
      var label = document.querySelector('[data-container-current]');
      if (label) label.textContent = mode === 'fluid' ? '100% (Fluid)' : maxW;
      return;
    }

    // Cards page: toggle between skeleton placeholders and loaded cards
    var skelBtn = event.target.closest('[data-skeleton-toggle]');
    if (skelBtn) {
      var scope = document.querySelector(skelBtn.getAttribute('data-skeleton-toggle'));
      if (!scope) return;
      var showingLoaded = skelBtn.getAttribute('data-loaded') === 'true';
      var nextLoaded = !showingLoaded;
      skelBtn.setAttribute('data-loaded', nextLoaded ? 'true' : 'false');
      Array.prototype.forEach.call(scope.querySelectorAll('[data-skeleton-state="loading"]'), function (el) {
        el.classList.toggle('hidden', nextLoaded);
      });
      Array.prototype.forEach.call(scope.querySelectorAll('[data-skeleton-state="loaded"]'), function (el) {
        el.classList.toggle('hidden', !nextLoaded);
      });
      var text = skelBtn.querySelector('span');
      if (text) text.textContent = nextLoaded ? 'Show Skeletons' : 'Preview Loaded';
      return;
    }

    // Interactive click-to-load spinning button: <button data-btn-loading="Saving…">
    var loadBtn = event.target.closest('[data-btn-loading]');
    if (loadBtn && !loadBtn.disabled) {
      var origHtml = loadBtn.innerHTML;
      var msg = loadBtn.getAttribute('data-btn-loading') || 'Loading…';
      loadBtn.disabled = true;
      loadBtn.innerHTML = '<i class="ti ti-loader-2 text-base animate-spin"></i><span>' + msg + '</span>';
      setTimeout(function () {
        loadBtn.innerHTML = origHtml;
        loadBtn.disabled = false;
        toast('Saved successfully (demo).', 'success', 'circle-check');
      }, 1200);
      return;
    }

    // Clipboard copy input: <button data-copy-target="#input-id">
    var copyTargetBtn = event.target.closest('[data-copy-target]');
    if (copyTargetBtn) {
      var src = document.querySelector(copyTargetBtn.getAttribute('data-copy-target'));
      if (!src) return;
      copyText(src.value || src.textContent).then(function () {
        var label = copyTargetBtn.querySelector('span');
        var icon = copyTargetBtn.querySelector('i');
        if (label) label.textContent = 'Copied';
        if (icon) icon.className = 'ti ti-check text-base text-success';
        toast('Copied to clipboard.', 'success', 'check');
        setTimeout(function () {
          if (label) label.textContent = 'Copy';
          if (icon) icon.className = 'ti ti-copy text-base';
        }, 1500);
      });
      return;
    }

    // Interactive stepper demo: [data-stepper-demo]
    var stepNext = event.target.closest('[data-step-next]');
    var stepPrev = event.target.closest('[data-step-prev]');
    if (stepNext || stepPrev) {
      var root = (stepNext || stepPrev).closest('[data-stepper-demo]');
      if (!root) return;
      var cur = parseInt(root.getAttribute('data-stepper-demo'), 10) || 1;
      var next = Math.max(1, Math.min(4, cur + (stepNext ? 1 : -1)));
      root.setAttribute('data-stepper-demo', String(next));
      var numEl = root.querySelector('[data-step-num]');
      if (numEl) numEl.textContent = String(next);
      Array.prototype.forEach.call(root.querySelectorAll('[data-step-item]'), function (item) {
        var n = parseInt(item.getAttribute('data-step-item'), 10);
        var dot = item.querySelector('[data-step-dot]');
        if (!dot) return;
        if (n < next) {
          dot.className = 'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors bg-success text-white';
          dot.innerHTML = '<i class="ti ti-check text-sm"></i>';
        } else if (n === next) {
          dot.className = 'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors bg-primary text-white ring-4 ring-primary/20';
          dot.textContent = String(n);
        } else {
          dot.className = 'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors bg-muted text-muted-foreground';
          dot.textContent = String(n);
        }
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-step-pane]'), function (pane) {
        pane.classList.toggle('hidden', parseInt(pane.getAttribute('data-step-pane'), 10) !== next);
      });
    }
  });

  // --- Global Shell Extras: Workspace Switcher, Activity Log, Scroll-to-Top, BlockUI, KZDialog, Wizards ---
  document.addEventListener('click', function (event) {
    // 1. Workspace / Tenant Switcher
    var wsOpt = event.target.closest('[data-ws-option]');
    if (wsOpt) {
      var wrap = wsOpt.closest('[data-workspace-switcher]');
      if (wrap) {
        var name = wsOpt.getAttribute('data-ws-option');
        var letter = wsOpt.getAttribute('data-ws-opt-letter') || name.charAt(0);
        var plan = wsOpt.getAttribute('data-ws-opt-plan') || 'Pro';
        var elN = wrap.querySelector('[data-ws-name]');
        var elL = wrap.querySelector('[data-ws-letter]');
        var elP = wrap.querySelector('[data-ws-plan]');
        if (elN) elN.textContent = name;
        if (elL) elL.textContent = letter;
        if (elP) elP.textContent = plan;
        wrap.querySelectorAll('[data-ws-option]').forEach(function (btn) {
          var ck = btn.querySelector('[data-ws-check]');
          if (ck) ck.classList.toggle('hidden', btn !== wsOpt);
        });
        if (window.KTToast && window.KTToast.show) {
          window.KTToast.show({ message: 'Switched workspace to ' + name + '.', variant: 'primary', icon: '<i class="ti ti-building"></i>' });
        }
      }
      return;
    }

    // 2. Activity Log filter pills
    var actBtn = event.target.closest('[data-activity-cat]');
    if (actBtn) {
      var cat = actBtn.getAttribute('data-activity-cat');
      var drawer = actBtn.closest('#activity_drawer');
      if (drawer) {
        drawer.querySelectorAll('[data-activity-cat]').forEach(function (b) {
          var on = b === actBtn;
          b.classList.toggle('kt-btn-primary', on);
          b.classList.toggle('kt-btn-outline', !on);
        });
        drawer.querySelectorAll('[data-activity-item]').forEach(function (li) {
          li.classList.toggle('hidden', cat !== 'all' && li.getAttribute('data-activity-item') !== cat);
        });
      }
      return;
    }

    // 3. Scroll-to-top & reusable [data-scroll-to="#target"] (optional data-scroll-offset="80")
    if (event.target.closest('[data-scroll-top]')) {
      var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }

    var scrollTrigger = event.target.closest('[data-scroll-to]');
    if (scrollTrigger) {
      var sel = scrollTrigger.getAttribute('data-scroll-to');
      var targetEl = sel ? document.querySelector(sel) : null;
      if (targetEl) {
        event.preventDefault();
        var rawOffset = scrollTrigger.getAttribute('data-scroll-offset');
        var offset = rawOffset !== null ? Number(rawOffset) || 0 : 0;
        if (rawOffset === null) {
          var hdr = document.querySelector('header.sticky, header.fixed, header[data-header]');
          if (hdr) offset = Math.round(hdr.getBoundingClientRect().height) + 16;
        }
        var top = Math.max(0, window.scrollY + targetEl.getBoundingClientRect().top - offset);
        var noMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: top, behavior: noMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    // 4. Print page helper
    if (event.target.closest('[data-print-page]')) {
      window.print();
      return;
    }

    // 5. BlockUI container overlay
    var blockBtn = event.target.closest('[data-block-target]');
    if (blockBtn) {
      var host = document.querySelector(blockBtn.getAttribute('data-block-target'));
      if (host && !host.querySelector('.block-ui-overlay')) {
        host.classList.add('block-ui-host');
        var overlay = document.createElement('div');
        overlay.className = 'block-ui-overlay';
        overlay.innerHTML = '<span class="kz-spinner text-primary" style="width:1.75rem;height:1.75rem;border-width:3px"></span><span class="text-xs font-semibold text-heading">' + (blockBtn.getAttribute('data-block-message') || 'Loading data…') + '</span>';
        host.appendChild(overlay);
        setTimeout(function () {
          overlay.remove();
          if (window.KTToast && window.KTToast.show) {
            window.KTToast.show({ message: 'Container refreshed.', variant: 'success', icon: '<i class="ti ti-check"></i>' });
          }
        }, 1600);
      }
      return;
    }

    // 6. Button loading spinner
    var loadBtn = event.target.closest('[data-btn-loading]');
    if (loadBtn && !loadBtn.disabled) {
      var orig = loadBtn.innerHTML;
      var msg = loadBtn.getAttribute('data-btn-loading') || 'Working…';
      loadBtn.disabled = true;
      loadBtn.innerHTML = '<span class="kz-spinner"></span><span>' + msg + '</span>';
      setTimeout(function () {
        loadBtn.disabled = false;
        loadBtn.innerHTML = orig;
        if (window.KTToast && window.KTToast.show) {
          window.KTToast.show({ message: loadBtn.getAttribute('data-btn-done') || 'Action completed.', variant: 'success', icon: '<i class="ti ti-check"></i>' });
        }
      }, 1500);
      return;
    }

    // 7. Declarative Rich Confirm Dialog trigger
    var dlgBtn = event.target.closest('[data-kz-dialog]');
    if (dlgBtn && window.KZDialog) {
      window.KZDialog.fire({
        title: dlgBtn.getAttribute('data-dialog-title') || 'Confirm action',
        text: dlgBtn.getAttribute('data-dialog-text') || 'Are you sure you want to proceed?',
        tone: dlgBtn.getAttribute('data-dialog-tone') || 'primary',
        icon: dlgBtn.getAttribute('data-dialog-icon') || 'help',
        confirmText: dlgBtn.getAttribute('data-dialog-confirm') || 'Confirm',
        showCancel: dlgBtn.getAttribute('data-dialog-cancel') !== 'false',
        doneMessage: dlgBtn.getAttribute('data-dialog-done') || 'Action confirmed.',
      });
      return;
    }

    // 8. Multi-step Wizard modal navigation
    var wizBtn = event.target.closest('[data-wizard-next], [data-wizard-prev], [data-wizard-finish]');
    if (wizBtn) {
      var wiz = wizBtn.closest('[data-wizard]');
      if (!wiz) return;
      var panes = Array.prototype.slice.call(wiz.querySelectorAll('[data-wizard-pane]'));
      var total = panes.length;
      var cur = parseInt(wiz.getAttribute('data-wizard-step') || '1', 10);
      if (wizBtn.hasAttribute('data-wizard-finish')) {
        var modal = wiz.closest('.kt-modal');
        if (modal && window.KTModal) {
          var inst = window.KTModal.getInstance(modal);
          if (inst && inst.hide) inst.hide();
        }
        cur = 1;
        if (window.KTToast && window.KTToast.show) {
          window.KTToast.show({ message: 'Project created successfully (demo).', variant: 'success', icon: '<i class="ti ti-rocket"></i>' });
        }
      } else {
        cur = wizBtn.hasAttribute('data-wizard-next') ? Math.min(total, cur + 1) : Math.max(1, cur - 1);
      }
      wiz.setAttribute('data-wizard-step', String(cur));
      panes.forEach(function (p) { p.classList.toggle('hidden', parseInt(p.getAttribute('data-wizard-pane'), 10) !== cur); });
      wiz.querySelectorAll('[data-wizard-dot]').forEach(function (dot) {
        var n = parseInt(dot.getAttribute('data-wizard-dot'), 10);
        if (n < cur) {
          dot.className = 'size-7 rounded-full flex items-center justify-center text-xs font-semibold tone-success tone-solid';
          dot.innerHTML = '<i class="ti ti-check text-xs"></i>';
        } else if (n === cur) {
          dot.className = 'size-7 rounded-full flex items-center justify-center text-xs font-semibold bg-primary text-primary-foreground ring-4 ring-primary/20';
          dot.textContent = String(n);
        } else {
          dot.className = 'size-7 rounded-full flex items-center justify-center text-xs font-semibold bg-muted text-muted-foreground';
          dot.textContent = String(n);
        }
      });
      var prevB = wiz.querySelector('[data-wizard-prev]');
      var nextB = wiz.querySelector('[data-wizard-next]');
      var finB = wiz.querySelector('[data-wizard-finish]');
      if (prevB) prevB.classList.toggle('hidden', cur === 1);
      if (nextB) nextB.classList.toggle('hidden', cur === total);
      if (finB) finB.classList.toggle('hidden', cur !== total);
      return;
    }
  });

  // Users Picker modal live search
  document.addEventListener('input', function (event) {
    var upInput = event.target.closest('[data-users-picker-search]');
    if (!upInput) return;
    var modal = upInput.closest('[data-users-picker]');
    if (!modal) return;
    var q = upInput.value.trim().toLowerCase();
    modal.querySelectorAll('[data-picker-user]').forEach(function (row) {
      var hay = (row.getAttribute('data-picker-user') || '').toLowerCase();
      row.classList.toggle('hidden', !!q && hay.indexOf(q) === -1);
    });
  });

  // Scroll-to-top visibility listener
  window.addEventListener('scroll', function () {
    var btn = document.querySelector('[data-scroll-top]');
    if (btn) btn.classList.toggle('is-visible', window.scrollY > 260);
  }, { passive: true });

  // Global SweetAlert2-style Dialog API
  window.KZDialog = {
    fire: function (opts) {
      var modal = document.getElementById('kz_confirm_dialog');
      if (!modal) return;
      opts = opts || {};
      var tone = opts.tone || 'primary';
      var icon = opts.icon || 'help';
      var iconWrap = modal.querySelector('[data-kzd-icon]');
      var titleEl = modal.querySelector('[data-kzd-title]');
      var textEl = modal.querySelector('[data-kzd-text]');
      var cancelBtn = modal.querySelector('[data-kzd-cancel]');
      var confirmBtn = modal.querySelector('[data-kzd-confirm]');
      if (iconWrap) {
        iconWrap.className = 'mx-auto mb-4 size-14 rounded-full icon-box-' + tone + ' text-3xl flex items-center justify-center';
        iconWrap.innerHTML = '<i class="ti ti-' + icon + '"></i>';
      }
      if (titleEl) titleEl.textContent = opts.title || 'Are you sure?';
      if (textEl) textEl.textContent = opts.text || '';
      if (cancelBtn) {
        cancelBtn.textContent = opts.cancelText || 'Cancel';
        cancelBtn.classList.toggle('hidden', opts.showCancel === false);
      }
      if (confirmBtn) {
        confirmBtn.textContent = opts.confirmText || 'Confirm';
        confirmBtn.className = 'kt-btn ' + (tone === 'danger' ? 'kt-btn-destructive' : 'kt-btn-primary');
        confirmBtn.onclick = function () {
          if (window.KTModal) {
            var inst = window.KTModal.getInstance(modal);
            if (inst && inst.hide) inst.hide();
          }
          if (typeof opts.onConfirm === 'function') opts.onConfirm();
          else if (opts.doneMessage && window.KTToast && window.KTToast.show) {
            window.KTToast.show({ message: opts.doneMessage, variant: tone === 'danger' ? 'warning' : 'success', icon: '<i class="ti ti-check"></i>' });
          }
        };
      }
      if (window.KTModal) {
        var inst = window.KTModal.getInstance(modal) || (window.KTModal.getOrCreateInstance && window.KTModal.getOrCreateInstance(modal));
        if (inst && inst.show) inst.show();
      }
    },
  };

  /* Smooth sliding indicator for Solid Pills Tabs (.kz-tabs-pills) */
  function initSlidingPillTabs() {
    document.querySelectorAll('.kz-tabs-pills').forEach(function (bar) {
      if (bar.querySelector('.kz-pill-thumb')) return;
      var thumb = document.createElement('span');
      thumb.className = 'kz-pill-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      bar.insertBefore(thumb, bar.firstChild);
      bar.classList.add('is-sliding');

      function position(animatePanel) {
        var active = bar.querySelector('.kt-tab-toggle.active');
        if (!active) return;
        thumb.style.width = active.offsetWidth + 'px';
        thumb.style.height = active.offsetHeight + 'px';
        thumb.style.transform = 'translate3d(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px, 0)';
        if (animatePanel) {
          var sel = active.getAttribute('data-kt-tab-toggle');
          var panel = sel ? document.querySelector(sel) : null;
          if (panel) {
            panel.classList.remove('kz-tab-panel-anim');
            void panel.offsetWidth;
            panel.classList.add('kz-tab-panel-anim');
          }
        }
      }

      position(false);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          bar.classList.add('is-sliding-ready');
        });
      });

      if (typeof MutationObserver !== 'undefined') {
        var mo = new MutationObserver(function () {
          position(true);
        });
        bar.querySelectorAll('.kt-tab-toggle').forEach(function (btn) {
          mo.observe(btn, { attributes: true, attributeFilter: ['class'] });
        });
      } else {
        bar.addEventListener('click', function () {
          requestAnimationFrame(function () { position(true); });
        });
      }

      window.addEventListener('resize', function () { position(false); });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { position(false); });
      }
    });
  }

  function initScrollTopButton() {
    if (document.querySelector('.scroll-top-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scroll-top-btn';
    btn.setAttribute('data-scroll-top', '');
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<i class="ti ti-arrow-up text-lg" aria-hidden="true"></i>';
    document.body.appendChild(btn);

    var toggle = function () {
      btn.classList.toggle('is-visible', window.scrollY > 360);
    };
    toggle();
    window.addEventListener('scroll', toggle, { passive: true });
  }

  function initLazyImages() {
    var decodeThen = function (img, cb) {
      if (typeof img.decode === 'function') {
        img.decode().then(cb, cb);
      } else {
        cb();
      }
    };

    // 1. Explicit .img-lazy-wrap containers (skeleton pulse + shimmer overlay)
    document.querySelectorAll('.img-lazy-wrap').forEach(function (wrap) {
      var img = wrap.querySelector(':scope > img');
      if (!img) return;
      var done = function () { wrap.classList.add('is-loaded'); };
      var reveal = function () { decodeThen(img, done); };
      if (img.complete && img.naturalWidth > 0) {
        reveal();
      } else {
        img.addEventListener('load', reveal, { once: true });
        img.addEventListener('error', done, { once: true });
      }
    });

    // 2. All other raster <img> elements across the project: pulse skeleton until decoded
    document.querySelectorAll('img').forEach(function (img) {
      if (img.closest('.img-lazy-wrap') || img.hasAttribute('data-no-lazy')) return;
      // Skip SVGs, inline data URIs, tiny country flags, and storefront hover-swap 2nd images
      var src = img.getAttribute('src') || '';
      if (!src || /\.svg(\?|$)/i.test(src) || /^data:/i.test(src) || src.indexOf('/flag/') !== -1) return;
      if (img.matches('.store-tile-media > img:nth-child(2)')) return;

      if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async');

      // Already decoded & painted
      if (img.complete && img.naturalWidth > 0) return;

      img.classList.add('img-lazy-pending');
      var finish = function () {
        img.classList.remove('img-lazy-pending');
        img.classList.add('img-lazy-ready');
      };
      var reveal = function () { decodeThen(img, finish); };
      img.addEventListener('load', reveal, { once: true });
      img.addEventListener('error', finish, { once: true });
    });

    // Optional demo replay button so visitors can preview the skeleton pulse on cached photos
    document.querySelectorAll('[data-lazy-replay]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var list = document.querySelectorAll('.img-lazy-wrap');
        list.forEach(function (w) { w.classList.remove('is-loaded'); });
        window.setTimeout(function () {
          list.forEach(function (w) { w.classList.add('is-loaded'); });
        }, 900);
      });
    });
  }

  /* Running number count-up animation for dashboard widgets ([data-animate-number]).
     Parses prefixes/suffixes ($, +$, -$, %, k, ms, d, kW, kWh, min, etc.), preserves
     decimal places & thousands separators, respects prefers-reduced-motion, and yields
     immediately if another script updates the element's textContent. */
  function animateNumber(el, force) {
    if (!el || (!force && el.getAttribute('data-number-done') === '1')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.setAttribute('data-number-done', '1');
      return;
    }
    var raw = (el.getAttribute('data-number-target') || el.textContent || '').trim();
    var match = raw.match(/^([^0-9]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!match) {
      el.setAttribute('data-number-done', '1');
      return;
    }
    var prefix = match[1];
    var numStr = match[2];
    var suffix = match[3];
    var target = parseFloat(numStr.replace(/,/g, ''));
    if (!isFinite(target) || target === 0) {
      el.setAttribute('data-number-done', '1');
      return;
    }
    el.setAttribute('data-number-target', raw);
    el.setAttribute('data-number-done', '1');

    if (el._countRaf) cancelAnimationFrame(el._countRaf);

    var decIdx = numStr.indexOf('.');
    var decimals = decIdx !== -1 ? numStr.length - decIdx - 1 : 0;
    var hasCommas = numStr.indexOf(',') !== -1;
    var duration = Number(el.getAttribute('data-animate-duration')) || 950;
    var start = null;

    function formatVal(v) {
      var fixed = decimals > 0 ? v.toFixed(decimals) : String(Math.round(v));
      if (hasCommas) {
        var parts = fixed.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        fixed = parts.join('.');
      }
      return prefix + fixed + suffix;
    }

    var lastWritten = formatVal(0);
    el.textContent = lastWritten;

    function step(ts) {
      if (el.textContent !== lastWritten) {
        el._countRaf = null;
        return;
      }
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var next = p < 1 ? formatVal(target * eased) : raw;
      el.textContent = next;
      lastWritten = next;
      if (p < 1) {
        el._countRaf = requestAnimationFrame(step);
      } else {
        el._countRaf = null;
      }
    }

    el._countRaf = requestAnimationFrame(step);
  }

  function replayCardAnimations(root) {
    if (!root) return;
    root.querySelectorAll('[data-animate-number]').forEach(function (el) {
      el.removeAttribute('data-number-target');
      animateNumber(el, true);
    });
    root.querySelectorAll('.anim-progress-fill, .anim-bar-y, .anim-bar-x, .ring-elevated-arc, .ring-segmented').forEach(function (bar) {
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    });
  }

  function initNumberCounters() {
    var els = document.querySelectorAll('[data-animate-number]');
    // Rings start paused (theme.css [data-anim-view]) and play when scrolled into view, like the numbers.
    var rings = document.querySelectorAll('[data-anim-view]');
    function play(el) {
      if (el.hasAttribute('data-anim-view')) el.setAttribute('data-anim-view', 'run');
      else animateNumber(el, false);
    }
    if (!els.length && !rings.length) return;
    var all = Array.prototype.slice.call(els).concat(Array.prototype.slice.call(rings));
    if (!('IntersectionObserver' in window) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      rings.forEach(play);
      if (!('IntersectionObserver' in window)) els.forEach(play);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          play(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    all.forEach(function (el) { io.observe(el); });
  }

  /* Global accessibility enhancements:
     1. Roving ArrowLeft/ArrowRight/Home/End keyboard navigation on all [role="tablist"] groups
     2. Focus trapping (Tab/Shift+Tab) + focus restoration for open KTUI drawers & modals
     3. Keyboard open/focus for nested hover sub-dropdowns (.kt-menu-item[data-kt-dropdown-trigger="hover"]) */
  function initA11y() {
    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    var lastTrigger = null;

    function getVisibleFocusables(container) {
      return Array.prototype.slice.call(container.querySelectorAll(FOCUSABLE)).filter(function (el) {
        return el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden';
      });
    }

    function activeDialog() {
      var dialogs = Array.prototype.slice.call(document.querySelectorAll('.kt-drawer.open, .kt-modal.open'));
      return dialogs.length ? dialogs[dialogs.length - 1] : null;
    }

    // Track trigger element when opening drawers/modals
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest('[data-kt-drawer-toggle], [data-kt-modal-toggle]');
      if (trigger) {
        lastTrigger = trigger;
        return;
      }
      var dismiss = event.target.closest('[data-kt-drawer-dismiss], [data-kt-modal-dismiss]');
      if (dismiss && lastTrigger && document.contains(lastTrigger)) {
        var target = lastTrigger;
        setTimeout(function () {
          if (!activeDialog() && target.offsetParent !== null) target.focus();
        }, 60);
      }
    });

    document.addEventListener('keydown', function (event) {
      // 1. Roving keyboard navigation for ARIA tablists
      var tab = event.target && event.target.closest ? event.target.closest('[role="tab"]') : null;
      if (tab) {
        var tablist = tab.closest('[role="tablist"]');
        if (tablist) {
          var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]')).filter(function (t) {
            return !t.disabled && t.offsetParent !== null;
          });
          var idx = tabs.indexOf(tab);
          if (idx !== -1 && tabs.length > 1) {
            var rtl = document.documentElement.getAttribute('dir') === 'rtl';
            var nextIdx = -1;
            if (event.key === 'ArrowRight') nextIdx = (idx + (rtl ? -1 : 1) + tabs.length) % tabs.length;
            else if (event.key === 'ArrowLeft') nextIdx = (idx + (rtl ? 1 : -1) + tabs.length) % tabs.length;
            else if (event.key === 'Home') nextIdx = 0;
            else if (event.key === 'End') nextIdx = tabs.length - 1;
            if (nextIdx !== -1) {
              event.preventDefault();
              tabs[nextIdx].focus();
              tabs[nextIdx].click();
              return;
            }
          }
        }
      }

      // 2. Keyboard support for nested hover sub-dropdowns (e.g. My Account in header user menu)
      var subToggle = event.target && event.target.closest ? event.target.closest('.kt-menu-item[data-kt-dropdown-trigger="hover"] > [data-kt-dropdown-toggle]') : null;
      if (subToggle && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        var subItem = subToggle.closest('.kt-menu-item');
        if (subItem && window.KTDropdown && typeof window.KTDropdown.getInstance === 'function') {
          var dd = window.KTDropdown.getInstance(subItem);
          if (dd && typeof dd.show === 'function') {
            event.preventDefault();
            dd.show();
            var menu = subItem.querySelector('[data-kt-dropdown-menu]');
            if (menu) {
              var first = getVisibleFocusables(menu)[0];
              if (first) setTimeout(function () { first.focus(); }, 30);
            }
            return;
          }
        }
      }

      // 3. Focus trapping inside open KTUI drawers & modals
      if (event.key === 'Tab') {
        var dlg = activeDialog();
        if (!dlg) return;
        var items = getVisibleFocusables(dlg);
        if (!items.length) return;
        var firstEl = items[0];
        var lastEl = items[items.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === firstEl || !dlg.contains(document.activeElement)) {
            event.preventDefault();
            lastEl.focus();
          }
        } else if (document.activeElement === lastEl || !dlg.contains(document.activeElement)) {
          event.preventDefault();
          firstEl.focus();
        }
      }

      // Restore focus after Escape closes a dialog
      if (event.key === 'Escape' && lastTrigger && document.contains(lastTrigger)) {
        var restoreTo = lastTrigger;
        setTimeout(function () {
          if (!activeDialog() && restoreTo.offsetParent !== null) restoreTo.focus();
        }, 60);
      }
    });
  }

  function init() {
    if (!window.ThemeData) {
      console.warn('[theme] window.ThemeData is missing — did js/theme-data.js load?');
    }
    renderAll();
    initSlidingPillTabs();
    initScrollTopButton();
    initLazyImages();
    initNumberCounters();
    initA11y();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
