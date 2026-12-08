// A link that closes its dialog or menu still goes where it points; a dialog that opens on a choice starts at the chosen item.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);
await E(`(() => {
  const f = document.createElement('div');
  f.innerHTML = ${JSON.stringify(`
<button class="ins-btn" id="df-open" data-ins-dialog="#df-dlg">فتح</button>
<dialog class="ins-dialog" id="df-dlg"><div class="ins-dialog-body"><a id="df-go" href="#df-far" data-ins-dismiss>اذهب</a> <a id="df-hash" href="#" data-ins-dismiss>إغلاق</a></div></dialog>
<details class="ins-pop" id="df-menu"><summary class="ins-btn">قائمة</summary><div class="ins-pop-body"><a class="ins-pop-item" id="df-row" href="#df-far" data-ins-dismiss>اذهب</a></div></details>
<div id="df-far" style="margin-block-start:3000px">الهدف</div>`)};
  while (f.firstChild) document.body.appendChild(f.firstChild);
  Insiyab.init(document); return 0; })()`);
await b.sleep(300);

const reset = async () => {
  await E(`(() => { history.replaceState(null, '', location.pathname); window.scrollTo({ top: 0, behavior: 'instant' }); document.activeElement && document.activeElement.blur(); return 0; })()`);
  await b.sleep(500);
};
const state = () => E(`(() => ({ hash: location.hash, dlg: document.getElementById('df-dlg').open, menu: document.getElementById('df-menu').open,
  far: document.getElementById('df-far').getBoundingClientRect().top, vh: innerHeight, focus: document.activeElement && document.activeElement.id }))()`);

// 1. A dialog link that leads somewhere is followed, and focus does not jump back to the opener.
await b.click('#df-open');
await b.sleep(400);
await b.click('#df-go');
await b.sleep(800);
let s = await state();
ok('followed link: the hash changed', s.hash === '#df-far', s.hash);
ok('followed link: the dialog closed', !s.dlg);
ok('followed link: the target is in view', s.far >= 0 && s.far <= s.vh, `top ${Math.round(s.far)} of ${s.vh}`);
ok('followed link: focus was not handed back to the opener', s.focus !== 'df-open', s.focus);

// 2. A bare "#" only closes, and focus goes back.
await reset();
await b.click('#df-open');
await b.sleep(400);
await b.click('#df-hash');
await b.sleep(600);
s = await state();
ok('bare #: the hash stays empty', s.hash === '', JSON.stringify(s.hash));
ok('bare #: the dialog closed', !s.dlg);
ok('bare #: focus is back on the opener', s.focus === 'df-open', s.focus);

// 3. A menu row that leads somewhere is followed and its menu closes.
await reset();
await b.click('#df-menu > summary');
await b.sleep(400);
await b.click('#df-row');
await b.sleep(600);
s = await state();
ok('menu link: the hash changed', s.hash === '#df-far', s.hash);
ok('menu link: the menu closed', !s.menu);

// 4. First focus in a dialog that opens on a choice.
const cases = [
  ['seg', `<div class="ins-seg"><button id="s1">1</button><button id="s2" class="is-active" aria-pressed="true">2</button><button id="s3">3</button></div>`, 's2'],
  ['radio', `<input type="radio" name="ffr" id="r1"><input type="radio" name="ffr" id="r2" checked>`, 'r2'],
  ['tab', `<div role="tablist"><button role="tab" id="t1" aria-selected="false">1</button><button role="tab" id="t2" aria-selected="true">2</button><button role="tab" id="t3" aria-selected="false">3</button></div>`, 't2'],
  ['close first', `<button class="ins-close" id="x" data-ins-dialog-close aria-label="إغلاق"></button><input type="radio" name="ffr" id="r1"><input type="radio" name="ffr" id="r2" checked>`, 'x'],
  ['autofocus', `<input type="radio" name="ffr" id="r1" autofocus><input type="radio" name="ffr" id="r2" checked>`, 'r1'],
];
await reset();
for (const [i, [name, body, want]] of cases.entries()) {
  const id = `ff-${i + 1}`;
  await E(`(() => { const d = document.createElement('dialog'); d.className = 'ins-dialog'; d.id = ${JSON.stringify(id)};
    d.innerHTML = '<div class="ins-dialog-body">' + ${JSON.stringify(body)} + '</div>'; document.body.appendChild(d); Insiyab.dialog('#' + ${JSON.stringify(id)}, 'open'); return 0; })()`);
  await b.sleep(300);
  const got = await E(`document.activeElement && document.activeElement.id`);
  ok(`first focus, ${name}: lands on ${want}`, got === want, got);
  await E(`Insiyab.dialog('#' + ${JSON.stringify(id)}, 'close'); document.getElementById(${JSON.stringify(id)}).remove(); 0`);
  await b.sleep(150);
}

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
