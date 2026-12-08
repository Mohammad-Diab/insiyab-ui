// The picture viewer: the framed dialog keeps its size while the wheel, keys and buttons zoom about a point; the fill layout zooms on a tap and a pinch; touch hides the zoom buttons; focus comes back.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
const near = (a, c, tol = 1) => Math.abs(a - c) <= tol;

const stage = () => E('(() => { const s = document.querySelector(".ins-picture-stage"), r = s.getBoundingClientRect(), i = s.querySelector("img").getBoundingClientRect(), d = document.querySelector("dialog.ins-picture").getBoundingClientRect(); return { sw: r.width, sh: r.height, sl: r.left, st: r.top, il: i.left, it: i.top, iw: i.width, ih: i.height, dw: d.width, dh: d.height, pct: document.querySelector(".ins-picture-pct").textContent, active: document.activeElement.className }; })()');
const state = () => E('(() => { const d = document.querySelector("dialog.ins-picture"); return { open: !!d && d.open, modal: !!d && d.matches(":modal"), ready: !!d && d.classList.contains("is-ready"), count: document.querySelectorAll("dialog.ins-picture").length, activeId: document.activeElement.id }; })()');

async function open(sel) { await b.click(sel); await b.sleep(700); }
async function closeEsc() { await b.key('Escape'); await b.sleep(600); }

await b.size(1440, 1000);

for (const dir of ['rtl', 'ltr']) {
  await b.goto(`${BASE}/test/fixtures/picture.html`);
  await E(`document.documentElement.setAttribute('dir', '${dir}')`);
  await b.mouseTo(5, 990);
  const tag = dir;

  // 1: the framed dialog opens fitted and takes the focus on its stage.
  await open('#p1');
  let st = await state(), s = await stage();
  ok(`${tag}: a modal dialog.ins-picture is open and ready`, st.open && st.modal && st.ready, JSON.stringify(st));
  ok(`${tag}: the stage is 720x500`, near(s.sw, 720) && near(s.sh, 500), `${s.sw}x${s.sh}`);
  ok(`${tag}: the picture is fitted and centred`, near(s.iw, 720) && near(s.ih, 480) && near(s.it - s.st, 10), `${s.iw}x${s.ih} top ${s.it - s.st}`);
  ok(`${tag}: it reads 30%`, s.pct === '30%', s.pct);
  ok(`${tag}: the stage has the focus`, s.active.includes('ins-picture-stage'), s.active);
  const size0 = { w: s.dw, h: s.dh };

  // 2: keys zoom about the centre, never change the dialog, and the arrows move the way they point.
  await b.key('+'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: + zooms to 38%`, s.pct === '38%', s.pct);
  ok(`${tag}: the dialog keeps its size while zoomed`, near(s.dw, size0.w, .5) && near(s.dh, size0.h, .5), `${s.dw}x${s.dh} vs ${size0.w}x${size0.h}`);
  await b.key('0'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: 0 fits again`, s.pct === '30%', s.pct);
  await b.key('1'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: 1 shows the own size`, s.pct === '100%' && near(s.iw, 2400), `${s.pct} ${s.iw}`);
  ok(`${tag}: the dialog keeps its size at 100%`, near(s.dw, size0.w, .5) && near(s.dh, size0.h, .5), `${s.dw}x${s.dh}`);
  let before = s;
  await b.key('ArrowLeft'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: ArrowLeft moves the picture 48px to the left`, near(before.il - s.il, 48), `${before.il - s.il}`);
  before = s;
  await b.key('ArrowRight'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: ArrowRight moves it 48px to the right`, near(s.il - before.il, 48), `${s.il - before.il}`);
  before = s;
  await b.key('ArrowDown'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: ArrowDown moves it 48px down`, near(s.it - before.it, 48), `${s.it - before.it}`);

  // 3: a wheel notch zooms about the pointer.
  await b.key('0'); await b.sleep(300);
  before = await stage();
  const px = 100, py = 100;
  const bx = (px - (before.il - before.sl)) / (before.iw / 2400), by = (py - (before.it - before.st)) / (before.iw / 2400);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: before.sl + px, y: before.st + py, deltaX: 0, deltaY: -100 });
  await b.sleep(100);
  s = await stage();
  const ax = (px - (s.il - s.sl)) / (s.iw / 2400), ay = (py - (s.it - s.st)) / (s.iw / 2400);
  ok(`${tag}: a wheel notch up zooms to 38%`, s.pct === '38%', s.pct);
  ok(`${tag}: the point under the pointer stayed`, near(ax, bx) && near(ay, by), `x ${bx.toFixed(1)} -> ${ax.toFixed(1)}, y ${by.toFixed(1)} -> ${ay.toFixed(1)}`);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: before.sl + px, y: before.st + py, deltaX: 0, deltaY: 100 });
  await b.sleep(100);
  s = await stage();
  ok(`${tag}: a wheel notch down returns to the fit`, s.pct === '30%', s.pct);

  // 4: the zoom buttons.
  const pctBefore = parseInt((await stage()).pct, 10);
  await b.click('.ins-picture-in'); await b.sleep(300);
  s = await stage();
  ok(`${tag}: the zoom-in button grows the zoom`, parseInt(s.pct, 10) > pctBefore, `${pctBefore} -> ${s.pct}`);
  const toggleText = () => E('document.querySelector(".ins-picture-toggle").textContent');
  ok(`${tag}: zoomed, the toggle is not 1:1`, (await toggleText()) !== '1:1', await toggleText());
  for (let i = 0; i < 4 && (await toggleText()) !== '1:1'; i++) { await b.click('.ins-picture-toggle'); await b.sleep(300); }
  s = await stage();
  ok(`${tag}: the toggle fits it again and reads 1:1`, (await toggleText()) === '1:1' && s.pct === '30%', `${await toggleText()} ${s.pct}`);
  ok(`${tag}: zoom-out is off while fitted`, await E('document.querySelector(".ins-picture-out").disabled'));

  // 5: Escape closes, focus returns to the button, the dialog leaves the DOM.
  await closeEsc();
  st = await state();
  ok(`${tag}: Escape closes the viewer and removes it`, !st.open && st.count === 0, JSON.stringify(st));
  ok(`${tag}: focus is back on the button`, st.activeId === 'p1', st.activeId);

  // 6: an outside press closes it.
  await open('#p1');
  await b.mouse(5, 5); await b.sleep(600);
  st = await state();
  ok(`${tag}: an outside press closes it`, !st.open && st.count === 0, JSON.stringify(st));
  ok(`${tag}: focus is back on the button after an outside press`, st.activeId === 'p1', st.activeId);

  // The cross closes it, and a second opening starts fitted again.
  await open('#p1');
  await b.key('1'); await b.sleep(300);
  await b.click('.ins-picture .ins-close'); await b.sleep(600);
  st = await state();
  ok(`${tag}: the cross closes it`, !st.open && st.count === 0, JSON.stringify(st));
  ok(`${tag}: focus is back on the button after the cross`, st.activeId === 'p1', st.activeId);
  await open('#p1');
  s = await stage();
  ok(`${tag}: a second opening starts fitted`, s.pct === '30%' && near(s.iw, 720), `${s.pct} ${s.iw}`);
  await closeEsc();

  // 7: the fill layout zooms on a click and fits on the next.
  await open('#p2');
  s = await stage();
  ok(`${tag}: fill: the dialog is 1344x904`, near(s.dw, 1344) && near(s.dh, 904), `${s.dw}x${s.dh}`);
  const fit = Math.min(s.sw / 2400, s.sh / 1600);
  ok(`${tag}: fill: it opens fitted`, near(parseInt(s.pct, 10), Math.round(fit * 100)), `${s.pct} fit ${(fit * 100).toFixed(1)}`);
  await b.mouse(s.sl + s.sw / 2, s.st + s.sh / 2); await b.sleep(400);
  s = await stage();
  const want = Math.max(2.5 * fit, 1) * 100;
  ok(`${tag}: fill: a click zooms to 2.5x the fit (at least own size)`, near(parseInt(s.pct, 10), want, 1), `${s.pct} want ${want.toFixed(1)}`);
  await b.mouse(s.sl + s.sw / 2, s.st + s.sh / 2); await b.sleep(400);
  s = await stage();
  ok(`${tag}: fill: a second click fits again`, near(parseInt(s.pct, 10), Math.round(fit * 100)), `${s.pct}`);
  await closeEsc();

  // 8: a link opens the viewer instead of the file.
  const path0 = await E('location.pathname');
  await open('#p3');
  st = await state();
  ok(`${tag}: a link opens the viewer and the page stays`, st.open && (await E('location.pathname')) === path0, JSON.stringify(st));
  await closeEsc();

  // 9: an empty attribute on a button does nothing.
  await b.click('#p4'); await b.sleep(400);
  st = await state();
  ok(`${tag}: an empty picture on a button opens nothing`, st.count === 0, JSON.stringify(st));
}

// A window resized while the framed viewer is open: the stage stays inside the dialog and the picture fits again.
await b.goto(`${BASE}/test/fixtures/picture.html`);
await b.mouseTo(5, 990);
await open('#p1');
await b.size(560, 700); await b.sleep(400);
const fit = () => E('(() => { const d = document.querySelector("dialog.ins-picture").getBoundingClientRect(), s = document.querySelector(".ins-picture-stage").getBoundingClientRect(); return { inside: s.left >= d.left - 1 && s.right <= d.right + 1 && s.bottom <= d.bottom + 1, sw: s.width, sh: s.height, pct: parseInt(document.querySelector(".ins-picture-pct").textContent, 10) }; })()');
let rz = await fit();
ok('resize: a narrower window keeps the stage inside the dialog and refits the picture', rz.inside && rz.sw < 720 && rz.pct < 30, JSON.stringify(rz));
await b.size(1440, 380); await b.sleep(400);
rz = await fit();
ok('resize: a shorter window keeps the stage inside the dialog', rz.inside && rz.sh < 500, JSON.stringify(rz));
await b.size(1440, 1000); await b.sleep(400);
rz = await fit();
ok('resize: back to the first size the stage and the fit return', rz.inside && near(rz.sw, 720) && near(rz.sh, 500) && rz.pct === 30, JSON.stringify(rz));
await closeEsc();

// With effects off the picture fades in and glides with no transition.
await E(`document.documentElement.setAttribute('data-ins-fx', 'off')`);
await open('#p1');
await b.key('+'); await b.sleep(30);
const fxOff = await E('getComputedStyle(document.querySelector(".ins-picture-img")).transitionDuration');
ok('effects off: the picture has no transition', fxOff === '0s', fxOff);
await closeEsc();
await E(`document.documentElement.removeAttribute('data-ins-fx')`);

// 10: touch hides the zoom buttons and a pinch zooms.
await b.goto(`${BASE}/test/fixtures/picture.html`);
await b.mouseTo(5, 990);
await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
const c2 = await E('(() => { const r = document.getElementById("p2").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()');
await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c2.x, y: c2.y, id: 1 }] });
await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await b.sleep(700);
let touchInfo = await E('(() => { const d = document.querySelector("dialog.ins-picture"); return d ? { touch: d.classList.contains("ins-picture--touch"), zoom: getComputedStyle(d.querySelector(".ins-picture-zoom")).display } : null; })()');
ok('touch: the dialog opens with ins-picture--touch and no zoom buttons', !!touchInfo && touchInfo.touch && touchInfo.zoom === 'none', JSON.stringify(touchInfo));
let s = await stage();
const mx = s.sl + s.sw / 2, my = s.st + s.sh / 2, pct0 = parseInt(s.pct, 10);
const pts = (gap) => [{ x: mx - gap / 2, y: my, id: 1 }, { x: mx + gap / 2, y: my, id: 2 }];
await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(100) });
for (let i = 1; i <= 5; i++) {
  await b.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(100 + (200 * i) / 5) });
  await b.sleep(40);
}
await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await b.sleep(300);
s = await stage();
ok('touch: a pinch grows the zoom', parseInt(s.pct, 10) > pct0, `${pct0}% -> ${s.pct}`);
await b.key('Escape'); await b.sleep(600);
await b.send('Emulation.setTouchEmulationEnabled', { enabled: false });

// 11: below 600px the framed viewer uses the fill layout.
await b.size(390, 844);
await b.goto(`${BASE}/test/fixtures/picture.html`);
await b.mouseTo(5, 830);
await open('#p1');
const nar = await E('(() => { const d = document.querySelector("dialog.ins-picture"), r = d.getBoundingClientRect(); return { fill: d.classList.contains("ins-picture--fill"), w: r.width, h: r.height }; })()');
ok('narrow: the framed viewer uses the fill layout over the whole window', nar.fill && near(nar.w, 390) && near(nar.h, 844), JSON.stringify(nar));
await closeEsc();
await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/picture.html`);

// 12: the API returns a promise that settles on close.
await E('Insiyab.viewPicture("../../demo/assets/picture-sample.svg", { title: "ع" }).then(() => { window.__closed = true; }); 0');
await b.sleep(600);
ok('api: the title reads as given', (await E('document.querySelector(".ins-picture .ins-dialog-title").textContent')) === 'ع');
await b.key('Escape'); await b.sleep(200);
ok('api: the promise settles on close', (await E('window.__closed')) === true);
await b.sleep(500);

// 13: dark mode keeps the stage on the wash.
await E(`document.documentElement.setAttribute('data-ins-theme', 'dark')`);
await b.sleep(300);
await open('#p1');
const dark = await E('(() => { const p = document.createElement("div"); p.style.background = "var(--ins-wash-1)"; document.body.appendChild(p); const want = getComputedStyle(p).backgroundColor; p.remove(); return { want, got: getComputedStyle(document.querySelector(".ins-picture-stage")).backgroundColor }; })()');
ok('dark: the stage background is the resolved --ins-wash-1', dark.want === dark.got && dark.got !== '', JSON.stringify(dark));
await closeEsc();

// 14: nothing logged.
ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
