// The bottom nav: sizes, the pill's flight to a new choice, a second press reported as again, links left to the browser; the FAB keeps its place above the safe area and a visible nav.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

const ICO = '<span class="ins-bottomnav-ico"><svg viewBox="0 0 24 24"></svg></span>';
const near = (a, c, tol = 1) => Math.abs(a - c) <= tol;
const rectOf = (sel) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })()`);
const css = (sel, prop, pseudo) => E(`getComputedStyle(document.querySelector(${JSON.stringify(sel)}), ${JSON.stringify(pseudo || null)})[${JSON.stringify(prop)}]`);
const tokenColour = (prop, token) => E(`(() => { const p = document.createElement('div'); p.style[${JSON.stringify(prop)}] = 'var(${token})'; document.body.appendChild(p); const c = getComputedStyle(p)[${JSON.stringify(prop)}]; p.remove(); return c; })()`);
const rootVar = () => E(`getComputedStyle(document.documentElement).getPropertyValue('--ins-bottomnav-h').trim()`);
const navHeight = () => E(`document.getElementById('bn').offsetHeight`);
const flights = () => E('window.__flew.length');
const last = () => E('window.__bn[window.__bn.length - 1] || null');
const insets = (bottom, left, right) => b.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom, left, right } });

await b.size(390, 844);
await b.goto(`${BASE}/test/fixtures/components.html`);
await E(`(() => {
  window.__bn = [];
  document.addEventListener('ins:bottomnav', (e) => window.__bn.push({ index: e.detail.index, again: e.detail.again }));
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#bn3')) e.preventDefault(); }, true);
  return 0; })()`);

async function inject(dir, theme) {
  await E(`(() => {
    document.documentElement.dir = ${JSON.stringify(dir)};
    document.documentElement.setAttribute('data-ins-theme', ${JSON.stringify(theme)});
    document.documentElement.removeAttribute('data-ins-fx');
    document.getElementById('bn')?.remove();
    document.getElementById('fab')?.remove();
    window.__bn = [];
    window.__flew = [];
    const h = document.createElement('div');
    h.innerHTML =
      '<nav class="ins-bottomnav" id="bn" aria-label="ت" style="position:fixed;inset:auto 0 0 0">' +
      '<button class="ins-bottomnav-item" type="button" id="bn0" aria-current="page">${ICO}<span class="ins-bottomnav-label">أ</span></button>' +
      '<button class="ins-bottomnav-item" type="button" id="bn1">${ICO}<span class="ins-bottomnav-label">ب</span><span class="ins-bottomnav-badge">3</span></button>' +
      '<button class="ins-bottomnav-item" type="button" id="bn2" data-ins-dot>${ICO}<span class="ins-bottomnav-label">ج</span></button>' +
      '<a class="ins-bottomnav-item" href="/elsewhere" id="bn3">${ICO}<span class="ins-bottomnav-label">د</span></a></nav>' +
      '<button class="ins-btn ins-btn--primary ins-btn--fab" id="fab" aria-label="ف"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>';
    while (h.firstChild) document.body.appendChild(h.firstChild);
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('ins-bottomnav-flight')) window.__flew.push(true); }))).observe(document.getElementById('bn'), { childList: true });
    Insiyab.init(document);
    return 0; })()`);
  await b.mouseTo(5, 5);
  await b.sleep(500);
}

for (const dir of ['rtl', 'ltr']) {
  for (const theme of ['light', 'dark']) {
    const t = `${dir.toUpperCase()} ${theme}`;
    const rtl = dir === 'rtl';
    await inject(dir, theme);

    // 1. Sizes: items at least 68px tall, a 64 by 32 pill box, equal columns.
    const items = await E(`[...document.querySelectorAll('#bn .ins-bottomnav-item')].map((e) => { const r = e.getBoundingClientRect(), i = e.querySelector('.ins-bottomnav-ico').getBoundingClientRect(); return { w: r.width, h: r.height, iw: i.width, ih: i.height }; })`);
    ok(`${t}: every item is at least 68px tall`, items.every((i) => i.h >= 68), items.map((i) => i.h).join(','));
    ok(`${t}: every icon box is 64 by 32`, items.every((i) => near(i.iw, 64, 0.5) && near(i.ih, 32, 0.5)), items.map((i) => i.iw + 'x' + i.ih).join(','));
    const ws = items.map((i) => i.w);
    ok(`${t}: the four items share the width equally`, Math.max(...ws) - Math.min(...ws) <= 1, ws.join(','));

    // 2. The current item wears the brand colours.
    const brandBg = await tokenColour('backgroundColor', '--ins-tone-brand-bg');
    const brand = await tokenColour('color', '--ins-tone-brand');
    const curBg = await css('#bn0 .ins-bottomnav-ico', 'backgroundColor');
    const curInk = await css('#bn0', 'color');
    ok(`${t}: the current item's pill is the brand wash`, curBg === brandBg, `${curBg} vs ${brandBg}`);
    ok(`${t}: the current item's ink is the brand colour`, curInk === brand, `${curInk} vs ${brand}`);
    const other = await css('#bn1 .ins-bottomnav-ico', 'backgroundColor');
    ok(`${t}: a resting item has no pill`, other === 'rgba(0, 0, 0, 0)', other);

    // 3. The badge and the dot sit past the icon's centre, at the top end of it.
    const item1 = await rectOf('#bn1'), badge = await rectOf('#bn1 .ins-bottomnav-badge');
    const c1 = item1.left + item1.width / 2;
    ok(`${t}: the badge starts 3px past the item's centre`, rtl ? near(badge.right, c1 - 3) : near(badge.left, c1 + 3), `centre ${c1}, badge ${badge.left}..${badge.right}`);
    ok(`${t}: the badge is 6px below the item's top`, near(badge.top, item1.top + 6), `${badge.top - item1.top}`);
    const item2 = await rectOf('#bn2'), dot = await rectOf('#bn2 > .ins-dot');
    const c2 = item2.left + item2.width / 2;
    ok(`${t}: the dot starts 6px past the item's centre`, rtl ? near(dot.right, c2 - 6) : near(dot.left, c2 + 6), `centre ${c2}, dot ${dot.left}..${dot.right}`);
    ok(`${t}: the dot is 10px below the item's top`, near(dot.top, item2.top + 10), `${dot.top - item2.top}`);

    // 4. A press makes the item current, the pill flies, and the event says where.
    await b.click('#bn2');
    const cur4 = await E(`[...document.querySelectorAll('#bn .ins-bottomnav-item')].map((e) => e.getAttribute('aria-current'))`);
    ok(`${t}: pressing an item moves aria-current to it`, cur4[2] === 'page' && cur4[0] === null, JSON.stringify(cur4));
    ok(`${t}: the pill flew`, (await flights()) > 0, await flights());
    await b.sleep(800);
    ok(`${t}: the flight leaves nothing behind`, (await E(`document.querySelectorAll('#bn .ins-bottomnav-flight').length`)) === 0 && !(await E(`document.getElementById('bn').classList.contains('ins-bottomnav-moving')`)));
    const ev4 = await last();
    ok(`${t}: the event reports index 2, not again`, ev4 && ev4.index === 2 && ev4.again === false, JSON.stringify(ev4));
    const landed = await rectOf('#bn2 .ins-bottomnav-ico');
    ok(`${t}: after the flight the pill sits on the new item's icon box`, near(landed.width, 64, 0.5) && (await css('#bn2 .ins-bottomnav-ico', 'backgroundColor')) === brandBg);

    // 5. A second press on the current item is reported as again and flies nothing.
    const before = await flights();
    await b.click('#bn2');
    await b.sleep(150);
    const ev5 = await last();
    ok(`${t}: a second press says again`, ev5 && ev5.index === 2 && ev5.again === true, JSON.stringify(ev5));
    ok(`${t}: a second press flies nothing`, (await flights()) === before, `${before} -> ${await flights()}`);

    // 6. A link to another page is left to the browser: reported, not made current.
    await b.click('#bn3');
    await b.sleep(150);
    const ev6 = await last();
    ok(`${t}: a link is reported with its index`, ev6 && ev6.index === 3, JSON.stringify(ev6));
    ok(`${t}: a link does not take aria-current`, (await E(`document.getElementById('bn2').getAttribute('aria-current')`)) === 'page' && (await E(`document.getElementById('bn3').hasAttribute('aria-current')`)) === false);

    // The script's own door.
    ok(`${t}: Insiyab.bottomNav reads the current index`, (await E(`Insiyab.bottomNav('#bn')`)) === 2);
    await E(`Insiyab.bottomNav('#bn', 1); 0`);
    await b.sleep(800);
    ok(`${t}: Insiyab.bottomNav moves the current item`, (await E(`document.getElementById('bn1').getAttribute('aria-current')`)) === 'page' && (await E(`document.getElementById('bn2').hasAttribute('aria-current')`)) === false);

    // 7. Effects off: the choice moves and no pill flies.
    // A press anywhere under <html data-ins-fx> flips the switch back, so the move is made through the script's own door.
    await E(`window.__flew = []; document.documentElement.setAttribute('data-ins-fx', 'off'); Insiyab.bottomNav('#bn', 0); 0`);
    await b.sleep(150);
    ok(`${t}: with effects off the choice moves`, (await E(`document.getElementById('bn0').getAttribute('aria-current')`)) === 'page' && (await E(`document.getElementById('bn1').hasAttribute('aria-current')`)) === false);
    ok(`${t}: with effects off no pill flies`, (await flights()) === 0, await flights());
    ok(`${t}: with effects off the frost and the item transitions are gone`, (await css('#bn', 'backdropFilter')) === 'none' && (await css('#bn0', 'transitionDuration')) === '0s' && (await css('#bn0 .ins-bottomnav-ico', 'transitionDuration')) === '0s',
      `${await css('#bn', 'backdropFilter')} ${await css('#bn0', 'transitionDuration')}`);
    await b.hover('#fab');
    await b.sleep(350);
    ok(`${t}: with effects off the button's icon does not grow under the pointer`, (await css('#fab svg', 'transform')) === 'none', await css('#fab svg', 'transform'));
    await E(`document.documentElement.removeAttribute('data-ins-fx'); 0`);
    await b.mouseTo(5, 5);
    await b.sleep(350);
    await b.hover('#fab');
    await b.sleep(350);
    ok(`${t}: with effects on the button's icon grows under the pointer`, (await css('#fab svg', 'transform')) === 'matrix(1.1, 0, 0, 1.1, 0, 0)', await css('#fab svg', 'transform'));
    await b.mouseTo(5, 5);

    // Reduced motion, from the system: the same instant move, by a real press.
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await E('window.__flew = []; 0');
    await b.click('#bn1');
    await b.sleep(150);
    ok(`${t}: with reduced motion the press moves the choice and no pill flies`, (await E(`document.getElementById('bn1').getAttribute('aria-current')`)) === 'page' && (await flights()) === 0, await flights());
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

    // 8. The floating button: its box, its place above the nav, its end edge.
    const fab = await rectOf('#fab'), nh = await navHeight();
    ok(`${t}: the button is 56 by 56 and round`, near(fab.width, 56, 0.5) && near(fab.height, 56, 0.5) && (await css('#fab', 'borderRadius')) === '50%', `${fab.width}x${fab.height} ${await css('#fab', 'borderRadius')}`);
    ok(`${t}: the button keeps a drop shadow of its own`, (await css('#fab', 'boxShadow')).includes('rgba(15, 23, 42, 0.18)'), await css('#fab', 'boxShadow'));
    ok(`${t}: the variable carries the nav's height`, (await rootVar()) === nh + 'px', `${await rootVar()} vs ${nh}`);
    const ih = await E('innerHeight'), iw = await E('innerWidth');
    ok(`${t}: the button is 16px above a visible nav`, near(fab.bottom, ih - 16 - nh), `${fab.bottom} vs ${ih - 16 - nh}`);
    ok(`${t}: the button is 16px from the end edge`, rtl ? near(fab.left, 16) : near(iw - fab.right, 16), `left ${fab.left}, right gap ${iw - fab.right}`);
    await E(`document.getElementById('bn').style.display = 'none'; 0`);
    await b.sleep(150);
    const fabHid = await rectOf('#fab');
    ok(`${t}: a hidden nav drops the variable to 0`, (await rootVar()) === '0px', await rootVar());
    ok(`${t}: the button settles to 16px from the foot`, near(fabHid.bottom, ih - 16), `${fabHid.bottom} vs ${ih - 16}`);
    await E(`document.getElementById('bn').style.display = ''; 0`);
    await b.sleep(150);
    ok(`${t}: showing the nav again lifts the button over it`, (await rootVar()) === nh + 'px' && near((await rectOf('#fab')).bottom, ih - 16 - nh), `${await rootVar()}`);
    await E(`document.getElementById('fab').classList.add('ins-btn--sm'); 0`);
    const sm = await rectOf('#fab');
    ok(`${t}: the small button is 44 by 44 and still round`, near(sm.width, 44, 0.5) && near(sm.height, 44, 0.5) && (await css('#fab', 'borderRadius')) === '50%', `${sm.width}x${sm.height} ${await css('#fab', 'borderRadius')}`);
    ok(`${t}: the small button keeps its drop shadow and no padding`, (await css('#fab', 'boxShadow')).includes('rgba(15, 23, 42, 0.18)') && (await css('#fab', 'paddingLeft')) === '0px', await css('#fab', 'boxShadow'));
    await E(`(() => { const f = document.getElementById('fab'); f.classList.remove('ins-btn--sm'); f.classList.add('ins-btn--extended'); f.setAttribute('aria-label', 'x'); f.appendChild(document.createTextNode('إضافة')); return 0; })()`);
    const ext = await rectOf('#fab');
    ok(`${t}: the button with text is a 56px-tall pill`, near(ext.height, 56, 0.5) && ext.width > 56 && (await css('#fab', 'borderRadius')) !== '50%', `${ext.width}x${ext.height} ${await css('#fab', 'borderRadius')}`);
    ok(`${t}: the pill keeps its end edge 16px in`, rtl ? near(ext.left, 16) : near(iw - ext.right, 16), `left ${ext.left}, right gap ${iw - ext.right}`);
  }
}

// The safe areas of a phone: the nav's foot and sides, the button above and in from them.
for (const dir of ['rtl', 'ltr']) {
  const t = `${dir.toUpperCase()} safe areas`;
  const rtl = dir === 'rtl';
  await inject(dir, 'light');
  const plain = await navHeight();
  await insets(34, 20, 30);
  await b.sleep(250);
  const nh = await navHeight(), ih = await E('innerHeight'), iw = await E('innerWidth');
  ok(`${t}: the nav's foot pads itself by the bottom inset`, nh === plain + 34, `${plain} -> ${nh}`);
  const items = await E(`[...document.querySelectorAll('#bn .ins-bottomnav-item')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; })`);
  ok(`${t}: the items stay inside the side insets`, Math.min(...items.map((i) => i[0])) >= 20 - 0.5 && Math.max(...items.map((i) => i[1])) <= iw - 30 + 0.5, JSON.stringify(items));
  const bottomItem = await rectOf('#bn0');
  ok(`${t}: the items stop above the inset`, bottomItem.bottom <= ih - 34 + 0.5, `${bottomItem.bottom} vs ${ih - 34}`);
  const fab = await rectOf('#fab');
  ok(`${t}: the button still sits 16px above the taller nav`, near(fab.bottom, ih - 16 - nh), `${fab.bottom} vs ${ih - 16 - nh}`);
  ok(`${t}: the button keeps clear of the side inset`, rtl ? fab.left >= 20 - 0.5 : iw - fab.right >= 30 - 0.5, `left ${fab.left}, right gap ${iw - fab.right}`);
  await E(`document.getElementById('bn').style.display = 'none'; 0`);
  await b.sleep(150);
  const bare = await rectOf('#fab');
  ok(`${t}: without a nav the button rises over the bottom inset`, near(bare.bottom, ih - 16 - 34), `${bare.bottom} vs ${ih - 16 - 34}`);
  await insets(0, 0, 0);
  await b.sleep(150);
}

// A nav that is hidden by a wide screen and comes back, or leaves the page, keeps the variable true.
await inject('rtl', 'light');
const nav0 = await navHeight();
await E(`document.getElementById('bn').classList.add('ins-hide-above-md'); 0`);
await b.size(1440, 1000);
await b.sleep(250);
ok('a wide screen hides the nav and the variable falls to 0', (await css('#bn', 'display')) === 'none' && (await rootVar()) === '0px', `${await css('#bn', 'display')} ${await rootVar()}`);
ok('with the nav hidden the button sits 16px from the foot', near((await rectOf('#fab')).bottom, 1000 - 16), `${(await rectOf('#fab')).bottom}`);
await b.size(390, 844);
await b.sleep(250);
ok('a narrow screen shows the nav again and the variable returns', (await rootVar()) === nav0 + 'px', `${await rootVar()} vs ${nav0}`);
await E(`document.getElementById('bn').remove(); 0`);
await b.sleep(250);
ok('taking the nav out of the page drops the variable to 0', (await rootVar()) === '0px', await rootVar());

ok('the page logged no errors', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
