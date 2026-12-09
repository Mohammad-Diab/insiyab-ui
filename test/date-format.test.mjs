// Date and time fields in a format of the page's own (data-ins-format, or data-ins-date-format / data-ins-time-format on <html>): shown, typed in that order, Latin digits; Insiyab.date() on a time field; a time field already in its box is kept there.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1200, 900);
await b.goto(`${BASE}/test/fixtures/components.html`);

await E(`(() => {
  const m = document.createElement('section'); m.id = 'fmt';
  m.innerHTML =
    '<div class="ins-input-group"><input class="ins-input" id="d-iso" type="date" data-ins-date data-ins-format="yyyy-MM-dd" name="a" value="2026-09-30"></div>' +
    '<div class="ins-input-group"><input class="ins-input" id="d-dmy" type="date" data-ins-date data-ins-format="dd/MM/yyyy" name="b" value="2026-09-30"></div>' +
    '<div class="ins-input-group"><input class="ins-input" id="d-plain" type="date" data-ins-date name="c" value="2026-09-30"></div>' +
    '<div class="ins-input-group"><input class="ins-input" id="d-dt" type="datetime-local" data-ins-date data-ins-format="yyyy-MM-dd hh:mm a" name="d" value="2026-09-30T14:30"></div>' +
    '<div class="ins-input-group"><input class="ins-input" id="d-range" type="date" data-ins-date data-ins-date-range="to" data-ins-date-to="2026-10-02" data-ins-format="yyyy-MM-dd" name="from" value="2026-09-30"></div>' +
    '<input class="ins-input" id="t-12" type="time" data-ins-time data-ins-format="hh:mm a" name="t1" value="14:30">' +
    '<input class="ins-input" id="t-plain" type="time" data-ins-time name="t2" value="14:30">' +
    '<div class="ins-time" id="t-box"><input class="ins-input" id="t-own" type="time" data-ins-time name="t3" value="09:00"></div>';
  document.body.appendChild(m); Insiyab.init(m); return 0; })()`);
const val = (id) => E(`document.getElementById('${id}').value`);
const hidden = (name) => E(`document.querySelector('input[type=hidden][name=${name}]').value`);

ok('date: yyyy-MM-dd', (await val('d-iso')) === '2026-09-30');
ok('date: dd/MM/yyyy', (await val('d-dmy')) === '30/09/2026');
ok('date: no format keeps the language\'s long date', /سبتمبر|أيلول/.test(await val('d-plain')), await val('d-plain'));
ok('datetime: one pattern for both halves, AM/PM in Latin', (await val('d-dt')) === '2026-09-30 02:30 PM', await val('d-dt'));
ok('range: both ends in the format', (await val('d-range')) === '2026-09-30 – 2026-10-02', await val('d-range'));
ok('time: hh:mm a', (await val('t-12')) === '02:30 PM', await val('t-12'));
ok('time: no format keeps the language\'s own', (await val('t-plain')) !== '02:30 PM' && /\d/.test(await val('t-plain')), await val('t-plain'));
ok('bidi: a formatted field is laid out by its own text', (await E(`getComputedStyle(document.getElementById('t-12')).unicodeBidi`)) === 'plaintext' &&
  (await E(`getComputedStyle(document.getElementById('d-plain')).unicodeBidi`)) !== 'plaintext');

await E(`(() => { const i = document.getElementById('d-dmy'); i.focus(); i.select(); return 0; })()`);
await b.type('05/10/2026');
await b.key('Tab');
ok('typing: three numbers read in the format\'s order', (await hidden('b')) === '2026-10-05' && (await val('d-dmy')) === '05/10/2026', await hidden('b'));
await E(`(() => { const i = document.getElementById('t-12'); i.focus(); i.select(); return 0; })()`);
await b.type('9:05 pm');
await b.key('Tab');
await b.key('Escape');
ok('typing: a time read and shown back in the format', (await hidden('t1')) === '21:05' && (await val('t-12')) === '09:05 PM', await val('t-12'));

ok('Insiyab.date: reads a time field', (await E(`Insiyab.date('#t-12')`)) === '21:05');
await E(`Insiyab.date('#t-12', '08:15'); 0`);
ok('Insiyab.date: sets a time field', (await hidden('t1')) === '08:15' && (await val('t-12')) === '08:15 AM');
await E(`Insiyab.date('#d-dt', '2026-10-01T09:00'); 0`);
ok('Insiyab.date: sets a datetime field, time and all', (await hidden('d')) === '2026-10-01T09:00' && (await val('d-dt')) === '2026-10-01 09:00 AM', await val('d-dt'));

await E(`document.getElementById('d-iso').setAttribute('data-ins-format', 'd MMMM yyyy'); Insiyab.date('#d-iso', Insiyab.date('#d-iso')); 0`);
ok('refresh: a changed format shows when the value is set again', /^30 (سبتمبر|أيلول) 2026$/.test(await val('d-iso')), await val('d-iso'));
await E(`document.getElementById('d-iso').setAttribute('data-ins-min', '2026-10-01'); Insiyab.date('#d-iso', Insiyab.date('#d-iso')); 0`);
ok('refresh: and so does a changed limit (the field is now invalid)', (await E(`!document.getElementById('d-iso').checkValidity()`)) === true);

await E(`document.documentElement.setAttribute('data-ins-date-format', 'yyyy/MM/dd'); document.documentElement.setAttribute('data-ins-time-format', 'HH:mm'); Insiyab.date('#d-plain', '2026-09-30'); Insiyab.date('#t-plain', '07:05'); 0`);
ok('page-wide: data-ins-date-format on <html> reaches a field with none of its own', (await val('d-plain')) === '2026/09/30', await val('d-plain'));
ok('page-wide: and data-ins-time-format', (await val('t-plain')) === '07:05', await val('t-plain'));
ok('page-wide: a field\'s own format still wins', (await val('t-12')) === '08:15 AM');
await E(`document.documentElement.removeAttribute('data-ins-date-format'); document.documentElement.removeAttribute('data-ins-time-format'); 0`);

const box = await E(`(() => { const i = document.getElementById('t-own'); return { kept: i.parentNode.id === 't-box', boxes: document.querySelectorAll('#fmt .ins-time').length, hidden: !!document.querySelector('#t-box > input[type=hidden][name=t3]') }; })()`);
ok('time: a field already in its .ins-time box is built in place, not wrapped again', box.kept && box.boxes === 3 && box.hidden, JSON.stringify(box));

await b.click('#t-12');
await b.sleep(300);
const drum = await E(`(() => { const d = document.querySelector('.ins-drum'); if (!d) return null; return { cols: d.querySelectorAll('[role=spinbutton]').length, text: d.textContent }; })()`);
ok('drum: a 12-hour format gets the period wheel, in AM/PM', drum && drum.cols === 3 && /AM/.test(drum.text) && /PM/.test(drum.text), JSON.stringify(drum && { cols: drum.cols }));
await b.key('Escape');

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
