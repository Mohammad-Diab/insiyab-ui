// The form guard, the matrix's suggested choice and the generated mark on test/fixtures/guard-matrix.html: beforeunload (synthetic and a real navigation) only while there are unsaved changes, a link asking through the library's confirmation and made again on yes, a sent form, a self-saving form, the question's words in both languages; the dashed rim, the tag, its link to the radio, .is-overridden and the ins:matrix detail in both directions and both themes; the spark and words first inside an element, or the spark alone with the words as its name and tooltip.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/guard-matrix.html`);
await b.sleep(200);
await E(`window.__clicks = []; window.__subs = []; window.__stopSubmit = false; window.__mat = []; window.__done = null; window.__saves = 0; window.__hold = true;
  window.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a'); if (a) { __clicks.push(a.id); e.preventDefault(); } });
  window.addEventListener('submit', (e) => { if (e.target.method === 'dialog') return; __subs.push(e.target.id); e.preventDefault(); });
  document.getElementById('g1').addEventListener('submit', (e) => { if (__stopSubmit) e.preventDefault(); });
  document.addEventListener('ins:matrix', (e) => __mat.push({ row: e.detail.row.id, input: e.detail.input.id, value: e.detail.value, suggested: e.detail.suggested, overridden: e.detail.overridden, el: e.detail.el.id }));
  document.addEventListener('ins:autosave', (e) => { if (e.detail.el.id !== 'g-auto' || !__hold) return; __saves++; e.preventDefault(); __done = e.detail.done; }); 0`);

const dirty = (id) => E(`Insiyab.guard('#${id}')`);
const leave = () => E(`(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })()`);
const dlg = () => E(`(() => { const d = [...document.querySelectorAll('dialog.ins-dialog')].find((x) => x.open); return d ? { text: d.textContent.replace(/\\s+/g, ' ').trim(), title: d.querySelector('.ins-dialog-title') && d.querySelector('.ins-dialog-title').textContent, ok: d.querySelector('button[value=ok]').textContent, no: d.querySelector('button[value=cancel]').textContent, danger: !!d.querySelector('button[value=ok].ins-btn--danger'), focus: document.activeElement.value } : null; })()`);
const clicks = () => E(`__clicks.join(',')`);
const clearClicks = () => E(`__clicks.length = 0; 0`);
const cleanAll = () => E(`document.getElementById('g1-name').value = 'ثابت'; document.getElementById('g2-name').value = ''; document.getElementById('en-name').value = ''; document.getElementById('g1-chk').checked = false; document.getElementById('g1-sel').value = 'a'; document.getElementById('g1-txt').value = ''; ['g1', 'g2', 'g-en', 'plain'].forEach((id) => Insiyab.guard('#' + id, false)); Insiyab.guard('#g-auto', false); 0`);

// ------------------------------------------------------------------ nothing to lose
ok('guard: a form that was only built has nothing to lose', (await dirty('g1')) === false && (await dirty('g2')) === false && (await dirty('g-auto')) === false && (await dirty('g-en')) === false);
ok('guard: leaving the page is not interrupted', (await leave()) === false);
ok('guard: Insiyab.guard on something that is not there is null', (await E(`Insiyab.guard('#nope')`)) === null);
await b.click('#away');
await b.sleep(200);
ok('guard: a link is a link while nothing is unsaved', (await clicks()) === 'away' && (await dlg()) === null, await clicks());
await clearClicks();

// ------------------------------------------------------------------ a change
await b.click('#g1-name');
await b.type('س');
ok('guard: typing in a guarded form is an unsaved change', (await dirty('g1')) === true);
ok('guard: leaving the page asks (beforeunload is cancelled)', (await leave()) === true);
await E(`document.getElementById('g1-name').value = 'ثابت'; 0`);
ok('guard: typed back to what it was, there is nothing to lose again', (await dirty('g1')) === false && (await leave()) === false);
await E(`document.getElementById('g1-chk').checked = true; 0`);
ok('guard: a checkbox counts', (await dirty('g1')) === true);
await E(`document.getElementById('g1-chk').checked = false; document.getElementById('g1-sel').value = 'b'; 0`);
ok('guard: a select counts', (await dirty('g1')) === true);
await E(`document.getElementById('g1-sel').value = 'a'; document.getElementById('g1-txt').value = 'x'; 0`);
ok('guard: a textarea counts', (await dirty('g1')) === true);
await E(`document.getElementById('g1-txt').value = ''; 0`);
ok('guard: and all of them back, clean', (await dirty('g1')) === false);
await E(`document.getElementById('g1-name').value = 'غيّرته'; document.getElementById('g1').reset(); 0`);
ok('guard: a reset puts the fields back, and the guard sees it', (await dirty('g1')) === false);
await E(`document.getElementById('plain-name').value = 'x'; 0`);
ok('guard: a form with no data-ins-guard is not watched', (await dirty('plain')) === false && (await leave()) === false);
await b.click('#away');
await b.sleep(200);
ok('guard: nor does its change stop a link', (await clicks()) === 'away' && (await dlg()) === null);
await clearClicks();

// ------------------------------------------------------------------ the question on a link
await E(`document.getElementById('g1-name').value = 'تغيّر'; 0`);
await b.click('#away');
await b.sleep(300);
const q = await dlg();
ok('link: a link click asks with the library\'s confirmation, the default question and words', q && q.text.includes('في الصفحة تغييرات لم تُحفظ بعد') && q.title === 'أتغادر الصفحة؟' && q.ok === 'مغادرة' && q.no === 'البقاء', JSON.stringify(q));
ok('link: the leaving button is the red one, and focus starts on staying', q && q.danger && q.focus === 'cancel', JSON.stringify(q));
ok('link: the page\'s own click handlers have not seen the click yet', (await clicks()) === '', await clicks());
await b.key('Escape');
await b.sleep(300);
ok('link: Escape is a no, the link is not followed', (await dlg()) === null && (await clicks()) === '' && (await dirty('g1')) === true);
await b.click('#away');
await b.sleep(300);
await b.click('dialog[open] button[value="cancel"]');
await b.sleep(300);
ok('link: "stay" is a no too', (await dlg()) === null && (await clicks()) === '', JSON.stringify([await dlg(), await clicks()]));
await b.click('#away');
await b.sleep(300);
await b.click('dialog[open] button[value="ok"]');
await b.sleep(300);
ok('link: "leave" makes the same click again, which reaches the page and goes through', (await clicks()) === 'away' && (await dlg()) === null, JSON.stringify([await dlg(), await clicks()]));
ok('link: and the browser is not asked a second time while it leaves', (await leave()) === false);
await b.sleep(1700);
ok('link: the pass lasts a moment only', (await leave()) === true);
await clearClicks();
await b.click('#query');
await b.sleep(300);
ok('link: a link to the same page with another query asks', (await dlg()) !== null && (await clicks()) === '');
await b.key('Escape');
await b.sleep(300);
for (const id of ['hash', 'bare', 'blank', 'dl', 'js']) {
  await b.click('#' + id);
  await b.sleep(150);
}
ok('link: a #fragment, a bare #, a new window, a download and a javascript: link are left alone', (await clicks()) === 'hash,bare,blank,dl,js' && (await dlg()) === null, await clicks());
await clearClicks();
await E(`document.getElementById('same').setAttribute('href', location.pathname + '#sec'); 0`);
await b.click('#same');
await b.sleep(150);
ok('link: so is a #fragment on this very page written in full', (await clicks()) === 'same' && (await dlg()) === null, await clicks());
await clearClicks();
const c = await b.send('Runtime.evaluate', { expression: `(() => { const r = document.getElementById('away').getBoundingClientRect(); document.getElementById('away').scrollIntoView({ block: 'center' }); const q = document.getElementById('away').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`, returnByValue: true });
await b.mouse(c.result.result.value.x, c.result.result.value.y, 2);
await b.sleep(200);
ok('link: Ctrl+click (a new tab) is left alone', (await dlg()) === null && (await clicks()) === 'away', await clicks());
await clearClicks();
await E(`Insiyab.guard('#g1', false); 0`);
ok('link: kept as saved, the same link goes without a question', (await dirty('g1')) === false);
await b.click('#away');
await b.sleep(200);
ok('link: and is followed at once', (await clicks()) === 'away' && (await dlg()) === null);
await clearClicks();

// ------------------------------------------------------------------ whose question
await cleanAll();
await E(`document.getElementById('g2-name').value = 'مسودة'; 0`);
await b.click('#away');
await b.sleep(300);
const own = await dlg();
ok('question: the attribute\'s value is the question', own && own.text.includes('هل تريد ترك المسودة؟') && !own.text.includes('لم تُحفظ بعد') && own.title === 'أتغادر الصفحة؟', JSON.stringify(own));
await b.key('Escape');
await b.sleep(300);
await E(`document.getElementById('g1-name').value = 'تغيّر'; 0`);
await b.click('#away');
await b.sleep(300);
const first = await dlg();
ok('question: with two forms unsaved, the first one in the page asks', first && first.text.includes('لم تُحفظ بعد') && !first.text.includes('المسودة؟'), JSON.stringify(first));
await b.key('Escape');
await b.sleep(300);
await cleanAll();
await E(`document.getElementById('en-name').value = 'x'; 0`);
await b.click('#away');
await b.sleep(300);
const en = await dlg();
ok('question: an English form asks in English', en && en.text.includes('This page has changes that are not saved yet, and they will be lost if you leave.') && en.title === 'Leave the page?' && en.ok === 'Leave' && en.no === 'Stay', JSON.stringify(en));
await b.key('Escape');
await b.sleep(300);
await cleanAll();

// ------------------------------------------------------------------ a sent form
await E(`document.getElementById('g1-name').value = 'سيُرسل'; 0`);
await b.click('#g1-send');
await b.sleep(150);
ok('submit: a sent form has nothing to lose', (await E(`__subs.join(',')`)) === 'g1' && (await dirty('g1')) === false);
ok('submit: the browser is not asked while the page goes to its action', (await leave()) === false);
await b.click('#away');
await b.sleep(200);
ok('submit: and a link goes through', (await clicks()) === 'away' && (await dlg()) === null);
await clearClicks();
await b.sleep(1700);
await E(`document.getElementById('g1-name').value = 'بعد الإرسال'; 0`);
ok('submit: a change after it is a change again', (await dirty('g1')) === true && (await leave()) === true);
await cleanAll();
await E(`window.__stopSubmit = true; document.getElementById('g1-name').value = 'ممنوع'; 0`);
await b.click('#g1-send');
await b.sleep(150);
ok('submit: a submit the page itself cancels sends nothing, so the changes are still unsaved', (await dirty('g1')) === true && (await leave()) === true);
await E(`window.__stopSubmit = false; 0`);
await cleanAll();

// ------------------------------------------------------------------ from script
ok('api: Insiyab.guard(form, true) marks it unsaved with the fields untouched', (await E(`Insiyab.guard('#g1', true)`)) === true && (await leave()) === true);
ok('api: and stays so after the fields change and change back', (await E(`document.getElementById('g1-name').value = 'x'; document.getElementById('g1-name').value = 'ثابت'; Insiyab.guard('#g1')`)) === true);
ok('api: Insiyab.guard(form, false) keeps what it holds now as saved', (await E(`document.getElementById('g1-name').value = 'جديد'; Insiyab.guard('#g1', false)`)) === false && (await leave()) === false);
await E(`document.getElementById('g1-name').value = 'جديد آخر'; 0`);
ok('api: and a change from there is measured against it', (await dirty('g1')) === true);
await E(`document.getElementById('g1-name').value = 'جديد'; 0`);
ok('api: back to it is clean', (await dirty('g1')) === false);
await cleanAll();
await E(`(() => { const d = document.getElementById('late'); d.innerHTML = '<form id="g-late" data-ins-guard action="#"><input id="late-name" name="n" value="أصل" aria-label="لاحق"></form>'; Insiyab.init(d); return 0; })()`);
await b.sleep(80);
ok('api: a guarded form added later starts clean, and is watched', (await dirty('g-late')) === false && (await E(`document.getElementById('late-name').value = 'غيّرت'; Insiyab.guard('#g-late')`)) === true);
await E(`document.getElementById('late').innerHTML = ''; 0`);
ok('api: taken out of the page it no longer holds anything up', (await leave()) === false);

// ------------------------------------------------------------------ a form that saves itself
await cleanAll();
ok('auto: a self-saving form starts clean', (await dirty('g-auto')) === false);
await E(`document.getElementById('ga-name').value = 'غيّرت'; Insiyab.guard('#g-auto'); 0`);
ok('auto: a changed field alone is nothing to lose (the form keeps itself)', (await dirty('g-auto')) === false && (await leave()) === false);
await b.click('#ga-name');
await b.type('ز');
ok('auto: a save that is waiting counts', (await dirty('g-auto')) === true && (await leave()) === true);
await b.click('#away');
await b.sleep(300);
ok('auto: and a link asks', (await dlg()) !== null && (await clicks()) === '');
await b.key('Escape');
await b.sleep(300);
await b.sleep(150);
ok('auto: the save started, and a save that is running counts', (await E(`__saves`)) >= 1 && (await E(`typeof __done`)) === 'function' && (await dirty('g-auto')) === true, JSON.stringify([await E(`__saves`), await dirty('g-auto')]));
await E(`__done(true); 0`);
ok('auto: once it has saved there is nothing to lose, though the field differs from the page\'s first copy', (await dirty('g-auto')) === false && (await leave()) === false);
await b.click('#away');
await b.sleep(200);
ok('auto: and a link goes', (await clicks()) === 'away' && (await dlg()) === null);
await clearClicks();
await b.click('#ga-name');
await b.type('ح');
await b.sleep(250);
await E(`__done(false); 0`);
ok('auto: a save that failed counts', (await dirty('g-auto')) === true && (await leave()) === true);
await b.click('#away');
await b.sleep(300);
ok('auto: and a link asks', (await dlg()) !== null);
await b.key('Escape');
await b.sleep(300);
await E(`window.__s0 = __saves; 0`);
await b.click('#ga-name');
await b.type('خ');
await b.sleep(250);
ok('auto: a later save, in flight, still counts', (await E(`__saves`)) > (await E(`__s0`)) && (await dirty('g-auto')) === true, JSON.stringify([await E(`__saves`), await dirty('g-auto')]));
await E(`__done(true); 0`);
ok('auto: and when it succeeds the failure is forgotten', (await dirty('g-auto')) === false);
await E(`document.getElementById('ga-name').dispatchEvent(new Event('input', { bubbles: true })); 0`);
await b.sleep(250);
await E(`__done(false); 0`);
ok('auto: failed again', (await dirty('g-auto')) === true);
await E(`Insiyab.guard('#g-auto', false); 0`);
ok('auto: Insiyab.guard(form, false) forgives a failed save', (await dirty('g-auto')) === false);
await E(`document.getElementById('g-auto').removeAttribute('data-ins-autosave'); document.getElementById('ga-name').value = 'قيمة أخرى'; 0`);
ok('auto: without data-ins-autosave the same form is measured by its fields', (await dirty('g-auto')) === true);
await E(`document.getElementById('g-auto').setAttribute('data-ins-autosave', '100'); Insiyab.guard('#g-auto', false); 0`);
await b.sleep(300);
await E(`window.__hold = false; if (window.__done) __done(true); Insiyab.guard('#g-auto', false); 0`);

// ------------------------------------------------------------------ a suggested choice
const tag = (id) => E(`(() => { const i = document.getElementById('${id}'), cell = i.closest('.ins-matrix-cell') || i.closest('td'), t = cell.querySelector('.ins-matrix-tag'); return t ? { text: t.textContent, id: t.id, parent: t.parentNode === cell, describes: (i.getAttribute('aria-describedby') || '').split(/\\s+/).includes(t.id), n: cell.querySelectorAll('.ins-matrix-tag').length } : null; })()`);
const t1 = await tag('m1-a2');
const t2 = await tag('m1-b3');
const t3 = await tag('m2-a3');
ok('matrix: a suggested choice gets a tag, in the default word', t1 && t1.text === 'مقترح' && t1.parent && t1.n === 1, JSON.stringify(t1));
ok('matrix: the attribute\'s value is the word, when it has one', t2 && t2.text === 'مقترحة', JSON.stringify(t2));
ok('matrix: the tag is the radio\'s description, so a screen reader reads it with the radio', t1.describes && t2.describes && t3.describes, JSON.stringify([t1, t2, t3]));
ok('matrix: a description the radio already had is kept beside it', await E(`(() => { const i = document.getElementById('m1-d1'), t = i.closest('td').querySelector('.ins-matrix-tag'); return i.getAttribute('aria-describedby') === 'm1-hint ' + t.id; })()`));
ok('matrix: the tag has an id of its own, and only the suggested cells have one', await E(`(() => { const tags = [...document.querySelectorAll('.ins-matrix-tag')]; return tags.length === 6 && new Set(tags.map((t) => t.id)).size === 6 && tags.every((t) => t.id); })()`), await E(`document.querySelectorAll('.ins-matrix-tag').length`));
ok('matrix: in a card the tag sits after the points', await E(`(() => { const c = document.getElementById('m2-a3-l'); const k = [...c.children].map((x) => x.className || x.tagName); return k.join() === 'INPUT,ins-matrix-points,ins-matrix-tag'; })()`), await E(`[...document.getElementById('m2-a3-l').children].map((x) => x.className || x.tagName).join()`));
ok('matrix: the tag is read as text, from the language of the cell (English: Suggested)', (await tag('m3-a1')).text === 'Suggested');
const ov0 = await E(`['m1-r1', 'm1-r2', 'm1-r3', 'm1-r4', 'm2-r1', 'm2-r2', 'm3-r1'].map((id) => document.getElementById(id).classList.contains('is-overridden') ? 1 : 0).join('')`);
ok('matrix: at load, a row whose choice differs from its suggestion is overridden; same, none chosen, or no suggestion is not', ov0 === '1000011', ov0);
const rim = () => E(`(() => { const g = (id) => { const s = getComputedStyle(document.getElementById(id)); return { style: s.borderTopStyle, color: s.borderTopColor }; }; const td = (id) => { const s = getComputedStyle(document.getElementById(id).closest('td'), '::after'); return { outline: s.borderTopStyle, w: s.borderTopWidth, color: s.borderTopColor, r: s.borderTopLeftRadius }; };
  return { cardSug: g('m2-b1-l'), cardSugChecked: g('m2-a3-l'), cardPlain: g('m2-a1-l'), tdSug: td('m1-a2'), tdPlain: td('m1-a1') }; })()`);
const r1 = await rim();
ok('rim: a suggested card is dashed in the brand colour, a plain one is not', r1.cardSug.style === 'dashed' && r1.cardPlain.style === 'solid' && r1.cardSug.color !== r1.cardPlain.color, JSON.stringify(r1));
ok('rim: a suggested card that is also chosen is solid', r1.cardSugChecked.style === 'solid', JSON.stringify(r1));
ok('rim: a suggested cell of a plain matrix has a dashed rounded rim, a plain one none', r1.tdSug.outline === 'dashed' && parseFloat(r1.tdSug.w) >= 1 && parseFloat(r1.tdSug.r) > 0 && r1.tdPlain.outline === 'none', JSON.stringify(r1));
ok('rim: a suggested card has no square rim around its cell', await E(`getComputedStyle(document.getElementById('m2-b1-l').closest('td'), '::after').content === 'none' && getComputedStyle(document.getElementById('m2-b1-l').closest('td')).outlineStyle === 'none'`));
const edge = (id) => E(`getComputedStyle(document.querySelector('#${id} th')).boxShadow`);
ok('rim: the overridden row looks like any other row', (await edge('m1-r1')) === 'none' && (await edge('m1-r3')) === 'none', `${await edge('m1-r1')} | ${await edge('m1-r3')}`);

await E(`__mat.length = 0; 0`);
await b.click('label:has(> #m1-a2)');
await b.sleep(80);
const ch1 = await E(`JSON.stringify(__mat)`);
ok('choose: choosing the suggestion again clears .is-overridden', !(await E(`document.getElementById('m1-r1').classList.contains('is-overridden')`)) && (await E(`document.getElementById('m1-a2').checked`)));
ok('choose: ins:matrix reports row, input, value, suggestion and whether it is overridden, from the table', ch1 === JSON.stringify([{ row: 'm1-r1', input: 'm1-a2', value: '2', suggested: '2', overridden: false, el: 'm1' }]), ch1);
await b.click('label:has(> #m1-a1)');
await b.sleep(80);
ok('choose: choosing another cell sets it again, and the suggestion keeps its tag and rim', (await E(`document.getElementById('m1-r1').classList.contains('is-overridden')`)) && (await tag('m1-a2')).text === 'مقترح' && (await rim()).tdSug.outline === 'dashed');
ok('choose: the event says so', (await E(`JSON.stringify(__mat[1])`)) === JSON.stringify({ row: 'm1-r1', input: 'm1-a1', value: '1', suggested: '2', overridden: true, el: 'm1' }), await E(`JSON.stringify(__mat[1])`));
await b.click('label:has(> #m1-c2)');
await b.sleep(80);
ok('choose: a row with no suggestion is never overridden, and says suggested null', (await E(`document.getElementById('m1-r3').classList.contains('is-overridden')`)) === false && (await E(`JSON.stringify(__mat[2])`)) === JSON.stringify({ row: 'm1-r3', input: 'm1-c2', value: '2', suggested: null, overridden: false, el: 'm1' }), await E(`JSON.stringify(__mat[2])`));
await b.click('label:has(> #m1-d3)');
await b.sleep(80);
ok('choose: a row that had none chosen becomes overridden at its first choice off the suggestion', (await E(`document.getElementById('m1-r4').classList.contains('is-overridden')`)) === true);
await b.click('label:has(> #m1-d1)');
await b.sleep(80);
ok('choose: and not when it is the suggestion', (await E(`document.getElementById('m1-r4').classList.contains('is-overridden')`)) === false);
await b.click('#m2-a1-l');
await b.sleep(80);
ok('choose: in a card grid, the same', (await E(`document.getElementById('m2-r1').classList.contains('is-overridden')`)) === true && (await E(`JSON.stringify(__mat[__mat.length - 1])`)).includes('"suggested":"3"'));
const r2 = await rim();
ok('choose: the suggested card is dashed again once another is chosen, and still tagged', r2.cardSugChecked.style === 'dashed' && (await tag('m2-a3')).text === 'مقترح', JSON.stringify(r2));
await b.click('#m2-a3-l');
await b.sleep(80);
ok('choose: choosing it makes it solid and clears the row', (await rim()).cardSugChecked.style === 'solid' && !(await E(`document.getElementById('m2-r1').classList.contains('is-overridden')`)));
await b.click('#m3-a1-l');
await b.sleep(80);
ok('choose: an English matrix\'s event and class', (await E(`JSON.stringify(__mat[__mat.length - 1])`)) === JSON.stringify({ row: 'm3-r1', input: 'm3-a1', value: '1', suggested: '1', overridden: false, el: 'm3' }), await E(`JSON.stringify(__mat[__mat.length - 1])`));
await b.click('#m3-a2-l');
await b.sleep(80);
ok('choose: and overridden when it is not the suggestion', (await E(`document.getElementById('m3-r1').classList.contains('is-overridden')`)) === true);

const islandEdge = await E(`getComputedStyle(document.querySelector('#m3-r1 th')).boxShadow`);
ok('choose: an English matrix inside an Arabic page draws no row edge either', islandEdge === 'none', islandEdge);

// ------------------------------------------------------------------ a tag added or taken away later
await E(`document.getElementById('m1-c3').setAttribute('data-ins-suggested', ''); Insiyab.init(document.getElementById('m1').parentNode); 0`);
await b.sleep(50);
ok('later: a suggestion marked after load is tagged by Insiyab.init, once', (await tag('m1-c3')).text === 'مقترح' && (await tag('m1-c3')).n === 1 && (await E(`document.getElementById('m1-r3').classList.contains('is-overridden')`)) === true);
await E(`Insiyab.init(document.getElementById('m1').parentNode); Insiyab.init(); 0`);
ok('later: more scans leave one tag, one description', (await tag('m1-c3')).n === 1 && (await E(`document.getElementById('m1-c3').getAttribute('aria-describedby').split(' ').length`)) === 1);
await E(`document.getElementById('m1-c3').removeAttribute('data-ins-suggested'); Insiyab.init(document.getElementById('m1').parentNode); 0`);
await b.sleep(50);
ok('later: a suggestion taken away loses its tag, and the row is no longer overridden', (await tag('m1-c3')) === null && (await E(`document.getElementById('m1-r3').classList.contains('is-overridden')`)) === false);

// ------------------------------------------------------------------ both directions, both themes
const looks = {};
for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(250);
  for (const dir of ['rtl', 'ltr']) {
    await E(`document.documentElement.setAttribute('dir', '${dir}'); 0`);
    await b.sleep(150);
    await E(`document.getElementById('m1-a1').click(); 0`);
    const s = await E(`(() => { const sh = (id) => getComputedStyle(document.querySelector('#' + id + ' th')).boxShadow; const tg = getComputedStyle(document.querySelector('#m2-b1-l .ins-matrix-tag')), rim = getComputedStyle(document.getElementById('m2-b1-l'));
      const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
      const mix = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return m.length === 3 || m[3] > .5; };
      return { over: sh('m1-r1'), plain: sh('m1-r3'), tagBg: tg.backgroundColor, tagInk: tg.color, tagSize: tg.fontSize, rimStyle: rim.borderTopStyle, rimColor: rim.borderTopColor, ratio: (Math.max(lum(tg.color), lum(tg.backgroundColor)) + .05) / (Math.min(lum(tg.color), lum(tg.backgroundColor)) + .05) }; })()`);
    looks[theme + dir] = s;
    ok(`${theme} ${dir}: no mark on the overridden row's edge, as on a plain row`, s.over === 'none' && s.plain === 'none', JSON.stringify(s));
    ok(`${theme} ${dir}: the tag is a brand pill with its own ink, readable`, s.tagBg !== 'rgba(0, 0, 0, 0)' && s.tagInk !== s.tagBg && s.tagSize === '10px', JSON.stringify(s));
    ok(`${theme} ${dir}: the suggested card's dashed rim shows`, s.rimStyle === 'dashed' && s.rimColor !== 'rgba(0, 0, 0, 0)', JSON.stringify(s));
    await E(`document.getElementById('m1-a2').click(); 0`);
  }
}
await E(`document.documentElement.setAttribute('dir', 'rtl'); Insiyab.theme('light'); 0`);
ok('themes: the tag and the rim are drawn in the brand tones of each theme (not the same pixels)', looks.lightrtl.tagBg !== looks.darkrtl.tagBg && looks.lightrtl.rimColor !== looks.darkrtl.rimColor, JSON.stringify([looks.lightrtl, looks.darkrtl]));

// ------------------------------------------------------------------ generated content
const gen = (id) => E(`(() => { const h = document.getElementById('${id}'), m = h.firstElementChild; const icon = m && m.classList.contains('ins-generated--icon'); const marks = h.querySelectorAll(':scope > .ins-generated'); return m && m.classList.contains('ins-generated') ? { n: marks.length, first: true, icon, text: m.textContent, role: m.getAttribute('role'), label: m.getAttribute('aria-label'), tip: m.hasAttribute('data-ins-tip'), tag: m.tagName, rest: h.textContent.replace(m.textContent, '') } : { n: marks.length, first: false, tag: m && m.tagName }; })()`);
const gn = await gen('gen-note');
ok('generated: a note gets the mark first inside it, with the default words and no icon-only form', gn.first && gn.n === 1 && gn.text === 'توليد آلي' && !gn.icon && gn.role === null && gn.label === null && gn.rest === 'نص مولد.', JSON.stringify(gn));
const gw = await gen('gen-words');
ok('generated: the attribute\'s value is the words', gw.first && gw.text === 'اقتراح المساعد' && !gw.icon, JSON.stringify(gw));
const gp = await gen('gen-pill');
ok('generated: in a pill, the spark alone, the words are its name', gp.first && gp.icon && gp.text === '' && gp.role === 'img' && gp.label === 'توليد آلي' && gp.tip, JSON.stringify(gp));
ok('generated: and the pill still reads as it did', gp.rest === 'مسودة');
const gpw = await gen('gen-pill-words');
ok('generated: a pill with its own words uses them as the name', gpw.icon && gpw.label === 'كتبه النظام' && gpw.text === '', JSON.stringify(gpw));
const gb = await gen('gen-badge');
ok('generated: in a badge, the spark alone', gb.icon && gb.text === '' && gb.role === 'img' && gb.label === 'توليد آلي', JSON.stringify(gb));
const gtd = await gen('gen-td');
const gth = await gen('gen-th');
ok('generated: in a table cell, and a header cell, the spark alone, the value the name', gtd.icon && gtd.label === 'ملخص آلي' && gth.icon && gth.label === 'توليد آلي', JSON.stringify([gtd, gth]));
ok('generated: a cell next to it with no attribute has no mark', (await E(`document.getElementById('gen-plain').querySelector('.ins-generated')`)) === null);
const gc = await E(`(() => { const c = document.getElementById('gen-card'), k = [...c.children].map((x) => x.className || x.tagName); const m = c.querySelector('.ins-generated'); return { order: k.join(), icon: m.classList.contains('ins-generated--icon'), label: m.getAttribute('aria-label'), text: m.textContent }; })()`);
ok('generated: in a matrix card the spark alone, placed after the radio', gc.order === 'INPUT,ins-generated ins-generated--icon,ins-matrix-points' && gc.icon && gc.label === 'خلية مقترحة' && gc.text === '', JSON.stringify(gc));
const gbt = await gen('gen-btn');
const gch = await gen('gen-chip');
ok('generated: a button and a chip also take the spark alone', gbt.icon && gch.icon && gbt.label === 'توليد آلي', JSON.stringify([gbt, gch]));
const gen2 = await gen('gen-en');
ok('generated: in English the words are English', gen2.first && gen2.text === 'Generated', JSON.stringify(gen2));
await E(`Insiyab.init(); Insiyab.init(document.getElementById('gen-note')); 0`);
ok('generated: scanning again does not stack marks', (await E(`document.querySelectorAll('#gen-note > .ins-generated').length`)) === 1 && (await E(`document.querySelectorAll('#gen-pill > .ins-generated').length`)) === 1);
await E(`document.getElementById('gen-late').setAttribute('data-ins-generated', 'مضاف لاحقًا'); 0`);
await b.sleep(80);
ok('generated: the attribute added later puts the mark in', (await gen('gen-late')).text === 'مضاف لاحقًا', JSON.stringify(await gen('gen-late')));
await E(`document.getElementById('gen-late').setAttribute('data-ins-generated', 'كلمات أخرى'); 0`);
await b.sleep(80);
ok('generated: changed, the words follow, in the same mark', (await gen('gen-late')).text === 'كلمات أخرى' && (await gen('gen-late')).n === 1);
await E(`document.getElementById('gen-late').removeAttribute('data-ins-generated'); 0`);
await b.sleep(80);
ok('generated: taken away, the mark goes', (await gen('gen-late')).n === 0 && (await E(`document.getElementById('gen-late').textContent`)) === 'فقرة لاحقة');
await E(`(() => { const d = document.createElement('span'); d.id = 'gen-made'; d.className = 'ins-pill'; d.setAttribute('data-ins-generated', 'من السكربت'); d.textContent = 'جديد'; document.getElementById('late').appendChild(d); Insiyab.init(document.getElementById('late')); return 0; })()`);
ok('generated: an element built by script and scanned gets the mark', (await gen('gen-made')).icon && (await gen('gen-made')).label === 'من السكربت');
await E(`document.getElementById('gen-pill').setAttribute('data-ins-generated', 'كلمات الشارة'); 0`);
await b.sleep(80);
ok('generated: the name of a spark-only mark follows the attribute too', (await gen('gen-pill')).label === 'كلمات الشارة' && (await gen('gen-pill')).n === 1);
await b.hover('#gen-pill-words > .ins-generated');
await b.sleep(700);
ok('generated: pointing at the spark shows the words as its tooltip', (await E(`document.getElementById('ins-tooltip') && document.getElementById('ins-tooltip').textContent`)) === 'كتبه النظام', await E(`document.getElementById('ins-tooltip') && document.getElementById('ins-tooltip').textContent`));
await b.mouseTo(5, 5);

for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(250);
  for (const dir of ['rtl', 'ltr']) {
    await E(`document.documentElement.setAttribute('dir', '${dir}'); 0`);
    await b.sleep(120);
    const g = await E(`(() => { const eff = (el) => { const p = document.createElement('i'); p.style.background = 'Canvas'; document.body.appendChild(p); let c = getComputedStyle(p).backgroundColor.match(/[\\d.]+/g).map(Number); p.remove(); const chain = []; for (let n = el; n; n = n.parentElement) chain.unshift(n); chain.forEach((n) => { const m = getComputedStyle(n).backgroundColor.match(/[\\d.]+/g).map(Number); const a = m.length === 4 ? m[3] : 1; if (a > 0) c = [0, 1, 2].map((i) => m[i] * a + c[i] * (1 - a)); }); return 'rgb(' + c.map(Math.round).join(',') + ')'; };
      const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
      const m = document.querySelector('#gen-note > .ins-generated'), s = getComputedStyle(m), before = getComputedStyle(m, '::before'), icon = getComputedStyle(document.querySelector('#gen-pill > .ins-generated'), '::before'), host = document.getElementById('gen-pill');
      const r = m.getBoundingClientRect(), t = document.getElementById('gen-note').getBoundingClientRect(); const textRange = document.createRange(); textRange.selectNodeContents(document.getElementById('gen-note').lastChild); const tr = textRange.getBoundingClientRect();
      return { bg: s.backgroundColor, ink: s.color, ratio: (Math.max(lum(s.color), lum(eff(m))) + .05) / (Math.min(lum(s.color), lum(eff(m))) + .05), mask: (before.webkitMaskImage || before.maskImage || '').slice(0, 12), iconMask: (icon.webkitMaskImage || icon.maskImage || '').slice(0, 12), iconW: icon.width,
        before: '${dir}' === 'rtl' ? r.left > tr.left : r.left < tr.left, size: s.fontSize, hostColor: getComputedStyle(host).color, iconColor: getComputedStyle(document.querySelector('#gen-pill > .ins-generated')).color }; })()`);
    ok(`${theme} ${dir}: the mark is a tinted pill with readable words and a spark drawn as a mask`, g.bg !== 'rgba(0, 0, 0, 0)' && g.ratio >= 4.5 && g.mask.startsWith('url(') && g.iconMask.startsWith('url('), JSON.stringify(g));
    ok(`${theme} ${dir}: it comes before the text the way the page reads`, g.before === true, JSON.stringify(g));
    ok(`${theme} ${dir}: a spark in a pill takes the pill's ink`, g.iconColor === g.hostColor, JSON.stringify(g));
  }
}
await E(`document.documentElement.setAttribute('dir', 'rtl'); Insiyab.theme('light'); 0`);

// ------------------------------------------------------------------ a real navigation
await cleanAll();
await E(`document.getElementById('g1-name').value = 'غير محفوظ'; 0`);
await b.click('#g1-name');
await E(`window.__nav = 'stay'; 0`);
const seen = [];
b.on('Page.javascriptDialogOpening', (p) => { seen.push(p.type); b.send('Page.handleJavaScriptDialog', { accept: false }); });
const navigated = await Promise.race([b.send('Page.navigate', { url: `${BASE}/test/fixtures/editor.html` }), b.sleep(6000).then(() => 'timeout')]);
await b.sleep(500);
ok('unload: leaving a page with unsaved changes makes the browser ask (a beforeunload dialog)', seen.join() === 'beforeunload', `${seen.join()} ${JSON.stringify(navigated).slice(0, 80)}`);
ok('unload: refused, the page is still there with its changes', (await E(`window.__nav`)) === 'stay' && (await E(`document.getElementById('g1-name').value`)) === 'غير محفوظ');
await E(`Insiyab.guard('#g1', false); 0`);
const states = await E(`[...document.querySelectorAll('form[data-ins-guard]')].map((f) => f.id + ':' + Insiyab.guard(f)).join(' ')`);
const before = seen.length;
await Promise.race([b.send('Page.navigate', { url: `${BASE}/test/fixtures/editor.html` }), b.sleep(6000)]);
await b.sleep(900);
ok('unload: with everything kept, it leaves without a question', seen.length === before && (await E(`location.pathname`)).endsWith('/editor.html'), `${seen.length} ${states}`);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
