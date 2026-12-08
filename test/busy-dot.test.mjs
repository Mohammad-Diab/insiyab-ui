// A busy button keeps its size and focus, turns a spinner in its leading icon's box and takes no press; the new-item dot sits on a corner without changing its host.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

const ICON = '<svg class="ins-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"><path d="M5 12h14"/></svg>';
const rectOf = (sel) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })()`);
// The spinner turns, and a turning square has a larger bounding box, so it is read with its animation held off.
const rectStill = (sel) => E(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const a = e.style.animation; e.style.animation = 'none'; const r = e.getBoundingClientRect(); e.style.animation = a; return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })()`);
const same = (p, q, tol = 0.5) => Math.abs(p.left - q.left) <= tol && Math.abs(p.top - q.top) <= tol && Math.abs(p.width - q.width) <= tol && Math.abs(p.height - q.height) <= tol;
const clicks = (id) => E(`(window.__clicks && window.__clicks[${JSON.stringify(id)}]) || 0`);
const submits = () => E('window.__submits || 0');

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);
await E(`(() => {
  window.__clicks = {};
  window.__submits = 0;
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('button'); if (t && t.id) window.__clicks[t.id] = (window.__clicks[t.id] || 0) + 1; });
  return 0; })()`);

async function inject(dir, theme) {
  await E(`(() => {
    document.documentElement.dir = ${JSON.stringify(dir)};
    document.documentElement.setAttribute('data-ins-theme', ${JSON.stringify(theme)});
    document.getElementById('bd-box')?.remove();
    window.__clicks = {};
    window.__submits = 0;
    const f = document.createElement('div');
    f.id = 'bd-box';
    f.style.cssText = 'position:fixed;inset:90px auto auto 20px;z-index:99999;display:flex;flex-wrap:wrap;align-items:center;gap:12px;inline-size:900px;padding:16px;background:var(--ins-wash-1)';
    f.innerHTML =
      '<button class="ins-btn ins-btn--primary" id="b1">${ICON}حفظ</button>' +
      '<button class="ins-btn ins-btn--secondary" id="b2">إرسال الطلب</button>' +
      '<button class="ins-btn ins-btn--secondary" id="b3" data-ins-busy-press>${ICON}إيقاف</button>' +
      '<form id="bf"><input class="ins-input" id="bfi"><button class="ins-btn" id="bfs">إرسال</button></form>' +
      '<button class="ins-btn ins-btn--icon" id="d1" aria-label="ج" data-ins-dot>${ICON}</button>' +
      '<button class="ins-btn ins-btn--icon" id="d0" aria-label="ج">${ICON}</button>';
    document.body.appendChild(f);
    document.getElementById('bf').addEventListener('submit', (e) => { e.preventDefault(); window.__submits++; });
    Insiyab.init(document);
    return 0; })()`);
  await b.sleep(500);
}

for (const dir of ['rtl', 'ltr']) {
  await inject(dir, 'light');
  const tag = dir.toUpperCase();

  // 1. Size, spinner box, aria-disabled and focus
  const b1 = await rectOf('#b1'), b2 = await rectOf('#b2'), ico = await rectOf('#b1 > svg');
  await E(`(() => { document.getElementById('b1').focus(); document.getElementById('b1').setAttribute('aria-busy', 'true'); document.getElementById('b2').setAttribute('aria-busy', 'true'); return 0; })()`);
  await b.sleep(100);
  const b1n = await rectOf('#b1'), b2n = await rectOf('#b2');
  ok(`${tag}: busy button with an icon keeps its size`, Math.abs(b1n.width - b1.width) <= 0.5 && Math.abs(b1n.height - b1.height) <= 0.5, `${b1.width}x${b1.height} -> ${b1n.width}x${b1n.height}`);
  ok(`${tag}: busy button with words only keeps its size`, Math.abs(b2n.width - b2.width) <= 0.5 && Math.abs(b2n.height - b2.height) <= 0.5, `${b2.width}x${b2.height} -> ${b2n.width}x${b2n.height}`);
  const spin = await rectStill('#b1 > .ins-btn-spin');
  ok(`${tag}: the spinner sits right before the icon`, await E(`document.querySelector('#b1 > svg').previousElementSibling === document.querySelector('#b1 > .ins-btn-spin')`));
  ok(`${tag}: the spinner takes the icon's old box`, same(spin, ico), `spin ${spin.left},${spin.top} ${spin.width}x${spin.height} / icon ${ico.left},${ico.top} ${ico.width}x${ico.height}`);
  ok(`${tag}: the leading icon is hidden`, await E(`getComputedStyle(document.querySelector('#b1 > svg')).display === 'none'`));
  ok(`${tag}: the busy button is aria-disabled`, await E(`document.getElementById('b1').getAttribute('aria-disabled') === 'true'`));
  ok(`${tag}: the spinner is aria-hidden`, await E(`document.querySelector('#b1 > .ins-btn-spin').getAttribute('aria-hidden') === 'true'`));
  ok(`${tag}: focus stays on the busy button`, await E(`document.activeElement.id === 'b1'`), await E('document.activeElement.id'));
  const over = await rectOf('#b2 > .ins-btn-spin--over');
  const cx = Math.abs((over.left + over.width / 2) - (b2n.left + b2n.width / 2)), cy = Math.abs((over.top + over.height / 2) - (b2n.top + b2n.height / 2));
  ok(`${tag}: the spinner turns over the words, centred`, cx <= 1 && cy <= 1, `dx ${cx.toFixed(2)} dy ${cy.toFixed(2)}`);

  // 2. A real click is stopped; data-ins-busy-press lets it through
  await b.click('#b1');
  ok(`${tag}: a click on a busy button does nothing`, await clicks('b1') === 0, await clicks('b1'));
  await E(`document.getElementById('b3').setAttribute('aria-busy', 'true')`);
  await b.sleep(100);
  ok(`${tag}: a busy-press button shows its spinner`, await E(`!!document.querySelector('#b3 > .ins-btn-spin')`));
  await b.click('#b3');
  ok(`${tag}: a busy-press button still takes the click`, await clicks('b3') === 1, await clicks('b3'));
  ok(`${tag}: a busy-press button is not aria-disabled`, await E(`!document.getElementById('b3').hasAttribute('aria-disabled')`));

  // 3. Enter in a form whose submit button is busy
  await E(`document.getElementById('bfi').focus()`);
  await b.key('Enter');
  ok(`${tag}: Enter submits the form while its button is idle`, await submits() === 1, await submits());
  await E(`(() => { window.__submits = 0; document.getElementById('bfs').setAttribute('aria-busy', 'true'); document.getElementById('bfi').focus(); return 0; })()`);
  await b.sleep(100);
  await b.key('Enter');
  ok(`${tag}: Enter does not submit while the button is busy`, await submits() === 0, await submits());
  await E(`document.getElementById('bfs').removeAttribute('aria-busy')`);

  // 4. The API ends it
  const back = await E(`Insiyab.busy('#b1', false)`);
  await b.sleep(60);
  ok(`${tag}: Insiyab.busy(el, false) returns false`, back === false, back);
  ok(`${tag}: the spinner is gone`, await E(`!document.querySelector('#b1 > .ins-btn-spin')`));
  ok(`${tag}: the icon is shown again`, await E(`getComputedStyle(document.querySelector('#b1 > svg')).display !== 'none' && !document.querySelector('#b1 > svg').hasAttribute('data-ins-busy-icon')`));
  ok(`${tag}: aria-disabled is gone`, await E(`!document.getElementById('b1').hasAttribute('aria-disabled')`));
  ok(`${tag}: the button is back to its size`, same(await rectOf('#b1'), b1), JSON.stringify(await rectOf('#b1')));
  await b.click('#b1');
  ok(`${tag}: a click counts again`, await clicks('b1') === 1, await clicks('b1'));
  const on = await E(`Insiyab.busy('#b1', true)`);
  ok(`${tag}: Insiyab.busy(el, true) returns true and reads back true`, on === true && await E(`Insiyab.busy('#b1')`) === true && await E(`document.querySelectorAll('#b1 > .ins-btn-spin').length`) === 1);
  await E(`Insiyab.busy('#b1', false)`);
  ok(`${tag}: Insiyab.busy(el) reads back false`, await E(`Insiyab.busy('#b1')`) === false);

  // 5. The dot
  const d1 = await rectOf('#d1'), d0 = await rectOf('#d0');
  ok(`${tag}: the dot is one aria-hidden span in its host`, await E(`document.querySelectorAll('#d1 > .ins-dot').length === 1 && document.querySelector('#d1 > .ins-dot').getAttribute('aria-hidden') === 'true'`));
  ok(`${tag}: no dot on a host without the attribute`, await E(`!document.querySelector('#d0 > .ins-dot')`));
  ok(`${tag}: the dot does not change its host's size`, Math.abs(d1.width - d0.width) <= 0.5 && Math.abs(d1.height - d0.height) <= 0.5, `${d1.width}x${d1.height} vs ${d0.width}x${d0.height}`);
  const dot = await rectStill('#d1 > .ins-dot');
  const fromTop = dot.top - d1.top, fromEnd = dir === 'rtl' ? dot.left - d1.left : d1.right - dot.right;
  ok(`${tag}: the dot sits 4-14px from the host's top`, fromTop >= 4 && fromTop <= 14, fromTop.toFixed(2));
  ok(`${tag}: the dot sits 4-14px from the host's end edge (${dir === 'rtl' ? 'left' : 'right'})`, fromEnd >= 4 && fromEnd <= 14, fromEnd.toFixed(2));
  const hit = await E(`(() => { const r = document.querySelector('#d1 > .ins-dot').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const h = document.getElementById('d1'); return (e === h || h.contains(e)) && !e.classList.contains('ins-dot'); })()`);
  ok(`${tag}: a press on the dot goes to its host`, hit === true);
  await E(`document.getElementById('d1').setAttribute('data-ins-dot', 'false')`);
  await b.sleep(60);
  ok(`${tag}: data-ins-dot="false" takes the dot away`, await E(`!document.querySelector('#d1 > .ins-dot')`));
  await E(`document.getElementById('d1').removeAttribute('data-ins-dot')`);
  await b.sleep(60);
  ok(`${tag}: removing the attribute leaves no dot`, await E(`!document.querySelector('#d1 > .ins-dot')`));
  await E(`document.getElementById('d1').setAttribute('data-ins-dot', '')`);
  await b.sleep(60);
  await E(`document.getElementById('d1').setAttribute('data-ins-dot', '')`);
  await b.sleep(60);
  ok(`${tag}: setting it again brings back one dot, never two`, await E(`document.querySelectorAll('#d1 > .ins-dot').length`) === 1, await E(`document.querySelectorAll('#d1 > .ins-dot').length`));

  // 6. Dark theme: the ring is the page wash
  await E(`document.documentElement.setAttribute('data-ins-theme', 'dark')`);
  await b.sleep(450);
  const ring = await E(`(() => { const p = document.createElement('div'); p.style.background = 'var(--ins-wash-1)'; document.body.appendChild(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return { wash: c, shadow: getComputedStyle(document.querySelector('#d1 > .ins-dot')).boxShadow }; })()`);
  ok(`${tag} dark: the dot's ring is the resolved --ins-wash-1`, ring.shadow.includes(ring.wash), `${ring.shadow} vs ${ring.wash}`);
}

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
