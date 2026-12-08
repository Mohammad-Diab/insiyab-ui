// The meter draws its bar from its legend and follows it; the progress icon shrinks into a ring that fills, eases, turns and takes no room.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

const MARKUP =
  '<div class="ins-meter" id="m" data-ins-max="100"><ul class="ins-meter-legend">' +
  '<li class="ins-meter-part ins-meter-part--ok" id="m1" data-ins-value="25">أ <span class="ins-meter-figure">25</span></li>' +
  '<li class="ins-meter-part ins-meter-part--brand" id="m2" data-ins-value="40">ب <span class="ins-meter-figure">40</span></li>' +
  '<li class="ins-meter-part ins-meter-part--info" id="m0" data-ins-value="0">ج <span class="ins-meter-figure">0</span></li>' +
  '<li class="ins-meter-part ins-meter-part--mute" id="m3" data-ins-value="15">د <span class="ins-meter-figure">15</span></li>' +
  '</ul></div>' +
  '<span class="ins-progress-icon" id="pi" role="progressbar" aria-label="ت" aria-busy="true" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 24 24"><path d="M5 12h14" stroke="currentColor"/></svg></span>';

async function inject(dir, theme) {
  await E(`(() => {
    document.documentElement.dir = ${JSON.stringify(dir)};
    document.documentElement.setAttribute('data-ins-theme', ${JSON.stringify(theme)});
    document.documentElement.removeAttribute('data-ins-fx');
    document.getElementById('mp-box')?.remove();
    const f = document.createElement('div');
    f.id = 'mp-box';
    f.style.cssText = 'position:fixed;inset:90px auto auto 20px;z-index:99999;inline-size:600px;padding:16px;background:var(--ins-wash-1)';
    f.innerHTML = ${JSON.stringify(MARKUP)};
    document.body.appendChild(f);
    Insiyab.init(document);
    return 0; })()`);
  await b.sleep(500);
}

const bar = () => E(`(() => {
  const m = document.getElementById('m'), bar = m.querySelector(':scope > .ins-meter-bar');
  if (!bar) return null;
  const br = bar.getBoundingClientRect();
  const pieces = [...bar.children].map((p) => { const r = p.getBoundingClientRect(); return { width: r.width, left: r.left, right: r.right, rest: p.classList.contains('ins-meter-piece--rest'), color: getComputedStyle(p).backgroundColor }; });
  return { first: m.firstElementChild === bar, hidden: bar.getAttribute('aria-hidden'), height: bar.offsetHeight, clientWidth: bar.clientWidth, left: br.left, right: br.right, pieces };
})()`);
const near = (a, c, tol = 1) => Math.abs(a - c) <= tol;
const widthsOk = (info, shares) => {
  if (info.pieces.length !== shares.length) return false;
  const gaps = (shares.length - 1) * 2;
  const total = shares.reduce((x, y) => x + y, 0);
  const w = info.clientWidth - gaps;
  return shares.every((s, i) => near(info.pieces[i].width, w * s / total));
};
const iconStyle = () => E(`(() => {
  const pi = document.getElementById('pi'), cs = getComputedStyle(pi, '::before');
  return { w: pi.offsetWidth, h: pi.offsetHeight, svgScale: getComputedStyle(pi.firstElementChild).scale, opacity: cs.opacity, name: cs.animationName, duration: cs.animationDuration, count: cs.animationIterationCount, v: cs.getPropertyValue('--ins-progress-icon-v').trim(), transition: cs.transitionDuration };
})()`);
const setIcon = (js) => E(`(() => { const pi = document.getElementById('pi'); ${js}; return 0; })()`);

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);

for (const theme of ['light', 'dark']) {
  for (const dir of ['rtl', 'ltr']) {
    await inject(dir, theme);
    const tag = `${dir.toUpperCase()} ${theme}`;
    const edge = dir === 'rtl' ? 'right' : 'left';

    // 1. The bar
    let info = await bar();
    ok(`${tag}: the bar is the first child of the meter and hidden from screen readers`, !!info && info.first && info.hidden === 'true', info && `${info.first} ${info.hidden}`);
    ok(`${tag}: the bar is 8px tall`, !!info && info.height === 8, info && info.height);
    ok(`${tag}: 4 pieces: three parts and the rest, none for the empty part`, !!info && info.pieces.length === 4 && info.pieces[3].rest, info && info.pieces.length);
    ok(`${tag}: the empty part is still shown in the legend`, await E(`getComputedStyle(document.getElementById('m0')).display !== 'none'`));

    // 2. Proportional widths
    ok(`${tag}: piece widths follow the shares 25, 40, 15, 20`, !!info && widthsOk(info, [25, 40, 15, 20]), info && info.pieces.map((p) => p.width.toFixed(1)).join(', '));

    // 3. The first piece sits on the start edge
    ok(`${tag}: the first piece sits at the start edge`, !!info && near(info.pieces[0][edge], info[edge]), info && `${info.pieces[0][edge]} vs ${info[edge]}`);

    // 4. Colours
    const want = theme === 'light' ? 'rgb(21, 137, 63)' : 'rgb(142, 240, 180)';
    ok(`${tag}: the ok piece is ${want}`, !!info && info.pieces[0].color === want, info && info.pieces[0].color);

    // 5. It follows the legend
    await E(`document.getElementById('m1').setAttribute('data-ins-value', '50')`);
    await b.sleep(50);
    info = await bar();
    ok(`${tag}: a changed value redraws the shares (50, 40, 15, rest 0 is gone)`, !!info && info.pieces.length === 3 && widthsOk(info, [50, 40, 15]), info && info.pieces.length);
    await E(`document.getElementById('m1').setAttribute('data-ins-value', '25')`);
    await E(`document.getElementById('m2').hidden = true`);
    await b.sleep(50);
    info = await bar();
    ok(`${tag}: a hidden part leaves the bar and the legend`, !!info && info.pieces.length === 3 && widthsOk(info, [25, 15, 60]) && await E(`getComputedStyle(document.getElementById('m2')).display`) === 'none', info && info.pieces.length);
    await E(`document.getElementById('m').setAttribute('data-ins-max', '')`);
    await b.sleep(50);
    info = await bar();
    ok(`${tag}: without data-ins-max there is no rest piece`, !!info && info.pieces.length === 2 && !info.pieces.some((p) => p.rest), info && info.pieces.length);

    // 6. Size
    await E(`document.getElementById('m').classList.add('ins-meter--lg')`);
    info = await bar();
    ok(`${tag}: ins-meter--lg makes the bar 12px`, !!info && info.height === 12, info && info.height);

    // 7. The icon with a share
    let s = await iconStyle();
    ok(`${tag}: the ring takes no room (icon box stays 24x24)`, s.w === 24 && s.h === 24, `${s.w}x${s.h}`);
    ok(`${tag}: the icon shrinks to 0.6`, s.svgScale === '0.6', s.svgScale);
    ok(`${tag}: the ring shows, turns and is at 40`, s.opacity === '1' && s.name === 'ins-spin' && s.v === '40', `${s.opacity} ${s.name} ${s.v}`);

    // 8. It eases to a new share and never draws less than the shortest arc
    await setIcon(`pi.setAttribute('aria-valuenow', '80')`);
    await b.sleep(80);
    s = await iconStyle();
    ok(`${tag}: the fill is on its way to 80, not there yet`, Number(s.v) > 40 && Number(s.v) < 80, s.v);
    await b.sleep(420);
    s = await iconStyle();
    ok(`${tag}: aria-valuenow 80 fills to 80`, s.v === '80', s.v);
    await setIcon(`pi.setAttribute('aria-valuenow', '5')`);
    await b.sleep(500);
    s = await iconStyle();
    ok(`${tag}: aria-valuenow 5 still draws the shortest arc (12)`, s.v === '12', s.v);

    // 9. No share
    await setIcon(`pi.removeAttribute('aria-valuenow')`);
    await b.sleep(500);
    s = await iconStyle();
    ok(`${tag}: no share turns a quarter arc, faster`, s.v === '25' && s.duration === '0.7s', `${s.v} ${s.duration}`);

    // 10. Effects off: the filling ring stops, the waiting arc keeps turning and nothing eases
    await setIcon(`pi.setAttribute('aria-valuenow', '40'); document.documentElement.setAttribute('data-ins-fx', 'off')`);
    await b.sleep(100);
    s = await iconStyle();
    ok(`${tag} fx off: the filling ring does not turn`, s.name === 'none', s.name);
    ok(`${tag} fx off: the fill and the shrink do not ease`, /^0s(, 0s)*$/.test(s.transition) && await E(`getComputedStyle(document.getElementById('pi').firstElementChild).transitionDuration`) === '0s', s.transition);
    await setIcon(`pi.removeAttribute('aria-valuenow')`);
    await b.sleep(100);
    s = await iconStyle();
    ok(`${tag} fx off: the waiting arc keeps turning`, s.name === 'ins-spin' && s.count === 'infinite', `${s.name} ${s.count}`);
    await E(`document.documentElement.removeAttribute('data-ins-fx')`);

    // 11. Reduced motion: nothing turns
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await b.sleep(100);
    s = await iconStyle();
    ok(`${tag} reduced motion: the arc does not repeat`, s.count === '1', s.count);
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

    // 12. Done
    await setIcon(`pi.removeAttribute('aria-busy')`);
    await b.sleep(500);
    s = await iconStyle();
    ok(`${tag}: without aria-busy the ring is gone and the icon is full size`, s.opacity === '0' && (s.svgScale === '1' || s.svgScale === 'none'), `${s.opacity} ${s.svgScale}`);
  }
}

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
