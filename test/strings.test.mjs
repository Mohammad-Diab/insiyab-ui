// Insiyab.strings(): the library's own words replaced per language, a language added from English, and a plugin's words reached under its name.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1200, 900);
await b.goto(`${BASE}/test/fixtures/notify.html`);

ok('read: Insiyab.strings(lang) gives the set in use', (await E(`Insiyab.strings('ar').ok`)) === 'تأكيد' && (await E(`Insiyab.strings('en').cancel`)) === 'Cancel');
ok('read: a language nobody gave is null', (await E(`Insiyab.strings('fr')`)) === null);

await E(`Insiyab.strings('ar', { ok: 'نعم', cancel: 'لا' }); window.__answer = null; Insiyab.confirm('متأكد؟').then((v) => { window.__answer = v; }); 0`);
await b.sleep(300);
const buttons = await E(`[...document.querySelectorAll('dialog[open] button')].map((x) => x.textContent.trim())`);
ok('core: the confirmation speaks the words given', buttons.includes('نعم') && buttons.includes('لا'), JSON.stringify(buttons));
await b.key('Escape');
await b.sleep(300);
ok('core: and still answers', (await E(`window.__answer`)) === false);

await E(`Insiyab.strings('en', { choose: 'Pick a day' }); (() => {
  const g = document.createElement('div'); g.lang = 'en'; g.className = 'ins-input-group'; g.id = 'en-date';
  g.innerHTML = '<input class="ins-input" type="date" data-ins-date value="2026-09-30">';
  document.querySelector('main').appendChild(g); Insiyab.init(g); return 0; })()`);
ok('core: a date field built after the call names its button with it', (await E(`document.querySelector('#en-date .ins-date-btn').getAttribute('aria-label')`)) === 'Pick a day');
ok('core: the other language is untouched', (await E(`Insiyab.strings('ar').choose`)) === 'اختر تاريخًا');

await E(`Insiyab.strings('fr', { ok: 'Valider' }); 0`);
ok('new language: starts as English and takes the words given', (await E(`Insiyab.strings('fr').ok`)) === 'Valider' && (await E(`Insiyab.strings('fr').cancel`)) === 'Cancel');
ok('new language: a full tag is read by its first two letters', (await E(`Insiyab.strings('fr-CA') === Insiyab.strings('fr')`)) === true);

await E(`Insiyab.strings('ar', { notify: { unread: 'جديد' } }); (() => {
  const d = document.createElement('div');
  d.innerHTML = '<details class="ins-pop ins-notify" data-ins-notify id="nx"><summary class="ins-island ins-island--icon" aria-label="التنبيهات"><svg class="ico" viewBox="0 0 24 24"></svg></summary>' +
    '<div class="ins-pop-body ins-notify-body"><ul class="ins-list ins-notify-list"><li class="ins-list-item" data-ins-unread id="nx1"><span class="ins-list-text"><span class="ins-list-title">أ</span></span></li></ul></div></details>';
  document.querySelector('main').appendChild(d); Insiyab.init(d); return 0; })()`);
ok('plugin: its words under its name reach it', (await E(`document.querySelector('#nx1 .ins-notify-flag').textContent`)) === 'جديد');
ok('plugin: the words it was not given stay its own', (await E(`Insiyab.words(document.getElementById('nx'), { ar: { a: 1, unread: 'x' }, en: { a: 2 } }, 'notify')`))?.a === 1);
ok('plugin: in a language without its own table, English', (await E(`Insiyab.words(document.getElementById('en-date'), { ar: { a: 1 }, en: { a: 2 } }, 'none').a`)) === 2);
ok('plugin: the core key of the same name is not touched', (await E(`Insiyab.strings('ar').unread`)) === undefined);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
