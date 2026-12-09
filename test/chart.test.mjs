// The chart plugin on test/fixtures/chart.html: bars from a table (either set of digits, right to left, the table kept for a screen reader), the legend, a currency on the axis, in the tooltip and in a donut's centre and legend, the words a figure with no table is given, a radar (rings to its max, a polygon and dots per series, counter-clockwise on an Arabic page and clockwise on an English one), a format function, data from script with its table, stacking, a redraw on resize, and a figure let go by Insiyab.chart.release() or by leaving the page.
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
