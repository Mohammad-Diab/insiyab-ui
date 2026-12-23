// The React wrapper, @insiyab/react, in three parts:
//
//   parity     every example in test/fixtures/parity/ (copied from the docs) built
//              with the wrapper's components, and compared, once the core has built
//              both, with the example itself: element by element, attribute by
//              attribute, ids mapped by position.
//   hydration  the behaviour app rendered by react-dom/server and hydrated after the
//              core's own scan has been over the server's HTML, in Strict Mode, with
//              React's development build: any mismatch or warning is a console line.
//   behaviour  real clicks and keys on the hydrated app, read back from React state.
//
// Needs packages/react/node_modules (npm install there); without it the file skips.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
import { NORMALIZE } from './lib/parity.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PKG = join(ROOT, 'packages', 'react');
if (!existsSync(join(PKG, 'node_modules', 'react'))) {
  console.log('SKIP  packages/react has no node_modules; run npm install there');
  process.exit(0);
}
for (const script of ['build.mjs', 'test/build.mjs']) {
  const run = spawnSync(process.execPath, [join(PKG, script)], { cwd: PKG, encoding: 'utf8' });
  if (run.status !== 0) {
    console.log(`FAIL  ${script} builds  ${(run.stdout + run.stderr).trim().split('\n').slice(0, 12).join(' | ')}`);
    process.exit(1);
  }
}

const { ok, end } = suite();

const version = (p) => JSON.parse(readFileSync(p, 'utf8')).version;
ok('version: the same as the library’s', version(join(PKG, 'package.json')) === version(join(ROOT, 'package.json')), version(join(PKG, 'package.json')));

/* The tests themselves are typed against the package, so an API change that would
   break a user's code breaks here first. */
const tsc = spawnSync(process.execPath, [join(PKG, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', join(PKG, 'tsconfig.test.json')], { cwd: PKG, encoding: 'utf8' });
ok('types: the package and its tests type-check', tsc.status === 0, (tsc.stdout + tsc.stderr).trim().split('\n').slice(0, 3).join(' | '));

const b = await launch();
await b.size(1280, 900);
const E = (js) => b.evaluate(js);
const OUT = '/packages/react/test/out';

// ------------------------------------------------------------------ parity
await b.goto(`${BASE}${OUT}/parity.html`);
await E(`${NORMALIZE}; 0`);
const names = await E(`__react.cases`);
const settle = () => E(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(0), 120))))`);
let same = 0;
for (const name of names) {
  const expected = await E(`fetch('/test/fixtures/parity/${name}.html').then((r) => r.ok ? r.text() : null)`);
  if (expected == null) { ok(`parity: ${name} has a fixture`, false); continue; }
  await E(`(() => { const s = document.getElementById('stage'); s.innerHTML = '<div id="got"></div>'; __react.render(${JSON.stringify(name)}, document.getElementById('got')); return 0; })()`);
  await settle();
  const got = await E(`__normalize(document.getElementById('got'))`);
  await E(`__react.unmount(); document.getElementById('stage').innerHTML = ''; 0`);
  await E(`(() => { const s = document.getElementById('stage'); s.innerHTML = '<div id="want"></div>'; const w = document.getElementById('want'); w.innerHTML = ${JSON.stringify(expected)}; Insiyab.init(w); return 0; })()`);
  await settle();
  const want = await E(`__normalize(document.getElementById('want'))`);
  await E(`document.getElementById('stage').innerHTML = ''; 0`);
  let at = 0;
  while (at < got.length && at < want.length && got[at] === want[at]) at++;
  const equal = at === got.length && at === want.length;
  if (equal) same++;
  ok(`parity: ${name}`, equal, equal ? '' : `line ${at + 1}: react ${(got[at] ?? '(ends)').trim()}  |  docs ${(want[at] ?? '(ends)').trim()}`);
}
ok(`parity: every case compared (${same}/${names.length} the same)`, names.length >= 80, names.length);
ok('parity: no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
b.logs.length = 0;

// ------------------------------------------------------------------ hydration
await b.goto(`${BASE}${OUT}/ssr.html`);
for (let i = 0; i < 50 && !(await E(`!!window.__hydrated`)); i++) await b.sleep(100);
await b.sleep(400);
ok('hydration: the server-rendered app hydrates', await E(`!!window.__hydrated`));
ok('hydration: no mismatch, warning or error in Strict Mode', b.logs.length === 0, b.logs.join(' | '));
const built = await E(`(() => {
  const date = document.getElementById('date');
  return {
    date: date.type === 'text' && !date.name && document.querySelector('input[type=hidden][name=delivery]')?.value,
    dateBtn: !!date.closest('.ins-input-group').querySelector('.ins-date-btn'),
    phone: !!document.querySelector('#phone').closest('.ins-input-group').querySelector('.ins-phone-cc'),
    phoneHidden: document.querySelectorAll('input[type=hidden][name=mobile]').length,
    otp: document.querySelectorAll('#otp ~ .ins-otp-cells .ins-otp-cell').length,
    color: !!document.querySelector('#color').closest('.ins-input-group').querySelector('.ins-color-swatch'),
    file: !!document.querySelector('#files').parentNode.querySelector('.ins-file-zone'),
    tree: document.getElementById('tree').getAttribute('role'),
    car: document.querySelectorAll('#car .ins-carousel-dots button, #car .ins-carousel-dots > *').length,
    time: document.getElementById('rel').textContent,
    palette: !!document.querySelector('#pal .ins-palette-item'),
    toggle: document.getElementById('theme').getAttribute('aria-pressed')
  };
})()`);
ok('hydration: the date field is built, its name on the hidden ISO input', built.date === '2026-09-30' && built.dateBtn, JSON.stringify(built));
ok('hydration: phone, OTP, colour and file fields are built', built.phone && built.phoneHidden === 1 && built.otp === 4 && built.color && built.file, JSON.stringify(built));
ok('hydration: the tree, the carousel and the palette are built', built.tree === 'tree' && built.car === 3 && built.palette, JSON.stringify(built));
ok('hydration: the timeline plugin writes the relative time', built.time && built.time !== '٢ يناير', built.time);
ok('hydration: the theme toggle says which theme is showing', built.toggle === 'false' || built.toggle === 'true', built.toggle);

const parts1 = await E(`(() => {
  const busy = document.getElementById('busy'), icon = document.getElementById('picon');
  return {
    busy: busy.getAttribute('aria-busy') === 'true' && busy.getAttribute('aria-disabled') === 'true' && !!busy.querySelector(':scope > .ins-btn-spin'),
    dot: document.querySelectorAll('#dotted > .ins-dot').length,
    meter: document.querySelectorAll('#meter > .ins-meter-bar > .ins-meter-piece').length,
    icon: icon.getAttribute('role') + '/' + icon.style.getPropertyValue('--ins-value').trim(),
    ring: document.getElementById('ring').style.getPropertyValue('--ins-value').trim()
  };
})()`);
ok('hydration: a busy button is made busy once mounted, by the core', parts1.busy, JSON.stringify(parts1));
ok('hydration: the dot is the one React drew, the core adds none', parts1.dot === 1, JSON.stringify(parts1));
ok('hydration: the meter\'s bar is drawn by the core in the box React leaves it', parts1.meter === 3, JSON.stringify(parts1));
ok('hydration: the progress icon and the ring keep their value', parts1.icon === 'progressbar/40' && parts1.ring === '30', JSON.stringify(parts1));

const parts2 = await E(`(() => {
  const kind = document.getElementById('kind');
  return {
    item: document.querySelector('#nl [aria-current=step]')?.getAttribute('aria-label'),
    tabs: [...document.querySelectorAll('#nl .ins-numlist-item')].map((b) => b.tabIndex).join(','),
    fold: document.querySelector('#nl .ins-numlist-fold').getAttribute('aria-expanded'),
    section: document.querySelector('#bn [aria-current=page]')?.id,
    navH: getComputedStyle(document.documentElement).getPropertyValue('--ins-bottomnav-h').trim(),
    dot: document.querySelectorAll('#bn-me > .ins-dot').length,
    pick: kind.classList.contains('ins-pick-native') && kind.tabIndex === -1 && kind.getAttribute('aria-hidden') === 'true',
    pickText: kind.nextElementSibling?.querySelector('.ins-pick-text')?.textContent
  };
})()`);
ok('hydration: the numbered list as React drew it, one Tab stop on the current item', parts2.item === 'البند 2' && parts2.tabs === '-1,0,-1' && parts2.fold === 'true', JSON.stringify(parts2));
ok('hydration: the bottom nav, its current item, and its height for a floating button', parts2.section === 'bn-home' && parts2.navH !== '0px' && parts2.dot === 1, JSON.stringify(parts2));
ok('hydration: the pick is built after mount and shows React\'s value', parts2.pick && parts2.pickText === 'جزر', JSON.stringify(parts2));

const parts3 = await E(`(() => {
  const pill = document.getElementById('gen-pill'), para = document.getElementById('gen-p'), frame = document.getElementById('frame');
  return {
    pill: pill.querySelectorAll(':scope > .ins-generated').length + '/' + pill.firstElementChild.getAttribute('aria-label') + '/' + pill.firstElementChild.className,
    para: para.querySelectorAll(':scope > .ins-generated').length + '/' + para.firstElementChild.className + '/' + para.firstElementChild.textContent,
    ratio: document.getElementById('cover').style.getPropertyValue('--ins-ratio').trim(),
    frame: frame.classList.contains('is-loaded') + '/' + frame.style.getPropertyValue('--ins-ratio').trim()
  };
})()`);
ok('hydration: the generated mark is the one React drew, the core adds none', parts3.pill === '1/توليد آلي/ins-generated ins-generated--icon' && parts3.para === '1/ins-generated/توليد آلي', JSON.stringify(parts3));
ok('hydration: a cover and a frame keep their ratio, and the frame stops shimmering once loaded', parts3.ratio === '4/3' && parts3.frame === 'true/1', JSON.stringify(parts3));

const parts4 = await E(`(() => {
  const ed = document.getElementById('notes'), area = document.getElementById('notes-area'), sug = document.querySelector('#mx input[data-ins-suggested]');
  return {
    editor: ed.classList.contains('ins-editor-source') && ed.parentNode.classList.contains('ins-editor') && ed.parentNode.querySelectorAll('.ins-editor-btn').length === 2,
    area: area && area.innerHTML,
    labelled: !!area && area.getAttribute('aria-labelledby') === document.querySelector('label[for=notes]').id,
    over: [...document.querySelectorAll('#mx tbody tr')].map((r) => r.classList.contains('is-overridden')).join(','),
    tags: [...document.querySelectorAll('#mx .ins-matrix-tag')].map((t) => t.textContent).join('|'),
    tagged: sug.getAttribute('aria-describedby') === sug.closest('td').querySelector('.ins-matrix-tag').id,
    aria: document.querySelector('#mx input').getAttribute('aria-label')
  };
})()`);
ok('hydration: the editor is built after mount around the textarea React rendered', parts4.editor && parts4.area === '<p>أول</p>' && parts4.labelled, JSON.stringify(parts4));
ok('hydration: the matrix as React drew it: names, tags and the overridden row', parts4.over === 'true,false' && parts4.tags === 'مقترح|مقترحة' && parts4.tagged && parts4.aria === 'الوضوح: ضعيف', JSON.stringify(parts4));

// ------------------------------------------------------------------ behaviour
const out = (id) => E(`document.getElementById('${id}').textContent`);
const click = async (sel) => { await b.click(sel); await b.sleep(120); };
const attr = (sel, a) => E(`document.querySelector(${JSON.stringify(sel)})?.getAttribute(${JSON.stringify(a)}) ?? null`);

await click('[role=tab]:nth-child(2)');
ok('tabs: a click switches the panel and React follows', (await out('o-tab')) === 'b' && (await E(`document.querySelector('[role=tabpanel].is-active').textContent`)) === 'لوحة ب');
await E(`document.querySelector('[role=tab][aria-selected=true]').focus(); 0`);
await b.key('ArrowLeft');
await b.sleep(120);
ok('tabs: the arrow keys too, in the page’s direction', (await out('o-tab')) === 'c', await out('o-tab'));

await click('#seg [data-ins-value=week]');
ok('seg: a click reaches onValueChange', (await out('o-seg')) === 'week');
await click('#seg-fixed [data-ins-value=y]');
ok('seg: a controlled value the page kept is put back', await E(`document.querySelector('#seg-fixed [data-ins-value=x]').classList.contains('is-active') && !document.querySelector('#seg-fixed [data-ins-value=y]').classList.contains('is-active')`));

await click('#toggle');
ok('toggle button: pressed, and React knows', (await out('o-toggle')) === 'true' && (await E(`document.getElementById('toggle').getAttribute('aria-pressed')`)) === 'true');

await click('#date-set');
ok('date: a value set from React is shown and sent', await E(`document.querySelector('input[type=hidden][name=delivery]').value === '2026-10-05' && document.getElementById('date').value !== ''`));
ok('date: and is not reported back as a change', (await out('o-date')) === '2026-10-05');
await click('#date ~ .ins-date-btn');
await click('.ins-cal [data-ins-day], .ins-cal td button:not([disabled])');
ok('date: a day picked in the calendar reaches onValueChange', /^2026-\d\d-\d\d$/.test(await out('o-date')) && (await out('o-date')) === (await E(`document.querySelector('input[type=hidden][name=delivery]').value`)), await out('o-date'));

await E(`document.getElementById('city').focus(); 0`);
await b.type('اسكندريه');
await b.sleep(150);
await b.key('ArrowDown');
await b.key('Enter');
await b.sleep(150);
ok('combo: Arabic-aware matching, then the choice reaches onValueChange', (await out('o-city')) === 'alx', await out('o-city'));

await click('#dialog-open');
ok('dialog: opened from React state', await E(`document.getElementById('dlg').open`));
await b.key('Escape');
await b.sleep(200);
ok('dialog: Escape closes it and onOpenChange hears both', !(await E(`document.getElementById('dlg').open`)) && (await out('o-dialog')) === 'oc', await out('o-dialog'));
await click('#dialog-open');
await click('#dlg-ok');
ok('dialog: so does a dismiss button, and it opens again after', (await out('o-dialog')) === 'ococ', await out('o-dialog'));

await click('#menu > summary');
await click('#menu-archived');
ok('menu: a checkbox item flips and stays in an open menu', (await out('o-menu')) === 'true/false', await out('o-menu'));
await b.key('Escape');
await b.sleep(150);
ok('menu: Escape closes it, and onOpenChange hears', (await out('o-menu')) === 'false/false', await out('o-menu'));

await click('#wiz [data-ins-wizard=next]');
ok('wizard: an empty required field keeps it on its step', (await out('o-step')) === '0' && (await E(`document.getElementById('wiz-name').matches(':invalid')`)));
await E(`document.getElementById('wiz-name').focus(); 0`);
await b.type('متجر');
await click('#wiz [data-ins-wizard=next]');
ok('wizard: filled in, Next moves and React follows', (await out('o-step')) === '1' && (await E(`document.querySelectorAll('#wiz .ins-wizard-panel')[1].classList.contains('is-active')`)));

await E(`(() => { const i = document.getElementById('phone'); i.focus(); i.select(); return 0; })()`);
await b.type('0551234567');
await b.sleep(150);
ok('phone: typing reaches onValueChange as E.164', (await out('o-phone')) === '+966551234567', await out('o-phone'));
await E(`document.getElementById('otp').focus(); 0`);
await b.type('1234');
await b.sleep(150);
ok('otp: a full code reaches onComplete', (await out('o-otp')) === '1234', await out('o-otp'));

await click('#color-set');
ok('colour: a value set from React is shown', (await E(`document.getElementById('color').value`)) === '#1d4ed8');

await E(`document.querySelector('#tree [role=treeitem]').focus(); 0`);
await b.key('ArrowLeft');
await b.key('Enter');
await b.sleep(120);
ok('tree: the arrow key opens a branch and Enter selects, reported to React', (await out('o-tree')).includes('o') && (await out('o-tree')).includes('s'), await out('o-tree'));

await click('#car .ins-carousel-btn--next');
await b.sleep(700);
ok('carousel: next moves it and onIndexChange hears', (await out('o-slide')) === '1', await out('o-slide'));

await click('#pages .ins-page:not(.ins-page--prev):not(.ins-page--next):nth-of-type(3)');
ok('pagination: a page button reaches onPageChange', (await out('o-page')) !== '1', await out('o-page'));

await E(`Insiyab.palette('#pal', 'open'); 0`);
await b.sleep(150);
await b.type('تجريبي');
await b.key('Enter');
await b.sleep(250);
ok('palette: an item given as data runs its own function', (await out('o-tab')) === 'c' && !(await E(`document.getElementById('pal').open`)));

await click('#nav-orders');
await b.sleep(700);
ok('sidebar: a moved `current` moves the selection', await E(`document.getElementById('nav-orders').classList.contains('is-active') && !document.getElementById('nav-home').classList.contains('is-active')`));

await click('#toggle-show');
await b.sleep(150);
ok('unmount: the phone fields go, and their hidden inputs with them', (await E(`document.querySelectorAll('input[type=hidden][name=mobile], input[type=hidden][name=second]').length`)) === 0);
await click('#toggle-show');
await b.sleep(300);
ok('remount: they come back built', (await E(`document.querySelectorAll('input[type=hidden][name=mobile]').length === 1 && !!document.querySelector('#phone2').closest('.ins-input-group').querySelector('.ins-phone-cc')`)));

await click('#busy');
ok('busy: a press on a busy button is dropped by the core', (await out('o-presses')) === '0', await out('o-presses'));
await click('#busy-off');
ok('busy: done, the spinner and aria-disabled go', await E(`(() => { const b = document.getElementById('busy'); return !b.hasAttribute('aria-busy') && !b.hasAttribute('aria-disabled') && !b.querySelector('.ins-btn-spin'); })()`));
await click('#busy');
ok('busy: and it takes a press again', (await out('o-presses')) === '1', await out('o-presses'));
await click('#dot-off');
ok('dot: taken off with its attribute', await E(`!document.querySelector('#dotted .ins-dot') && !document.getElementById('dotted').hasAttribute('data-ins-dot')`));

await click('#nl li:nth-child(3) .ins-numlist-item');
ok('NumList: a press makes an item current, React follows', (await out('o-item')) === '2' && (await attr('#nl li:nth-child(3) .ins-numlist-item', 'aria-current')) === 'step' &&
  (await attr('#nl li:nth-child(2) .ins-numlist-item', 'aria-current')) === null, await out('o-item'));
await click('#item-first');
ok('NumList: a value set from React moves the current item and the Tab stop', (await attr('#nl li:nth-child(1) .ins-numlist-item', 'aria-current')) === 'step' &&
  (await E(`document.querySelector('#nl li:nth-child(1) .ins-numlist-item').tabIndex`)) === 0 && (await attr('#nl li:nth-child(3) .ins-numlist-item', 'aria-current')) === null);
await E(`document.querySelector('#nl [aria-current=step]').focus(); 0`);
await b.key('ArrowDown');
await b.key('Enter');
await b.sleep(150);
ok('NumList: the arrows move along it and Enter picks', (await out('o-item')) === '1', await out('o-item'));
await click('#nl .ins-numlist-fold');
ok('NumList: the fold button folds it, React follows', (await out('o-fold')) === 'true' && (await E(`document.getElementById('nl').classList.contains('is-folded')`)) && (await attr('#nl .ins-numlist-fold', 'aria-expanded')) === 'false');
await click('#nl .ins-numlist-fold');
ok('NumList: and unfolds it', (await out('o-fold')) === 'false' && (await E(`!document.getElementById('nl').classList.contains('is-folded')`)));

await click('#bn-inbox');
ok('BottomNav: a press moves the current item, React follows', (await out('o-section')) === 'inbox' && (await attr('#bn-inbox', 'aria-current')) === 'page' && (await attr('#bn-home', 'aria-current')) === null);
await E(`window.__flew = 0; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('ins-bottomnav-flight')) window.__flew++; }))).observe(document.getElementById('bn'), { childList: true }); 0`);
await click('#section-me');
await b.sleep(300);
ok('BottomNav: a value set from React moves it, the pill flying there', (await attr('#bn-me', 'aria-current')) === 'page' && (await attr('#bn-inbox', 'aria-current')) === null && (await E(`window.__flew`)) > 0, await E(`window.__flew`));
await click('#bn-me');
ok('BottomNav: a press on the current item is a reselect, not a change', (await out('o-again')) === 'me' && (await out('o-section')) === 'me');

await click('#kind-set');
ok('PickSelect: a value set from React is what the pick shows', (await E(`document.getElementById('kind').value`)) === 'd' && (await E(`document.querySelector('#kind + .ins-pick .ins-pick-text').textContent`)) === 'عدس');
await click('#kind + .ins-pick');
ok('PickSelect: the trigger opens the list on its search', await E(`!!document.activeElement && document.activeElement.classList.contains('ins-pick-find') && document.activeElement.placeholder === 'ابحث عن صنف'`));
await b.type('طماطم');
await b.sleep(150);
await b.key('Enter');
await b.sleep(200);
ok('PickSelect: a choice found by its keywords reaches onValueChange', (await out('o-kind')) === 'c' && (await E(`document.querySelector('#kind + .ins-pick .ins-pick-text').textContent`)) === 'بندورة', await out('o-kind'));

await click('#mx tbody tr:nth-child(1) > :nth-child(4) input');
ok('Matrix: choosing the suggestion clears the row\'s mark, React follows', (await out('o-mx')) === 'q1=3' && (await E(`!document.querySelector('#mx tbody tr:nth-child(1)').classList.contains('is-overridden')`)), await out('o-mx'));
await click('#mx tbody tr:nth-child(2) > :nth-child(2) input');
ok('Matrix: another answer than the suggestion marks its row, the tag stays', (await out('o-mx')) === 'q1=3,q2=1' && (await E(`document.querySelector('#mx tbody tr:nth-child(2)').classList.contains('is-overridden') && document.querySelectorAll('#mx .ins-matrix-tag').length === 2`)), await out('o-mx'));
await E(`(() => { const a = document.getElementById('notes-area'); a.focus(); const r = document.createRange(); r.selectNodeContents(a); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return 0; })()`);
await b.type('ج');
await b.sleep(150);
ok('Editor: typing reaches onValueChange as clean HTML', (await out('o-notes')).includes('ج') && (await out('o-notes')) === (await E(`document.getElementById('notes').value`)), await out('o-notes'));

ok('behaviour: no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
b.logs.length = 0;

// ------------------------------------------------------------------ the adoption layer The extras in packages/react/test/extras.tsx, each mounted alone in the parity page.
await b.goto(`${BASE}${OUT}/parity.html`);
const mount = async (name) => {
  await E(`(() => { const s = document.getElementById('stage'); s.innerHTML = '<div id="x"></div>'; __react.mount(${JSON.stringify(name)}, document.getElementById('x')); return 0; })()`);
  await b.sleep(250);
};
const unmountAll = () => E(`__react.unmount(); document.getElementById('stage').innerHTML = ''; 0`);
const txt = (id) => E(`document.getElementById('${id}').textContent`);

// links through a router
await mount('router');
ok('router: a NavLink given as `as` that is current is the selected sidebar link', await E(`document.getElementById('r-a').classList.contains('is-active') && document.getElementById('r-a').getAttribute('aria-current') === 'page' && !document.getElementById('r-b').classList.contains('is-active')`));
ok('router: the provider\'s renderLink draws a Button, a ListItem, a MenuItem and the breadcrumb', (await attr('#r-btn', 'data-to')) === '/b' && (await attr('#r-li', 'data-to')) === '/a' &&
  (await attr('#r-mi', 'data-to')) === '/b' && (await attr('#r-mi', 'role')) === 'menuitem' && (await attr('#r-bc a', 'data-to')) === '/' && (await attr('#r-btn', 'class')).includes('ins-btn'));
ok('router: pagination with `as` gets `to` for each page, and the current page no link', (await E(`[...document.querySelectorAll('#r-pages a.ins-page[data-to]')].map((a) => a.dataset.to).join(',')`)) === '/p/2,/p/3,/p/2' &&
  (await E(`!document.querySelector('#r-pages [aria-current=page]').hasAttribute('href')`)));
await click('#r-b');
await b.sleep(700);
ok('router: a press navigates and the marker follows the NavLink', (await txt('r-path')) === '/b' && (await E(`document.getElementById('r-b').classList.contains('is-active') && !document.getElementById('r-a').classList.contains('is-active') && document.getElementById('r-b').classList.contains('active')`)));
ok('router: a NavbarLink takes its active state from the NavLink', (await attr('#rn-b', 'aria-current')) === 'page' && (await attr('#rn-a', 'aria-current')) === null);
await click('#r-btn');
ok('router: a Button with href went through the router, not a page load', (await txt('r-path')) === '/b' && (await E(`!!window.__react`)));
await unmountAll();

// the confirmation
await mount('confirm');
await click('#cf-open');
ok('confirm: opens, with the confirm button held until the word is typed', await E(`document.getElementById('cf').open && document.querySelector('#cf .ins-btn--danger').disabled`));
ok('confirm: as an alertdialog, the type field focused', (await attr('#cf', 'role')) === 'alertdialog' && (await E(`document.activeElement.tagName === 'INPUT' && document.getElementById('cf').contains(document.activeElement)`)));
await b.type('حذف');
await b.sleep(100);
ok('confirm: the word typed, the button is live', await E(`!document.querySelector('#cf .ins-btn--danger').disabled`));
await click('#cf .ins-btn--danger');
ok('confirm: busy while the action runs', (await attr('#cf .ins-btn--danger', 'aria-busy')) === 'true' && (await E(`!!document.querySelector('#cf .ins-btn--danger .ins-spinner') && document.querySelector('#cf .ins-btn--bare').disabled`)));
await b.key('Escape');
await b.sleep(100);
ok('confirm: Escape does not close it meanwhile', await E(`document.getElementById('cf').open`));
await b.sleep(500);
ok('confirm: a rejection keeps it open and shows the error', (await E(`document.getElementById('cf').open`)) && (await E(`document.querySelector('#cf [role=alert]')?.textContent.includes('رفض الخادم الطلب')`)) &&
  (await attr('#cf .ins-btn--danger', 'aria-busy')) === null);
await click('#cf .ins-btn--danger');
await b.sleep(700);
ok('confirm: a second try that works closes it', (await E(`!document.getElementById('cf').open`)) && (await txt('cf-log')) === 'done', await txt('cf-log'));
await click('#cf-open');
ok('confirm: opened again, the word and the error are gone', await E(`document.querySelector('#cf input').value === '' && !document.querySelector('#cf [role=alert]') && document.querySelector('#cf .ins-btn--danger').disabled`));
await click('#cf .ins-btn--bare');
await b.sleep(300);
ok('confirm: cancel closes it and says so', (await E(`!document.getElementById('cf').open`)) && (await txt('cf-log')) === 'donecancel', await txt('cf-log'));
await unmountAll();

// toasts
await mount('toast');
await click('#ts-ok');
ok('useToast: success shows a toast and gives its id', (await txt('ts-id')) === 'ts-a' && (await E(`document.getElementById('ts-a').classList.contains('ins-alert--ok')`)));
await click('#ts-a .ins-toast-action');
ok('useToast: its action runs', (await txt('ts-id')) === 'undone');
await click('#ts-bad');
const errId = await txt('ts-id');
ok('useToast: error is an alert', /^ins-toast-/.test(errId) && (await attr('#' + errId, 'role')) === 'alert', errId);
await click('#ts-off');
await b.sleep(500);
ok('useToast: dismiss() with nothing takes them all', (await E(`document.querySelectorAll('.ins-toast').length`)) === 0);
await unmountAll();

// fields whose props change after mount
await mount('fields');
const hid = (name) => E(`document.querySelector('input[type=hidden][name=${name}]')?.value ?? null`);
ok('DateField: format', (await E(`document.getElementById('f-date').value`)) === '2026-09-15' && (await hid('fd')) === '2026-09-15');
ok('DateField: min reaches the core', (await attr('#f-date', 'data-ins-min')) === '2026-09-01' && (await E(`document.getElementById('f-date').checkValidity()`)));
await click('#f-min');
ok('useEnhance: a min changed after mount reaches the core, and the field is checked against it', (await attr('#f-date', 'data-ins-min')) === '2026-09-20' && (await attr('#f-date', 'min')) === null &&
  (await E(`!document.getElementById('f-date').checkValidity()`)) && (await txt('f-date-out')) === '2026-09-15');
ok('TimeField: built in the box it was rendered in', await E(`(() => { const i = document.getElementById('f-time'); return i.parentNode.classList.contains('ins-time') && i.parentNode.parentNode.id === 'f-form' && document.querySelectorAll('#f-form .ins-time').length === 1; })()`));
ok('TimeField: format', (await E(`document.getElementById('f-time').value`)) === '02:30 PM' && (await hid('ft')) === '14:30');
await click('#f-fmt');
ok('useEnhance: a format changed after mount shows at once', (await E(`document.getElementById('f-time').value`)) === '14:30' && (await txt('f-time-out')) === '14:30');
await click('#f-time-set');
ok('TimeField: a value set from React is shown and sent, not reported back', (await E(`document.getElementById('f-time').value`)) === '08:05' && (await hid('ft')) === '08:05' && (await txt('f-time-out')) === '08:05');
await E(`(() => { const i = document.getElementById('f-time'); i.focus(); i.select(); return 0; })()`);
await b.type('9 pm');
await b.key('Tab');
await b.key('Escape');
await b.sleep(100);
ok('TimeField: typing reaches onValueChange', (await txt('f-time-out')) === '21:00', await txt('f-time-out'));
ok('DateTimeField: both halves in one format, ISO sent', (await E(`document.getElementById('f-dt').value`)) === '2026-09-30 09:00 AM' && (await hid('fdt')) === '2026-09-30T09:00');
ok('BirthDateField: the plugin builds beside the input, in the component\'s box', await E(`(() => { const i = document.getElementById('f-birth'); return i.type === 'hidden' && i.value === '1990-05-06' && !!i.parentNode.querySelector(':scope > .ins-birth'); })()`));
await unmountAll();

// the bell
await mount('notify');
const count = () => E(`(() => { const c = document.querySelector('#nb .ins-notify-count'); return c ? (c.hidden ? '' : c.textContent) : null; })()`);
ok('NotificationBell: the plugin counts React\'s unread items', (await count()) === '2' && (await attr('#nb > summary', 'aria-label')) === 'الإشعارات، إشعاران غير مقروءين', await attr('#nb > summary', 'aria-label'));
ok('NotificationBell: head, foot and the hidden empty state', (await E(`document.querySelector('#nb .ins-notify-title').textContent === 'الإشعارات' && document.querySelector('#nb a[href="#all"]').classList.contains('ins-notify-foot') && document.querySelector('#nb .ins-notify-empty').hidden`)));
await click('#nb > summary');
await click('#nb [data-id=n1]');
ok('NotificationBell: a press reads one, onRead hears its id', (await txt('nb-log')) === 'n1' && (await count()) === '1');
await click('#nb-add');
await b.sleep(150);
ok('NotificationBell: an item React adds is counted', (await count()) === '2');
await click('#nb > summary');
await click('#nb [data-ins-notify-read]');
ok('NotificationBell: mark all', (await txt('nb-log')) === 'n1all' && (await count()) === '');
await unmountAll();

// chips and tags
await mount('tags');
ok('Tags: the id is on the text box, as in every composite field', (await attr('#tg', 'class')) === 'ins-tags-input');
ok('Tags: React draws the chips, each with its hidden input', (await E(`document.querySelectorAll('.ins-tags:has(#tg) > .ins-chip').length`)) === 1 && (await E(`document.querySelector('.ins-tags:has(#tg) input[type=hidden][name=cities]').value`)) === 'ruh');
await E(`document.querySelector('#tg').focus(); 0`);
await b.type('جد');
await b.sleep(150);
await b.key('ArrowDown');
await b.key('Enter');
await b.sleep(250);
ok('Tags: a choice from the list reaches onValueChange, and only React\'s chips are left', (await txt('tg-out')) === 'ruh,jed' && (await E(`document.querySelectorAll('.ins-tags:has(#tg) > .ins-chip').length`)) === 2 &&
  (await E(`document.querySelector('.ins-tags:has(#tg) .ins-combo-option[data-value=jed]').hasAttribute('data-ins-chosen')`)), await txt('tg-out'));
await click('.ins-tags:has(#tg) > .ins-chip .ins-chip-x');
await b.sleep(200);
ok('Tags: the × takes one away through React', (await txt('tg-out')) === 'jed' && (await E(`document.querySelectorAll('.ins-tags:has(#tg) > .ins-chip').length`)) === 1);
ok('Chip: the × is named with the chip', (await attr('#ch-0 .ins-chip-x', 'aria-label')) === 'إزالة أ' && (await attr('#chs', 'role')) === 'group');
await click('#ch-0 .ins-chip-x');
await b.sleep(200);
ok('Chip: onRemove, and React takes it away', (await txt('ch-out')) === 'ب' && (await E(`document.querySelectorAll('#chs .ins-chip').length`)) === 1);
await unmountAll();

// the provider
await mount('provider');
ok('provider: the components speak its language', (await attr('#pv-close', 'aria-label')) === 'Dismiss' && (await attr('#pv-loading [role=status]', 'aria-label')) === 'Loading' &&
  (await E(`document.querySelector('#pv-pages .ins-page--prev').textContent`)) === 'Previous');
ok('provider: and hands the core its words', (await E(`Insiyab.strings('en').ok`)) === 'Fine');
ok('Tooltip: written onto the child, no wrapper', (await attr('#pv-tip', 'data-ins-tip')) === 'Delete the order' && (await attr('#pv-tip', 'data-ins-tip-side')) === 'bottom');
ok('BrandScope: its own brand inside', (await E(`document.getElementById('pv-scope').classList.contains('ins-brand-scope') && getComputedStyle(document.getElementById('pv-pill')).backgroundColor === 'rgba(179, 31, 72, 0.12)'`)));
ok('Pill: a category tone', (await attr('#pv-cat', 'class')) === 'ins-pill ins-pill--cat-3');
await click('#pv-brand');
ok('useBrand: sets the page\'s brand and accent', (await E(`Insiyab.brand()`)) === '#0A7F5C' && (await E(`getComputedStyle(document.documentElement).getPropertyValue('--ins-accent-rgb').trim()`)) === '46, 123, 246');
await click('#pv-unbrand');
ok('useBrand: null goes back to the stylesheet\'s', (await E(`Insiyab.brand()`)) === null);
await unmountAll();
ok('BrandScope: unmounted, nothing is left behind', (await E(`document.querySelectorAll('.ins-brand-scope').length`)) === 0);

// the data table
const pointAt = (sel) => E(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
await mount('table');
ok('DataTable: sections from groupBy, each a tbody under a rowgroup heading', (await E(`document.querySelectorAll('#dt > tbody').length`)) === 2 &&
  (await E(`[...document.querySelectorAll('#dt tr.ins-table-group > th[scope=rowgroup]')].map((t) => t.textContent).join('|')`)) === 'سامر (2)|هالة (2)' &&
  (await attr('#dt tr.ins-table-group > th', 'colspan')) === '5');
ok('DataTable: sortable headings are buttons, aria-sort none, and nothing for the core to sort', (await attr('#dt thead th:nth-child(2)', 'aria-sort')) === 'none' &&
  (await E(`!!document.querySelector('#dt thead th:nth-child(2) > button.ins-sort') && !document.querySelector('#dt [data-ins-sort]') && !document.querySelector('#dt [data-ins-select]')`)) &&
  (await attr('#dt thead th:nth-child(3)', 'aria-sort')) === null);
ok('DataTable: a label for each value, from its heading', (await attr('#dt tbody tr:not(.ins-table-group) td:nth-child(4)', 'data-label')) === 'المبلغ' && (await attr('#dt tbody tr:not(.ins-table-group) td:nth-child(4)', 'class')) === 'ins-num');
await click('#dt thead th:nth-child(2) .ins-sort');
ok('DataTable: a heading asks for the sort, React draws the order, the core moves nothing', (await txt('dt-sort')) === 'name:asc' && (await attr('#dt thead th:nth-child(2)', 'aria-sort')) === 'ascending' &&
  (await E(`[...document.querySelectorAll('#dt tbody tr:not(.ins-table-group) td:nth-child(2)')].map((t) => t.textContent).join(',')`)) === 'سارة,عمر,كريم,ليلى' &&
  (await E(`!document.getElementById('dt').classList.contains('is-sorted')`)), await E(`[...document.querySelectorAll('#dt tbody td:nth-child(2)')].map((t) => t.textContent).join(',')`));
await click('#dt thead th:nth-child(4) .ins-sort');
await click('#dt thead th:nth-child(4) .ins-sort');
ok('DataTable: the same heading again turns the direction', (await txt('dt-sort')) === 'amount:desc' && (await attr('#dt thead th:nth-child(4)', 'aria-sort')) === 'descending' &&
  (await attr('#dt thead th:nth-child(2)', 'aria-sort')) === 'none' && (await E(`document.querySelector('#dt tbody tr td:nth-child(2)').textContent`)) === 'سارة');
await click('#dt tbody tr:first-child td:nth-child(3)');
ok('DataTable: a press on a row reaches onRowClick', (await txt('dt-log')) === 'r3', await txt('dt-log'));
await E(`document.querySelector('#dt tbody tr:nth-child(2)').focus(); 0`);
await b.key('Enter');
await b.key(' ');
ok('DataTable: a row takes Enter and Space', (await txt('dt-log')) === 'r3r1r1' && (await attr('#dt tbody tr:nth-child(2)', 'tabindex')) === '0', await txt('dt-log'));
await click('#dt tbody tr:first-child .ins-table-expand');
ok('DataTable: the toggle opens the row in place, named and controlled', (await txt('dt-open')) === '3' && (await attr('#dt tbody tr:first-child .ins-table-expand', 'aria-expanded')) === 'true' &&
  (await E(`(() => { const b = document.querySelector('#dt tbody tr:first-child .ins-table-expand'); const d = document.getElementById(b.getAttribute('aria-controls')); return !!d && d.classList.contains('ins-table-detail') && d.previousElementSibling.classList.contains('is-expanded') && d.querySelector('td').colSpan === 5 && !!d.querySelector('#dt-detail-3'); })()`)));
ok('DataTable: a row canExpand refuses has no toggle', (await E(`[...document.querySelectorAll('#dt tbody tr:not(.ins-table-detail)')].filter((r) => r.querySelector('.ins-table-expand')).length`)) === 3);
await click('#dt tbody tr:first-child .ins-table-expand');
ok('DataTable: and closes it again', (await txt('dt-open')) === '' && (await E(`!document.querySelector('#dt .ins-table-detail')`)));
await click('#dt tbody tr:nth-child(1) .ins-table-check input');
const shiftAt = await pointAt('#dt tbody tr:nth-child(3) .ins-table-check input');
await b.mouse(shiftAt.x, shiftAt.y, 8);
await b.sleep(150);
ok('DataTable: a box ticks its row, Shift ticks the rows between', (await txt('dt-picked')) === '3,1,4' && (await E(`document.querySelectorAll('#dt tbody tr[aria-selected=true]').length`)) === 3, await txt('dt-picked'));
ok('DataTable: a press on a checkbox is not a row press', (await txt('dt-log')) === 'r3r1r1', await txt('dt-log'));
ok('DataTable: the header box is mixed, the bar counts', (await E(`document.querySelector('#dt thead input').indeterminate`)) && (await E(`document.querySelector('.ins-bulkbar-count').textContent`)) === '3 عناصر محددة' &&
  (await E(`!!document.querySelector('.ins-bulkbar #dt-bulk')`)));
await click('#dt thead .ins-table-check input');
ok('DataTable: the header box takes them all', (await txt('dt-picked')).split(',').length === 4 && (await E(`document.querySelector('#dt thead input').checked && !document.querySelector('#dt thead input').indeterminate`)));
await click('.ins-bulkbar .ins-btn--bare');
ok('DataTable: the bar clears the selection and goes', (await txt('dt-picked')) === '' && (await E(`!document.querySelector('.ins-bulkbar')`)));
await click('#dt-load');
ok('DataTable: loading draws skeleton rows and says it is busy', (await E(`document.querySelectorAll('#dt tr.ins-table-skel .ins-skel').length`)) === 12 && (await attr('#dt', 'aria-busy')) === 'true');
await click('#dt-empty');
ok('DataTable: no rows is the empty state, the heading strip hidden', (await E(`document.querySelector('#dt .ins-empty .ins-empty-title').textContent`)) === 'لا طلبات' && (await E(`getComputedStyle(document.querySelector('#dt thead')).display`)) === 'none');
await click('#dt-rows');
await click('#dt-narrow');
await b.sleep(150);
const stacked = await E(`(() => { const td = document.querySelector('#dt tbody tr:not(.ins-table-group) td:nth-child(2)'); return { tr: getComputedStyle(td.parentNode).display, td: getComputedStyle(td).display, label: getComputedStyle(td, '::before').content, head: getComputedStyle(document.querySelector('#dt thead')).position }; })()`);
ok('DataTable: in a narrow box each row is a card, each value under its heading', stacked.tr === 'block' && stacked.td === 'flex' && stacked.label === '"العميل"' && stacked.head === 'absolute', JSON.stringify(stacked));
await unmountAll();

// the sortable list
await mount('sortable');
const order = () => txt('sl-order');
ok('SortableList: the plugin takes it once mounted; a grip on each item but the fixed one', (await attr('#sl', 'data-ins-sortable')) === '' && (await E(`document.querySelectorAll('#sl .ins-sortable-handle').length`)) === 3 &&
  (await attr('#sl > li:nth-child(3)', 'data-ins-sortable-fixed')) === '' && (await attr('#sl .ins-sortable-handle', 'aria-label')) === 'اسحب لإعادة الترتيب' &&
  !!(await attr('#sl .ins-sortable-handle', 'aria-describedby')));
const dragBy = async (sel, dy) => {
  const p = await pointAt(sel);
  await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 8; i++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y + (dy * i) / 8, button: 'left', buttons: 1 }); await b.sleep(16); }
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y + dy, button: 'left', buttons: 0, clickCount: 1 });
  await b.sleep(400);
};
const step = await E(`document.querySelector('#sl > li:nth-child(2)').getBoundingClientRect().top - document.querySelector('#sl > li:nth-child(1)').getBoundingClientRect().top`);
await dragBy('#sl-a .ins-sortable-handle', step * 1.2);
ok('SortableList: a drag by the grip reaches onReorder, and React\'s order is the list\'s', (await order()) === 'bamc' && (await txt('sl-log')) === '0>1;' &&
  (await E(`[...document.querySelectorAll('#sl > li')].map((l) => l.firstElementChild.id).join(',')`)) === 'sl-b,sl-a,sl-m,sl-c', await order());
ok('SortableList: nothing left moved once it settles', (await E(`[...document.querySelectorAll('#sl > li')].every((l) => !l.style.transform)`)));
await E(`document.querySelector('#sl-a .ins-sortable-handle').focus(); 0`);
await b.key(' ');
ok('SortableList: Space picks the item up and says where it is', (await E(`document.querySelector('#sl > li:nth-child(2)').classList.contains('is-grabbed')`)) &&
  (await E(`new Promise((r) => setTimeout(() => r(document.getElementById('ins-sortable-live').textContent), 120))`)) === 'التُقط أحمد، الموضع 2 من 4.');
await b.key('ArrowDown');
await b.sleep(300);
ok('SortableList: an arrow moves it one place, past a fixed item, focus kept', (await order()) === 'bmac' && (await txt('sl-log')) === '0>1;1>2k;' &&
  (await E(`document.activeElement === document.querySelector('#sl-a .ins-sortable-handle')`)) &&
  (await E(`new Promise((r) => setTimeout(() => r(document.getElementById('ins-sortable-live').textContent), 120))`)) === 'أحمد في الموضع 3 من 4.', await order());
await b.key(' ');
ok('SortableList: Space puts it down', (await E(`!document.querySelector('#sl .is-grabbed')`)) &&
  (await E(`new Promise((r) => setTimeout(() => r(document.getElementById('ins-sortable-live').textContent), 120))`)) === 'أُفلت أحمد في الموضع 3 من 4.');
await b.key(' ');
await b.key('ArrowUp');
await b.sleep(300);
ok('SortableList: picked up again, it moves back up', (await order()) === 'bamc', await order());
await b.key('Escape');
await b.sleep(300);
ok('SortableList: Escape takes it back to where it was picked up', (await order()) === 'bmac' && (await E(`!document.querySelector('#sl .is-grabbed')`)), await order());
await click('#sl-keep');
await dragBy('#sl-b .ins-sortable-handle', step * 2.2);
await b.sleep(200);
ok('SortableList: a move the page keeps out of items glides back', (await order()) === 'bmac' && (await txt('sl-log')).endsWith('0>2;') &&
  (await E(`[...document.querySelectorAll('#sl > li')].map((l) => l.firstElementChild.id).join(',')`)) === 'sl-b,sl-m,sl-a,sl-c', await txt('sl-log'));
await unmountAll();

// charts from data
await mount('chart');
ok('Chart: drawn from data, the caption last, no trigger rendered by React', (await attr('#ch-bar', 'data-ins-chart')) === 'bar' && (await E(`document.querySelectorAll('#ch-bar .ins-chart-bar').length`)) === 3 &&
  (await E(`document.getElementById('ch-bar').lastElementChild.tagName`)) === 'FIGCAPTION' && (await E(`document.querySelector('#ch-bar .ins-chart-plot').offsetHeight`)) === 200);
ok('Chart: a currency on the axis, compact, and in the hidden table', (await E(`[...document.querySelectorAll('#ch-bar .ins-chart-grid text')].some((t) => /^\\$\\d/.test(t.textContent))`)) &&
  (await E(`document.querySelector('#ch-bar table td').textContent`)) === '$1,200.00' && (await E(`document.querySelector('#ch-bar table td').dataset.value`)) === '1200');
ok('Chart: colours of its own', (await E(`document.getElementById('ch-bar').style.getPropertyValue('--ins-chart-1')`)) === '#1D9E75');
await b.hover('#ch-bar .ins-chart-bar:nth-child(2)');
await b.sleep(150);
ok('Chart: the tooltip in the currency', (await E(`document.querySelector('#ch-bar .ins-chart-tip b').textContent`)) === '$3,400.00', await E(`document.querySelector('#ch-bar .ins-chart-tip b')?.textContent`));
const radarGeo = await E(`(() => { const f = document.getElementById('ch-radar'), svg = f.querySelector('svg'), w = svg.getBoundingClientRect(), mid = w.left + w.width / 2;
  const labels = [...f.querySelectorAll('.ins-chart-labels text')].map((t) => { const r = t.getBoundingClientRect(); return r.left + r.width / 2; });
  return { polys: f.querySelectorAll('.ins-chart-radar').length, dots: f.querySelectorAll('.ins-chart-dot[data-value]').length, rings: f.querySelectorAll('.ins-chart-web polygon').length,
    legend: f.querySelectorAll('.ins-chart-legend li').length, top: Math.abs(labels[0] - mid) < 6, second: labels[1] > mid, rings100: [...f.querySelectorAll('.ins-chart-web text')].map((t) => t.textContent).pop() }; })()`);
ok('Chart: a radar, a polygon and dots per series, rings to the max, a legend', radarGeo.polys === 2 && radarGeo.dots === 10 && radarGeo.rings === 2 && radarGeo.legend === 2 && radarGeo.rings100 === '100', JSON.stringify(radarGeo));
ok('Chart: its spokes start at the top and go clockwise on a left-to-right page', radarGeo.top && radarGeo.second, JSON.stringify(radarGeo));
await b.hover('#ch-radar .ins-chart-dot');
await b.sleep(150);
ok('Chart: format(value, where) writes the tooltip', (await E(`document.querySelector('#ch-radar .ins-chart-tip b').textContent`)) === '80%', await E(`document.querySelector('#ch-radar .ins-chart-tip b')?.textContent`));
const scat = await E(`(() => { const f = document.getElementById('ch-scatter'), l = f.querySelector('line.ins-chart-ref'); return { points: f.querySelectorAll('.ins-chart-point').length, ref: f.querySelectorAll('line.ins-chart-ref').length, diag: !!l && l.getAttribute('x1') !== l.getAttribute('x2') && l.getAttribute('y1') !== l.getAttribute('y2'), legend: f.querySelectorAll('.ins-chart-legend li').length }; })()`);
ok('Chart: a scatter from data, a point per label, the diagonal from refLine', scat.points === 4 && scat.ref === 1 && scat.diag && scat.legend === 0, JSON.stringify(scat));
await click('#ch-level');
ok('Chart: a new refLine draws a level line', await E(`(() => { const l = document.querySelectorAll('#ch-scatter line.ins-chart-ref'); return l.length === 1 && l[0].getAttribute('y1') === l[0].getAttribute('y2'); })()`));
const heat = await E(`(() => { const f = document.getElementById('ch-heat'); return { cells: f.querySelectorAll('.ins-chart-cell').length, ends: [...f.querySelectorAll('.ins-chart-scale > span:not(.ins-chart-ramp)')].map((s) => s.textContent).join('|') }; })()`);
ok('Chart: a heatmap from data, a cell per label and series, its scale to the max given', heat.cells === 4 && heat.ends === '0|10', JSON.stringify(heat));
await click('#ch-more');
ok('Chart: new data, drawn again', (await E(`document.querySelector('#ch-bar .ins-chart-bar').getAttribute('data-value')`)) === '5000');
await E(`window.__fig = document.getElementById('ch-bar'); 0`);
await click('#ch-hide');
await b.sleep(100);
ok('Chart: released once it leaves the page', (await E(`!window.__fig.isConnected && window.__fig.__insReady === false && window.__fig.__insChart === null`)));
await unmountAll();

// the month calendar from data
await mount('month');
ok('MonthCalendar: the plugin draws the month of the date', (await E(`document.getElementById('mc').classList.contains('ins-month') && !!document.querySelector('#mc .ins-month-grid')`)) &&
  (await attr('#mc', 'data-ins-month')) === '2026-09' && (await attr('#mc', 'data-ins-day-hours')) === '8-17');
ok('MonthCalendar: an event with an id is a button, in its tone', (await E(`document.querySelector('#mc button.ins-month-event[data-id=e2]')?.classList.contains('ins-month-event--cat-3')`)) === true);
await click('#mc button.ins-month-event[data-id=e1]');
ok('MonthCalendar: a press on an event reaches onEventClick', (await txt('mc-log')) === 'e:e1;', await txt('mc-log'));
await click('#mc td[data-date="2026-09-16"]');
ok('MonthCalendar: a press on a day reaches onDayClick', (await txt('mc-log')) === 'e:e1;d:2026-09-16;', await txt('mc-log'));
await click('#mc-add');
ok('MonthCalendar: events React adds are drawn', await E(`!!document.querySelector('#mc td[data-date="2026-09-20"] .ins-month-event--bad')`));
await click('#mc [data-ins-month-go=next]');
ok('MonthCalendar: the header\'s move reaches onDateChange', (await txt('mc-date')) === '2026-10-01' && (await attr('#mc', 'data-ins-month')) === '2026-10', await txt('mc-date'));
await click('#mc-week');
ok('MonthCalendar: a view set from React is drawn, in the work hours', (await attr('#mc', 'data-ins-view')) === 'week' && (await E(`!!document.querySelector('#mc .ins-month-week')`)) &&
  (await E(`document.querySelectorAll('#mc .ins-month-hour').length`)) === 9);
await click('#mc [data-ins-month-view=day]');
ok('MonthCalendar: the header\'s view switch reaches onViewChange', (await txt('mc-view')) === 'day' && (await attr('#mc', 'data-ins-view')) === 'day');
await unmountAll();

// the meter, the progress icon, a field's warning, the picture viewer
await mount('parts');
const pieces = () => E(`[...document.querySelectorAll('#fm > .ins-meter-bar > .ins-meter-piece')].map((p) => (p.className.match(/ins-meter-part--\\w+|ins-meter-piece--rest/) || ['plain'])[0] + ':' + p.style.getPropertyValue('--ins-meter-share')).join(',')`);
ok('Meter: the core draws the bar from React\'s parts', (await pieces()) === 'ins-meter-part--ok:2,plain:1', await pieces());
await click('#fm-add');
ok('Meter: a part React adds is drawn', (await pieces()) === 'ins-meter-part--ok:2,plain:1,ins-meter-part--warn:3', await pieces());
await click('#fm-hide');
ok('Meter: a hidden part leaves the bar and the legend', (await pieces()) === 'plain:1,ins-meter-part--warn:3' && (await E(`document.querySelectorAll('#fm li[hidden]').length`)) === 1, await pieces());
await click('#fm-max');
ok('Meter: a max leaves the end of the bar empty', (await pieces()) === 'plain:1,ins-meter-part--warn:3,ins-meter-piece--rest:6', await pieces());
const icon = () => E(`(() => { const i = document.getElementById('fp'); return [i.getAttribute('role'), i.getAttribute('aria-busy'), i.getAttribute('aria-valuenow'), i.style.getPropertyValue('--ins-value').trim()].join('|'); })()`);
ok('ProgressIcon: busy, read as a progress bar, filled to its value', (await icon()) === 'progressbar|true|40|40', await icon());
await click('#fp-80');
ok('ProgressIcon: a new value moves the ring', (await icon()) === 'progressbar|true|80|80', await icon());
await click('#fp-unknown');
ok('ProgressIcon: no value, the short arc', (await icon()) === 'progressbar|true||', await icon());
await click('#fp-done');
ok('ProgressIcon: done, a plain icon again', (await icon()) === '|||', await icon());
ok('Field: a warning describes the control without marking it invalid', (await attr('#fw-name', 'aria-describedby')) === 'fw-name-warn' && (await attr('#fw-name', 'aria-invalid')) === null &&
  (await E(`document.querySelector('#fw .ins-warning').textContent`)) === 'يشبه اسمًا موجودًا.');
await click('#fw-err');
ok('Field: an error takes the warning\'s place', (await attr('#fw-name', 'aria-describedby')) === 'fw-name-error' && (await attr('#fw-name', 'aria-invalid')) === 'true' && (await E(`!document.querySelector('#fw .ins-warning')`)));
await click('#pic');
await b.sleep(200);
ok('picture: a Button with `picture` opens the viewer, titled', await E(`(() => { const d = document.querySelector('dialog.ins-picture'); return !!d && d.open && d.querySelector('.ins-dialog-title').textContent === 'صورة تجريبية'; })()`));
await click('dialog.ins-picture .ins-close');
await b.sleep(600);
ok('picture: it closes and leaves nothing behind', await E(`!document.querySelector('dialog.ins-picture')`));
await click('#pic-fn');
await b.sleep(200);
ok('viewPicture: opens the viewer from code', await E(`document.querySelector('dialog.ins-picture')?.open === true && document.querySelector('dialog.ins-picture .ins-dialog-title').textContent === 'من الدالة'`));
await click('dialog.ins-picture .ins-close');
await b.sleep(600);
await unmountAll();

// values the page keeps
await mount('picks');
await click('#pk + .ins-pick');
await click('.ins-pick-list .ins-pick-opt:nth-child(2)');
await b.sleep(150);
ok('PickSelect: a choice the page keeps out is reported, then put back', (await txt('pk-log')) === 'p:b;' && (await E(`document.getElementById('pk').value`)) === 'a' &&
  (await E(`document.querySelector('#pk + .ins-pick .ins-pick-text').textContent`)) === 'تفاح', await txt('pk-log'));
await click('#nk li:nth-child(2) .ins-numlist-item');
ok('NumList: a controlled value the page kept is put back', (await txt('pk-log')).endsWith('n:1;') && (await attr('#nk li:nth-child(1) .ins-numlist-item', 'aria-current')) === 'step' &&
  (await attr('#nk li:nth-child(2) .ins-numlist-item', 'aria-current')) === null, await txt('pk-log'));
await click('#bk-b');
await b.sleep(300);
ok('BottomNav: a controlled value the page kept is put back', (await txt('pk-log')).endsWith('b:b;') && (await attr('#bk-a', 'aria-current')) === 'page' && (await attr('#bk-b', 'aria-current')) === null, await txt('pk-log'));
await unmountAll();

// cell tones and generated cells
await mount('cells');
ok('DataTable: a column\'s tone is the cell\'s data-ins-tone', (await attr('#ct tbody tr:nth-child(2) td:nth-child(2)', 'data-ins-tone')) === 'bad' && (await attr('#ct tbody tr:nth-child(1) td:nth-child(2)', 'data-ins-tone')) === null);
ok('DataTable: a generated cell carries the spark first, named by its words', await E(`(() => { const td = document.querySelector('#ct tbody tr:nth-child(2) td:nth-child(3)'), m = td.firstElementChild; return td.getAttribute('data-ins-generated') === 'ملخص آلي' && m.className === 'ins-generated ins-generated--icon' && m.getAttribute('role') === 'img' && m.getAttribute('aria-label') === 'ملخص آلي' && td.querySelectorAll('.ins-generated').length === 1; })()`));
ok('DataTable: a cell not generated has no mark', await E(`!document.querySelector('#ct tbody tr:nth-child(1) td:nth-child(3)').hasAttribute('data-ins-generated') && !document.querySelector('#ct tbody tr:nth-child(1) .ins-generated')`));
await unmountAll();

// the leave guard
await mount('guard');
const gdDialog = () => E(`(() => { const d = [...document.querySelectorAll('dialog.ins-dialog')].find((x) => x.open); return d ? d.textContent.replace(/\\s+/g, ' ').trim() : null; })()`);
ok('Form: guard is data-ins-guard, its value the question', (await attr('#gd', 'data-ins-guard')) === 'لم تُحفظ المسودة. أتغادر؟');
await b.sleep(100);
await click('#gd-link');
ok('guard: nothing unsaved, a link is a link', (await txt('gd-log')) === 'nav;' && (await gdDialog()) === null, await txt('gd-log'));
const leaving = () => E(`(() => { const ev = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev); return ev.defaultPrevented; })()`);
ok('guard: nothing unsaved, the browser asks nothing on closing or reloading', !(await leaving()));
await E(`document.getElementById('gd-name').focus(); 0`);
await b.type('س');
await click('#gd-link');
await b.sleep(200);
ok('guard: an unsaved change, and a router-style link asks first; the page has not seen the click', ((await gdDialog()) || '').includes('لم تُحفظ المسودة. أتغادر؟') && (await txt('gd-log')) === 'nav;', await gdDialog());
ok('guard: an unsaved change, and the browser asks on closing or reloading', await leaving());
await click('dialog[open] button[value="cancel"]');
await b.sleep(200);
ok('guard: staying keeps the page', (await gdDialog()) === null && (await txt('gd-log')) === 'nav;');
await click('#gd-link');
await b.sleep(200);
await click('dialog[open] button[value="ok"]');
await b.sleep(200);
ok('guard: leaving makes the click again, and the link\'s own handler (a router\'s) runs', (await txt('gd-log')) === 'nav;nav;' && (await gdDialog()) === null, await txt('gd-log'));
await click('#gd-saved');
await click('#gd-ask');
await click('#gd-link');
await b.sleep(200);
ok('Form: dirty={false} keeps what it holds as saved, and guard() says so', (await txt('gd-log')) === 'nav;nav;dirty:false;nav;' && (await gdDialog()) === null, await txt('gd-log'));
await click('#gd-mark');
await click('#gd-ask');
ok('Form: dirty={true} marks it unsaved', (await txt('gd-log')).endsWith('dirty:true;'), await txt('gd-log'));
await click('#gd-saved');
await unmountAll();

// repeatable rows
await mount('repeat');
await E(`window.__rpChanges = 0; document.getElementById('rp-form').addEventListener('change', (e) => { if (e.target.id === 'rp') window.__rpChanges++; }); 0`);
const rows = () => E(`[...document.querySelectorAll('#rp > li.ins-repeat-row:not(.is-leaving)')].map((r) => r.querySelector('.ins-repeat-num').textContent + ':' + r.querySelector('input').name + ':' + r.querySelector('input').id + ':' + r.querySelector('input').value).join('|')`);
ok('RepeatList: rows in the plugin\'s markup, numbered by place, none of the plugin\'s triggers', (await rows()) === '1:items[0][name]:items-0-name:أول|2:items[1][name]:items-1-name:ثانٍ' && (await attr('#rp .ins-repeat-remove', 'aria-label')) === 'حذف الصف' &&
  (await E(`!document.querySelector('#rp [data-ins-repeat-remove]') && !document.getElementById('rp').hasAttribute('data-ins-repeat')`)), await rows());
await click('#rp + button');
await b.sleep(100);
ok('RepeatList: add makes a row from create(), focus goes to its first field', (await rows()) === '1:items[0][name]:items-0-name:أول|2:items[1][name]:items-1-name:ثانٍ|3:items[2][name]:items-2-name:' && (await E(`document.activeElement.id`)) === 'items-2-name' && (await txt('rp-log')) === 'a2;', await rows());
ok('RepeatList: at max the add button turns off; the change is read out and reaches the form', (await E(`document.querySelector('#rp + button').disabled`)) && (await E(`document.querySelector('#rp + button + .ins-sr-only').textContent`)) === 'أُضيف صف جديد، وصار عدد الصفوف 3.' && (await E(`window.__rpChanges`)) === 1);
const folding = await E(`new Promise((done) => { const x = document.querySelector('#rp > li:nth-child(1) .ins-repeat-remove'); x.focus(); x.click(); setTimeout(() => { const g = document.querySelectorAll('#rp > li.is-leaving'); done(g.length === 1 && g[0].inert && g[0].getAttribute('aria-hidden') === 'true' && [...g[0].querySelectorAll('input, button')].every((f) => f.disabled) && !g[0].querySelector('[id]') && getComputedStyle(g[0]).animationName === 'ins-repeat-out'); }, 20); })`);
await b.sleep(100);
ok('RepeatList: the removed row folds away as a copy, out of the form and of reach', folding);
ok('RepeatList: remove takes the row away, the rest numbered again, focus on the row that took its place', (await rows()) === '1:items[0][name]:items-0-name:ثانٍ|2:items[1][name]:items-1-name:' && (await E(`document.activeElement.id`)) === 'items-0-name' &&
  (await txt('rp-log')) === 'a2;r0;' && (await E(`document.querySelector('#rp + button + .ins-sr-only').textContent`)) === 'حُذف الصف، وبقي 2.', await rows());
await b.sleep(300);
ok('RepeatList: the folded copy leaves once it has shut', (await E(`document.querySelectorAll('#rp > li.is-leaving').length`)) === 0);
await click('#rp > li:not(.is-leaving) .ins-repeat-remove');
ok('RepeatList: at min the remove button turns off', (await E(`document.querySelectorAll('#rp > li:not(.is-leaving)').length`)) === 1 && (await E(`document.querySelector('#rp .ins-repeat-remove').disabled`)) && (await txt('rp-log')) === 'a2;r0;r0;');
await b.sleep(600);
ok('RepeatList: the folded copies are gone after', (await E(`document.querySelectorAll('#rp > li').length`)) === 1);
ok('RepeatList: sortable rows are the sortable plugin\'s, a grip in each', await E(`(() => { const l = document.getElementById('rs'); return l.classList.contains('ins-repeat') && l.classList.contains('ins-sortable') && l.getAttribute('data-ins-sortable') === '' && l.querySelectorAll(':scope > li.ins-repeat-row .ins-sortable-handle').length === 3; })()`));
await E(`document.querySelector('#rs > li:nth-child(1) .ins-sortable-handle').focus(); 0`);
await b.key(' ');
await b.key('ArrowDown');
await b.sleep(300);
await b.key(' ');
await b.sleep(150);
ok('RepeatList: a move from the keys reaches onItemsChange, the rows numbered again', (await txt('rp-log')).endsWith('m1;') &&
  (await E(`[...document.querySelectorAll('#rs > li')].map((l) => l.querySelector('.ins-repeat-num').textContent + l.querySelector('.ins-grow').textContent).join(',')`)) === '1ب,2أ,3ج', await txt('rp-log'));
await unmountAll();

// the rich-text editor
await mount('editor');
const edBuilt = await E(`(() => { const t = document.getElementById('ed'), a = document.getElementById('ed-area'); return { source: t.classList.contains('ins-editor-source') && t.parentNode.classList.contains('ins-editor') && t.name === 'notes', tools: [...t.parentNode.querySelectorAll('.ins-editor-btn')].map((x) => x.getAttribute('data-ins-cmd')).join(','), area: a && a.innerHTML, height: a && a.getAttribute('data-ins-height'), label: !!a && a.getAttribute('aria-labelledby') === document.querySelector('label[for=ed]').id }; })()`);
ok('Editor: built after mount around the real textarea, with the tools asked for', edBuilt.source && edBuilt.tools === 'bold,italic,link' && edBuilt.area === '<p>نص <strong>أول</strong></p>' && edBuilt.height === '160' && edBuilt.label, JSON.stringify(edBuilt));
await E(`(() => { const a = document.getElementById('ed-area'); a.focus(); const r = document.createRange(); r.selectNodeContents(a); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return 0; })()`);
await b.type('ج');
await b.sleep(150);
ok('Editor: an edit reaches onValueChange as clean HTML, and onChange as the textarea\'s input event', (await txt('ed-html')).includes('ج') && (await txt('ed-html')) === (await E(`document.getElementById('ed').value`)) && (await txt('ed-log')).startsWith('input;'), await txt('ed-html'));
const heard = (await txt('ed-log')).length;
await click('#ed-set');
ok('Editor: a value set from React is drawn, and not reported back', (await E(`document.getElementById('ed-area').innerHTML`)) === '<p>من <em>الصفحة</em></p>' && (await txt('ed-html')) === '<p>من <em>الصفحة</em></p>' && (await txt('ed-log')).length === heard);
await click('#ed-lock');
ok('Editor: disabled reaches the writing area and the tools', await E(`(() => { const a = document.getElementById('ed-area'); return a.getAttribute('contenteditable') === 'false' && a.closest('.ins-editor').classList.contains('is-disabled') && [...a.closest('.ins-editor').querySelectorAll('.ins-editor-btn')].every((x) => x.disabled); })()`));
await click('#ed-lock');
ok('Editor: and enabled again', (await attr('#ed-area', 'contenteditable')) === 'true');
await click('#ed-err');
ok('Editor: a Field\'s message describes the writing area', (await attr('#ed-area', 'aria-describedby')) === 'ed-error' && (await attr('#ed-area', 'aria-invalid')) === 'true');
await click('#ed-hide');
ok('Editor: unmounted, nothing of it is left', await E(`!document.getElementById('ed-area') && !document.querySelector('#x .ins-editor')`));
await unmountAll();

// a matrix whose page keeps its value
await mount('marks');
ok('Matrix: a card\'s tag sits after its points', await E(`!!document.querySelector('#mk .ins-matrix-cell > .ins-matrix-points + .ins-matrix-tag')`));
await click('#mk tbody tr > :nth-child(3) label');
await b.sleep(100);
ok('Matrix: a choice the page keeps out is reported, then put back, the row not marked', (await txt('mk-log')) === 'mk-a=2!;' &&
  (await E(`document.querySelector('#mk input[value="1"]').checked && !document.querySelector('#mk input[value="2"]').checked && !document.querySelector('#mk tbody tr').classList.contains('is-overridden')`)), await txt('mk-log'));
await unmountAll();

ok('adoption layer: no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
b.logs.length = 0;

// ------------------------------------------------------------------ from nothing
await b.goto(`${BASE}${OUT}/spa.html`);
for (let i = 0; i < 50 && !(await E(`!!window.__mounted`)); i++) await b.sleep(100);
await b.sleep(300);
const spa = await E(`({ date: document.getElementById('date').type, tree: document.getElementById('tree').getAttribute('role'), otp: document.querySelectorAll('.ins-otp-cell').length })`);
ok('client render: the core imported by a bundle, the app mounted after its scan, every builder ran', spa.date === 'text' && spa.tree === 'tree' && spa.otp === 4, JSON.stringify(spa));
ok('client render: no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));

await b.close();
end();
