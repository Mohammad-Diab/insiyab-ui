// Touch density (44px controls on a coarse pointer, or by data-ins-density) and the pill and badge tones: the carriers, the category tones in both themes, and a tone of the page's own.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1200, 900);
await b.goto(`${BASE}/test/fixtures/components.html`);
await b.mouseTo(5, 890);

await E(`(() => {
  const s = document.createElement('style');
  s.textContent = ':root { --app-rose: #9F1239; --app-rose-bg: rgba(225, 29, 72, .10); --app-rose-bd: rgba(225, 29, 72, .20); }' +
    ':root[data-ins-theme="dark"] { --app-rose: #FDA4AF; --app-rose-bg: rgba(225, 29, 72, .18); --app-rose-bd: rgba(225, 29, 72, .28); }' +
    '.tone-rose { --ins-mark: var(--app-rose); --ins-mark-bg: var(--app-rose-bg); --ins-mark-bd: var(--app-rose-bd); }';
  document.head.appendChild(s);
  const m = document.createElement('section'); m.id = 'dt'; m.style.cssText = 'position:relative;z-index:5;background:#fff;padding:1rem';
  m.innerHTML =
    '<button class="ins-btn" id="b-md">حفظ</button> <button class="ins-btn ins-btn--sm" id="b-sm">حفظ</button> ' +
    '<button class="ins-btn ins-btn--icon" id="b-ico" aria-label="x">×</button> <button class="ins-close" id="b-x" aria-label="إغلاق"></button>' +
    '<nav class="ins-pagination"><a class="ins-page" id="b-page" href="#">2</a></nav>' +
    '<div class="ins-pop-body" style="position:static;display:block"><button class="ins-pop-item" id="b-item" role="menuitem">تصدير</button></div>' +
    '<div data-ins-density="compact" id="compact"><button class="ins-btn" id="c-md">حفظ</button><button class="ins-btn ins-btn--sm" id="c-sm">حفظ</button></div>' +
    '<span class="ins-pill" id="p-none">أ</span> <span class="ins-pill ins-pill--ok" id="p-ok">ب</span> <span class="ins-pill ins-pill--cat-3" id="p-cat">ج</span> ' +
    '<span class="ins-pill tone-rose" id="p-rose">د</span> <span class="ins-pill ins-pill--ok tone-rose" id="p-both">هـ</span> ' +
    '<span class="ins-badge" id="g-none">1</span> <span class="ins-badge ins-badge--ok" id="g-ok">2</span> <span class="ins-badge ins-badge--cat-3" id="g-cat">3</span>';
  document.body.prepend(m); return 0; })()`);

const h = (id) => E(`document.getElementById('${id}').offsetHeight`);
const w = (id) => E(`document.getElementById('${id}').offsetWidth`);
const desk = { md: await h('b-md'), sm: await h('b-sm'), ico: await w('b-ico'), x: await h('b-x'), page: await h('b-page'), item: await h('b-item') };
ok('desk: the sizes are the ones they always were', desk.md === 38 && desk.sm === 30 && desk.ico === 38 && desk.x === 30 && desk.page === 34, JSON.stringify(desk));

await E(`document.documentElement.setAttribute('data-ins-density', 'touch'); 0`);
const touch = { md: await h('b-md'), sm: await h('b-sm'), ico: await w('b-ico'), x: await h('b-x'), page: await h('b-page'), item: await h('b-item') };
ok('touch: buttons, small buttons, icon buttons and the close button are 44px', touch.md === 44 && touch.sm === 44 && touch.ico === 44 && touch.x === 44, JSON.stringify(touch));
ok('touch: a pagination page and a menu item too', touch.page === 44 && touch.item >= 44, JSON.stringify(touch));
ok('touch: a compact part of the page keeps the desk sizes', (await h('c-md')) === 38 && (await h('c-sm')) === 30);
await E(`document.documentElement.removeAttribute('data-ins-density'); 0`);
ok('touch: off again', (await h('b-md')) === 38);

await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'pointer', value: 'coarse' }, { name: 'any-pointer', value: 'coarse' }] });
const coarse = await E(`matchMedia('(pointer: coarse)').matches`);
if (coarse) {
  ok('coarse pointer: 44px with nothing asked', (await h('b-md')) === 44 && (await h('b-sm')) === 44, await h('b-md'));
  await E(`document.documentElement.setAttribute('data-ins-density', 'compact'); 0`);
  ok('coarse pointer: data-ins-density="compact" on <html> keeps the desk sizes', (await h('b-md')) === 38 && (await h('b-sm')) === 30);
  await E(`document.documentElement.removeAttribute('data-ins-density'); 0`);
} else {
  console.log('note  this Chrome cannot emulate a coarse pointer; the media query is checked as text instead');
  ok('coarse pointer: the stylesheet asks for 44px under (pointer: coarse)', await E(`[...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.media && r.media.mediaText === '(pointer: coarse)' && r.cssText.includes('--ins-ctl-h: 44px')); } catch (e) { return false; } })`));
}
await b.send('Emulation.setEmulatedMedia', { features: [] });

const look = (id) => E(`(() => { const c = getComputedStyle(document.getElementById('${id}')); return { color: c.color, bg: c.backgroundColor, bd: c.borderTopColor }; })()`);
const probe = (css) => E(`(() => { const p = document.createElement('i'); p.style.color = ${JSON.stringify(css)}; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })()`);
const tok = (name) => E(`getComputedStyle(document.documentElement).getPropertyValue('${name.startsWith('app-') ? '--' : '--ins-'}${name}').trim()`);

for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(350);
  const none = await look('p-none'), okp = await look('p-ok'), cat = await look('p-cat'), rose = await look('p-rose'), both = await look('p-both');
  ok(`${theme}: a pill with no tone is muted, as before`, none.color === (await probe(await tok('tone-mute'))) && none.bg === (await probe(await tok('tone-mute-bg'))), JSON.stringify(none));
  ok(`${theme}: a toned pill paints its triad`, okp.color === (await probe(await tok('tone-ok'))) && okp.bg === (await probe(await tok('tone-ok-bg'))) && okp.bd === (await probe(await tok('tone-ok-bd'))), JSON.stringify(okp));
  ok(`${theme}: a category pill takes the category's ink and fill`, cat.color === (await probe(await tok('cat-3-ink'))) && cat.bg === (await probe(await tok('cat-3-bg'))), JSON.stringify(cat));
  ok(`${theme}: a tone of the page's own, from its tokens`, rose.color === (await probe(await tok('app-rose'))) && rose.bg === (await probe(await tok('app-rose-bg'))), JSON.stringify(rose));
  ok(`${theme}: the page's own tone wins over a library one on the same pill`, both.color === rose.color && both.bg === rose.bg);
  const gNone = await look('g-none'), gOk = await look('g-ok'), gCat = await look('g-cat');
  ok(`${theme}: a badge with no tone keeps the brand's tint`, gNone.bg === (await probe(await tok('tone-brand-bg'))), JSON.stringify(gNone));
  ok(`${theme}: toned badges their own`, gOk.bg === (await probe(await tok('tone-ok-bg'))) && gCat.bg === (await probe(await tok('cat-3-bg'))));
  if (theme === 'dark') ok('dark: badges keep the light ink they always had', gCat.color === (await probe(await tok('text-1'))));
  else ok('light: a category badge reads in its ink', gCat.color === (await probe(await tok('cat-3-ink'))));
}
await E(`Insiyab.theme('system'); 0`);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
