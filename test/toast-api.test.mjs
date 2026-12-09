// toast() with options: an id back, its own duration, a button in it, replacing by id, dismissing by id, an error announced at once; and toast(message, tone) still as it was.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1200, 900);
await b.goto(`${BASE}/test/fixtures/components.html`);
await b.mouseTo(5, 890);
const clear = () => E(`document.querySelectorAll('.ins-toast').forEach((t) => t.remove()); 0`);

const legacy = await E(`(() => { const t = Insiyab.toast('حُفظ', 'ok'); return { el: t instanceof HTMLElement, ok: t.classList.contains('ins-alert--ok'), id: t.id, role: t.getAttribute('role') }; })()`);
ok('legacy: toast(message, tone) still gives back the element', legacy.el && legacy.ok, JSON.stringify(legacy));
ok('legacy: which now carries an id', /^ins-toast-\d+$/.test(legacy.id), legacy.id);
ok('legacy: a polite toast is not an alert', legacy.role === null);
ok('hold: five seconds by default, from a token', (await E(`getComputedStyle(document.querySelector('.ins-toast')).animationDelay`)) === '0s, 5s');
await clear();

const id = await E(`Insiyab.toast('تعذّر الحفظ', { tone: 'bad' })`);
ok('options: toast(message, { tone }) gives back an id', typeof id === 'string' && (await E(`document.getElementById(${JSON.stringify(id)}).classList.contains('ins-alert--bad')`)), id);
ok('error: announced at once (role="alert") inside the polite strip', (await E(`document.getElementById(${JSON.stringify(id)}).getAttribute('role')`)) === 'alert' &&
  (await E(`document.querySelector('.ins-toasts').getAttribute('aria-live')`)) === 'polite');
await clear();

await E(`Insiyab.toast('جارٍ الحفظ…', { id: 'save', duration: 0 }); Insiyab.toast('حُفظ', { id: 'save', tone: 'ok' }); 0`);
ok('id: a second toast with the same id replaces the first', (await E(`document.querySelectorAll('.ins-toast').length`)) === 1 &&
  (await E(`document.getElementById('save').textContent.includes('حُفظ') && document.getElementById('save').classList.contains('ins-alert--ok')`)));
await clear();

await E(`Insiyab.toast('قصيرة', { id: 'short', duration: 300 }); 0`);
ok('duration: written on the toast', (await E(`document.getElementById('short').style.getPropertyValue('--ins-toast-hold')`)) === '300ms');
await b.sleep(900);
ok('duration: and it is gone after it', (await E(`!document.getElementById('short')`)));

await E(`Insiyab.toast('تبقى', { id: 'stay', duration: 0 }); 0`);
ok('duration 0: it stays (the in animation only)', (await E(`getComputedStyle(document.getElementById('stay')).animationName`)) === 'ins-toast-in' &&
  (await E(`document.getElementById('stay').classList.contains('ins-toast--sticky')`)));
ok('dismiss(id): takes it away', (await E(`Insiyab.toast.dismiss('stay')`)) === true);
await b.sleep(500);
ok('dismiss(id): and it leaves the page', await E(`!document.getElementById('stay')`));
ok('dismiss(id): an id that is not there is false', (await E(`Insiyab.toast.dismiss('nothing')`)) === false);

await E(`window.__undo = null; Insiyab.toast('حُذف', { id: 'del', duration: 0, action: { label: 'تراجع', run: (e, id) => { window.__undo = id; } } }); 0`);
const act = await E(`(() => { const a = document.querySelector('#del .ins-toast-action'); return a && { text: a.textContent, type: a.type }; })()`);
ok('action: a button in the toast', act && act.text === 'تراجع' && act.type === 'button', JSON.stringify(act));
await b.hover('#del');
await b.sleep(100);
ok('hover: the toast holds while the pointer is on it', (await E(`getComputedStyle(document.getElementById('del')).animationPlayState`)) === 'paused');
await b.click('#del .ins-toast-action');
ok('action: its run is called with the toast\'s id', (await E(`window.__undo`)) === 'del');
await b.sleep(500);
ok('action: and the toast goes', await E(`!document.getElementById('del')`));

await E(`Insiyab.toast('أ', { duration: 0 }); Insiyab.toast('ب', { duration: 0 }); 0`);
ok('dismiss(): with nothing, every toast goes', (await E(`Insiyab.toast.dismiss()`)) === true);
await b.sleep(500);
ok('dismiss(): none left', (await E(`document.querySelectorAll('.ins-toast').length`)) === 0);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
