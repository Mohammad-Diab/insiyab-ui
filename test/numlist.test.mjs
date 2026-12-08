// The numbered list: one Tab stop, arrows and Home/End, picking keeps the next item in view without moving the page, folding, the strip in both directions, and a flag that never moves the number.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

const ITEMS = 20, STRIP = 30;
const rectOf = (sel) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })()`);
const same = (p, q, tol = 0.1) => ['left', 'top', 'width', 'height'].every((k) => Math.abs(p[k] - q[k]) <= tol);
const pageTop = () => E('document.scrollingElement.scrollTop');
const tokenColour = (prop, token) => E(`(() => { const p = document.createElement('div'); p.style[${JSON.stringify(prop)}] = 'var(${token})'; document.body.appendChild(p); const c = getComputedStyle(p)[${JSON.stringify(prop)}]; p.remove(); return c; })()`);
const css = (sel, prop, pseudo) => E(`getComputedStyle(document.querySelector(${JSON.stringify(sel)}), ${JSON.stringify(pseudo || null)})[${JSON.stringify(prop)}]`);
const current = (id) => E(`(() => { const l = document.getElementById(${JSON.stringify(id)}); return [].indexOf.call(l.querySelectorAll('.ins-numlist-item'), l.querySelector('.ins-numlist-item[aria-current]')); })()`);
const focused = () => E(`(() => { const a = document.activeElement; const l = a && a.closest && a.closest('.ins-numlist'); return l ? [].indexOf.call(l.querySelectorAll('.ins-numlist-item'), a) : -1; })()`);
const inside = (sel, boxSel, axis) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), s = document.querySelector(${JSON.stringify(boxSel)}).getBoundingClientRect();
  return ${axis === 'x' ? 'r.left >= s.left - 0.5 && r.right <= s.right + 0.5' : 'r.top >= s.top - 0.5 && r.bottom <= s.bottom + 0.5'}; })()`);
// A real press by coordinates: the driver's own click would scroll the page to the centre first.
async function press(sel) {
  const r = await rectOf(sel);
  await b.mouse(r.left + r.width / 2, r.top + r.height / 2);
  await b.sleep(120);
}

async function inject(dir, theme) {
  await E(`(() => {
    document.documentElement.dir = ${JSON.stringify(dir)};
    document.documentElement.setAttribute('data-ins-theme', ${JSON.stringify(theme)});
    document.getElementById('nl-box')?.remove();
    window.__nl = [];
    const f = document.createElement('div');
    f.id = 'nl-box';
    f.style.cssText = 'position:fixed;inset:20px auto auto 20px;z-index:99999;inline-size:320px;padding:16px;background:var(--ins-surface)';
    const cls = (i) => 'ins-numlist-item' + (i <= 3 ? ' ins-numlist-item--done' : '');
    let items = '';
    for (let i = 1; i <= ${ITEMS}; i++) items += '<li><button class="' + cls(i) + '" type="button"' + (i === 4 ? ' aria-current="step"' : '') + ' aria-label="n' + i + '"><span class="ins-numlist-num">' + i + '</span><span class="ins-numlist-text">item ' + i + '</span></button></li>';
    let cells = '';
    for (let i = 1; i <= ${STRIP}; i++) cells += '<li><button class="ins-numlist-item" type="button"' + (i === 1 ? ' aria-current="step"' : '') + ' aria-label="s' + i + '"><span class="ins-numlist-num">' + i + '</span></button></li>';
    f.innerHTML =
      '<nav class="ins-numlist" id="nl" aria-label="list" data-ins-height="200"><div class="ins-numlist-head"><span class="ins-numlist-title">title</span>' +
      '<button class="ins-btn ins-btn--ghost ins-btn--icon ins-btn--sm ins-numlist-fold" type="button" aria-expanded="true" aria-controls="nl-items" aria-label="fold"><span class="ins-numlist-fold-ico"></span></button></div>' +
      '<ol class="ins-numlist-items" id="nl-items">' + items + '</ol><div class="ins-numlist-foot">3 of ${ITEMS}</div></nav>' +
      '<nav class="ins-numlist ins-numlist--strip" id="ns" aria-label="strip" style="inline-size:300px;margin-block-start:16px"><ol class="ins-numlist-items" id="ns-items">' + cells + '</ol></nav>';
    document.body.appendChild(f);
    Insiyab.init(document);
    return 0; })()`);
  await b.sleep(450);
}

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);
await E(`(() => { window.__nl = []; document.addEventListener('ins:numlist', (e) => window.__nl.push(e.detail.index)); window.scrollTo(0, 300); return 0; })()`);
await b.sleep(200);
const top0 = await pageTop();
ok('the fixture page is scrolled for the page-did-not-move checks', top0 > 100, `scrollTop ${top0}`);

for (const dir of ['rtl', 'ltr']) {
  const tag = dir.toUpperCase();

  for (const theme of ['light', 'dark']) {
    await inject(dir, theme);
    const t = `${tag} ${theme}`;

    // The one Tab stop is the current item.
    const stops = await E(`[...document.querySelectorAll('#nl .ins-numlist-item')].map((e, i) => e.tabIndex === 0 ? i : -1).filter((i) => i >= 0)`);
    ok(`${t}: exactly one item in the list is a Tab stop, the current one`, stops.length === 1 && stops[0] === 3, JSON.stringify(stops));
    const stripStops = await E(`[...document.querySelectorAll('#ns .ins-numlist-item')].filter((e) => e.tabIndex === 0).length`);
    ok(`${t}: exactly one item in the strip is a Tab stop`, stripStops === 1, stripStops);

    // A flag never moves the number or the text.
    const num0 = await rectOf('#nl li:nth-child(6) .ins-numlist-num'), txt0 = await rectOf('#nl li:nth-child(6) .ins-numlist-text');
    await E(`document.querySelector('#nl li:nth-child(6) .ins-numlist-item').classList.add('ins-numlist-item--flag')`);
    const num1 = await rectOf('#nl li:nth-child(6) .ins-numlist-num'), txt1 = await rectOf('#nl li:nth-child(6) .ins-numlist-text');
    ok(`${t}: a flag leaves the number where it was`, same(num0, num1), `${JSON.stringify(num0)} -> ${JSON.stringify(num1)}`);
    ok(`${t}: a flag leaves the text where it was`, same(txt0, txt1), `${JSON.stringify(txt0)} -> ${JSON.stringify(txt1)}`);
    ok(`${t}: the flag is drawn on the number`, await css('#nl li:nth-child(6) .ins-numlist-num', 'content', '::after') === '""');
    ok(`${t}: the flag is the warning colour`, await css('#nl li:nth-child(6) .ins-numlist-num', 'backgroundColor', '::after') === await tokenColour('backgroundColor', '--ins-tone-warn'),
      await css('#nl li:nth-child(6) .ins-numlist-num', 'backgroundColor', '::after'));
    await E(`document.querySelector('#nl li:nth-child(4) .ins-numlist-item').classList.add('ins-numlist-item--flag')`);
    ok(`${t}: on the current item the flag takes the on-fill colour`, await css('#nl li:nth-child(4) .ins-numlist-num', 'backgroundColor', '::after') === await tokenColour('backgroundColor', '--ins-on-primary-mid'),
      await css('#nl li:nth-child(4) .ins-numlist-num', 'backgroundColor', '::after'));
    await E(`document.querySelector('#nl li:nth-child(4) .ins-numlist-item').classList.remove('ins-numlist-item--flag')`);

    // The number's fill says where the item stands.
    await E(`(() => { document.querySelector('#nl li:nth-child(2) .ins-numlist-item').classList.add('ins-numlist-item--right'); document.querySelector('#nl li:nth-child(3) .ins-numlist-item').classList.add('ins-numlist-item--wrong'); return 0; })()`);
    const bg = (n) => css(`#nl li:nth-child(${n}) .ins-numlist-num`, 'backgroundColor');
    ok(`${t}: a done item's number takes the brand tint`, await bg(1) === await tokenColour('backgroundColor', '--ins-tone-brand-bg'), await bg(1));
    ok(`${t}: the current item's number is filled with the brand`, await bg(4) === await tokenColour('backgroundColor', '--ins-primary-mid'), await bg(4));
    ok(`${t}: a right item's number takes the success tint`, await bg(2) === await tokenColour('backgroundColor', '--ins-tone-ok-bg'), await bg(2));
    ok(`${t}: a wrong item's number takes the danger tint`, await bg(3) === await tokenColour('backgroundColor', '--ins-tone-bad-bg'), await bg(3));
  }

  // Picking, in the list.
  await inject(dir, 'light');
  await E(`(() => { const box = document.getElementById('nl-items'); const a = box.children[9].getBoundingClientRect(), s = box.getBoundingClientRect(); box.scrollTop += (a.top - s.top) - 140; return 0; })()`);
  await b.sleep(150);
  await press('#nl li:nth-child(10) .ins-numlist-item');
  await b.sleep(900);
  ok(`${tag}: pressing item 10 makes it current`, await current('nl') === 9, await current('nl'));
  ok(`${tag}: pressing item 10 reports index 9`, (await E('window.__nl')).slice(-1)[0] === 9, JSON.stringify(await E('window.__nl')));
  ok(`${tag}: Insiyab.numlist reads the current index`, await E(`Insiyab.numlist('#nl')`) === 9);
  ok(`${tag}: item 11 is whole in the list's box`, await inside('#nl li:nth-child(11)', '#nl-items', 'y'));
  const s10 = await rectOf('#nl-items'), r12 = await rectOf('#nl li:nth-child(12)');
  ok(`${tag}: a little of item 12 shows`, r12.top <= s10.bottom - 1, `item 12 top ${r12.top.toFixed(1)}, box bottom ${s10.bottom.toFixed(1)}`);
  ok(`${tag}: picking leaves the page where it was`, await pageTop() === top0, `${await pageTop()} vs ${top0}`);
  ok(`${tag}: the pressed item is the Tab stop now`, await E(`document.querySelector('#nl li:nth-child(10) .ins-numlist-item').tabIndex === 0 && document.querySelectorAll('#nl .ins-numlist-item[tabindex="0"]').length === 1`));

  // Keys, in the list.
  await E(`document.querySelector('#nl .ins-numlist-item[aria-current]').focus({ preventScroll: true })`);
  await b.key('ArrowDown'); await b.key('ArrowDown');
  await b.sleep(600);
  ok(`${tag}: two ArrowDown presses focus item 12`, await focused() === 11, await focused());
  ok(`${tag}: arrows move the focus only`, await current('nl') === 9, await current('nl'));
  ok(`${tag}: the page did not move for the arrows`, await pageTop() === top0, await pageTop());
  await b.key('Enter');
  await b.sleep(400);
  ok(`${tag}: Enter makes the focused item current`, await current('nl') === 11, await current('nl'));
  await b.key('End');
  await b.sleep(400);
  ok(`${tag}: End focuses the last item`, await focused() === ITEMS - 1, await focused());
  ok(`${tag}: the last item is in view`, await inside(`#nl li:nth-child(${ITEMS})`, '#nl-items', 'y'));
  await b.key('Home');
  await b.sleep(400);
  ok(`${tag}: Home focuses the first item`, await focused() === 0, await focused());
  ok(`${tag}: ArrowUp stays on the first item`, (await b.key('ArrowUp'), await focused() === 0));
  ok(`${tag}: a space picks the focused item`, (await b.key(' '), await b.sleep(300), await current('nl') === 0), await current('nl'));
  ok(`${tag}: the page did not move for the keys`, await pageTop() === top0, await pageTop());

  // Keys, in the strip: the reading direction's way.
  const next = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight', back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  await E(`document.querySelector('#ns .ins-numlist-item[aria-current]').focus({ preventScroll: true })`);
  await b.key(next);
  ok(`${tag}: ${next} moves the strip to item 2`, await focused() === 1, await focused());
  await b.key(back);
  ok(`${tag}: ${back} moves it back to item 1`, await focused() === 0, await focused());
  await b.key('ArrowDown');
  ok(`${tag}: a vertical arrow does nothing in the strip`, await focused() === 0, await focused());

  // The strip keeps the picked number and the next one in view, without moving the page.
  await E(`Insiyab.numlist('#ns', 24)`);
  await b.sleep(900);
  ok(`${tag}: Insiyab.numlist makes item 25 of the strip current`, await current('ns') === 24, await current('ns'));
  ok(`${tag}: item 25 of the strip is whole in view`, await inside('#ns li:nth-child(25)', '#ns-items', 'x'));
  ok(`${tag}: item 26 of the strip is whole in view`, await inside('#ns li:nth-child(26)', '#ns-items', 'x'));
  ok(`${tag}: picking in the strip leaves the page where it was`, await pageTop() === top0, await pageTop());
  const sr = await rectOf('#ns-items'), r27 = await rectOf('#ns li:nth-child(27)');
  const peek = dir === 'rtl' ? sr.left - r27.left : r27.right - sr.right;
  ok(`${tag}: a little of item 27 shows`, (dir === 'rtl' ? r27.right > sr.left : r27.left < sr.right) && peek > 0, `item 27 spans ${r27.left.toFixed(1)}..${r27.right.toFixed(1)}, strip ${sr.left.toFixed(1)}..${sr.right.toFixed(1)}`);
  await E(`Insiyab.numlist('#ns', 0)`);
  await b.sleep(900);
  ok(`${tag}: going back to item 1 brings it into view`, await inside('#ns li:nth-child(1)', '#ns-items', 'x'));

  // Folding.
  await press('#nl .ins-numlist-fold');
  const folded = await E(`(() => { const l = document.getElementById('nl'), f = l.querySelector('.ins-numlist-fold'), r = f.getBoundingClientRect(); return { cls: l.classList.contains('is-folded'), exp: f.getAttribute('aria-expanded'), items: getComputedStyle(l.querySelector('.ins-numlist-items')).display, title: getComputedStyle(l.querySelector('.ins-numlist-title')).display, foot: getComputedStyle(l.querySelector('.ins-numlist-foot')).display, button: r.width > 0 && r.height > 0 && getComputedStyle(f).visibility === 'visible' }; })()`);
  ok(`${tag}: the fold button folds the list`, folded.cls && folded.exp === 'false', JSON.stringify(folded));
  ok(`${tag}: a folded list hides its items, title and foot`, folded.items === 'none' && folded.title === 'none' && folded.foot === 'none', JSON.stringify(folded));
  ok(`${tag}: the fold button stays`, folded.button);
  await press('#nl .ins-numlist-fold');
  const open = await E(`(() => { const l = document.getElementById('nl'); return { cls: l.classList.contains('is-folded'), exp: l.querySelector('.ins-numlist-fold').getAttribute('aria-expanded'), items: getComputedStyle(l.querySelector('.ins-numlist-items')).display }; })()`);
  ok(`${tag}: the button opens it again`, !open.cls && open.exp === 'true' && open.items !== 'none', JSON.stringify(open));
}

// A pick glides to its item; with effects off, or with reduced motion, it lands at once.
const reach = () => E(`(() => { const box = document.getElementById('nl-items'); const before = box.scrollTop; Insiyab.numlist('#nl', 14); return [before, box.scrollTop]; })()`);
await inject('ltr', 'light');
const glide = await reach();
ok('a pick glides: the list has not jumped when the call returns', glide[0] === glide[1], JSON.stringify(glide));
await inject('ltr', 'light');
await E(`document.documentElement.setAttribute('data-ins-fx', 'off')`);
const jump = await reach();
ok('with effects off a pick lands at once', jump[1] > jump[0], JSON.stringify(jump));
ok('with effects off an item does not fade between looks', await css('#nl li:nth-child(2) .ins-numlist-item', 'transitionDuration') === '0s', await css('#nl li:nth-child(2) .ins-numlist-item', 'transitionDuration'));
await E(`document.documentElement.removeAttribute('data-ins-fx')`);
await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await inject('ltr', 'light');
const still = await reach();
ok('with reduced motion a pick lands at once', still[1] > still[0], JSON.stringify(still));
await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

// Finger sizes.
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
await b.goto(`${BASE}/test/fixtures/components.html`);
await inject('rtl', 'light');
if (await E(`matchMedia('(pointer: coarse)').matches`)) {
  const num = await rectOf('#ns li:nth-child(2) .ins-numlist-num'), row = await rectOf('#nl li:nth-child(6) .ins-numlist-item');
  ok('touch: the strip number is 46px', Math.abs(num.width - 46) <= 0.5 && Math.abs(num.height - 46) <= 0.5, `${num.width} x ${num.height}`);
  ok('touch: a list item is at least 46px tall', row.height >= 46 - 0.5, row.height);
} else {
  console.log('note  pointer: coarse not emulated, size check skipped');
}
await b.send('Emulation.setTouchEmulationEnabled', { enabled: false });

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
