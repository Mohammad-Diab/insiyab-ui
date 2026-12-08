// Hovered rows, links and lifted cards keep their box under a resting pointer; the sidebar marker lands on the link's own place.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

const rectOf = (sel) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })()`);
const near = (a, c, tol = 0.5) => Math.abs(a.left - c.left) <= tol && Math.abs(a.top - c.top) <= tol && Math.abs(a.right - c.right) <= tol && Math.abs(a.bottom - c.bottom) <= tol;
const pad = (sel) => E(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).paddingInlineStart`);
const hovered = (sel) => E(`document.querySelector(${JSON.stringify(sel)}).matches(':hover')`);

// Eight pointer moves 1px inside the start edge, wobbling by 0.2px, reading hover and the rect after each.
async function edgeSamples(sel, rtl, count = 8) {
  const r0 = await rectOf(sel);
  const x = rtl ? r0.right - 1 : r0.left + 1;
  const y = r0.top + r0.height / 2;
  const out = [];
  for (let i = 0; i < count; i++) {
    await b.mouseTo(x + (i % 2 ? 0.2 : -0.2), y);
    await b.sleep(90);
    out.push({ hov: await hovered(sel), rect: await rectOf(sel) });
  }
  return { r0, hoveredAll: out.every((s) => s.hov), still: out.every((s) => near(s.rect, r0)), worst: Math.max(...out.map((s) => Math.max(Math.abs(s.rect.left - r0.left), Math.abs(s.rect.right - r0.right), Math.abs(s.rect.top - r0.top)))) };
}

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);

async function inject(dir) {
  await E(`(() => {
    document.documentElement.dir = ${JSON.stringify(dir)};
    document.getElementById('hn-box')?.remove();
    const rows = (n) => Array.from({ length: n }, (_, i) => '<button class="ins-pop-item">عنصر ' + (i + 1) + '</button>').join('');
    const f = document.createElement('div');
    f.id = 'hn-box';
    f.innerHTML =
      '<div style="position:fixed;inset:20px auto auto 20px;z-index:99999"><details class="ins-pop" id="hn-pop"><summary class="ins-btn ins-btn--secondary">قائمة</summary><div class="ins-pop-body">' + rows(3) + '</div></details></div>' +
      '<div style="position:fixed;inset:20px auto auto 320px;z-index:99999"><details class="ins-pop" id="hn-long"><summary class="ins-btn ins-btn--secondary">طويلة</summary><div class="ins-pop-body">' + rows(30) + '</div></details></div>' +
      '<div style="position:fixed;inset:520px auto auto 20px;z-index:99999;background:#fff;padding:16px"><a class="ins-card" id="hn-card" href="#" style="display:block;padding:20px;inline-size:240px">بطاقة</a></div>';
    document.body.appendChild(f);
    Insiyab.init(document); return 0; })()`);
  await b.sleep(300);
}

// 1. Menu rows, both directions.
for (const dir of ['rtl', 'ltr']) {
  const rtl = dir === 'rtl';
  await inject(dir);
  await b.mouseTo(5, 990);
  await b.click('#hn-pop > summary');
  await b.sleep(400);
  const s = await edgeSamples('#hn-pop .ins-pop-item', rtl);
  ok(`${dir}: menu row stays hovered under a resting pointer (8 samples)`, s.hoveredAll);
  ok(`${dir}: menu row's box never moves`, s.still, `worst ${s.worst.toFixed(2)}px`);
  const p = await pad('#hn-pop .ins-pop-item');
  ok(`${dir}: the row's content stepped 3px in`, p === '15px', p);

  await b.mouseTo(5, 990);
  await b.click('#hn-long > summary');
  await b.sleep(400);
  const third = await rectOf('#hn-long .ins-pop-item:nth-child(3)');
  await b.mouseTo(third.left + third.width / 2, third.top + third.height / 2);
  await b.sleep(300);
  const long = await E(`(() => { const body = document.querySelector('#hn-long .ins-pop-body'), row = body.querySelector('.ins-pop-item:nth-child(3)');
    const bb = body.getBoundingClientRect(), rr = row.getBoundingClientRect(), lo = bb.left + body.clientLeft, hi = lo + body.clientWidth;
    return { hov: row.matches(':hover'), inside: rr.left >= lo - 0.5 && rr.right <= hi + 0.5, over: body.scrollWidth - body.clientWidth, lo, hi, l: rr.left, r: rr.right }; })()`);
  ok(`${dir}: long menu row hovered, inside the body's padding box`, long.hov && long.inside, `row ${long.l.toFixed(1)}..${long.r.toFixed(1)} in ${long.lo.toFixed(1)}..${long.hi.toFixed(1)}`);
  ok(`${dir}: long menu has no sideways overflow`, long.over === 0, `scrollWidth - clientWidth = ${long.over}`);
}

// 2. Effects off.
await inject('rtl');
await b.mouseTo(5, 990);
await b.click('#hn-pop > summary');
await b.sleep(400);
await E(`document.documentElement.setAttribute('data-ins-fx', 'off'); 0`);
const row = await rectOf('#hn-pop .ins-pop-item');
await b.mouseTo(row.left + row.width / 2, row.top + row.height / 2);
await b.sleep(300);
const offPad = await pad('#hn-pop .ins-pop-item');
ok('effects off: a hovered menu row does not step in', offPad === '12px' && await hovered('#hn-pop .ins-pop-item'), offPad);
await E(`document.documentElement.removeAttribute('data-ins-fx'); 0`);

// 3. Lifted card: the strip under it keeps the hover.
await inject('rtl');
await b.mouseTo(5, 990);
await b.sleep(300);
const card = await rectOf('#hn-card');
const cardHov = [];
for (let i = 0; i < 6; i++) {
  await b.mouseTo(card.left + card.width / 2 + (i % 2 ? 0.2 : -0.2), card.bottom - 1 + (i % 2 ? -0.2 : 0.2));
  await b.sleep(120);
  cardHov.push(await hovered('#hn-card'));
}
ok('lifted card stays hovered with the pointer 1px above its bottom edge (6 samples)', cardHov.every(Boolean), cardHov.join(','));

// 4. Sidebar.
await b.goto(`${BASE}/demo/index.html?theme=light`);
const L = '.ins-shell-link[href="faq.html"]';
await E(`document.querySelector(${JSON.stringify(L)}).scrollIntoView({ block: 'nearest', behavior: 'instant' }); 0`);
await b.mouseTo(5, 990);
await b.sleep(400);
const r0 = await rectOf(L);
await b.mouseTo(r0.left + r0.width / 2, r0.top + r0.height / 2);
await b.sleep(300);
const side = await rectOf(L);
const sidePad = await pad(L);
ok('sidebar link hovered: box unchanged', near(side, r0), JSON.stringify(side));
ok('sidebar link hovered: content stepped 2px in', sidePad === '14px', sidePad);
await b.mouseTo(5, 990);
await b.sleep(300);
const edge = await edgeSamples(L, true);
ok('sidebar link stays hovered at its start edge (8 samples)', edge.hoveredAll);
ok('sidebar link box never moves at its start edge', edge.still, `worst ${edge.worst.toFixed(2)}px`);
const flown = await E(`(() => {
  const L = ${JSON.stringify(L)}, r0 = ${JSON.stringify(r0)};
  const link = document.querySelector(L), side = link.closest('.ins-shell-side');
  Insiyab.sidebarSelect(L);
  const bar = document.querySelector('.ins-shell-indicator');
  if (!bar) return null;
  const w = parseFloat(getComputedStyle(link, '::before').width) || 3;
  const rtl = getComputedStyle(link).direction === 'rtl';
  const want = (rtl ? r0.right - w : r0.left) - side.getBoundingClientRect().left - side.clientLeft;
  return { got: parseFloat(bar.style.left), want };
})()`);
ok('sidebar marker flight lands on the link\'s own place', flown && Math.abs(flown.got - flown.want) <= 0.5, flown ? `bar ${flown.got} vs ${flown.want}` : 'no stand-in bar');
await b.sleep(800);
const act = await E(`(() => { const l = document.querySelector(${JSON.stringify(L)}); return { active: l.classList.contains('is-active'), hov: l.matches(':hover'), pad: getComputedStyle(l).paddingInlineStart }; })()`);
ok('the selected sidebar link is active, still hovered and does not step in', act.active && act.hov && act.pad === '12px', JSON.stringify(act));

// 5. Contents list.
await b.goto(`${BASE}/demo/buttons.html?theme=light`);
await E(`document.querySelectorAll('.site-toc a')[1].id = 'hn-toc2'; 0`);
await b.mouseTo(5, 990);
await b.sleep(300);
const toc = await edgeSamples('#hn-toc2', true);
ok('contents link stays hovered at its start edge (8 samples)', toc.hoveredAll);
ok('contents link box never moves at its start edge', toc.still, `worst ${toc.worst.toFixed(2)}px`);

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
