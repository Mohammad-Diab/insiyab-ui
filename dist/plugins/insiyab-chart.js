/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* ==========================================================================
   Insiyab · Chart plugin
   ==========================================================================

   Small charts drawn in SVG, in the library's colours, from a table:

     <figure class="ins-chart" data-ins-chart="bar">
       <table>
         <thead><tr><th></th><th>الطلبات</th><th>المرتجع</th></tr></thead>
         <tbody>
           <tr><th>يناير</th><td>120</td><td>14</td></tr> …
         </tbody>
       </table>
       <figcaption>…</figcaption>
     </figure>

   The first column names the categories, the header row the series. The table
   stays in the page, out of sight, so a screen reader reads the numbers and a
   person who cannot see the picture loses nothing; the drawing itself is hidden
   from assistive technology. With no table, `data-ins-values="3,5,4"` (and
   `data-ins-labels="أ,ب,ج"`) is one series, and `Insiyab.chart(el, data)` draws
   from script: `{ type, labels: [...], series: [{ name, values: [...] }] }`.

   Types: `bar` (grouped; `data-ins-stack` stacks them), `hbar` (bars along the
   line, for long names), `histogram` (bars that touch, for a distribution; several
   series overlap), `line` (`area` fills under it), `donut`, and `spark`, a line
   with no axes small enough to sit in a stat tile, and `radar`, a spoke per category
   and a polygon per series (`data-ins-max="100"` fixes the outer ring), `scatter`,
   a point per row from the first column of figures along and the next ones up
   (`data-ins-ref="diagonal"` or a value draws a reference line), and `heatmap`, a
   cell per row and series as deep as its value. The
   categories run the way the page reads, first at the right on an Arabic page (a
   radar's spokes go round counter-clockwise there); `dir="ltr"` on the figure turns
   a chart the other way. Figures are in the page's language with Latin digits, as
   money with `data-ins-currency="USD"` (compact on an axis), or as a
   `format(value, where)` given to Insiyab.chart() writes them. Pointing at a bar, a
   point or a slice shows its value. It redraws as its box changes size, and
   `Insiyab.chart.release(el)` lets a figure go.
   ========================================================================== */

(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-chart] load insiyab.js before this plugin.');
    return;
  }

  var NS = 'http://www.w3.org/2000/svg';
  var PALETTE = 6;

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function html(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function lang(el) {
    var host = el.closest('[lang]') || document.documentElement;
    return host.getAttribute('lang') || 'en';
  }

  /* A figure in the page's language with Latin digits; as money when the figure says `data-ins-currency="USD"`, compact on an axis. */
  var formats = {};
  function fmt(el, compact) {
    var locale = lang(el), cur = (el.getAttribute('data-ins-currency') || '').trim().toUpperCase();
    var key = locale + (compact ? '|c' : '') + '|' + cur;
    if (!formats[key]) {
      var tag = locale.indexOf('-u-') === -1 ? locale + '-u-nu-latn' : locale;
      var opts = compact ? { notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 } : cur ? {} : { maximumFractionDigits: 2 };
      if (cur) { opts.style = 'currency'; opts.currency = cur; }
      try { formats[key] = new Intl.NumberFormat(tag, opts); }
      catch (e) {
        delete opts.style; delete opts.currency;
        try { formats[key] = new Intl.NumberFormat(tag, opts); } catch (e2) { formats[key] = new Intl.NumberFormat('en', opts); }
      }
    }
    return formats[key];
  }

  /* A value as the chart writes it, `where` saying for what: 'axis', 'tip', 'legend', 'total' (a donut's centre) or 'aria' (the words a screen reader gets). A `format(value, where)` handed to Insiyab.chart() decides first; whatever it gives back is written, and null or undefined leaves it to the built-in format. */
  function show(fig, v, where) {
    if (typeof fig.__insFormat === 'function') {
      var own = fig.__insFormat(v, where);
      if (own !== null && own !== undefined) return String(own);
    }
    if (isNaN(v)) return '';
    return fmt(fig, where === 'axis' || (where === 'total' && Math.abs(v) >= 10000)).format(v);
  }

  /* A figure in a cell, in either set of digits, with its separators and signs. */
  function num(text) {
    var t = String(text == null ? '' : text)
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); })
      .replace(/[\s,٬]/g, '').replace(/٫/g, '.').replace(/−/g, '-');
    var m = t.match(/-?\d*\.?\d+/);
    return m ? parseFloat(m[0]) : NaN;
  }

  /* ------------------------------------------------------------------ data */
  function fromTable(table) {
    var head = table.tHead && table.tHead.rows[0];
    var body = table.tBodies[0];
    if (!body) return null;
    var series = [];
    var width = head ? head.cells.length : (body.rows[0] ? body.rows[0].cells.length : 0);
    for (var c = 1; c < width; c++) series.push({ name: head ? head.cells[c].textContent.trim() : '', values: [] });
    var labels = [];
    for (var r = 0; r < body.rows.length; r++) {
      var row = body.rows[r];
      labels.push(row.cells[0] ? row.cells[0].textContent.trim() : '');
      for (var s = 0; s < series.length; s++) {
        var cell = row.cells[s + 1];
        series[s].values.push(cell ? num(cell.getAttribute('data-value') || cell.textContent) : NaN);
      }
    }
    return { labels: labels, series: series };
  }

  function fromAttributes(fig) {
    var values = fig.getAttribute('data-ins-values');
    if (!values) return null;
    var list = values.split(',').map(num);
    var labels = (fig.getAttribute('data-ins-labels') || '').split(',').map(function (s) { return s.trim(); });
    return { labels: list.map(function (v, i) { return labels[i] || ''; }), series: [{ name: fig.getAttribute('data-ins-name') || '', values: list }] };
  }

  function dataOf(fig) {
    if (fig.__insChart) return fig.__insChart;
    var table = fig.querySelector('table');
    return (table && fromTable(table)) || fromAttributes(fig) || { labels: [], series: [] };
  }

  /* ----------------------------------------------------------------- scale */
  /* Round steps for an axis: 1, 2 or 5 times a power of ten, about four of them. */
  function ticks(lo, hi, want) {
    if (lo === hi) { hi = lo + 1; }
    var raw = (hi - lo) / (want || 4);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var step = [1, 2, 5, 10].map(function (m) { return m * mag; }).filter(function (s) { return s >= raw; })[0];
    var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, out = [];
    for (var v = a; v <= b + step / 2; v += step) out.push(Math.round(v / step) * step);
    return { lo: a, hi: b, list: out };
  }

  function range(series, stacked) {
    var lo = 0, hi = 0;
    if (stacked) {
      for (var i = 0; i < series[0].values.length; i++) {
        var up = 0, down = 0;
        for (var s = 0; s < series.length; s++) { var v = series[s].values[i]; if (v > 0) up += v; else if (v < 0) down += v; }
        hi = Math.max(hi, up); lo = Math.min(lo, down);
      }
    } else {
      series.forEach(function (s) { s.values.forEach(function (v) { if (!isNaN(v)) { hi = Math.max(hi, v); lo = Math.min(lo, v); } }); });
    }
    return { lo: lo, hi: hi };
  }

  function tone(i) { return 'ins-chart-s' + (i % PALETTE + 1); }

  /* ---------------------------------------------------------------- charts */
  /* The frame every axis chart shares: the plot's box, a value-to-position scale
     and a category-to-position one, both turned round for a right-to-left page. */
  function frame(fig, box, data, opts) {
    var f = { format: function (v) { return show(fig, v, 'axis'); } };
    var r = range(data.series, opts.stacked);
    var t = ticks(r.lo, r.hi, box.h < 140 ? 3 : 4);
    var labelW = Math.max.apply(null, t.list.map(function (v) { return f.format(v).length; })) * 7 + 12;
    var pad = opts.horizontal
      ? { start: Math.min(box.w * .35, Math.max.apply(null, data.labels.map(function (l) { return l.length; }).concat([2])) * 7 + 14), end: 12, top: 6, bottom: 22 }
      : { start: labelW, end: 8, top: 10, bottom: 26 };
    var plot = { x0: pad.start, x1: box.w - pad.end, y0: pad.top, y1: box.h - pad.bottom };
    var rtl = box.rtl;
    /* Physical x for a logical offset from the start edge. */
    var X = function (along) { return rtl ? box.w - along : along; };
    return { f: f, t: t, plot: plot, X: X, rtl: rtl };
  }

  function grid(svg, fig, fr, horizontal) {
    var g = node('g', { 'class': 'ins-chart-grid' }, svg);
    var p = fr.plot, span = fr.t.hi - fr.t.lo;
    fr.t.list.forEach(function (v) {
      var at = (v - fr.t.lo) / span;
      if (horizontal) {
        var x = fr.X(p.x0 + at * (p.x1 - p.x0));
        node('line', { x1: x, x2: x, y1: p.y0, y2: p.y1, 'class': v === 0 ? 'is-zero' : '' }, g);
        var tx = node('text', { x: x, y: p.y1 + 16, 'text-anchor': 'middle' }, g);
        tx.textContent = fr.f.format(v);
      } else {
        var y = p.y1 - at * (p.y1 - p.y0);
        node('line', { x1: fr.X(p.x0), x2: fr.X(p.x1), y1: y, y2: y, 'class': v === 0 ? 'is-zero' : '' }, g);
        var ty = node('text', { x: fr.X(p.x0 - 8), y: y + 4, 'text-anchor': fr.rtl ? 'start' : 'end' }, g);
        ty.textContent = fr.f.format(v);
      }
    });
  }

  function mark(el, label, name, value) {
    el.setAttribute('data-label', label);
    el.setAttribute('data-name', name);
    el.setAttribute('data-value', value);
    return el;
  }

  function bars(svg, fig, box, data, type) {
    var horizontal = type === 'hbar', touching = type === 'histogram';
    var stacked = fig.hasAttribute('data-ins-stack');
    var fr = frame(fig, box, data, { horizontal: horizontal, stacked: stacked });
    grid(svg, fig, fr, horizontal);
    var p = fr.plot, n = data.labels.length, span = fr.t.hi - fr.t.lo;
    var along = horizontal ? p.y1 - p.y0 : p.x1 - p.x0;
    var slot = along / Math.max(n, 1);
    var sets = data.series.length;
    var overlap = touching && sets > 1;
    var groupW = touching ? slot - 1 : Math.min(slot * .72, sets * 34);
    var barW = stacked || overlap ? groupW : groupW / sets;
    var zero = (0 - fr.t.lo) / span;
    var g = node('g', { 'class': 'ins-chart-marks' }, svg);
    var labels = node('g', { 'class': 'ins-chart-labels' }, svg);
    data.labels.forEach(function (label, i) {
      var mid = slot * i + slot / 2;
      var up = 0, down = 0;
      data.series.forEach(function (s, k) {
        var v = s.values[i];
        if (isNaN(v)) return;
        var from = zero, to;
        if (stacked) {
          if (v >= 0) { from = (up - fr.t.lo) / span; up += v; to = (up - fr.t.lo) / span; }
          else { from = (down - fr.t.lo) / span; down += v; to = (down - fr.t.lo) / span; }
        } else {
          to = (v - fr.t.lo) / span;
        }
        var offset = stacked || overlap ? -groupW / 2 : -groupW / 2 + barW * k;
        var a = Math.min(from, to), b = Math.max(from, to), rect;
        if (horizontal) {
          var len = p.x1 - p.x0;
          var x0 = p.x0 + a * len, x1 = p.x0 + b * len;
          var y = p.y0 + mid + offset;
          rect = node('rect', { x: Math.min(fr.X(x0), fr.X(x1)), y: y, width: Math.max(1, x1 - x0), height: Math.max(1, barW - 2), rx: Math.min(4, barW / 3) }, g);
        } else {
          var h = p.y1 - p.y0;
          var top = p.y1 - b * h, bottom = p.y1 - a * h;
          var left = p.x0 + mid + offset + (touching ? 0 : 1);
          var w = Math.max(1, barW - (touching ? 1 : 2));
          rect = node('rect', { x: fr.rtl ? box.w - left - w : left, y: top, width: w, height: Math.max(1, bottom - top), rx: touching ? 1 : Math.min(4, w / 3) }, g);
        }
        rect.setAttribute('class', 'ins-chart-bar ' + tone(k) + (overlap ? ' is-overlap' : ''));
        rect.style.animationDelay = Math.min(i * 30, 300) + 'ms';
        mark(rect, label, s.name, v);
      });
      /* The category's name, under its bars, or at the start of its row. Thinned out
         when there are more names than room for them. */
      var every = Math.ceil(n / Math.max(1, Math.floor(along / (horizontal ? 18 : 44))));
      if (i % every) return;
      var text;
      if (horizontal) {
        text = node('text', { x: fr.X(p.x0 - 8), y: p.y0 + mid + 4, 'text-anchor': fr.rtl ? 'start' : 'end' }, labels);
      } else {
        text = node('text', { x: fr.X(p.x0 + mid), y: p.y1 + 17, 'text-anchor': 'middle' }, labels);
      }
      text.textContent = label;
    });
  }

  function lines(svg, fig, box, data, type, bare) {
    var fr = bare ? null : frame(fig, box, data, {});
    var p, span, lo, X;
    if (bare) {
      var r = range(data.series, false);
      lo = Math.min(r.lo, Math.min.apply(null, data.series[0].values.filter(function (v) { return !isNaN(v); })));
      var hi = r.hi;
      span = (hi - lo) || 1;
      p = { x0: 2, x1: box.w - 2, y0: 3, y1: box.h - 3 };
      X = function (a) { return box.rtl ? box.w - a : a; };
    } else {
      grid(svg, fig, fr, false);
      p = fr.plot; lo = fr.t.lo; span = fr.t.hi - fr.t.lo; X = fr.X;
    }
    var n = data.labels.length;
    var step = n > 1 ? (p.x1 - p.x0) / (n - 1) : 0;
    var g = node('g', { 'class': 'ins-chart-marks' }, svg);
    data.series.forEach(function (s, k) {
      var pts = [];
      s.values.forEach(function (v, i) {
        if (isNaN(v)) return;
        pts.push([X(p.x0 + step * i), p.y1 - (v - lo) / span * (p.y1 - p.y0), v, data.labels[i]]);
      });
      if (!pts.length) return;
      var d = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
      if (type === 'area' || bare) {
        /* Down to the zero line, or to the foot of a spark, which has none. */
        var base = bare ? p.y1 : p.y1 - (0 - lo) / span * (p.y1 - p.y0);
        node('path', { d: d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + base + ' L' + pts[0][0].toFixed(1) + ' ' + base + ' Z', 'class': 'ins-chart-area ' + tone(k) }, g);
      }
      node('path', { d: d, 'class': 'ins-chart-line ' + tone(k), pathLength: '1' }, g);
      if (bare) return;
      pts.forEach(function (q) {
        mark(node('circle', { cx: q[0], cy: q[1], r: 3.5, 'class': 'ins-chart-dot ' + tone(k) }, g), q[3], s.name, q[2]);
      });
    });
    if (bare) return;
    var labels = node('g', { 'class': 'ins-chart-labels' }, svg);
    var every = Math.ceil(n / Math.max(1, Math.floor((p.x1 - p.x0) / 48)));
    data.labels.forEach(function (label, i) {
      if (i % every) return;
      var t = node('text', { x: X(p.x0 + step * i), y: p.y1 + 17, 'text-anchor': 'middle' }, labels);
      t.textContent = label;
    });
  }

  function donut(svg, fig, box, data) {
    var values = data.series[0] ? data.series[0].values : [];
    var total = values.reduce(function (a, v) { return a + (isNaN(v) || v < 0 ? 0 : v); }, 0);
    var size = Math.min(box.w, box.h), r = size / 2 - 6, cx = box.w / 2, cy = box.h / 2;
    var width = Math.max(10, r * .32), ring = r - width / 2;
    var circ = 2 * Math.PI * ring, at = 0;
    var g = node('g', { 'class': 'ins-chart-marks', transform: 'rotate(-90 ' + cx + ' ' + cy + ')' }, svg);
    node('circle', { cx: cx, cy: cy, r: ring, 'class': 'ins-chart-track', 'stroke-width': width }, g);
    values.forEach(function (v, i) {
      if (isNaN(v) || v <= 0 || !total) return;
      var len = v / total * circ;
      var seg = node('circle', {
        cx: cx, cy: cy, r: ring, 'stroke-width': width,
        'stroke-dasharray': Math.max(0, len - 2) + ' ' + circ, 'stroke-dashoffset': -at,
        'class': 'ins-chart-slice ' + tone(i)
      }, g);
      seg.style.animationDelay = Math.min(i * 60, 360) + 'ms';
      mark(seg, data.labels[i], data.series[0].name, v);
      at += len;
    });
    var center = node('text', { x: cx, y: cy + 2, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'class': 'ins-chart-total' }, svg);
    center.textContent = fig.getAttribute('data-ins-center') || show(fig, total, 'total');
    var sub = fig.getAttribute('data-ins-center-label');
    if (sub) {
      center.setAttribute('y', cy - 6);
      var t = node('text', { x: cx, y: cy + 14, 'text-anchor': 'middle', 'class': 'ins-chart-total-label' }, svg);
      t.textContent = sub;
    }
  }

  /* A radar: one spoke per category from the top, clockwise on a left-to-right page and the other way on a right-to-left one, rings at round values, and a polygon per series with a dot on each spoke. The scale runs from 0 (or a lower `min`) to `max` when the data gives one, else to the round value above the largest. */
  function radar(svg, fig, box, data) {
    var n = data.labels.length;
    if (n < 3) return;
    var given = fig.__insChart || {}, attr = function (n) { var v = fig.getAttribute(n); return v === null ? NaN : num(v); };
    var own = { min: isFinite(given.min) ? given.min : attr('data-ins-min'), max: isFinite(given.max) ? given.max : attr('data-ins-max') };
    var r0 = range(data.series, false);
    var lo = isFinite(own.min) ? own.min : Math.min(0, r0.lo);
    var hi = isFinite(own.max) ? own.max : r0.hi;
    var t = ticks(lo, hi > lo ? hi : lo + 1, box.h < 200 ? 3 : 4);
    if (isFinite(own.max)) t = { lo: t.lo, hi: own.max, list: t.list.filter(function (v) { return v <= own.max; }) };
    if (isFinite(own.min)) { t.lo = own.min; t.list = t.list.filter(function (v) { return v >= own.min; }); }
    var span = (t.hi - t.lo) || 1;
    var longest = Math.max.apply(null, data.labels.map(function (l) { return String(l).length; }).concat([2]));
    var room = Math.min(box.w * .3, longest * 6.5 + 10);
    var R = Math.max(20, Math.min(box.w / 2 - room, box.h / 2 - 22));
    var cx = box.w / 2, cy = box.h / 2, side = box.rtl ? -1 : 1;
    var at = function (i, v) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, d = Math.max(0, Math.min(1, (v - t.lo) / span)) * R;
      return [cx + side * d * Math.cos(a), cy + d * Math.sin(a)];
    };
    var pts = function (list) { return list.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
    var g = node('g', { 'class': 'ins-chart-grid ins-chart-web' }, svg);
    t.list.forEach(function (v) {
      if (v <= t.lo) return;
      var ring = [];
      for (var i = 0; i < n; i++) ring.push(at(i, v));
      node('polygon', { points: pts(ring) }, g);
      var p = at(0, v);
      var tx = node('text', { x: p[0] + side * 4, y: p[1] + 4, 'text-anchor': box.rtl ? 'end' : 'start' }, g);
      tx.textContent = show(fig, v, 'axis');
    });
    var labels = node('g', { 'class': 'ins-chart-labels' }, svg);
    for (var i = 0; i < n; i++) {
      var end = at(i, t.hi);
      node('line', { x1: cx, y1: cy, x2: end[0], y2: end[1] }, g);
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, dx = side * Math.cos(a), dy = Math.sin(a);
      var lx = cx + dx * (R + 10), ly = cy + dy * (R + 10);
      var text = node('text', {
        x: lx, y: ly + (dy < -.5 ? -2 : dy > .5 ? 10 : 4),
        'text-anchor': Math.abs(dx) < .2 ? 'middle' : dx > 0 ? 'start' : 'end'
      }, labels);
      text.textContent = data.labels[i];
    }
    var marks = node('g', { 'class': 'ins-chart-marks' }, svg);
    data.series.forEach(function (s, k) {
      var shape = [];
      for (var i = 0; i < n; i++) shape.push(at(i, isNaN(s.values[i]) ? t.lo : s.values[i]));
      var poly = node('polygon', { points: pts(shape), 'class': 'ins-chart-radar ' + tone(k) }, marks);
      poly.style.animationDelay = Math.min(k * 80, 400) + 'ms';
      shape.forEach(function (q, i) {
        if (isNaN(s.values[i])) return;
        mark(node('circle', { cx: q[0], cy: q[1], r: 3, 'class': 'ins-chart-dot ' + tone(k) }, marks), data.labels[i], s.name, s.values[i]);
      });
    });
  }

  // The extent of the numbers in some lists, NaN left out.
  function extent(lists) {
    var lo = Infinity, hi = -Infinity;
    lists.forEach(function (l) { l.forEach(function (v) { if (!isNaN(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    return lo > hi ? { lo: 0, hi: 1 } : { lo: lo, hi: hi };
  }

  // A scatter's reference line: 'diagonal' (y = x), or a value on the vertical axis.
  function refOf(fig) {
    var given = fig.__insChart && fig.__insChart.ref;
    var r = given !== undefined && given !== null ? String(given) : fig.getAttribute('data-ins-ref');
    if (!r) return null;
    if (r === 'diagonal') return { diagonal: true };
    var v = num(r);
    return isNaN(v) ? null : { value: v };
  }

  // A scatter: the first column of figures runs along, each one after it is a series up the side, a point per row named by the row's label.
  function scatter(svg, fig, box, data) {
    var xs = data.series[0] ? data.series[0].values : [], ys = data.series.slice(1);
    if (!ys.length) return;
    var ref = refOf(fig);
    var ex = extent([xs]), ey = extent(ys.map(function (s) { return s.values; }));
    if (ref && !ref.diagonal) { ey.lo = Math.min(ey.lo, ref.value); ey.hi = Math.max(ey.hi, ref.value); }
    var tx, ty;
    if (ref && ref.diagonal) { tx = ty = ticks(Math.min(ex.lo, ey.lo), Math.max(ex.hi, ey.hi), box.h < 160 ? 3 : 4); }
    else { tx = ticks(ex.lo, ex.hi, box.w < 320 ? 3 : 5); ty = ticks(ey.lo, ey.hi, box.h < 160 ? 3 : 4); }
    var xName = data.series[0].name, yName = ys.length === 1 ? ys[0].name : '';
    var labelW = Math.max.apply(null, ty.list.map(function (v) { return show(fig, v, 'axis').length; })) * 7 + 12;
    var p = { x0: labelW, x1: box.w - 10, y0: yName ? 24 : 10, y1: box.h - (xName ? 42 : 26) };
    var X = function (along) { return box.rtl ? box.w - along : along; };
    var px = function (v) { return X(p.x0 + (v - tx.lo) / ((tx.hi - tx.lo) || 1) * (p.x1 - p.x0)); };
    var py = function (v) { return p.y1 - (v - ty.lo) / ((ty.hi - ty.lo) || 1) * (p.y1 - p.y0); };
    var g = node('g', { 'class': 'ins-chart-grid' }, svg);
    ty.list.forEach(function (v) {
      var y = py(v);
      node('line', { x1: X(p.x0), x2: X(p.x1), y1: y, y2: y, 'class': v === 0 ? 'is-zero' : '' }, g);
      node('text', { x: X(p.x0 - 8), y: y + 4, 'text-anchor': box.rtl ? 'start' : 'end' }, g).textContent = show(fig, v, 'axis');
    });
    tx.list.forEach(function (v) {
      var x = px(v);
      node('line', { x1: x, x2: x, y1: p.y0, y2: p.y1, 'class': v === 0 ? 'is-zero' : '' }, g);
      node('text', { x: x, y: p.y1 + 17, 'text-anchor': 'middle' }, g).textContent = show(fig, v, 'axis');
    });
    var names = node('g', { 'class': 'ins-chart-labels' }, svg);
    if (xName) node('text', { x: X((p.x0 + p.x1) / 2), y: box.h - 4, 'text-anchor': 'middle', 'class': 'ins-chart-axis' }, names).textContent = xName;
    if (yName) node('text', { x: box.rtl ? box.w - 2 : 2, y: 12, 'text-anchor': box.rtl ? 'end' : 'start', 'class': 'ins-chart-axis' }, names).textContent = yName;
    if (ref) {
      var line = ref.diagonal
        ? { x1: px(tx.lo), y1: py(ty.lo), x2: px(tx.hi), y2: py(ty.hi) }
        : { x1: X(p.x0), y1: py(ref.value), x2: X(p.x1), y2: py(ref.value) };
      line['class'] = 'ins-chart-ref';
      node('line', line, svg);
    }
    var marks = node('g', { 'class': 'ins-chart-marks' }, svg);
    ys.forEach(function (s, k) {
      s.values.forEach(function (v, i) {
        var x = xs[i];
        if (isNaN(v) || isNaN(x)) return;
        var dot = mark(node('circle', { cx: px(x), cy: py(v), r: 4.5, 'class': 'ins-chart-dot ins-chart-point ' + tone(k) }, marks), data.labels[i], s.name, v);
        dot.setAttribute('data-x', x);
        dot.setAttribute('data-x-name', xName);
        dot.style.animationDelay = Math.min(i * 20, 400) + 'ms';
      });
    });
  }

  // A heatmap: a row per category and a column per series, each cell as deep in the first series colour as its value is high.
  function heatmap(svg, fig, box, data) {
    var n = data.labels.length, m = data.series.length;
    if (!n || !m) return;
    var given = fig.__insChart || {}, attr = function (k) { var v = fig.getAttribute(k); return v === null ? NaN : num(v); };
    var e = extent(data.series.map(function (s) { return s.values; }));
    var lo = isFinite(given.min) ? given.min : isFinite(attr('data-ins-min')) ? attr('data-ins-min') : Math.min(0, e.lo);
    var hi = isFinite(given.max) ? given.max : isFinite(attr('data-ins-max')) ? attr('data-ins-max') : e.hi;
    var span = (hi - lo) || 1;
    var longest = Math.max.apply(null, data.labels.map(function (l) { return String(l).length; }).concat([2]));
    var p = { x0: Math.min(box.w * .35, longest * 6.5 + 14), x1: box.w - 2, y0: 24, y1: box.h - 2 };
    var w = (p.x1 - p.x0) / m, h = (p.y1 - p.y0) / n, gap = Math.min(3, w / 8, h / 8);
    var X = function (along) { return box.rtl ? box.w - along : along; };
    var labels = node('g', { 'class': 'ins-chart-labels' }, svg);
    var every = Math.ceil(m / Math.max(1, Math.floor((p.x1 - p.x0) / 44)));
    data.series.forEach(function (s, j) {
      if (j % every) return;
      node('text', { x: X(p.x0 + w * j + w / 2), y: 14, 'text-anchor': 'middle' }, labels).textContent = s.name;
    });
    var marks = node('g', { 'class': 'ins-chart-marks' }, svg);
    var words = w >= 28 && h >= 18;
    data.labels.forEach(function (label, i) {
      var y = p.y0 + h * i;
      if (h >= 12) node('text', { x: X(p.x0 - 8), y: y + h / 2 + 4, 'text-anchor': box.rtl ? 'start' : 'end' }, labels).textContent = label;
      data.series.forEach(function (s, j) {
        var v = s.values[i], along = p.x0 + w * j;
        var rect = node('rect', { x: (box.rtl ? box.w - along - w : along) + gap / 2, y: y + gap / 2, width: Math.max(1, w - gap), height: Math.max(1, h - gap), rx: Math.min(4, w / 4, h / 4), 'class': 'ins-chart-cell' }, marks);
        if (isNaN(v)) { rect.classList.add('is-empty'); return; }
        var t = Math.max(0, Math.min(1, (v - lo) / span));
        rect.style.fillOpacity = (.08 + .84 * t).toFixed(3);
        rect.style.animationDelay = Math.min((i + j) * 25, 400) + 'ms';
        mark(rect, label, s.name, v);
        if (!words) return;
        var text = node('text', { x: X(along + w / 2), y: y + h / 2 + 4, 'text-anchor': 'middle', 'class': 'ins-chart-cell-value' + (t > .55 ? ' is-deep' : '') }, marks);
        text.textContent = show(fig, v, 'axis');
      });
    });
    fig.__insScale = { lo: lo, hi: hi };
  }

  /* ---------------------------------------------------------------- legend */
  function legend(fig, data, type) {
    var old = fig.querySelector('.ins-chart-legend');
    if (old) old.parentNode.removeChild(old);
    if (type === 'heatmap') {
      if (!fig.__insScale) return;
      var scale = html('div', 'ins-chart-legend ins-chart-scale');
      scale.setAttribute('aria-hidden', 'true');
      scale.appendChild(html('span', '', show(fig, fig.__insScale.lo, 'legend')));
      scale.appendChild(html('span', 'ins-chart-ramp'));
      scale.appendChild(html('span', '', show(fig, fig.__insScale.hi, 'legend')));
      var cap = fig.querySelector('figcaption');
      fig.insertBefore(scale, cap && cap.parentNode === fig ? cap : null);
      return;
    }
    var named = type === 'scatter' ? data.series.slice(1) : data.series;
    var items = type === 'donut' ? data.labels : named.length > 1 ? named.map(function (s) { return s.name; }) : [];
    if (!items.length || type === 'spark') return;
    var list = html('ul', 'ins-chart-legend');
    list.setAttribute('aria-hidden', 'true');
    items.forEach(function (name, i) {
      var li = html('li', '', name);
      li.insertBefore(html('span', 'ins-chart-key ' + tone(i)), li.firstChild);
      if (type === 'donut') {
        var v = data.series[0].values[i];
        li.appendChild(html('b', 'ins-chart-key-value', isNaN(v) ? '' : show(fig, v, 'legend')));
      }
      list.appendChild(li);
    });
    var caption = fig.querySelector('figcaption');
    fig.insertBefore(list, caption && caption.parentNode === fig ? caption : null);
  }

  /* --------------------------------------------------------------- tooltip */
  function tip(fig) {
    var t = fig.querySelector('.ins-chart-tip');
    if (!t) { t = html('div', 'ins-chart-tip'); t.setAttribute('aria-hidden', 'true'); t.hidden = true; fig.appendChild(t); }
    return t;
  }

  function onMove(event) {
    var fig = this, m = event.target.closest ? event.target.closest('[data-value]') : null, t = tip(fig);
    var lit = fig.querySelector('.ins-chart-plot .is-lit');
    if (lit && lit !== m) lit.classList.remove('is-lit');
    if (!m || !fig.contains(m)) { t.hidden = true; return; }
    m.classList.add('is-lit');
    var name = m.getAttribute('data-name'), label = m.getAttribute('data-label');
    t.textContent = '';
    if (m.hasAttribute('data-x')) {
      if (label) t.appendChild(html('span', 'ins-chart-tip-label', label));
      [[m.getAttribute('data-x-name'), m.getAttribute('data-x')], [name, m.getAttribute('data-value')]].forEach(function (pair) {
        var row = html('span', 'ins-chart-tip-row', pair[0] || '');
        row.appendChild(html('b', '', show(fig, parseFloat(pair[1]), 'tip')));
        t.appendChild(row);
      });
    } else {
      t.appendChild(html('span', 'ins-chart-tip-label', label + (name && name !== label ? ' · ' + name : '')));
      t.appendChild(html('b', '', show(fig, parseFloat(m.getAttribute('data-value')), 'tip')));
    }
    t.hidden = false;
    var box = fig.getBoundingClientRect(), r = m.getBoundingClientRect();
    var x = r.left + r.width / 2 - box.left, y = r.top - box.top;
    t.style.left = Math.max(4, Math.min(box.width - t.offsetWidth - 4, x - t.offsetWidth / 2)) + 'px';
    t.style.top = Math.max(0, y - t.offsetHeight - 8) + 'px';
  }

  function onLeave() {
    var t = this.querySelector('.ins-chart-tip');
    if (t) t.hidden = true;
    var lit = this.querySelector('.ins-chart-plot .is-lit');
    if (lit) lit.classList.remove('is-lit');
  }

  /* ------------------------------------------------------------------ draw */
  function draw(fig) {
    var type = fig.getAttribute('data-ins-chart') || 'bar';
    var data = dataOf(fig);
    var plot = fig.querySelector('.ins-chart-plot');
    if (!plot) {
      plot = html('div', 'ins-chart-plot');
      var caption = fig.querySelector('figcaption');
      fig.insertBefore(plot, caption && caption.parentNode === fig ? caption : null);
    }
    plot.textContent = '';
    var table = fig.querySelector('table');
    if (table) table.classList.add('ins-chart-data');
    else if ((!fig.hasAttribute('aria-label') || fig.__insLabel) && data.series[0]) {
      /* The figure's own words are kept; ones the plugin wrote follow the data. */
      fig.setAttribute('role', 'img');
      fig.setAttribute('aria-label', data.labels.map(function (l, i) {
        return (l ? l + ': ' : '') + show(fig, data.series[0].values[i], 'aria');
      }).join('، '));
      fig.__insLabel = true;
    }
    var box = { w: plot.clientWidth, h: plot.clientHeight, rtl: window.getComputedStyle(fig).direction === 'rtl' };
    if (box.w < 10 || box.h < 10 || !data.series.length) return;
    var svg = node('svg', { width: box.w, height: box.h, viewBox: '0 0 ' + box.w + ' ' + box.h, 'aria-hidden': 'true', focusable: 'false' }, plot);
    if (type === 'line' || type === 'area') lines(svg, fig, box, data, type, false);
    else if (type === 'spark') lines(svg, fig, box, data, type, true);
    else if (type === 'donut') donut(svg, fig, box, data);
    else if (type === 'radar') radar(svg, fig, box, data);
    else if (type === 'scatter') scatter(svg, fig, box, data);
    else if (type === 'heatmap') heatmap(svg, fig, box, data);
    else bars(svg, fig, box, data, type);
    legend(fig, data, type);
    fig.__insWidth = box.w;
  }

  var watcher = window.ResizeObserver ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) {
      var fig = e.target;
      /* A figure taken out of the page is let go, so it can be collected. */
      if (!fig.isConnected) { release(fig); return; }
      if (Math.abs((fig.__insWidth || 0) - fig.clientWidth) < 2) return;
      window.cancelAnimationFrame(fig.__insFrame);
      fig.__insFrame = window.requestAnimationFrame(function () { draw(fig); });
    });
  }) : null;

  function setup(fig) {
    if (!fig.__insReady) {
      fig.__insReady = true;
      fig.addEventListener('pointermove', onMove);
      fig.addEventListener('pointerleave', onLeave);
      if (watcher) watcher.observe(fig);
    }
    draw(fig);
  }

  /* Lets a figure go: no longer watched for size, no pointer listeners, its pending redraw dropped and the data and format handed to it forgotten. What it drew stays. */
  function release(fig) {
    if (!fig || !fig.__insReady) return;
    fig.__insReady = false;
    fig.removeEventListener('pointermove', onMove);
    fig.removeEventListener('pointerleave', onLeave);
    if (watcher) watcher.unobserve(fig);
    window.cancelAnimationFrame(fig.__insFrame);
    fig.__insChart = null;
    fig.__insFormat = null;
  }

  function scan(scope) {
    var figs = scope.querySelectorAll('.ins-chart[data-ins-chart]');
    for (var i = 0; i < figs.length; i++) setup(figs[i]);
  }
  Insiyab.define('charts', scan);
  if (document.readyState !== 'loading') scan(document);

  /* Draw from data: `{ type, labels, series: [{ name, values }] }`, or with no data draw again from the table (after the page has changed it). A data table is written into the figure too, so the numbers are still there for a screen reader, each cell in the chart's own format with the figure itself in `data-value`. Also in the data: `format(value, where)`, `currency` ('USD'; null takes it off), `stack` (true or false), for a radar or a heatmap `min` and `max`, and for a scatter `ref` ('diagonal' or a value). */
  Insiyab.chart = function (target, data) {
    var fig = typeof target === 'string' ? document.querySelector(target) : target;
    if (!fig) return null;
    if (data) {
      if (data.type) fig.setAttribute('data-ins-chart', data.type);
      if ('format' in data) fig.__insFormat = typeof data.format === 'function' ? data.format : null;
      if ('currency' in data) {
        if (data.currency) fig.setAttribute('data-ins-currency', data.currency);
        else fig.removeAttribute('data-ins-currency');
      }
      if ('stack' in data) {
        if (data.stack) fig.setAttribute('data-ins-stack', '');
        else fig.removeAttribute('data-ins-stack');
      }
      fig.__insChart = { labels: data.labels || [], series: data.series || [], min: data.min, max: data.max, ref: data.ref };
      var table = fig.querySelector('table') || fig.insertBefore(html('table'), fig.firstChild);
      table.textContent = '';
      var head = table.appendChild(html('thead')).appendChild(html('tr'));
      head.appendChild(html('th'));
      fig.__insChart.series.forEach(function (s) { head.appendChild(html('th', '', s.name || '')); });
      var body = table.appendChild(html('tbody'));
      fig.__insChart.labels.forEach(function (l, i) {
        var tr = body.appendChild(html('tr'));
        tr.appendChild(html('th', '', l));
        fig.__insChart.series.forEach(function (s) {
          var v = s.values[i], td = tr.appendChild(html('td', '', show(fig, v, 'aria')));
          td.setAttribute('data-value', String(v));
        });
      });
    } else {
      fig.__insChart = null;
    }
    if (!fig.classList.contains('ins-chart')) fig.classList.add('ins-chart');
    if (!fig.hasAttribute('data-ins-chart')) fig.setAttribute('data-ins-chart', 'bar');
    setup(fig);
    return fig;
  };
  Insiyab.chart.release = release;
})(window, document);
