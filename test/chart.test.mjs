// The chart plugin on test/fixtures/chart.html: bars from a table (either set of digits, right to left, the table kept for a screen reader), the legend, a currency on the axis, in the tooltip and in a donut's centre and legend, the words a figure with no table is given, a radar (rings to its max, a polygon and dots per series, counter-clockwise on an Arabic page and clockwise on an English one), a format function, data from script with its table, stacking, a redraw on resize, scatters (a point per row, named axes, the tooltip, a diagonal or a level reference line, two series, a blank cell) and heatmaps (cells, depth by value, figures where they fit, the scale, fixed ends, a colour of its own, from script) in both directions, and a figure let go by Insiyab.chart.release() or by leaving the page.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/chart.html`);
await b.sleep(300);

const hoverAt = async (sel) => {
  const p = await E(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await b.mouseTo(p.x, p.y);
  await b.sleep(150);
};
const tip = (id) => E(`document.querySelector('#${id} .ins-chart-tip b')?.textContent ?? null`);

// ------------------------------------------------------------------ bars from a table
const bar = await E(`(() => { const f = document.getElementById('bar'), bars = [...f.querySelectorAll('.ins-chart-bar')];
  return { n: bars.length, values: bars.map((r) => r.getAttribute('data-value')).join(','), hidden: f.querySelector('table').classList.contains('ins-chart-data'),
    svg: f.querySelector('svg').getAttribute('aria-hidden'), legend: [...f.querySelectorAll('.ins-chart-legend li')].map((l) => l.textContent).join('|'),
    last: f.lastElementChild.tagName, first: bars[0].getBoundingClientRect().left, third: bars[4].getBoundingClientRect().left }; })()`);
ok('bars: one per value, read from the table', bar.n === 6 && bar.values === '120,14,200,20,90,8', bar.values);
ok('bars: Arabic-Indic digits in a cell are read as figures', bar.values.includes('200'));
ok('bars: the table stays for a screen reader, the drawing is hidden from it', bar.hidden && bar.svg === 'true');
ok('bars: a legend names the series, before the caption', bar.legend === 'الطلبات|المرتجع' && bar.last === 'FIGCAPTION', JSON.stringify(bar));
ok('bars: on an Arabic page the first category is on the right', bar.first > bar.third, JSON.stringify(bar));
await hoverAt('#bar .ins-chart-bar');
ok('tooltip: the value, in the page\'s language with Latin digits', (await tip('bar')) === '120', await tip('bar'));
ok('tooltip: the bar under the pointer is lit', await E(`document.querySelectorAll('#bar .ins-chart-bar.is-lit').length === 1`));
await b.mouseTo(5, 5);

// ------------------------------------------------------------------ currency
const axis = await E(`[...document.querySelectorAll('#money .ins-chart-grid text')].map((t) => t.textContent)`);
ok('currency: the axis is money, compact', axis.some((t) => /^\$\d+K$/.test(t)) && axis.every((t) => t.startsWith('$')), axis.join(' '));
await hoverAt('#money .ins-chart-bar:nth-child(2)');
ok('currency: the tooltip is money in full', (await tip('money')) === '$34,000.00', await tip('money'));
await b.mouseTo(5, 5);
ok('currency: a figure with no table is named with its values, as money', (await E(`document.getElementById('money').getAttribute('role')`)) === 'img' &&
  (await E(`document.getElementById('money').getAttribute('aria-label')`)) === 'أ: $1,200.00، ب: $34,000.00، ج: $2,100.00', await E(`document.getElementById('money').getAttribute('aria-label')`));
ok('currency: a donut\'s total is compact money, its legend in full', (await E(`document.querySelector('#donut .ins-chart-total').textContent`)) === '$20K' &&
  (await E(`[...document.querySelectorAll('#donut .ins-chart-key-value')].map((v) => v.textContent).join('|')`)) === '$12,000.00|$8,000.00');

// ------------------------------------------------------------------ radar
const geo = (id) => E(`(() => { const f = document.getElementById('${id}'), svg = f.querySelector('svg'), w = svg.getBoundingClientRect(), mid = w.left + w.width / 2;
  const at = [...f.querySelectorAll('.ins-chart-labels text')].map((t) => { const r = t.getBoundingClientRect(); return r.left + r.width / 2; });
  return { polys: f.querySelectorAll('.ins-chart-radar').length, dots: f.querySelectorAll('.ins-chart-dot[data-value]').length, web: f.querySelectorAll('.ins-chart-web polygon').length,
    spokes: f.querySelectorAll('.ins-chart-web line').length, rings: [...f.querySelectorAll('.ins-chart-web text')].map((t) => t.textContent),
    top: Math.abs(at[0] - mid) < 6, second: at[1] - mid, legend: f.querySelectorAll('.ins-chart-legend li').length }; })()`);
const ar = await geo('radar');
ok('radar: a polygon per series and a dot on each spoke', ar.polys === 2 && ar.dots === 10 && ar.spokes === 5, JSON.stringify(ar));
ok('radar: rings at round values up to data-ins-max', ar.rings.join(',') === '50,100' && ar.web === 2, JSON.stringify(ar));
ok('radar: a legend for two series', ar.legend === 2);
ok('radar: the first spoke points up, the next goes counter-clockwise on an Arabic page', ar.top && ar.second < -10, JSON.stringify(ar));
await E(`Insiyab.chart('#radar-en', { type: 'radar', labels: ['Total', 'Attendance', 'Cancelled', 'No-show', 'Response'], series: [{ name: 'Clinic A', values: [8, 9, 1, 0.5, 7] }], max: 10,
  format: (v, where) => where === 'axis' ? v + ' pts' : where === 'tip' ? 'score ' + v : null }); 0`);
await b.sleep(100);
const en = await geo('radar-en');
ok('radar: clockwise on an English page', en.top && en.second > 10, JSON.stringify(en));
ok('radar: max from script, the rings in format(value, "axis")', en.rings.join(',') === '5 pts,10 pts', en.rings.join(','));
ok('radar: one series, no legend', en.legend === 0);
await hoverAt('#radar-en .ins-chart-dot');
ok('format: writes the tooltip', (await tip('radar-en')) === 'score 8', await tip('radar-en'));
await b.mouseTo(5, 5);
ok('format: null falls back to the built-in format, in the hidden table', (await E(`document.querySelector('#radar-en table td').textContent`)) === '8' && (await E(`document.querySelector('#radar-en table td').dataset.value`)) === '8');

// ------------------------------------------------------------------ data from script
await E(`(() => { const f = document.createElement('figure'); f.id = 'made'; f.lang = 'en'; document.getElementById('box').appendChild(f);
  Insiyab.chart(f, { type: 'bar', labels: ['a', 'b'], series: [{ name: 'x', values: [3, 4] }, { name: 'y', values: [1, 2] }], stack: true, currency: 'EUR' }); return 0; })()`);
await b.sleep(100);
const made = await E(`(() => { const f = document.getElementById('made'); return { cls: f.className, stack: f.hasAttribute('data-ins-stack'), cur: f.getAttribute('data-ins-currency'),
  cells: [...f.querySelectorAll('table td')].map((t) => t.textContent).join('|'), bars: f.querySelectorAll('.ins-chart-bar').length }; })()`);
ok('script: Insiyab.chart() makes the figure a chart and writes its table, in the format', made.cls === 'ins-chart' && made.cells === '€3.00|€1.00|€4.00|€2.00' && made.bars === 4, JSON.stringify(made));
ok('script: stack and currency are set from the data', made.stack && made.cur === 'EUR');
await E(`Insiyab.chart('#made', { labels: ['a', 'b'], series: [{ name: 'x', values: [3, 4] }], stack: false, currency: null }); 0`);
ok('script: and taken off again', await E(`!document.getElementById('made').hasAttribute('data-ins-stack') && !document.getElementById('made').hasAttribute('data-ins-currency')`));
const w0 = await E(`+document.querySelector('#made svg').getAttribute('width')`);
await E(`document.getElementById('made').style.inlineSize = '20rem'; 0`);
await b.sleep(300);
ok('resize: drawn again at the new width', (await E(`+document.querySelector('#made svg').getAttribute('width')`)) === 320 && w0 !== 320, w0);

// ------------------------------------------------------------------ scatter
const pts = (id) => E(`[...document.querySelectorAll('#${id} .ins-chart-point')].map((c) => ({ cx: +c.getAttribute('cx'), cy: +c.getAttribute('cy'), x: +c.getAttribute('data-x'), v: +c.getAttribute('data-value'), label: c.getAttribute('data-label'), name: c.getAttribute('data-name'), xname: c.getAttribute('data-x-name'), cls: c.getAttribute('class') }))`);
const axes = (id) => E(`(() => { const f = document.getElementById('${id}'); const grid = [...f.querySelectorAll('.ins-chart-grid text')].map((t) => ({ text: t.textContent, anchor: t.getAttribute('text-anchor') }));
  return { names: [...f.querySelectorAll('.ins-chart-labels text.ins-chart-axis')].map((t) => ({ text: t.textContent, anchor: t.getAttribute('text-anchor') })), xt: grid.filter((g) => g.anchor === 'middle').map((g) => g.text), yt: grid.filter((g) => g.anchor !== 'middle').map((g) => g.text),
    ref: [...f.querySelectorAll('line.ins-chart-ref')].map((l) => ({ x1: +l.getAttribute('x1'), y1: +l.getAttribute('y1'), x2: +l.getAttribute('x2'), y2: +l.getAttribute('y2') })),
    hlines: [...f.querySelectorAll('.ins-chart-grid line')].map((l) => ({ x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'), y1: +l.getAttribute('y1'), y2: +l.getAttribute('y2') })).filter((l) => l.y1 === l.y2 && l.x1 !== l.x2) }; })()`);
const sc = await pts('scatter');
const sa = await axes('scatter');
ok('scatter: a point per row, the first column along and the second up', sc.length === 5 && sc.map((p) => p.x).join() === '10,30,50,70,90' && sc.map((p) => p.v).join() === '20,28,50,90,60', JSON.stringify(sc.map((p) => [p.x, p.v])));
ok('scatter: Arabic-Indic digits in a cell are read as figures', sc[4].x === 90);
ok('scatter: each point carries its row\'s name and the two column heads', sc[0].label === 'أ' && sc[0].name === 'الطول' && sc[0].xname === 'الوزن', JSON.stringify(sc[0]));
ok('scatter: the axes are named from their column heads', sa.names.some((n) => n.text === 'الوزن') && sa.names.some((n) => n.text === 'الطول') && sa.names.length === 2, JSON.stringify(sa.names));
ok('scatter: the table stays for a screen reader, the drawing is hidden from it', await E(`document.querySelector('#scatter table').classList.contains('ins-chart-data') && document.querySelector('#scatter svg').getAttribute('aria-hidden') === 'true'`));
ok('scatter: higher values are higher up the page, and along an Arabic page larger x is further left', sc[3].cy < sc[0].cy && sc[4].cx < sc[0].cx, JSON.stringify([sc[0], sc[4]]));
ok('scatter: with no reference there is no line, and each axis has its own scale', sa.ref.length === 0 && sa.xt.join() !== sa.yt.join(), JSON.stringify([sa.xt, sa.yt]));
await hoverAt('#scatter .ins-chart-point:nth-child(3)');
const stip = await E(`(() => { const t = document.querySelector('#scatter .ins-chart-tip'); return { hidden: t.hidden, label: t.querySelector('.ins-chart-tip-label') && t.querySelector('.ins-chart-tip-label').textContent, rows: [...t.querySelectorAll('.ins-chart-tip-row')].map((r) => r.textContent), lit: document.querySelectorAll('#scatter .ins-chart-point.is-lit').length }; })()`);
ok('scatter: pointing at a point shows the row\'s name and both values, each against its axis name', !stip.hidden && stip.label === 'ج' && stip.rows.join('|') === 'الوزن50|الطول50', JSON.stringify(stip));
ok('scatter: and lights that one point', stip.lit === 1);
await b.mouseTo(5, 5);
await b.sleep(100);
ok('scatter: the tooltip goes when the pointer leaves', await E(`document.querySelector('#scatter .ins-chart-tip').hidden`));
const sd = await pts('scatter-diag'), sda = await axes('scatter-diag');
const dl = sda.ref[0] || { x1: 0, y1: 0, x2: 0, y2: 0 };
const onLine = (p) => Math.abs((dl.x2 - dl.x1) * (p.cy - dl.y1) - (dl.y2 - dl.y1) * (p.cx - dl.x1));
ok('diagonal: a line is drawn, and both axes share one scale', sda.ref.length === 1 && sda.xt.join() === sda.yt.join(), JSON.stringify([sda.xt, sda.yt]));
ok('diagonal: the point where the two values are equal lies on it, one that is not does not', onLine(sd[2]) < 1 && onLine(sd[3]) > 20, JSON.stringify([onLine(sd[2]), onLine(sd[3])]));
ok('diagonal: it is dashed, 1.5px', await E(`(() => { const s = getComputedStyle(document.querySelector('#scatter-diag .ins-chart-ref')); return s.strokeDasharray !== 'none' && s.strokeWidth === '1.5px'; })()`));
const sl = await axes('scatter-level');
ok('level: data-ins-ref="50" draws one horizontal line across the plot, as wide as a grid line', sl.ref.length === 1 && sl.ref[0].y1 === sl.ref[0].y2 && Math.abs(Math.abs(sl.ref[0].x2 - sl.ref[0].x1) - Math.abs(sl.hlines[0].x2 - sl.hlines[0].x1)) < 1, JSON.stringify([sl.ref, sl.hlines[0]]));
const labelsY = sl.yt.map(Number);
const y40 = sl.hlines[labelsY.indexOf(40)], y60 = sl.hlines[labelsY.indexOf(60)];
ok('level: at the height of 50 on the vertical axis (halfway between its 40 and 60 lines)', y40 && y60 && Math.abs(sl.ref[0].y1 - (y40.y1 + y60.y1) / 2) < 0.8, JSON.stringify([sl.ref[0], y40, y60, labelsY]));
ok('level: its two axes do not share a scale', sl.xt.join() !== sl.yt.join());
const sh = await axes('scatter-high');
ok('level: a level beyond the data pulls the vertical axis out to it', Math.max(...sh.yt.map(Number)) >= 150 && sh.ref.length === 1, JSON.stringify(sh.yt));
const two = await pts('scatter-two'), twoa = await axes('scatter-two');
ok('two series: a point per row for each, a blank cell makes no point', two.length === 5 && two.filter((p) => p.name === 'ص١').length === 2 && two.filter((p) => p.name === 'ص٢').length === 3, JSON.stringify(two.map((p) => [p.name, p.x])));
ok('two series: each series its own colour, and a legend names them (not the x column)', new Set(two.map((p) => p.cls)).size === 2 && (await E(`[...document.querySelectorAll('#scatter-two .ins-chart-legend li')].map((l) => l.textContent).join('|')`)) === 'ص١|ص٢', JSON.stringify(two.map((p) => p.cls)));
ok('two series: only the x axis is named, since the up axis holds two things', twoa.names.length === 1 && twoa.names[0].text === 'س', JSON.stringify(twoa.names));
await E(`Insiyab.chart('#scatter-en', { type: 'scatter', labels: ['a', 'b', 'c'], series: [{ name: 'Spend', values: [10, 20, 30] }, { name: 'Sales', values: [15, 18, 40] }], ref: 'diagonal',
  format: (v, where) => where === 'tip' ? v + ' units' : null }); 0`);
await b.sleep(150);
const se = await pts('scatter-en'), sea = await axes('scatter-en');
ok('scatter (en): from script, with its table written for a screen reader', se.length === 3 && (await E(`document.querySelectorAll('#scatter-en table tbody tr').length`)) === 3);
ok('scatter (en): on a left-to-right page larger x is further right, and the up axis is named at the left', se[2].cx > se[0].cx && se[2].cy < se[0].cy && sea.names.find((n) => n.text === 'Sales').anchor === 'start', JSON.stringify([se, sea.names]));
ok('scatter (en): ref from script is the diagonal', sea.ref.length === 1 && sea.xt.join() === sea.yt.join());
await hoverAt('#scatter-en .ins-chart-point');
ok('scatter (en): format(value, "tip") writes both values in the tooltip', (await E(`[...document.querySelectorAll('#scatter-en .ins-chart-tip-row')].map((r) => r.textContent).join('|')`)) === 'Spend10 units|Sales15 units', await E(`document.querySelector('#scatter-en .ins-chart-tip').textContent`));
await b.mouseTo(5, 5);
await E(`Insiyab.chart('#scatter-en', { type: 'scatter', labels: ['a', 'b', 'c'], series: [{ name: 'Spend', values: [10, 20, 30] }, { name: 'Sales', values: [15, 18, 40] }] }); 0`);
await b.sleep(100);
ok('scatter (en): drawn again without ref, the line goes', (await axes('scatter-en')).ref.length === 0);
await E(`document.getElementById('scatter-en').setAttribute('data-ins-ref', '20'); Insiyab.chart('#scatter-en', { type: 'scatter', labels: ['a', 'b', 'c'], series: [{ name: 'Spend', values: [10, 20, 30] }, { name: 'Sales', values: [15, 18, 40] }] }); 0`);
await b.sleep(100);
const again = await axes('scatter-en');
ok('scatter (en): and the attribute is read when script gives none', again.ref.length === 1 && again.ref[0].y1 === again.ref[0].y2, JSON.stringify(again.ref));
for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(250);
  const look = await E(`(() => { const a = getComputedStyle(document.querySelector('#scatter-two .ins-chart-point.ins-chart-s1')), c = getComputedStyle(document.querySelector('#scatter-two .ins-chart-point.ins-chart-s2')), r = getComputedStyle(document.querySelector('#scatter-diag .ins-chart-ref')), t = getComputedStyle(document.querySelector('#scatter .ins-chart-labels text.ins-chart-axis'));
    return { f1: a.fill, f2: c.fill, op: a.fillOpacity, ref: r.stroke, axis: t.fill, axisW: t.fontWeight }; })()`);
  ok(`${theme}: points are translucent in their series colour, the reference line and the axis names are muted ink`, look.f1 !== look.f2 && look.op === '0.35' && look.ref !== 'none' && look.axis !== 'none' && look.axisW === '700', JSON.stringify(look));
  await hoverAt('#scatter .ins-chart-point');
  ok(`${theme}: a lit point is solid`, (await E(`getComputedStyle(document.querySelector('#scatter .ins-chart-point.is-lit')).fillOpacity`)) === '1');
  await b.mouseTo(5, 5);
}
await E(`Insiyab.theme('light'); 0`);

// ------------------------------------------------------------------ heatmap
const cells = (id) => E(`[...document.querySelectorAll('#${id} .ins-chart-cell')].map((c) => ({ x: +c.getAttribute('x'), y: +c.getAttribute('y'), w: +c.getAttribute('width'), op: parseFloat(c.style.fillOpacity), empty: c.classList.contains('is-empty'), value: c.getAttribute('data-value'), label: c.getAttribute('data-label'), name: c.getAttribute('data-name') }))`);
const figs = (id) => E(`[...document.querySelectorAll('#${id} .ins-chart-cell-value')].map((t) => ({ text: t.textContent, deep: t.classList.contains('is-deep') }))`);
const scale = (id) => E(`(() => { const f = document.getElementById('${id}'), s = f.querySelector('.ins-chart-scale'); if (!s) return null; const spans = [...s.children], cap = f.querySelector('figcaption');
  return { texts: spans.map((x) => x.textContent), ramp: spans[1] && spans[1].className, hidden: s.getAttribute('aria-hidden'), beforeCaption: !cap || !!(s.compareDocumentPosition(cap) & Node.DOCUMENT_POSITION_FOLLOWING), series: f.querySelectorAll('.ins-chart-legend li').length }; })()`);
const hc = await cells('heat');
ok('heatmap: a cell per row and column', hc.length === 20, hc.length);
ok('heatmap: a blank cell is empty, with no value to point at', hc.filter((c) => c.empty).length === 1 && hc.filter((c) => c.empty)[0].value === null, JSON.stringify(hc.filter((c) => c.empty)));
const full = hc.filter((c) => !c.empty);
const op = (r, k) => (full.find((c) => c.label === 'الصف ' + r && c.name === k) || {}).op;
ok('heatmap: depth follows value from 0 to the largest (0 is faint, 90 is deepest)', Math.abs(op(1, 'أ') - 0.08) < 0.01 && Math.abs(op(2, 'هـ') - 0.92) < 0.01 && Math.abs(op(1, 'هـ') - (0.08 + 0.84 * 80 / 90)) < 0.01, JSON.stringify([op(1, 'أ'), op(2, 'هـ'), op(1, 'هـ')]));
ok('heatmap: deeper for a larger value, all the way along a row', op(4, 'أ') < op(4, 'ب') && op(4, 'ب') < op(4, 'ج') && op(4, 'ج') < op(4, 'د') && op(4, 'د') < op(4, 'هـ'));
const hf = await figs('heat');
ok('heatmap: the figure is on each cell where it fits, none on the empty one', hf.length === 19 && hf.some((f) => f.text === '90') && hf.some((f) => f.text === '0'), hf.length);
ok('heatmap: on a deep cell the figure is light (is-deep), on a faint one dark', hf.filter((f) => f.deep).map((f) => f.text).sort().join() === '50,60,70,80,90' && !(hf.find((f) => f.text === '48') || { deep: true }).deep, JSON.stringify(hf.filter((f) => f.deep)));
ok('heatmap: rows run down from the first, columns from the start (right on an Arabic page)', hc[0].y < hc[5].y && hc.find((c) => c.label === 'الصف 1' && c.name === 'أ').x > hc.find((c) => c.label === 'الصف 1' && c.name === 'هـ').x);
const hs = await scale('heat');
ok('heatmap: a scale under it, its two ends and a ramp, hidden from a screen reader, before the caption, not a series legend', hs && hs.texts.join('|') === '0||90' && hs.ramp === 'ins-chart-ramp' && hs.hidden === 'true' && hs.beforeCaption && hs.series === 0, JSON.stringify(hs));
ok('heatmap: the table stays for a screen reader', await E(`document.querySelector('#heat table').classList.contains('ins-chart-data') && document.querySelector('#heat svg').getAttribute('aria-hidden') === 'true'`));
const labelsH = await E(`[...document.querySelectorAll('#heat .ins-chart-labels text')].map((t) => t.textContent).join('|')`);
ok('heatmap: columns named along the top and rows down the side', labelsH.includes('أ') && labelsH.includes('هـ') && labelsH.includes('الصف 1') && labelsH.includes('الصف 4'), labelsH);
await hoverAt('#heat .ins-chart-cell[data-value="90"]');
const htip = await E(`(() => { const t = document.querySelector('#heat .ins-chart-tip'); return { hidden: t.hidden, label: t.querySelector('.ins-chart-tip-label').textContent, b: t.querySelector('b').textContent, lit: document.querySelectorAll('#heat .ins-chart-cell.is-lit').length }; })()`);
ok('heatmap: pointing at a cell names its row and column and gives the value, and lights it', !htip.hidden && htip.label === 'الصف 2 · هـ' && htip.b === '90' && htip.lit === 1, JSON.stringify(htip));
await b.mouseTo(5, 5);
const hx = await cells('heat-fixed'), hxs = await scale('heat-fixed'), hxf = await figs('heat-fixed');
const opx = (r, k) => (hx.find((c) => c.label === 'الصف ' + r && c.name === k) || {}).op;
ok('fixed ends: data-ins-min and data-ins-max set the scale\'s ends', hxs.texts.join('|') === '10||50', JSON.stringify(hxs));
ok('fixed ends: a value at or below the minimum is the faintest, at or above the maximum the deepest', Math.abs(opx(1, 'أ') - 0.08) < 0.01 && Math.abs(opx(4, 'ب') - (0.08 + 0.84 * 8 / 40)) < 0.01 && Math.abs(opx(2, 'هـ') - 0.92) < 0.01 && Math.abs(opx(3, 'د') - 0.92) < 0.01, JSON.stringify([opx(1, 'أ'), opx(4, 'ب'), opx(2, 'هـ')]));
ok('fixed ends: the figures are still the values, not the clamped ones', hxf.some((f) => f.text === '90') && hxf.some((f) => f.text === '0'));
const brandMid = await E(`(() => { const p = document.createElement('i'); p.style.color = 'var(--ins-primary-mid)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })()`);
ok('colour: --ins-chart-heat on the figure is the cells\' colour, the brand\'s mid tone otherwise', (await E(`getComputedStyle(document.querySelector('#heat-color .ins-chart-cell')).fill`)) === 'rgb(225, 29, 72)' && (await E(`getComputedStyle(document.querySelector('#heat .ins-chart-cell')).fill`)) === brandMid, brandMid);
await E(`Insiyab.chart('#heat-dense', { type: 'heatmap', labels: Array.from({ length: 10 }, (_, i) => 'r' + i), series: Array.from({ length: 30 }, (_, j) => ({ name: 'c' + j, values: Array.from({ length: 10 }, (_, i) => (i * j) % 17) })) }); 0`);
await b.sleep(150);
const dense = await E(`({ cells: document.querySelectorAll('#heat-dense .ins-chart-cell').length, figures: document.querySelectorAll('#heat-dense .ins-chart-cell-value').length, heads: [...document.querySelectorAll('#heat-dense .ins-chart-labels text')].filter((t) => /^c/.test(t.textContent)).length, rows: [...document.querySelectorAll('#heat-dense .ins-chart-labels text')].filter((t) => /^r/.test(t.textContent)).length, w: +document.querySelector('#heat-dense .ins-chart-cell').getAttribute('width') })`);
ok('dense: too small to hold a figure, the cells carry none and the column names are thinned', dense.cells === 300 && dense.figures === 0 && dense.heads > 0 && dense.heads < 30 && dense.rows === 10 && dense.w < 28, JSON.stringify(dense));
await hoverAt('#heat-dense .ins-chart-cell');
ok('dense: the tooltip still gives the value', (await E(`document.querySelector('#heat-dense .ins-chart-tip').hidden`)) === false);
await b.mouseTo(5, 5);
const money = await figs('heat-money'), moneyScale = await scale('heat-money');
ok('currency: figures on cells are compact money, the scale ends in full', money.length === 3 && money.map((f) => f.text).join('|') === '$1.2K|$3.4K|$56K' && moneyScale.texts[2] === '$56,000.00', JSON.stringify([money, moneyScale]));
await E(`Insiyab.chart('#heat-en', { type: 'heatmap', labels: ['Mon', 'Tue'], series: [{ name: 'A', values: [1, 5] }, { name: 'B', values: [3, 9] }], min: 0, max: 10, format: (v, where) => where === 'legend' ? v + ' pts' : null }); 0`);
await b.sleep(150);
const he = await cells('heat-en'), hes = await scale('heat-en');
ok('heatmap (en): from script, with min and max in the data, the scale ends through format(value, "legend")', he.length === 4 && hes.texts.join('|') === '0 pts||10 pts', JSON.stringify(hes));
ok('heatmap (en): left to right, the first column on the left', he.find((c) => c.name === 'A').x < he.find((c) => c.name === 'B').x, JSON.stringify(he.map((c) => [c.name, c.x])));
ok('heatmap (en): depth follows the fixed ends', Math.abs(he.find((c) => c.label === 'Tue' && c.name === 'B').op - (0.08 + 0.84 * 0.9)) < 0.01);
ok('heatmap (en): written into a table for a screen reader', (await E(`document.querySelectorAll('#heat-en table tbody tr').length`)) === 2);
const w0h = (await cells('heat'))[0].w;
await E(`document.getElementById('heat').style.inlineSize = '24rem'; 0`);
await b.sleep(400);
ok('heatmap: drawn again at the new width', (await cells('heat'))[0].w < w0h - 20, w0h);
await E(`document.getElementById('heat').style.inlineSize = ''; 0`);
await b.sleep(300);
for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(400);
  const lk = await E(`(() => { const fig = [...document.querySelectorAll('#heat .ins-chart-cell-value')].find((t) => t.textContent === '90'), faint = [...document.querySelectorAll('#heat .ins-chart-cell-value')].find((t) => t.textContent === '5'), empty = document.querySelector('#heat .ins-chart-cell.is-empty');
    return { deepInk: getComputedStyle(fig).fill, faintInk: getComputedStyle(faint).fill, empty: getComputedStyle(empty).fill, emptyOp: getComputedStyle(empty).fillOpacity, ramp: getComputedStyle(document.querySelector('#heat .ins-chart-ramp')).backgroundImage.includes('linear-gradient') }; })()`);
  ok(`${theme}: the figure on a deep cell and on a faint one are different inks, the empty cell a muted solid, the ramp a gradient`, lk.deepInk !== lk.faintInk && lk.emptyOp === '1' && lk.ramp && lk.empty !== 'none', JSON.stringify(lk));
}
await E(`Insiyab.theme('light'); 0`);
const ramp = (id) => E(`getComputedStyle(document.querySelector('#${id} .ins-chart-ramp')).backgroundImage.slice(0, 32)`);
ok('heatmap: the ramp deepens toward the high end, which is on the left of an Arabic page', (await ramp('heat')).includes('to left'), await ramp('heat'));
await E(`document.documentElement.setAttribute('dir', 'ltr'); 0`);
await b.sleep(100);
ok('heatmap: and on a whole left-to-right page toward the right', (await ramp('heat-en')).includes('to right'), await ramp('heat-en'));
await E(`document.documentElement.setAttribute('dir', 'rtl'); 0`);
ok('heatmap (en): inside an Arabic page, an English figure\'s ramp deepens toward its high end on the right too', (await ramp('heat-en')).includes('to right'), await ramp('heat-en'));

// ------------------------------------------------------------------ release
await E(`(() => { const f = document.getElementById('made'); window.__made = f; Insiyab.chart.release(f); return 0; })()`);
ok('release: the figure is let go, its drawing kept', await E(`window.__made.__insReady === false && window.__made.__insChart === null && !!window.__made.querySelector('svg')`));
await E(`window.__made.style.inlineSize = '12rem'; 0`);
await b.sleep(300);
ok('release: no longer drawn again on resize', (await E(`+document.querySelector('#made svg').getAttribute('width')`)) === 320);
await E(`Insiyab.chart(window.__made); 0`);
ok('release: Insiyab.chart() takes it on again', await E(`window.__made.__insReady === true`));
await E(`window.__made.remove(); 0`);
await b.sleep(300);
ok('release: a figure taken out of the page is let go by itself', await E(`window.__made.__insReady === false`));

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
