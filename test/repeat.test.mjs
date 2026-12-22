// The repeat plugin on test/fixtures/repeat.html: rows added and removed with focus following, the limits turning the buttons off, names and ids renumbered (bracketed and dashed, for and the aria ids, a name with the key further in, nested lists, the shown number), the ins:repeat event and a refused removal, change on the list, the script API, the plugin beside sortable, an English list, and a guarded and a self-saving form that see the change.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/repeat.html`);
await b.sleep(200);
await E(`window.__ev = []; window.__changes = []; window.__cancel = false; window.__sortEv = []; window.__auto = 0;
  document.addEventListener('ins:repeat', (e) => { __ev.push([e.detail.el.id, e.detail.action, e.detail.index, e.detail.count, e.detail.row.isConnected, e.target === e.detail.el].join(':')); if (__cancel && e.detail.el.id === 'keep' && e.detail.action === 'remove') e.preventDefault(); });
  document.addEventListener('change', (e) => { if (e.target.hasAttribute && e.target.hasAttribute('data-ins-repeat')) __changes.push(e.target.id); });
  document.addEventListener('ins:sortable', (e) => __sortEv.push(e.detail.el.id + ':' + e.detail.from + '>' + e.detail.to + (e.detail.keyboard ? 'k' : '')));
  document.addEventListener('ins:autosave', (e) => { __auto++; e.preventDefault(); e.detail.done(true); }); 0`);

const ev = () => E(`__ev.join(' ')`);
const evClear = () => E(`__ev.length = 0; __changes.length = 0; 0`);
const said = () => E(`new Promise((r) => setTimeout(() => r(document.getElementById('ins-repeat-live')?.textContent ?? null), 150))`);
const count = (sel) => E(`document.querySelectorAll(${JSON.stringify(sel + ' > li')}).length`);
const active = () => E(`document.activeElement ? (document.activeElement.name || document.activeElement.id || document.activeElement.tagName) : null`);
const nameList = (sel) => E(`[...document.querySelectorAll(${JSON.stringify(sel + ' > li')})].map((r) => r.querySelector('input').name).join(',')`);
const values = (sel) => E(`[...document.querySelectorAll(${JSON.stringify(sel + ' > li')})].map((r) => r.querySelector('input').value).join(',')`);
const nums = (sel) => E(`[...document.querySelectorAll(${JSON.stringify(sel + ' > li')})].map((r) => r.querySelector('.ins-repeat-num').textContent).join(',')`);
const disabled = (sel) => E(`document.querySelector(${JSON.stringify(sel)}).disabled`);
const rowAttrs = (sel) => E(`[...document.querySelectorAll(${JSON.stringify(sel + ' > li')})].map((r) => { const f = r.querySelector('input'), q = r.querySelectorAll('input')[1];
  return [f.name, f.id, r.querySelector('label').getAttribute('for'), f.getAttribute('aria-describedby'), q.name, q.getAttribute('aria-labelledby'), r.querySelector('[aria-controls]').getAttribute('aria-controls'), r.querySelector('.ins-repeat-num').textContent].join(' '); })`);
const want = (n) => Array.from({ length: n }, (_, i) => [`items[${i}][name]`, `items-${i}-name`, `items-${i}-name`, `items-${i}-hint`, `items[${i}][qty]`, `items-${i}-qty-lab`, `items-${i}-more`, String(i + 1)].join(' '));
const linked = (sel) => E(`(() => { const rows = [...document.querySelectorAll(${JSON.stringify(sel + ' > li')})]; const ids = []; let bad = 0;
  rows.forEach((r) => { r.querySelectorAll('[id]').forEach((e) => ids.push(e.id));
    r.querySelectorAll('[for], [aria-describedby], [aria-labelledby], [aria-controls]').forEach((e) => { ['for', 'aria-describedby', 'aria-labelledby', 'aria-controls'].forEach((a) => { (e.getAttribute(a) || '').split(/\\s+/).filter(Boolean).forEach((id) => { if (!document.getElementById(id)) bad++; }); }); }); });
  return bad === 0 && new Set(ids).size === ids.length; })()`);
const fillValues = (sel, list) => E(`[...document.querySelectorAll(${JSON.stringify(sel + ' > li')})].forEach((r, i) => { r.querySelector('input').value = ${JSON.stringify(list)}[i]; }); 0`);

// ------------------------------------------------------------------ what it builds at load
ok('load: a list is filled up to its minimum from the template', (await count('#items')) === 2, await count('#items'));
ok('load: the filled row takes its place in the names, the ids and what points at them', JSON.stringify(await rowAttrs('#items')) === JSON.stringify(want(2)), JSON.stringify(await rowAttrs('#items')));
ok('load: the template keeps its # so the next row can be numbered', await E(`document.querySelector('#items > template').innerHTML.includes('items[#][name]') && document.querySelector('#items > template').innerHTML.includes('id="items-#-name"')`));
ok('load: the template is not a row, and the plugin\'s own work leaves the page quiet', (await E(`document.querySelectorAll('#items > template').length`)) === 1 && (await E(`document.activeElement === document.body`)));
ok('load: at the minimum the remove buttons are off, the add buttons on', (await E(`[...document.querySelectorAll('#items .ins-repeat-remove')].every((x) => x.disabled)`)) && !(await disabled('#items-add')) && !(await disabled('#items-add-far')));
ok('load: a remove button with no text is named', (await E(`[...document.querySelectorAll('#items .ins-repeat-remove')].every((x) => x.getAttribute('aria-label') === 'حذف الصف')`)));
ok('load: ids are unique and every reference points at something', await linked('#items'));
ok('load: a list with no rows and no minimum stays empty', (await count('#late')) === 0 && (await E(`document.getElementById('late').querySelector(':scope > template') !== null`)));
ok('load: a nested list is filled to its own minimum', (await count('#groups-0-opts')) === 1);

// ------------------------------------------------------------------ add
await evClear();
await b.click('#items-add');
await b.sleep(80);
ok('add: a button next to the list adds a row at the end', (await count('#items')) === 3 && JSON.stringify(await rowAttrs('#items')) === JSON.stringify(want(3)), JSON.stringify(await rowAttrs('#items')));
ok('add: focus goes to the new row\'s first field', (await active()) === 'items[2][name]', await active());
ok('add: ins:repeat says add, the index, the count, with the row already in the list', (await ev()) === 'items:add:2:3:true:true', await ev());
ok('add: and change goes out on the list once', (await E(`__changes.join(',')`)) === 'items', await E(`__changes.join(',')`));
ok('add: the new row rises into place, then settles', (await E(`document.querySelector('#items > li:last-of-type').classList.contains('is-added')`)));
ok('add: it is read out, in Arabic, with the count', (await said()) === 'أُضيف صف جديد، وصار عدد الصفوف 3.', await said());
ok('add: above the minimum the remove buttons come on', await E(`[...document.querySelectorAll('#items .ins-repeat-remove')].every((x) => !x.disabled)`));
ok('add: the numbers shown run from one', (await nums('#items')) === '1,2,3', await nums('#items'));
await b.sleep(450);
ok('add: the entrance class is gone after it', await E(`!document.querySelector('#items .is-added')`));
await b.click('#items-add-far');
await b.sleep(80);
ok('add: a button that names the list (="#items") works from anywhere', (await count('#items')) === 4 && JSON.stringify(await rowAttrs('#items')) === JSON.stringify(want(4)));
ok('add: at the maximum every add button for the list is off', (await disabled('#items-add')) && (await disabled('#items-add-far')));
await evClear();
await E(`document.getElementById('items-add').disabled = false; 0`);
await b.click('#items-add');
ok('add: a click past the maximum adds nothing (the script refuses too)', (await count('#items')) === 4 && (await E(`Insiyab.repeat('#items', 'add')`)) === null && (await count('#items')) === 4 && (await ev()) === '');
await E(`document.getElementById('items-add').disabled = true; 0`);
ok('add: ids stay unique and linked at four rows', await linked('#items'));

// ------------------------------------------------------------------ remove
await fillValues('#items', ['r0', 'r1', 'r2', 'r3']);
await evClear();
await b.click('#items > li:nth-of-type(2) .ins-repeat-remove');
await b.sleep(300);
ok('remove: the button takes its own row away', (await values('#items')) === 'r0,r2,r3', await values('#items'));
ok('remove: the rest are numbered again, with no gap', JSON.stringify(await rowAttrs('#items')) === JSON.stringify(want(3)), JSON.stringify(await rowAttrs('#items')));
ok('remove: and every for, aria-describedby, aria-labelledby and aria-controls still points at its own row', await linked('#items'));
ok('remove: focus goes to the row that took its place', (await E(`document.activeElement.value`)) === 'r2' && (await active()) === 'items[1][name]', await active());
ok('remove: ins:repeat comes before it, with the row still in the page and the count it will have', (await ev()) === 'items:remove:1:3:true:true', await ev());
ok('remove: change goes out on the list', (await E(`__changes.join(',')`)) === 'items');
ok('remove: it is read out', (await said()) === 'حُذف الصف، وبقي 3.', await said());
ok('remove: below the maximum the add buttons come back', !(await disabled('#items-add')) && !(await disabled('#items-add-far')));
await b.click('#items > li:nth-of-type(3) .ins-repeat-remove');
await b.sleep(300);
ok('remove: the last row removed, focus goes to the one before it', (await values('#items')) === 'r0,r2' && (await E(`document.activeElement.value`)) === 'r2', await active());
ok('remove: at the minimum the remove buttons are off again', await E(`[...document.querySelectorAll('#items .ins-repeat-remove')].every((x) => x.disabled)`));
await evClear();
await b.click('#items > li:nth-of-type(1) .ins-repeat-remove');
ok('remove: a click on a disabled one does nothing', (await count('#items')) === 2 && (await ev()) === '');
ok('remove: the script refuses below the minimum too', (await E(`Insiyab.repeat('#items', 'remove', 0)`)) === false && (await count('#items')) === 2 && (await ev()) === '');
await E(`document.getElementById('items-add').focus(); 0`);
await E(`Insiyab.repeat('#items', 'add'); 0`);
await E(`document.getElementById('items-add').focus(); 0`);
await E(`Insiyab.repeat('#items', 'remove', 0); 0`);
ok('remove: focus that was not in the row stays where it was', (await active()) === 'items-add');
await E(`document.activeElement.blur(); 0`);
await E(`Insiyab.repeat('#items', 'add'); document.activeElement.blur(); Insiyab.repeat('#items', 'remove', 0); 0`);
ok('remove: with nothing focused it goes to the row that took its place', (await E(`document.activeElement !== document.body && document.getElementById('items').contains(document.activeElement)`)));

// ------------------------------------------------------------------ a refused removal
await evClear();
await E(`window.__cancel = true; 0`);
await b.click('#keep-a .ins-repeat-remove');
await b.sleep(300);
ok('cancel: preventDefault on ins:repeat keeps the row', (await count('#keep')) === 2 && (await E(`document.getElementById('keep-a').isConnected`)), await count('#keep'));
ok('cancel: the event was asked, no change went out', (await ev()) === 'keep:remove:0:1:true:true' && (await E(`__changes.length`)) === 0, await ev());
ok('cancel: the script says it stayed', (await E(`Insiyab.repeat('#keep', 'remove', 0)`)) === false && (await count('#keep')) === 2);
await E(`window.__cancel = false; 0`);
await b.click('#keep-a .ins-repeat-remove');
await b.sleep(300);
ok('cancel: answered otherwise, the same click removes it', (await count('#keep')) === 1 && (await E(`!document.getElementById('keep-a')`)));
await E(`(() => { const x = document.querySelector('#keep .ins-repeat-remove'); x.setAttribute('aria-label', 'مخصص'); Insiyab.repeat('#keep', 'add'); return 0; })()`);
ok('names: a remove button that already has a name keeps it', (await E(`document.querySelector('#keep .ins-repeat-remove').getAttribute('aria-label')`)) === 'مخصص');

// ------------------------------------------------------------------ a name with the key further in
await b.click('#late-add');
await b.sleep(80);
ok('late: a button before the list, with none before it, feeds the list after it', (await count('#late')) === 1);
await b.click('#late-add');
await b.sleep(80);
ok('late: [key][n] further into a name is numbered', (await nameList('#late')) === 'contact[phones][0][number],contact[phones][1][number]', await nameList('#late'));
ok('late: so is the id, and the shown number', (await E(`[...document.querySelectorAll('#late input')].map((i) => i.id).join(',')`)) === 'contact-phones-0,contact-phones-1' && (await nums('#late')) === '1,2');
await b.click('#late > li:nth-of-type(1) .ins-repeat-remove');
await b.sleep(300);
ok('late: after a removal it is numbered from zero again', (await nameList('#late')) === 'contact[phones][0][number]' && (await E(`document.querySelector('#late input').id`)) === 'contact-phones-0');
ok('late: one row left, and the template beside it', (await E(`document.getElementById('late').children.length`)) === 2);
await b.click('#late > li:nth-of-type(1) .ins-repeat-remove');
await b.sleep(300);
ok('late: with no minimum the last row can go too, and focus goes to the add button', (await count('#late')) === 0 && (await active()) === 'late-add', await active());

await E(`for (let i = 0; i < 12; i++) Insiyab.repeat('#late', 'add'); 0`);
ok('late: two-digit places are numbered whole', (await E(`document.querySelectorAll('#late input')[11].name`)) === 'contact[phones][11][number]' && (await E(`document.querySelectorAll('#late input')[11].id`)) === 'contact-phones-11' && (await nums('#late')).endsWith(',11,12'), await nums('#late'));
await E(`Insiyab.repeat('#late', 'remove', 2); 0`);
ok('late: and close up the same way', (await count('#late')) === 11 && (await E(`document.querySelectorAll('#late input')[10].name`)) === 'contact[phones][10][number]');
await E(`for (let i = 0; i < 11; i++) Insiyab.repeat('#late', 'remove', 0); 0`);

// ------------------------------------------------------------------ nested lists
const grp = () => E(`[...document.querySelectorAll('#groups input')].map((i) => i.name).join(' ')`);
ok('nested: names carry both numbers', (await grp()) === 'groups[0][title] groups[0][opts][0][label]', await grp());
await b.click('#groups > li:nth-of-type(1) .ins-btn');
await b.sleep(80);
ok('nested: an add button inside a row feeds its own inner list', (await grp()) === 'groups[0][title] groups[0][opts][0][label] groups[0][opts][1][label]' && (await count('#groups')) === 1, await grp());
ok('nested: the inner ids follow, and the inner numbers run from one', (await E(`[...document.querySelectorAll('#groups-0-opts input')].map((i) => i.id).join(',')`)) === 'groups-0-opts-0-label,groups-0-opts-1-label' && (await nums('#groups-0-opts')) === '1,2');
await b.click('#groups-add');
await b.sleep(80);
ok('nested: a new outer row arrives with its own inner list filled to its minimum', (await grp()) === 'groups[0][title] groups[0][opts][0][label] groups[0][opts][1][label] groups[1][title] groups[1][opts][0][label]', await grp());
ok('nested: the outer number is the row\'s own, not an inner one', (await E(`[...document.querySelectorAll('#groups > li')].map((r) => r.querySelector(':scope > .ins-repeat-num').textContent).join(',')`)) === '1,2');
await b.click('#groups > li:nth-of-type(2) .ins-btn');
await b.click('#groups > li:nth-of-type(2) .ins-btn');
await b.sleep(80);
ok('nested: two added in the second group count from its own zero', (await E(`[...document.querySelectorAll('#groups > li:nth-of-type(2) ol input')].map((i) => i.name).join(' ')`)) === 'groups[1][opts][0][label] groups[1][opts][1][label] groups[1][opts][2][label]');
ok('nested: and the first group did not change', (await count('#groups > li:nth-of-type(1) > ol')) === 2);
await b.click('#groups > li:nth-of-type(1) > .ins-repeat-remove');
await b.sleep(300);
ok('nested: removing the first group numbers the second as the first, inside and out', (await grp()) === 'groups[0][title] groups[0][opts][0][label] groups[0][opts][1][label] groups[0][opts][2][label]', await grp());
ok('nested: its inner ids and the numbers shown follow', (await E(`[...document.querySelectorAll('#groups input')].map((i) => i.id).join(',')`)) === 'groups-0-title,groups-0-opts-0-label,groups-0-opts-1-label,groups-0-opts-2-label' && (await nums('#groups > li > ol')) === '1,2,3');
ok('nested: even the inner template is told the new outer number', (await E(`document.querySelector('#groups > li ol > template').content.querySelector('input').name`)) === 'groups[0][opts][#][label]');
await b.click('#groups > li:nth-of-type(1) ol > li:nth-of-type(1) .ins-repeat-remove');
await b.sleep(300);
ok('nested: an inner remove button takes only its inner row, and the inner names close up', (await grp()) === 'groups[0][title] groups[0][opts][0][label] groups[0][opts][1][label]' && (await count('#groups')) === 1, await grp());

// ------------------------------------------------------------------ with the sortable plugin
ok('sortable: the template is not an item', (await E(`Insiyab.sortable('#steps').length`)) === 3);
const stepNames = () => E(`[...document.querySelectorAll('#steps > li')].map((r) => r.querySelector('input').value + '=' + r.querySelector('input').name + ':' + r.querySelector('input').id + ':' + r.querySelector('.ins-repeat-num').textContent).join(' ')`);
ok('sortable: before any move', (await stepNames()) === 'ألف=steps[0][text]:steps-0-text:1 باء=steps[1][text]:steps-1-text:2 جيم=steps[2][text]:steps-2-text:3', await stepNames());
await E(`document.querySelector('#steps-a .ins-sortable-handle').focus(); 0`);
await b.key(' ');
await b.key('ArrowDown');
await b.sleep(250);
await b.key(' ');
await b.sleep(250);
ok('sortable: a move from the keys', (await E(`[...document.getElementById('steps').children].filter((c) => c.tagName === 'LI').map((c) => c.id).join(',')`)) === 'steps-b,steps-a,steps-c' && (await E(`__sortEv.join(' ')`)) === 'steps:0>1k', await E(`__sortEv.join(' ')`));
ok('sortable: and the names, ids and numbers follow the new order', (await stepNames()) === 'باء=steps[0][text]:steps-0-text:1 ألف=steps[1][text]:steps-1-text:2 جيم=steps[2][text]:steps-2-text:3', await stepNames());
const pt = await E(`(() => { const h = document.querySelector('#steps-c .ins-sortable-handle'); h.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = h.getBoundingClientRect(); const s = document.getElementById('steps-b').getBoundingClientRect(); const t = document.getElementById('steps-c').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, step: t.top - s.top }; })()`);
await b.mouseTo(pt.x, pt.y);
await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', buttons: 1, clickCount: 1 });
for (let i = 1; i <= 8; i++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y - (pt.step * 2.2 * i) / 8, button: 'left', buttons: 1 }); await b.sleep(16); }
await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y - pt.step * 2.2, button: 'left', buttons: 0, clickCount: 1 });
await b.sleep(450);
ok('sortable: a drag by the handle moves a row to the top', (await E(`[...document.getElementById('steps').children].filter((c) => c.tagName === 'LI').map((c) => c.id).join(',')`)) === 'steps-c,steps-b,steps-a', await E(`__sortEv.join(' ')`));
ok('sortable: and the fields are numbered by the new places', (await stepNames()) === 'جيم=steps[0][text]:steps-0-text:1 باء=steps[1][text]:steps-1-text:2 ألف=steps[2][text]:steps-2-text:3', await stepNames());
await evClear();
await b.click('#steps-add');
await b.sleep(80);
ok('sortable: a row added lands after the last row, not after the template', (await E(`document.getElementById('steps').lastElementChild.tagName`)) === 'TEMPLATE' && (await nameList('#steps')) === 'steps[0][text],steps[1][text],steps[2][text],steps[3][text]', await nameList('#steps'));
ok('sortable: it is a sortable item with a named handle', (await E(`Insiyab.sortable('#steps').length`)) === 4 && (await E(`document.querySelector('#steps > li:nth-of-type(4) .ins-sortable-handle').getAttribute('aria-label')`)) === 'اسحب لإعادة الترتيب');
await E(`document.querySelector('#steps > li:nth-of-type(4) .ins-sortable-handle').focus(); 0`);
await b.key(' ');
await b.key('Home');
await b.sleep(250);
await b.key(' ');
await b.sleep(250);
ok('sortable: the new row moves from the keys and is numbered where it lands', (await E(`document.querySelector('#steps > li:nth-of-type(1) input').name`)) === 'steps[0][text]' && (await E(`document.querySelector('#steps > li:nth-of-type(1) input').value`)) === '' && (await nums('#steps')) === '1,2,3,4', await nums('#steps'));
await b.click('#steps > li:nth-of-type(2) .ins-repeat-remove');
await b.sleep(300);
ok('sortable: a removal numbers the rest again', (await nameList('#steps')) === 'steps[0][text],steps[1][text],steps[2][text]' && (await nums('#steps')) === '1,2,3', await nameList('#steps'));

// ------------------------------------------------------------------ English, left to right
await evClear();
ok('en: filled to its minimum, the remove button named in English and off', (await count('#en-rows')) === 1 && (await E(`document.querySelector('#en-rows .ins-repeat-remove').getAttribute('aria-label')`)) === 'Remove row' && (await disabled('#en-rows .ins-repeat-remove')));
await E(`document.getElementById('en-add').focus(); 0`);
await b.key('Enter');
await b.sleep(80);
ok('en: the add button from the keyboard', (await count('#en-rows')) === 2 && (await nameList('#en-rows')) === 'rows[0][name],rows[1][name]', await nameList('#en-rows'));
ok('en: focus on the new row\'s field, the label points at it', (await active()) === 'rows[1][name]' && (await E(`document.querySelector('#en-rows > li:nth-of-type(2) label').htmlFor`)) === 'rows-1-name' && (await E(`document.getElementById('rows-1-name') === document.activeElement`)));
ok('en: read out in English', (await said()) === 'Row added, 2 rows.', await said());
await b.click('#en-add');
await b.sleep(80);
ok('en: at three rows the add button is off', (await count('#en-rows')) === 3 && (await disabled('#en-add')));
await E(`document.querySelector('#en-rows > li:nth-of-type(2) .ins-repeat-remove').focus(); 0`);
await b.key(' ');
await b.sleep(300);
ok('en: a remove button from the keyboard, focus to the row that took its place', (await count('#en-rows')) === 2 && (await active()) === 'rows[1][name]' && (await nums('#en-rows')) === '1,2', await active());
ok('en: and read out', (await said()) === 'Row removed, 2 left.', await said());
ok('en: ids and labels follow', (await E(`[...document.querySelectorAll('#en-rows > li')].every((r, i) => r.querySelector('input').id === 'rows-' + i + '-name' && r.querySelector('label').htmlFor === 'rows-' + i + '-name')`)));
ok('en: laid out from the left, the number before the field', await E(`(() => { const r = document.querySelector('#en-rows > li'); return r.querySelector('.ins-repeat-num').getBoundingClientRect().left < r.querySelector('input').getBoundingClientRect().left; })()`));
ok('ar: laid out from the right, the number before the field', await E(`(() => { const r = document.querySelector('#items > li'); return r.querySelector('.ins-repeat-num').getBoundingClientRect().left > r.querySelector('input').getBoundingClientRect().left; })()`));

// ------------------------------------------------------------------ the script
const api = await E(`(() => { const rows = Insiyab.repeat('#items'); return { isArray: Array.isArray(rows), n: rows.length, same: rows.every((r) => r.parentNode === document.getElementById('items')), none: Insiyab.repeat('#nope'), byEl: Insiyab.repeat(document.getElementById('items')).length }; })()`);
ok('api: Insiyab.repeat(list) gives the rows, never the template; a missing list gives null', api.isArray && api.n === (await count('#items')) && api.same && api.none === null && api.byEl === api.n, JSON.stringify(api));
await evClear();
const added = await E(`(() => { const r = Insiyab.repeat('#items', 'add'); return { tag: r.tagName, last: r.nextElementSibling === null || r.nextElementSibling.tagName === 'TEMPLATE' }; })()`);
ok('api: (list, "add") adds a row and gives it back', added.tag === 'LI' && added.last && (await ev()).startsWith('items:add:'), JSON.stringify(added));
ok('api: it moves focus and fires change like a click', (await E(`document.getElementById('items').contains(document.activeElement)`)) && (await E(`__changes.join(',')`)) === 'items');
await evClear();
ok('api: (list, "remove", index) takes that row and says yes', (await E(`Insiyab.repeat('#items', 'remove', 0)`)) === true && (await ev()).startsWith('items:remove:0:'), await ev());
const rowEl = await E(`(() => { Insiyab.repeat('#items', 'add'); const r = Insiyab.repeat('#items')[1]; return Insiyab.repeat('#items', 'remove', r) === true && !r.isConnected; })()`);
ok('api: (list, "remove", row) takes that row', rowEl === true);
ok('api: an index that is not there is false', (await E(`Insiyab.repeat('#items', 'remove', 99)`)) === false);
ok('api: the list is still numbered after the script\'s changes', await linked('#items') && JSON.stringify(await rowAttrs('#items')) === JSON.stringify(want(await count('#items'))), JSON.stringify(await rowAttrs('#items')));
await E(`(() => { const l = document.createElement('ol'); l.id = 'built'; l.setAttribute('data-ins-repeat', 'b'); l.setAttribute('data-ins-repeat-min', '2'); l.innerHTML = '<template><li><input name="b[#]" id="b-#"></li></template>'; document.getElementById('late-wrap').appendChild(l); return 0; })()`);
ok('api: a list built after the page loaded is taken on by Insiyab.repeat(list)', (await E(`Insiyab.repeat('#built').length`)) === 2 && (await nameList('#built')) === 'b[0],b[1]', await nameList('#built'));
await E(`Insiyab.repeat('#built', 'add'); 0`);
ok('api: and on by itself afterwards', (await nameList('#built')) === 'b[0],b[1],b[2]' && (await E(`document.getElementById('built').querySelectorAll('input')[2].id`)) === 'b-2');
await E(`(() => { const l = document.createElement('ol'); l.id = 'by-init'; l.setAttribute('data-ins-repeat', 'c'); l.setAttribute('data-ins-repeat-min', '1'); l.innerHTML = '<template><li><input name="c[#]"></li></template>'; document.getElementById('late-wrap').appendChild(l); Insiyab.init(document.getElementById('late-wrap')); return 0; })()`);
ok('api: Insiyab.init(scope) finds a new list too', (await nameList('#by-init')) === 'c[0]');
await E(`document.getElementById('built').insertBefore((() => { const li = document.createElement('li'); li.innerHTML = '<input name="b[9]" id="b-9">'; return li; })(), document.getElementById('built').firstChild); 0`);
await b.sleep(60);
ok('api: a row put in by the page is numbered by the list at once', (await nameList('#built')) === 'b[0],b[1],b[2],b[3]', await nameList('#built'));

// ------------------------------------------------------------------ a form that sees the change
ok('forms: the FormData of the form has the names with no gap', await E(`(() => { const f = new FormData(document.getElementById('f-items')); const k = [...f.keys()].filter((x) => x.startsWith('items[')); const n = k.length / 2; return k.join(',') === Array.from({ length: n }, (_, i) => 'items[' + i + '][name],items[' + i + '][qty]').join(','); })()`));
ok('forms: a guarded form begins with nothing to lose', (await E(`Insiyab.guard('#f-guard')`)) === false);
await b.click('#guard-add');
await b.sleep(80);
ok('forms: adding a row to a guarded form makes it dirty', (await E(`Insiyab.guard('#f-guard')`)) === true);
await E(`Insiyab.guard('#f-guard', false); 0`);
ok('forms: kept as saved', (await E(`Insiyab.guard('#f-guard')`)) === false);
await E(`Insiyab.repeat('#guarded', 'remove', 0); 0`);
ok('forms: and removing the row is a change again', (await E(`Insiyab.guard('#f-guard')`)) === true);
await E(`window.__auto = 0; 0`);
await b.click('#auto-add');
await b.sleep(400);
ok('forms: a row added to a self-saving form is saved by its change event', (await E(`__auto`)) === 1, await E(`__auto`));
await E(`window.__auto = 0; Insiyab.repeat('#auto', 'remove', 0); 0`);
await b.sleep(400);
ok('forms: and so is one taken away', (await E(`__auto`)) === 1, await E(`__auto`));

// ------------------------------------------------------------------ leaving
await E(`Insiyab.repeat('#items', 'add'); Insiyab.repeat('#items', 'add'); 0`);
await b.sleep(450);
const before = await E(`Insiyab.repeat('#items').length`);
await b.click('#items > li:nth-of-type(1) .ins-repeat-remove');
const going = await E(`(() => { const r = document.querySelector('#items > .is-leaving'); if (!r) return null; const left = Insiyab.repeat('#items');
  return { inert: r.inert, off: [...r.querySelectorAll('input, button')].every((x) => x.disabled), hidden: r.getAttribute('aria-hidden'), anim: getComputedStyle(r).animationName, counted: left.includes(r), left: left.length, nums: left.map((x) => x.querySelector('.ins-repeat-num').textContent).join(',') }; })()`);
ok('leave: a row removed by its button folds away, already out of the count, inert, its fields off', !!going && going.inert && going.off && going.hidden === 'true' && going.anim === 'ins-repeat-out' && !going.counted && going.left === before - 1 && going.nums === Array.from({ length: before - 1 }, (_, i) => i + 1).join(','), JSON.stringify(going));
await b.sleep(450);
ok('leave: then it is gone from the page', await E(`!document.querySelector('#items > .is-leaving') && document.querySelectorAll('#items > li').length === Insiyab.repeat('#items').length`));
const viaApi = await E(`(() => { const r = Insiyab.repeat('#items')[0]; Insiyab.repeat('#items', 'remove', r); return !r.isConnected; })()`);
ok('leave: a removal by the script is at once', viaApi === true);
await b.mouseTo(5, 5);

// ------------------------------------------------------------------ motion off, light and dark
await E(`document.documentElement.setAttribute('data-ins-fx', 'off'); 0`);
await E(`Insiyab.repeat('#items', 'add'); 0`);
ok('fx off: no entrance class on a new row', await E(`!document.querySelector('#items .is-added')`));
await E(`Insiyab.repeat('#items', 'add'); 0`);
await b.click('#items > li:nth-of-type(1) .ins-repeat-remove');
ok('fx off: a removed row goes at once', await E(`!document.querySelector('#items > .is-leaving') && document.querySelectorAll('#items > li').length === Insiyab.repeat('#items').length`));
await b.mouseTo(5, 5);
await E(`document.documentElement.removeAttribute('data-ins-fx'); 0`);
for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(250);
  await b.size(1280, 900);
  const look = await E(`(() => { const num = document.querySelector('#items .ins-repeat-num'), rm = document.querySelector('#items .ins-repeat-remove'), row = document.querySelector('#items > li');
    const nb = getComputedStyle(num), rb = getComputedStyle(row), rc = getComputedStyle(rm);
    return { numBg: nb.backgroundColor, numInk: nb.color, rowBg: rb.backgroundColor, rowBorder: rb.borderTopColor, rmInk: rc.color, rmOp: rc.opacity, rmDis: rm.disabled }; })()`);
  ok(`${theme}: the number is a tinted pill with its own ink, the row a bordered card`, look.numBg !== 'rgba(0, 0, 0, 0)' && look.numInk !== look.numBg && look.rowBorder !== 'rgba(0, 0, 0, 0)', JSON.stringify(look));
  await b.hover('#items > li:nth-of-type(1) .ins-repeat-remove');
  await b.sleep(250);
  const hov = await E(`(() => { const rm = document.querySelector('#items .ins-repeat-remove'); const s = getComputedStyle(rm); return { ink: s.color, bg: s.backgroundColor, dis: rm.disabled }; })()`);
  ok(`${theme}: an enabled remove button goes red under the pointer`, hov.dis === false && hov.bg !== 'rgba(0, 0, 0, 0)' && hov.ink !== look.rmInk, JSON.stringify({ look, hov }));
  await b.mouseTo(5, 5);
}
await E(`Insiyab.theme('light'); 0`);
await E(`Insiyab.repeat('#items'); 0`);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
