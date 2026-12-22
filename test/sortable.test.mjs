// The sortable plugin on test/fixtures/sortable.html: what it writes on the items and handles, a drag by the handle and by the whole item, a press that stays a click, controls inside an item left alone, the keyboard (pick up, move past a fixed item, Home and End, put down, Escape back) with each step read out, a row on an Arabic page, the English words, a page that refuses a move, a cancel with Escape mid-drag, the scrolling box, a stopped list, and items added later, and a <template> in the list that is never an item.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/sortable.html`);
await E(`window.__ev = []; window.__clicks = 0;
  document.addEventListener('ins:sortable', (e) => { __ev.push(e.detail.el.id + ':' + e.detail.from + '>' + e.detail.to + (e.detail.keyboard ? 'k' : '')); if (e.detail.el.id === 'no') e.preventDefault(); });
  document.getElementById('w').addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); __clicks++; }); 0`);

const ids = (list) => E(`[...document.getElementById('${list}').children].map((c) => c.id).join(',')`);
const ev = () => E(`__ev.join(' ')`);
const said = () => E(`new Promise((r) => setTimeout(() => r(document.getElementById('ins-sortable-live')?.textContent ?? null), 120))`);
const centre = (sel) => E(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const press = (x, y) => b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
const moveTo = (x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
const release = (x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
const drag = async (sel, dx, dy, settle = 400) => {
  const p = await centre(sel);
  await b.mouseTo(p.x, p.y);
  await press(p.x, p.y);
  for (let i = 1; i <= 8; i++) { await moveTo(p.x + (dx * i) / 8, p.y + (dy * i) / 8); await b.sleep(16); }
  await release(p.x + dx, p.y + dy);
  await b.sleep(settle);
};
const step = (list) => E(`(() => { const l = document.getElementById('${list}').children; return l[1].getBoundingClientRect().top - l[0].getBoundingClientRect().top; })()`);

// ------------------------------------------------------------------ what it writes
const setup = await E(`(() => { const h = document.querySelector('#q-a .ins-sortable-handle'), help = document.getElementById(h.getAttribute('aria-describedby'));
  return { label: h.getAttribute('aria-label'), help: help && help.textContent, helpHidden: help && help.hidden, qTab: document.getElementById('q-a').hasAttribute('tabindex'),
    wTab: document.getElementById('w-1').getAttribute('tabindex'), fixedTab: document.getElementById('q-m').hasAttribute('tabindex'),
    wBy: document.getElementById('w-1').getAttribute('aria-describedby') }; })()`);
ok('setup: a handle is named and described', setup.label === 'اسحب لإعادة الترتيب' && /المسافة/.test(setup.help) && setup.helpHidden, JSON.stringify(setup));
ok('setup: an item with a handle is not a stop of its own; one without is', !setup.qTab && setup.wTab === '0' && !!setup.wBy);
ok('setup: a fixed item is never a focus stop', !setup.fixedTab);
ok('setup: Insiyab.sortable(list) gives its items', (await E(`Insiyab.sortable('#q').length`)) === 4);

// ------------------------------------------------------------------ pointer
const qs = await step('q');
await drag('#q-a .ins-sortable-handle', 0, qs * 1.2);
ok('drag: by the handle, past the next item', (await ids('q')) === 'q-b,q-a,q-m,q-c' && (await ev()) === 'q:0>1', `${await ids('q')} ${await ev()}`);
ok('drag: every item settles in place', await E(`[...document.querySelectorAll('#q > li')].every((l) => !l.style.transform) && !document.querySelector('#q .is-dragging') && !document.getElementById('q').classList.contains('is-sorting')`));
await drag('#q-c', 0, -qs * 2.2);
ok('drag: an item with a handle does not move by its body', (await ids('q')) === 'q-b,q-a,q-m,q-c' && (await E(`__ev.length`)) === 1);
await drag('#q-m', 0, -qs * 2.2);
ok('drag: a fixed item cannot be picked up', (await E(`__ev.length`)) === 1);
const p0 = await centre('#q-a .ins-sortable-handle');
await b.mouse(p0.x, p0.y);
await b.sleep(150);
ok('drag: a press with no movement is no move', (await E(`__ev.length`)) === 1);

const ws = await step('w');
await drag('#w-2', 0, -ws * 1.1);
ok('drag: an item without a handle moves by its body', (await ids('w')) === 'w-2,w-1,w-3' && (await ev()).endsWith('w:1>0'), await ids('w'));
ok('drag: the click a drop would make is swallowed', (await E(`__clicks`)) === 0);
await drag('#w-link', 0, ws * 1.5);
ok('drag: a link inside an item is still a link, not a grip', (await ids('w')) === 'w-2,w-1,w-3' && (await E(`__ev.length`)) === 2);
await E(`__clicks = 0; 0`);
await b.click('#w-3');
ok('drag: a plain click on an item still reaches the page', (await E(`__clicks`)) === 1);

const n0 = await E(`__ev.length`);
await drag('#no-1', 0, (await step('no')) * 1.2);
ok('refused: the page cancels, the order stays and the items glide back', (await ids('no')) === 'no-1,no-2' && (await E(`__ev.length`)) === n0 + 1 &&
  (await E(`[...document.querySelectorAll('#no > li')].every((l) => !l.style.transform || l.style.transform === 'none' || l.style.transform === '')`)));

const p1 = await centre('#w-1');
await b.mouseTo(p1.x, p1.y);
await press(p1.x, p1.y);
for (let i = 1; i <= 5; i++) { await moveTo(p1.x, p1.y + i * 12); await b.sleep(16); }
await b.key('Escape');
await release(p1.x, p1.y + 60);
await b.sleep(400);
ok('Escape mid-drag puts it back, with no move asked for', (await ids('w')) === 'w-2,w-1,w-3' && (await E(`__ev.length`)) === n0 + 1);

await drag('#off-1', 0, 60);
ok('a list with aria-disabled does not move', (await ids('off')) === 'off-1,off-2' && (await E(`__ev.length`)) === n0 + 1);

const sc = await E(`(() => { const s = document.getElementById('scroller'); s.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = s.getBoundingClientRect(), a = document.getElementById('l-0').getBoundingClientRect(); return { x: a.left + a.width / 2, y: a.top + a.height / 2, bottom: r.bottom }; })()`);
await b.mouseTo(sc.x, sc.y);
await press(sc.x, sc.y);
for (let i = 1; i <= 6; i++) { await moveTo(sc.x, sc.y + ((sc.bottom - 6 - sc.y) * i) / 6); await b.sleep(16); }
await b.sleep(600);
const scrolled = await E(`document.getElementById('scroller').scrollTop`);
await release(sc.x, sc.bottom - 6);
await b.sleep(400);
ok('autoscroll: held near the bottom of its box, the box scrolls', scrolled > 40, scrolled);
ok('autoscroll: and the item lands further down than the box first showed', (await E(`[...document.getElementById('long').children].indexOf(document.getElementById('l-0'))`)) >= 3,
  await E(`[...document.getElementById('long').children].indexOf(document.getElementById('l-0'))`));

// ------------------------------------------------------------------ keyboard
await E(`document.querySelector('#q-a .ins-sortable-handle').focus(); 0`);
await b.key(' ');
ok('keys: Space picks the item up and says where it is', (await E(`document.getElementById('q-a').classList.contains('is-grabbed')`)) && (await said()) === 'التُقط أحمد، الموضع 2 من 4.', await said());
await b.key('ArrowDown');
await b.sleep(250);
ok('keys: the arrow moves it one place, past the fixed item', (await ids('q')) === 'q-b,q-m,q-a,q-c' && (await ev()).endsWith('q:1>2k') && (await said()) === 'أحمد في الموضع 3 من 4.', await ids('q'));
ok('keys: the handle keeps focus', await E(`document.activeElement === document.querySelector('#q-a .ins-sortable-handle')`));
await b.key('Home');
await b.sleep(250);
ok('keys: Home to the start', (await ids('q')) === 'q-a,q-b,q-m,q-c', await ids('q'));
await b.key('End');
await b.sleep(250);
ok('keys: End to the end', (await ids('q')) === 'q-b,q-m,q-c,q-a', await ids('q'));
await b.key('Escape');
await b.sleep(250);
ok('keys: Escape takes it back where it was picked up, and says so', (await ids('q')) === 'q-b,q-a,q-m,q-c' && !(await E(`document.getElementById('q-a').classList.contains('is-grabbed')`)) &&
  (await said()) === 'أُلغي، عاد أحمد إلى الموضع 2 من 4.', `${await ids('q')} ${await said()}`);
await b.key('Enter');
await b.key('ArrowUp');
await b.sleep(250);
await b.key('Enter');
ok('keys: Enter picks up and puts down too', (await ids('q')) === 'q-a,q-b,q-m,q-c' && (await said()) === 'أُفلت أحمد في الموضع 1 من 4.', `${await ids('q')} ${await said()}`);
await b.key('ArrowDown');
await b.sleep(250);
ok('keys: put down, the arrows no longer move it', (await ids('q')) === 'q-a,q-b,q-m,q-c');

await E(`document.getElementById('r-1').focus(); 0`);
const before = await E(`document.getElementById('r-1').getBoundingClientRect().left > document.getElementById('r-2').getBoundingClientRect().left`);
await b.key(' ');
await b.key('ArrowLeft');
await b.sleep(250);
ok('row: on an Arabic page it runs from the right, and the left arrow moves an item on', before && (await ids('row')) === 'r-2,r-1,r-3', await ids('row'));
await b.key('ArrowRight');
await b.sleep(250);
await b.key(' ');
ok('row: the right arrow moves it back', (await ids('row')) === 'r-1,r-2,r-3', await ids('row'));

await E(`document.getElementById('w-1').focus(); 0`);
await b.key(' ');
ok('keys: an item\'s own label names it', (await said()) === 'التُقط الأول، الموضع 2 من 3.', await said());
await b.key('Tab');
await b.sleep(250);
ok('keys: leaving the item puts it down', !(await E(`document.getElementById('w-1').classList.contains('is-grabbed')`)));

ok('English: the handle\'s name and the instructions', (await E(`document.querySelector('#en-1 .ins-sortable-handle').getAttribute('aria-label')`)) === 'Drag to reorder' &&
  (await E(`document.getElementById(document.querySelector('#en-1 .ins-sortable-handle').getAttribute('aria-describedby')).textContent`)).startsWith('Press Space'));

await E(`(() => { const li = document.createElement('li'); li.className = 'card'; li.id = 'w-4'; li.textContent = 'أربعة'; document.getElementById('w').appendChild(li); return 0; })()`);
await b.sleep(50);
ok('an item added later is prepared too', (await E(`document.getElementById('w-4').getAttribute('tabindex')`)) === '0');

// ------------------------------------------------------------------ a template in the list
const tplIds = () => E(`[...document.getElementById('tpl').children].filter((c) => c.tagName === 'LI').map((c) => c.id).join(',')`);
ok('template: Insiyab.sortable(list) gives only the items', (await E(`Insiyab.sortable('#tpl').length`)) === 3 && (await E(`Insiyab.sortable('#tpl').every((i) => i.tagName === 'LI')`)));
ok('template: it is made nothing of: no focus stop, no description, no grab class', await E(`[...document.querySelectorAll('#tpl > template')].every((t) => !t.hasAttribute('tabindex') && !t.hasAttribute('aria-describedby') && !t.classList.contains('is-grabbed'))`));
await E(`document.querySelector('#t-1 .ins-sortable-handle').focus(); 0`);
await b.key(' ');
ok('template: the position counts items only (1 of 3)', (await said()) === 'التُقط أ، الموضع 1 من 3.', await said());
await b.key('ArrowDown');
await b.sleep(250);
ok('template: an arrow moves an item one place, the template not counted', (await tplIds()) === 't-2,t-1,t-3' && (await said()) === 'أ في الموضع 2 من 3.', `${await tplIds()} ${await said()}`);
await b.key('ArrowDown');
await b.sleep(250);
ok('template: past the one in the middle too, to the last place', (await tplIds()) === 't-2,t-3,t-1' && (await said()) === 'أ في الموضع 3 من 3.', `${await tplIds()} ${await said()}`);
await b.key('ArrowDown');
await b.sleep(250);
ok('template: and no further', (await tplIds()) === 't-2,t-3,t-1');
await b.key('Home');
await b.sleep(250);
ok('template: Home puts it first among the items', (await tplIds()) === 't-1,t-2,t-3', await tplIds());
await b.key('End');
await b.sleep(250);
ok('template: End puts it last', (await tplIds()) === 't-2,t-3,t-1', await tplIds());
await b.key('Escape');
await b.sleep(250);
ok('template: Escape takes it back where it was', (await tplIds()) === 't-1,t-2,t-3' && (await said()) === 'أُلغي، عاد أ إلى الموضع 1 من 3.', `${await tplIds()} ${await said()}`);
ok('template: both templates are still in the list, untouched', (await E(`document.querySelectorAll('#tpl > template').length`)) === 2 && (await E(`document.querySelector('#tpl > template').content.children.length`)) === 1);
const tstep = await E(`document.getElementById('t-2').getBoundingClientRect().top - document.getElementById('t-1').getBoundingClientRect().top`);
const n1 = await E(`__ev.length`);
await drag('#t-3', 0, -tstep * 2.2);
ok('template: a drag by the body moves an item past the others to the top', (await tplIds()) === 't-3,t-1,t-2' && (await ev()).endsWith('tpl:2>0'), `${await tplIds()} ${await ev()}`);
ok('template: the move names indices among items only', (await E(`__ev.length`)) === n1 + 1);
await E(`(() => { const li = document.createElement('li'); li.className = 'card'; li.id = 't-4'; li.textContent = 'د'; document.getElementById('tpl').appendChild(li); return 0; })()`);
await b.sleep(50);
ok('template: an item added after the template is prepared as one', (await E(`document.getElementById('t-4').getAttribute('tabindex')`)) === '0' && (await E(`Insiyab.sortable('#tpl').length`)) === 4);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
