// The editor plugin on test/fixtures/editor.html: the textarea kept as the hidden form field with every change an input on it, label, hint, placeholder, required, disabled and read-only carried over, tool subsets, the buttons and Ctrl+B, Ctrl+I and Ctrl+K (on a Latin and an Arabic layout), Alt+F10 and the arrows in the toolbar in both directions, data-ins-height, the script API, pasted and dropped content, and the cleaning of hostile HTML case by case.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/editor.html`);
await b.sleep(200);
await E(`window.__in = []; window.__ch = []; document.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA') __in.push(e.target.id); }); document.addEventListener('change', (e) => { if (e.target.tagName === 'TEXTAREA') __ch.push(e.target.id); }); 0`);

const val = (id) => E(`document.getElementById('${id}').value`);
const area = (id) => E(`document.getElementById('${id}-area').innerHTML`);
const cmds = (id) => E(`[...document.getElementById('${id}').parentNode.querySelectorAll('.ins-editor-btn')].map((x) => x.dataset.insCmd).join(',')`);
const active = () => E(`(document.activeElement.dataset && document.activeElement.dataset.insCmd) || document.activeElement.id || document.activeElement.tagName`);
const btn = (id, cmd) => `.ins-editor:has(> #${id}) [data-ins-cmd="${cmd}"]`;
const inputsOf = (id) => E(`__in.filter((x) => x === '${id}').length`);
const setHtml = (id, html) => E(`Insiyab.editor('#${id}', ${JSON.stringify(html)}); __in.length = 0; __ch.length = 0; 0`);
const select = (id, text) => E(`(() => { const a = document.getElementById('${id}-area'); a.focus(); const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(text)}); if (i > -1) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${text.length}); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return true; } } return false; })()`);
const caretEnd = (id) => E(`(() => { const a = document.getElementById('${id}-area'); a.focus(); const s = getSelection(); s.selectAllChildren(a); s.collapseToEnd(); return 0; })()`);
const chord = async (key, code, vk, modifiers) => {
  const base = { key, code, windowsVirtualKeyCode: vk, modifiers };
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base });
  await b.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await b.sleep(90);
};
const CTRL = 2, ALT = 1, META = 4;

// ------------------------------------------------------------------ what it builds
const built = await E(`(() => { const f = document.getElementById('notes'), box = f.parentNode, a = document.getElementById('notes-area'), bar = box.querySelector('.ins-editor-bar'), cs = getComputedStyle(f), r = f.getBoundingClientRect();
  return { box: box.className, srcCls: f.classList.contains('ins-editor-source'), hidden: f.getAttribute('aria-hidden'), tab: f.getAttribute('tabindex'), vis: cs.opacity === '0' && r.width <= 1 && r.height <= 1,
    role: a.getAttribute('role'), multi: a.getAttribute('aria-multiline'), ce: a.getAttribute('contenteditable'), prose: a.classList.contains('ins-prose'),
    toolbar: bar.getAttribute('role'), tlabel: bar.getAttribute('aria-label'), tctl: bar.getAttribute('aria-controls'), nbtn: bar.querySelectorAll('.ins-editor-btn').length, seps: bar.querySelectorAll('.ins-editor-sep').length,
    stops: [...bar.querySelectorAll('.ins-editor-btn')].filter((x) => x.tabIndex === 0).length, firstStop: bar.querySelector('.ins-editor-btn').tabIndex === 0,
    names: [...bar.querySelectorAll('.ins-editor-btn')].map((x) => x.getAttribute('aria-label')).join('|'), pressed: [...bar.querySelectorAll('.ins-editor-btn')].every((x) => x.getAttribute('aria-pressed') === 'false'),
    types: [...bar.querySelectorAll('.ins-editor-btn')].every((x) => x.type === 'button'),
    form: document.getElementById('f').elements.notes === f, fd: new FormData(document.getElementById('f')).get('notes'), area: a.innerHTML }; })()`);
ok('build: the textarea sits in an .ins-editor box, out of sight but still there', built.box === 'ins-editor' && built.srcCls && built.hidden === 'true' && built.tab === '-1' && built.vis, JSON.stringify(built));
ok('build: it is still the form\'s field, holding the HTML', built.form && built.fd === '<p>أصلي</p>', built.fd);
ok('build: the writing area is a multi-line textbox, editable, in the prose style', built.role === 'textbox' && built.multi === 'true' && built.ce === 'true' && built.prose && built.area === '<p>أصلي</p>', JSON.stringify(built));
ok('build: a toolbar, named and tied to the area, with seven tools in four groups', built.toolbar === 'toolbar' && built.tlabel === 'تنسيق النص' && built.tctl === 'notes-area' && built.nbtn === 7 && built.seps === 3, JSON.stringify(built));
ok('build: each tool is a named button, not pressed, and the bar is one Tab stop', built.names === 'عنوان|عنوان فرعي|غامق|تمييز|قائمة نقطية|قائمة مرقمة|رابط' && built.pressed && built.types && built.stops === 1 && built.firstStop, built.names);
ok('build: tools in the order of the page, not of the attribute', (await cmds('sub')) === 'bold,link' && (await cmds('notes')) === 'h2,h3,bold,italic,ul,ol,link', await cmds('sub'));
ok('build: a subset\'s groups are separated only where both sides have a tool', (await E(`document.getElementById('sub').parentNode.querySelectorAll('.ins-editor-sep').length`)) === 1 && (await E(`document.getElementById('only-bold').parentNode.querySelectorAll('.ins-editor-sep').length`)) === 0);
ok('build: a value of commas and spaces, with names that are not tools', (await cmds('odd2')) === 'ul,ol');
ok('build: a value with no tool in it gives all of them', (await cmds('odd')) === 'h2,h3,bold,italic,ul,ol,link');
ok('build: a textarea with no attribute is left alone', await E(`!document.getElementById('plain').parentNode.classList.contains('ins-editor') && !document.getElementById('plain').hasAttribute('aria-hidden')`));
ok('build: the link bar is out of sight, its address field left to right on a right-to-left page', await E(`(() => { const l = document.getElementById('notes').parentNode.querySelector('.ins-editor-link'); return l.hidden && l.querySelector('input').dir === 'ltr' && l.querySelector('input').type === 'url'; })()`));

// ------------------------------------------------------------------ carried over
const carried = await E(`(() => { const a = document.getElementById('notes-area'), lab = document.getElementById('notes-lab');
  return { labelled: a.getAttribute('aria-labelledby') === lab.id, desc: a.getAttribute('aria-describedby'), req: a.getAttribute('aria-required'), ph: a.getAttribute('data-placeholder'), ariaLabel: document.getElementById('aria-area').getAttribute('aria-label'), noLab: document.getElementById('aria-area').hasAttribute('aria-labelledby') }; })()`);
ok('carried: the label names the area', carried.labelled, JSON.stringify(carried));
ok('carried: the hint is its description', carried.desc === 'notes-hint');
ok('carried: required, and the placeholder', carried.req === 'true' && carried.ph === 'اكتب هنا');
ok('carried: an aria-label with no <label> is kept', carried.ariaLabel === 'الوصف' && !carried.noLab);
await b.click('label[for="notes"]');
ok('carried: a click on the label puts the cursor in the editor', (await active()) === 'notes-area', await active());
await E(`document.activeElement.blur(); 0`);
ok('carried: an empty editor shows its placeholder, a full one does not', (await E(`getComputedStyle(document.getElementById('empty-area'), '::before').content`)) === '"فارغ هنا"' && (await E(`getComputedStyle(document.getElementById('notes-area'), '::before').content`)) !== '"اكتب هنا"');
const ro = await E(`(() => { const g = (id) => { const a = document.getElementById(id + '-area'), box = a.parentNode; return { ce: a.getAttribute('contenteditable'), ro: a.getAttribute('aria-readonly'), dis: box.classList.contains('is-disabled'), btns: [...box.querySelectorAll('.ins-editor-btn')].every((x) => x.disabled) }; }; return { ro: g('ro'), dis: g('dis'), normal: g('notes') }; })()`);
ok('carried: read-only is not editable, its buttons off, and not dimmed', ro.ro.ce === 'false' && ro.ro.ro === 'true' && ro.ro.btns && !ro.ro.dis, JSON.stringify(ro));
ok('carried: disabled is the same and dimmed', ro.dis.ce === 'false' && ro.dis.ro === 'true' && ro.dis.btns && ro.dis.dis, JSON.stringify(ro));
ok('carried: a normal one is editable', ro.normal.ce === 'true' && ro.normal.ro === 'false' && !ro.normal.btns);
ok('carried: a disabled editor\'s value is not sent, a read-only one\'s is', await E(`(() => { const fd = new FormData(); const f = document.createElement('form'); f.appendChild(document.getElementById('dis').cloneNode(true)); return !new FormData(f).has('dis') && document.getElementById('dis').disabled; })()`));
const h = await E(`(() => { const t = document.getElementById('tall').parentNode, a = document.getElementById('tall-area'), d = document.getElementById('notes-area'); return { attr: t.getAttribute('data-ins-height'), min: getComputedStyle(a).minHeight, def: getComputedStyle(d).minHeight, h: a.getBoundingClientRect().height }; })()`);
ok('height: data-ins-height is the least height of the writing area, 9rem without it', h.attr === '220' && h.min === '220px' && h.def === '144px' && h.h >= 220, JSON.stringify(h));

// ------------------------------------------------------------------ typing, and what the form holds
await E(`__in.length = 0; __ch.length = 0; 0`);
await b.click('#empty-area');
await b.type('مرحبا');
ok('typing: the field holds what was typed', (await val('empty')).includes('مرحبا'), await val('empty'));
ok('typing: every change was an input on the textarea itself', (await inputsOf('empty')) === 5, await inputsOf('empty'));
ok('typing: the placeholder goes', await E(`!document.getElementById('empty').parentNode.classList.contains('is-empty')`));
await b.key('Enter');
await b.type('ثانية');
ok('typing: Enter starts a paragraph for the next line', (await val('empty')).includes('مرحبا') && /<p>ثانية<\/p>/.test(await val('empty')), await val('empty'));
ok('typing: no change event while the cursor is still in it', (await E(`__ch.length`)) === 0);
await E(`document.getElementById('plain').focus(); 0`);
ok('typing: change goes out on the textarea when it is left, once', (await E(`__ch.join(',')`)) === 'empty');
await E(`document.getElementById('empty-area').focus(); document.getElementById('plain').focus(); 0`);
ok('typing: and not when nothing changed', (await E(`__ch.length`)) === 1);
ok('typing: the textarea\'s value reaches the form', (await E(`new FormData(document.getElementById('f')).get('empty')`)) === (await val('empty')));
const bad = await E(`(() => { const f = document.getElementById('f'); const ok = f.reportValidity(); return { ok, inv: document.getElementById('empty-area').getAttribute('aria-invalid') }; })()`);
ok('required: with something typed the form is valid', bad.ok === true && bad.inv === null, JSON.stringify(bad));
await setHtml('empty', '');
const inv = await E(`(() => { const ok = document.getElementById('f').reportValidity(); return { ok, inv: document.getElementById('empty-area').getAttribute('aria-invalid'), focus: document.activeElement.id }; })()`);
ok('required: empty, the form is not valid, the area says so and takes the focus', inv.ok === false && inv.inv === 'true' && inv.focus === 'empty-area', JSON.stringify(inv));
await b.type('و');
ok('required: typing clears it', (await E(`document.getElementById('empty-area').getAttribute('aria-invalid')`)) === null);
await E(`document.getElementById('f').reset(); 0`);
await b.sleep(80);
ok('reset: the form\'s reset puts back what the textarea began with', (await area('notes')) === '<p>أصلي</p>' && (await area('empty')) === '', await area('notes'));

// ------------------------------------------------------------------ formatting by the buttons
await setHtml('fmt', '<p>نص للتنسيق</p>');
await select('fmt', 'نص');
await b.click(btn('fmt', 'bold'));
ok('bold: the button makes the selection <strong>, and the field follows with an input', (await val('fmt')) === '<p><strong>نص</strong> للتنسيق</p>' && (await inputsOf('fmt')) >= 1, await val('fmt'));
ok('bold: focus stays in the text', (await active()) === 'fmt-area', await active());
ok('bold: the button is pressed where the caret is in bold, the others not', (await E(`document.querySelector('${btn('fmt', 'bold')}').getAttribute('aria-pressed')`)) === 'true' && (await E(`document.querySelector('${btn('fmt', 'italic')}').getAttribute('aria-pressed')`)) === 'false');
await b.click(btn('fmt', 'bold'));
ok('bold: again takes it off', (await val('fmt')) === '<p>نص للتنسيق</p>', await val('fmt'));
await select('fmt', 'للتنسيق');
await b.click(btn('fmt', 'italic'));
ok('italic: the button makes <em>', (await val('fmt')) === '<p>نص <em>للتنسيق</em></p>', await val('fmt'));
const em = await E(`(() => { const e = document.querySelector('#fmt-area em, #fmt-area i'), s = getComputedStyle(e); return { tag: e.tagName, style: s.fontStyle, differs: s.color !== getComputedStyle(document.getElementById('fmt-area')).color }; })()`);
ok('italic: in the writing area emphasis is colour, not a slant, as in .ins-prose', em.style === 'normal' && em.differs, JSON.stringify(em));
await setHtml('fmt', '<p>نص للتنسيق</p>');
await select('fmt', 'للتنسيق');
await b.click(btn('fmt', 'h2'));
ok('heading: the button makes the paragraph an <h2>', (await val('fmt')) === '<h2>نص للتنسيق</h2>', await val('fmt'));
ok('heading: and shows pressed', (await E(`document.querySelector('${btn('fmt', 'h2')}').getAttribute('aria-pressed')`)) === 'true');
await b.click(btn('fmt', 'h2'));
ok('heading: pressed again it is a paragraph', (await val('fmt')) === '<p>نص للتنسيق</p>', await val('fmt'));
await b.click(btn('fmt', 'h3'));
ok('heading: the sub-heading is <h3>', (await val('fmt')) === '<h3>نص للتنسيق</h3>', await val('fmt'));
await setHtml('fmt', '<p>نص للتنسيق</p>');
await select('fmt', 'نص');
await b.click(btn('fmt', 'ul'));
ok('lists: bulleted', (await val('fmt')) === '<ul><li>نص للتنسيق</li></ul>', await val('fmt'));
await b.click(btn('fmt', 'ol'));
ok('lists: numbered, in place of the bulleted', (await val('fmt')) === '<ol><li>نص للتنسيق</li></ol>', await val('fmt'));

// ------------------------------------------------------------------ the keys
await setHtml('fmt', '<p>نص للتنسيق</p>');
await select('fmt', 'نص');
await chord('b', 'KeyB', 66, CTRL);
ok('keys: Ctrl+B makes bold', (await val('fmt')) === '<p><strong>نص</strong> للتنسيق</p>', await val('fmt'));
await chord('b', 'KeyB', 66, CTRL);
ok('keys: and again takes it off', (await val('fmt')) === '<p>نص للتنسيق</p>', await val('fmt'));
await chord('ذ', 'KeyB', 66, CTRL);
ok('keys: an Arabic layout\'s Ctrl+B (the physical key, another letter) does the same', (await val('fmt')) === '<p><strong>نص</strong> للتنسيق</p>', await val('fmt'));
await chord('ذ', 'KeyB', 66, CTRL);
await chord('i', 'KeyI', 73, CTRL);
ok('keys: Ctrl+I makes emphasis', (await val('fmt')) === '<p><em>نص</em> للتنسيق</p>', await val('fmt'));
await chord('ه', 'KeyI', 73, CTRL);
ok('keys: and on an Arabic layout takes it off', (await val('fmt')) === '<p>نص للتنسيق</p>', await val('fmt'));
await chord('b', 'KeyB', 66, META);
ok('keys: Cmd+B works too', (await val('fmt')).includes('<strong>'), await val('fmt'));
await chord('b', 'KeyB', 66, META);
await chord('u', 'KeyU', 85, CTRL);
ok('keys: Ctrl+U underlines nothing, since there is no underline', !(await val('fmt')).includes('<u>') && (await val('fmt')) === '<p>نص للتنسيق</p>', await val('fmt'));
await chord('b', 'KeyB', 66, CTRL | ALT);
ok('keys: Ctrl+Alt+B is left to the system', (await val('fmt')) === '<p>نص للتنسيق</p>');
await setHtml('only-bold', '<p>غامق فقط</p>');
await select('only-bold', 'غامق');
await chord('i', 'KeyI', 73, CTRL);
await chord('k', 'KeyK', 75, CTRL);
ok('keys: a tool the editor does not have does nothing (no italic, no link bar)', (await val('only-bold')) === '<p>غامق فقط</p>' && (await E(`document.getElementById('only-bold').parentNode.querySelector('.ins-editor-link').hidden`)), await val('only-bold'));
await chord('b', 'KeyB', 66, CTRL);
ok('keys: and the one it has works', (await val('only-bold')) === '<p><strong>غامق</strong> فقط</p>', await val('only-bold'));

// ------------------------------------------------------------------ links
await setHtml('linky', '<p>اربط هذا النص</p>');
await select('linky', 'هذا');
await chord('k', 'KeyK', 75, CTRL);
const lb = await E(`(() => { const l = document.getElementById('linky').parentNode.querySelector('.ins-editor-link'); return { hidden: l.hidden, focus: document.activeElement === l.querySelector('input'), unlink: l.querySelector('.ins-btn--ghost-danger').hidden }; })()`);
ok('link: Ctrl+K opens the address bar with the cursor in it, and no "remove link" yet', !lb.hidden && lb.focus && lb.unlink, JSON.stringify(lb));
await b.type('javascript:alert(1)');
await b.key('Enter');
ok('link: an address that is not allowed is refused, flagged, and the bar stays', (await val('linky')) === '<p>اربط هذا النص</p>' && (await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link input').getAttribute('aria-invalid')`)) === 'true' && (await E(`!document.getElementById('linky').parentNode.querySelector('.ins-editor-link').hidden`)));
await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link input').select(); 0`);
await b.type('https://example.com/a?x=1&y=2');
await b.key('Enter');
ok('link: Enter with an allowed address links the selection, with rel set', (await val('linky')) === '<p>اربط <a href="https://example.com/a?x=1&amp;y=2" rel="noopener noreferrer">هذا</a> النص</p>', await val('linky'));
ok('link: the bar closes and the cursor goes back to the text', (await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link').hidden`)) && (await active()) === 'linky-area', await active());
await E(`(() => { const a = document.querySelector('#linky-area a'); const r = document.createRange(); r.setStart(a.firstChild, 1); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.getElementById('linky-area').dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('selectionchange')); return 0; })()`);
await b.sleep(60);
ok('link: with the cursor in a link, the link button is pressed', (await E(`document.querySelector('${btn('linky', 'link')}').getAttribute('aria-pressed')`)) === 'true');
await chord('k', 'KeyK', 75, CTRL);
const edit = await E(`(() => { const l = document.getElementById('linky').parentNode.querySelector('.ins-editor-link'); return { v: l.querySelector('input').value, unlink: l.querySelector('.ins-btn--ghost-danger').hidden }; })()`);
ok('link: Ctrl+K in a link shows its address and the way to remove it', edit.v === 'https://example.com/a?x=1&y=2' && edit.unlink === false, JSON.stringify(edit));
await b.type('/x');
await b.key('Escape');
ok('link: Escape in the address field closes the bar without a change, back in the text', (await val('linky')).includes('href="https://example.com/a?x=1&amp;y=2"') && (await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link').hidden`)) && (await active()) === 'linky-area');
await chord('k', 'KeyK', 75, CTRL);
await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link input').select(); 0`);
await b.type('mailto:name@example.com');
await b.key('Enter');
ok('link: an existing link takes a new address (mailto here)', (await val('linky')) === '<p>اربط <a href="mailto:name@example.com" rel="noopener noreferrer">هذا</a> النص</p>', await val('linky'));
await chord('k', 'KeyK', 75, CTRL);
await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link .ins-btn--ghost-danger').click(); 0`);
await b.sleep(80);
ok('link: "remove link" takes the link off and keeps the text', (await val('linky')) === '<p>اربط هذا النص</p>', await val('linky'));
await setHtml('linky', '<p>اربط هذا النص</p>');
await caretEnd('linky');
await chord('k', 'KeyK', 75, CTRL);
await b.type('https://example.org/');
await b.key('Enter');
ok('link: with no selection the address itself becomes the link text', (await val('linky')).includes('<a href="https://example.org/" rel="noopener noreferrer">https://example.org/</a>'), await val('linky'));
await select('linky', 'اربط');
await chord('k', 'KeyK', 75, CTRL);
await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link .ins-btn--bare').click(); 0`);
ok('link: Cancel closes the bar', await E(`document.getElementById('linky').parentNode.querySelector('.ins-editor-link').hidden`));
await select('linky', 'اربط');
await b.click(btn('linky', 'link'));
ok('link: the toolbar\'s link button opens the same bar', await E(`!document.getElementById('linky').parentNode.querySelector('.ins-editor-link').hidden`));
await b.key('Escape');

// ------------------------------------------------------------------ the toolbar from the keyboard, both ways
const press = async (id) => { await E(`document.getElementById('${id}-area').focus(); 0`); await chord('F10', 'F10', 121, ALT); };
await press('fmt');
ok('toolbar: Alt+F10 goes from the text to the toolbar\'s one Tab stop', (await active()) === 'h2', await active());
await b.key('ArrowLeft');
ok('toolbar: on a right-to-left page the left arrow goes on to the next tool', (await active()) === 'h3', await active());
await b.key('ArrowRight');
ok('toolbar: and the right arrow back', (await active()) === 'h2', await active());
await b.key('ArrowRight');
ok('toolbar: the right arrow at the first tool wraps to the last', (await active()) === 'link', await active());
await b.key('Home');
ok('toolbar: Home to the first', (await active()) === 'h2');
await b.key('End');
ok('toolbar: End to the last', (await active()) === 'link');
await b.key('ArrowLeft');
ok('toolbar: the left arrow at the last wraps to the first', (await active()) === 'h2');
await b.key('ArrowLeft');
await b.key('ArrowLeft');
ok('toolbar: it stays one Tab stop wherever it is: only the focused tool is reachable by Tab', (await E(`[...document.getElementById('fmt').parentNode.querySelectorAll('.ins-editor-btn')].filter((x) => x.tabIndex === 0).map((x) => x.dataset.insCmd).join()`)) === 'bold', await E(`[...document.getElementById('fmt').parentNode.querySelectorAll('.ins-editor-btn')].filter((x) => x.tabIndex === 0).map((x) => x.dataset.insCmd).join()`));
await b.key('Escape');
ok('toolbar: Esc goes back to the text', (await active()) === 'fmt-area', await active());
await b.key('Tab', 8);
ok('toolbar: Shift+Tab from the text comes back to the tool the bar last held', (await active()) === 'bold', await active());
await b.key('Tab');
ok('toolbar: Tab leaves the bar for the text, not for the next tool', (await active()) === 'fmt-area', await active());
await E(`document.getElementById('fmt-area').focus(); 0`);
await chord('F10', 'F10', 121, 0);
ok('toolbar: F10 alone does not move there', (await active()) === 'fmt-area');
await setHtml('fmt', '<p>نص للتنسيق</p>');
await select('fmt', 'نص');
await press('fmt');
await b.key('Home');
await b.key('ArrowLeft');
await b.key('ArrowLeft');
await b.key('Enter');
await b.sleep(60);
ok('toolbar: Enter on a tool uses it, and the cursor is back in the text', (await val('fmt')) === '<p><strong>نص</strong> للتنسيق</p>' && (await active()) === 'fmt-area', await val('fmt'));

await E(`document.getElementById('en-notes-area').focus(); 0`);
await chord('F10', 'F10', 121, ALT);
ok('toolbar (en): Alt+F10 goes to the toolbar', (await active()) === 'h2');
await b.key('ArrowRight');
ok('toolbar (en): on a left-to-right page the right arrow goes on', (await active()) === 'h3', await active());
await b.key('ArrowLeft');
await b.key('ArrowLeft');
ok('toolbar (en): and the left arrow back, wrapping to the last', (await active()) === 'link', await active());
await b.key('Escape');
ok('toolbar (en): Esc back to the text', (await active()) === 'en-notes-area');
const en = await E(`(() => { const box = document.getElementById('en-notes').parentNode, a = document.getElementById('en-notes-area'); return { bar: box.querySelector('.ins-editor-bar').getAttribute('aria-label'), names: [...box.querySelectorAll('.ins-editor-btn')].map((x) => x.getAttribute('aria-label')).join('|'), ph: a.getAttribute('data-placeholder'), lab: a.getAttribute('aria-labelledby') === 'en-notes' + '' || !!a.getAttribute('aria-labelledby'),
  insert: box.querySelector('.ins-editor-link .ins-btn--primary').textContent, cancel: box.querySelector('.ins-editor-link .ins-btn--bare').textContent, urlLabel: box.querySelector('.ins-editor-link input').getAttribute('aria-label') }; })()`);
ok('en: the words are English', en.bar === 'Text formatting' && en.names === 'Heading|Subheading|Bold|Emphasis|Bulleted list|Numbered list|Link' && en.insert === 'Insert' && en.cancel === 'Cancel' && en.urlLabel === 'Link address', JSON.stringify(en));
ok('en: the label and the placeholder are carried over', en.lab && en.ph === 'Write here');
await b.click('#en-notes-area');
await b.type('Hello');
await chord('a', 'KeyA', 65, CTRL);
await chord('b', 'KeyB', 66, CTRL);
ok('en: Ctrl+A then Ctrl+B', (await val('en-notes')).includes('<strong>Hello</strong>'), await val('en-notes'));
ok('en: on a whole left-to-right page the list buttons are not turned round', await E(`(() => { document.documentElement.setAttribute('dir', 'ltr'); const t = getComputedStyle(document.querySelector('${btn('fmt', 'ul')}'), '::before').transform; document.documentElement.setAttribute('dir', 'rtl'); return t === 'none'; })()`));
ok('en: nor in a left-to-right block on a right-to-left page', await E(`getComputedStyle(document.querySelector('${btn('en-notes', 'ul')}'), '::before').transform === 'none'`), await E(`getComputedStyle(document.querySelector('${btn('en-notes', 'ul')}'), '::before').transform`));
ok('ar: they are turned round on a right-to-left one', await E(`getComputedStyle(document.querySelector('${btn('fmt', 'ul')}'), '::before').transform !== 'none'`));

// ------------------------------------------------------------------ the script
ok('api: Insiyab.editor(el) gives the HTML', (await E(`Insiyab.editor('#fmt')`)) === (await val('fmt')) && (await E(`Insiyab.editor(document.getElementById('en-notes'))`)) === (await val('en-notes')));
ok('api: a missing one, or a thing that is not a textarea, gives null', (await E(`Insiyab.editor('#nope')`)) === null && (await E(`Insiyab.editor(document.getElementById('late'))`)) === null);
await E(`__in.length = 0; 0`);
const set = await E(`Insiyab.editor('#fmt', '<h1>عنوان</h1><p onclick="x()">فقرة <script>alert(1)</script><b>غامقة</b></p>')`);
ok('api: Insiyab.editor(el, html) sets it, cleaned, and gives it back', set === '<h2>عنوان</h2><p>فقرة <strong>غامقة</strong></p>' && (await val('fmt')) === set, set);
ok('api: the writing area shows it and the change is an input on the textarea', (await area('fmt')) === set && (await inputsOf('fmt')) === 1, await area('fmt'));
ok('api: the box, the area or the textarea may be given', (await E(`Insiyab.editor(document.getElementById('fmt').parentNode)`)) === set && (await E(`Insiyab.editor(document.getElementById('fmt-area'))`)) === set);
await E(`Insiyab.editor('#fmt', ''); 0`);
ok('api: empty sets it empty, and the placeholder state follows', (await val('fmt')) === '' && (await E(`document.getElementById('fmt').parentNode.classList.contains('is-empty')`)));
await E(`(() => { const t = document.createElement('textarea'); t.id = 'made'; t.setAttribute('data-ins-editor', 'bold'); t.setAttribute('aria-label', 'مبني'); t.value = '<p>من الكود</p>'; document.getElementById('late').appendChild(t); Insiyab.init(document.getElementById('late')); return 0; })()`);
ok('api: a textarea added later is taken on by Insiyab.init(scope)', (await cmds('made')) === 'bold' && (await area('made')) === '<p>من الكود</p>');
ok('api: ids are made for a textarea that has none', await E(`(() => { const t = document.createElement('textarea'); t.setAttribute('data-ins-editor', ''); t.setAttribute('aria-label', 'x'); document.getElementById('late').appendChild(t); Insiyab.init(document.getElementById('late')); return /^ins-editor-\\d+$/.test(t.id) && document.getElementById(t.id + '-area') !== null; })()`));
ok('start: starting HTML is shown cleaned in the area', (await area('dirty')) === '<p>سليم <strong>غامق</strong></p>', await area('dirty'));
ok('start: it was left as it came in the field until the first edit', (await val('dirty')).includes('<script>'), 'the field holds the raw text until something is typed');
await E(`Insiyab.editor('#dirty', Insiyab.editor('#dirty')); 0`);
ok('start: and is clean from the first time the script sets it', (await val('dirty')) === '<p>سليم <strong>غامق</strong></p>' || (await val('dirty')) === 'سليم <strong>غامق</strong>', await val('dirty'));

// ------------------------------------------------------------------ pasting and dropping
const pasteAt = (id, html, text) => E(`(() => { const a = document.getElementById('${id}-area'); a.focus(); const s = getSelection(); s.selectAllChildren(a); s.collapseToEnd(); const dt = new DataTransfer();
  if (${JSON.stringify(html)} !== null) dt.setData('text/html', ${JSON.stringify(html)}); if (${JSON.stringify(text)} !== null) dt.setData('text/plain', ${JSON.stringify(text)});
  const e = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); a.dispatchEvent(e); return e.defaultPrevented; })()`);
await setHtml('clip', '');
const stopped = await pasteAt('clip', '<p onclick="x()" style="color:red">أ<script>alert(1)</script><b>ب</b><img src="x" onerror="y()"><a href="javascript:alert(1)">ج</a> <a href="https://example.com/" onmouseover="z()">د</a></p><div style="color:red">هـ</div><h1>و</h1><span>ز</span>', 'plain');
ok('paste: the page takes it over (the browser does not insert it raw)', stopped === true);
ok('paste: only the allowed tags and attributes reach the field', (await val('clip')) === '<p>أ<strong>ب</strong>ج <a href="https://example.com/" rel="noopener noreferrer">د</a></p><p>هـ</p><h2>و</h2>ز', await val('clip'));
ok('paste: the field and the area agree, and an input went out', (await area('clip')) === (await val('clip')) && (await inputsOf('clip')) >= 1);
await setHtml('clip', '');
await pasteAt('clip', null, 'سطر أول\n\nفقرة ثانية\nسطر تحتها');
ok('paste: plain text with blank lines becomes paragraphs, single line breaks <br>', (await val('clip')) === '<p>سطر أول</p><p>فقرة ثانية<br>سطر تحتها</p>', await val('clip'));
await setHtml('clip', '');
await pasteAt('clip', null, '<b>x</b> & <script>');
ok('paste: plain text is text, its angle brackets escaped', (await val('clip')) === '&lt;b&gt;x&lt;/b&gt; &amp; &lt;script&gt;', await val('clip'));
await setHtml('clip', '');
await pasteAt('clip', '<script>alert(1)</script><style>p{}</style>', 'بديل');
ok('paste: HTML that cleans to nothing falls back to the plain text', (await val('clip')) === 'بديل', await val('clip'));
await setHtml('ro', '<p>للقراءة</p>');
await pasteAt('ro', '<p>مرفوض</p>', 'مرفوض');
ok('paste: a read-only editor takes nothing', (await val('ro')) === '<p>للقراءة</p>', await val('ro'));
await setHtml('clip', '');
const drop = await E(`(() => { const a = document.getElementById('clip-area'); a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(); const dt = new DataTransfer();
  dt.setData('text/html', '<p onclick="x()">مُسقَط<script>1</script><i>مائل</i><a href="//evil.example/">رابط</a></p>');
  const e = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 20 }); a.dispatchEvent(e); return e.defaultPrevented; })()`);
ok('drop: dropped HTML is brought down to the same tags first', drop === true && (await val('clip')) === '<p>مُسقَط<em>مائل</em>رابط</p>', await val('clip'));

// ------------------------------------------------------------------ the cleaning, case by case
const cases = [
  ['script and its text go', '<script>alert(1)</script>after', 'after'],
  ['style, class, id, data and on* attributes go', '<p onclick="alert(1)" style="color:red" class="c" id="i" data-x="1">text</p>', '<p>text</p>'],
  ['on* on strong and em', '<strong onmouseover="x()">b</strong><em onclick="x()">e</em>', '<strong>b</strong><em>e</em>'],
  ['on*, target and title on a link go, rel is set', '<a href="https://example.com/" onclick="x()" target="_blank" title="t">link</a>', '<a href="https://example.com/" rel="noopener noreferrer">link</a>'],
  ['javascript: link is unwrapped to its text', '<a href="javascript:alert(1)">link</a>', 'link'],
  ['java<TAB>script: link', '<a href="java\tscript:alert(1)">link</a>', 'link'],
  ['java<NL>script: link', '<a href="java\nscript:alert(1)">link</a>', 'link'],
  ['java&#10;script: link', '<a href="java&#10;script:alert(1)">link</a>', 'link'],
  ['java&#x09;script: link', '<a href="java&#x09;script:alert(1)">link</a>', 'link'],
  ['encoded letters in javascript:', '<a href="&#x6A;avascript:alert(1)">link</a>', 'link'],
  ['encoded colon in javascript&colon;', '<a href="javascript&colon;alert(1)">link</a>', 'link'],
  ['JaVaScRiPt: link', '<a href="JaVaScRiPt:alert(1)">link</a>', 'link'],
  ['JAVASCRIPT: link', '<a href="JAVASCRIPT:alert(1)">link</a>', 'link'],
  ['leading spaces before javascript:', '<a href="   javascript:alert(1)">link</a>', 'link'],
  ['a leading control character before javascript:', '<a href="\u0001javascript:alert(1)">link</a>', 'link'],
  ['data: link', '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">link</a>', 'link'],
  ['DATA: link', '<a href="DATA:text/html,x">link</a>', 'link'],
  ['protocol-relative //host link', '<a href="//evil.example/x">link</a>', 'link'],
  ['\\\\host link', '<a href="\\\\evil.example/x">link</a>', 'link'],
  ['/\\host link', '<a href="/\\evil.example/x">link</a>', 'link'],
  ['\\/host link', '<a href="\\/evil.example/x">link</a>', 'link'],
  ['// after a tab', '<a href="/\t/evil.example/x">link</a>', 'link'],
  ['vbscript: link', '<a href="vbscript:msgbox(1)">link</a>', 'link'],
  ['file: link', '<a href="file:///etc/passwd">link</a>', 'link'],
  ['ftp: link', '<a href="ftp://example.com/x">link</a>', 'link'],
  ['blob: link', '<a href="blob:https://example.com/1">link</a>', 'link'],
  ['about: link', '<a href="about:blank">link</a>', 'link'],
  ['a link with no href, an empty one, a blank one', '<a>a</a><a href="">b</a><a href="   ">c</a>', 'abc'],
  ['img is dropped whole', '<img src="x" onerror="y()">', ''],
  ['iframe is dropped, its neighbours stay', 'before<iframe src="https://example.com/"></iframe>after', 'beforeafter'],
  ['object and embed are dropped with their fallback', '<object data="x">fallback</object><embed src="x">t', 't'],
  ['svg is dropped with the style, title and text inside it', '<svg onload="x()"><style>.a{fill:red}</style><title>t</title><text>hi</text></svg>a', 'a'],
  ['a script inside svg is dropped, not shown as text', '<svg><script>alert(1)</script></svg>a', 'a'],
  ['math is dropped with its insides', '<math><mi>x</mi><annotation encoding="x">q</annotation></math>a', 'a'],
  ['style, link and meta are dropped', '<style>p{}</style><link rel="stylesheet" href="x"><meta http-equiv="refresh" content="0">t', 't'],
  ['video, audio and canvas are dropped', '<video src="x"></video><audio src="x"></audio><canvas></canvas>t', 't'],
  ['form controls are dropped, a form around text is unwrapped', '<form action="x"><input value="v"><button>go</button><select><option>o</option></select><textarea>t</textarea>keep</form>', 'keep'],
  ['template and noscript are dropped', '<template><img src=x onerror=1></template><noscript><img src=x onerror=1></noscript>t', 't'],
  ['a comment is dropped', 'a<!-- <script>x</script> -->b', 'ab'],
  ['escaped markup stays text', '&lt;script&gt;alert(1)&lt;/script&gt;', '&lt;script&gt;alert(1)&lt;/script&gt;'],
  ['bare brackets and ampersands are escaped on the way out', 'a < b && c > d', 'a &lt; b &amp;&amp; c &gt; d'],
  ['http link kept', '<a href="http://example.com/a">x</a>', '<a href="http://example.com/a" rel="noopener noreferrer">x</a>'],
  ['https link kept', '<a href="https://example.com/a">x</a>', '<a href="https://example.com/a" rel="noopener noreferrer">x</a>'],
  ['mailto link kept', '<a href="mailto:name@example.com">x</a>', '<a href="mailto:name@example.com" rel="noopener noreferrer">x</a>'],
  ['tel link kept', '<a href="tel:+15550100">x</a>', '<a href="tel:+15550100" rel="noopener noreferrer">x</a>'],
  ['an upper-case scheme kept as typed', '<a href="HTTPS://EXAMPLE.COM/">x</a>', '<a href="HTTPS://EXAMPLE.COM/" rel="noopener noreferrer">x</a>'],
  ['a mixed-case mailto kept', '<a href="MailTo:a@example.com">x</a>', '<a href="MailTo:a@example.com" rel="noopener noreferrer">x</a>'],
  ['root-relative link kept', '<a href="/docs/a">x</a>', '<a href="/docs/a" rel="noopener noreferrer">x</a>'],
  ['page-relative link kept', '<a href="docs/a.html">x</a>', '<a href="docs/a.html" rel="noopener noreferrer">x</a>'],
  ['dot-relative links kept', '<a href="./a">x</a><a href="../b">y</a>', '<a href="./a" rel="noopener noreferrer">x</a><a href="../b" rel="noopener noreferrer">y</a>'],
  ['a query-only and a fragment-only link kept', '<a href="?q=1">x</a><a href="#top">y</a>', '<a href="?q=1" rel="noopener noreferrer">x</a><a href="#top" rel="noopener noreferrer">y</a>'],
  ['an address with & is written escaped', '<a href="https://example.com/?a=1&b=2">x</a>', '<a href="https://example.com/?a=1&amp;b=2" rel="noopener noreferrer">x</a>'],
  ['an address is trimmed', '<a href="  https://example.com/  ">x</a>', '<a href="https://example.com/" rel="noopener noreferrer">x</a>'],
  ['a link around other tags keeps them', '<a href="https://example.com/"><b>bold</b> text</a>', '<a href="https://example.com/" rel="noopener noreferrer"><strong>bold</strong> text</a>'],
  ['b and i become strong and em', '<b>b</b><i>i</i>', '<strong>b</strong><em>i</em>'],
  ['div becomes p', '<div>d</div>', '<p>d</p>'],
  ['headings fall to h2 and h3', '<h1>1</h1><h2>2</h2><h3>3</h3><h4>4</h4><h5>5</h5><h6>6</h6>', '<h2>1</h2><h2>2</h2><h3>3</h3><h3>4</h3><h3>5</h3><h3>6</h3>'],
  ['the allowed tags stay as they are', '<p>a<br>b</p><ul><li>x</li><li>y</li></ul><ol><li>1</li></ol>', '<p>a<br>b</p><ul><li>x</li><li>y</li></ul><ol><li>1</li></ol>'],
  ['other tags are unwrapped to their text', '<span>s</span><u>u</u><font color="red">f</font><code>c</code><blockquote>q</blockquote><table><tbody><tr><td>cell</td></tr></tbody></table>', 'sufcqcell'],
  ['nested lists stay', '<ul><li>a<ul><li>b</li></ul></li></ul>', '<ul><li>a<ul><li>b</li></ul></li></ul>'],
  ['a stray li is put in a list', '<li>a</li>', '<ul><li>a</li></ul>'],
  ['empty elements go', '<p></p><p> </p><strong></strong><a href="https://example.com/"></a><ul></ul>', ''],
  ['an empty paragraph after text goes', '<p>a</p><p></p>', '<p>a</p>'],
  ['a paragraph with only a line break is nothing', '<p><br></p>', ''],
  ['a blank paragraph between others stays', '<p>a</p><p><br></p><p>b</p>', '<p>a</p><p><br></p><p>b</p>'],
  ['plain text is text', 'hello', 'hello'],
  ['Arabic text is untouched', 'نص عربي', 'نص عربي']
];
const out = await E(`(() => { const cases = ${JSON.stringify(cases.map((c) => c[1]))}; return cases.map((c) => Insiyab.editor.clean(c)); })()`);
cases.forEach((c, i) => ok(`clean: ${c[0]}`, out[i] === c[2], `${JSON.stringify(c[1])} -> ${JSON.stringify(out[i])}`));
const spaces = ['\u00a0', '\u1680', '\u2000', '\u2003', '\u200a', '\u2028', '\u2029', '\u202f', '\u205f', '\u3000', '\ufeff'];
const spaced = await E(`${JSON.stringify(spaces)}.filter((c) => Insiyab.editor.clean('<a href="' + c + 'javascript:alert(1)">link</a>') !== 'link').map((c) => 'U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'))`);
ok('clean: a Unicode space (not-breaking, en, em, line separator, ideographic, byte-order mark) before javascript: does not get through', spaced.length === 0, 'let through: ' + spaced.join(' '));
const hidden = [0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060].map((n) => String.fromCharCode(n));
const hid = await E(`${JSON.stringify(hidden)}.map((c) => [Insiyab.editor.clean('<a href="' + c + 'javascript:alert(1)">link</a>'), Insiyab.editor.clean('<a href="java' + c + 'script:alert(1)">link</a>')])`);
hidden.forEach((c, i) => {
  const name = 'U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
  ok(`clean: ${name} before javascript: does not get through`, hid[i][0] === 'link', JSON.stringify(hid[i][0]));
  ok(`clean: ${name} inside javascript: does not get through`, hid[i][1] === 'link', JSON.stringify(hid[i][1]));
});
const nothing = await E(`[Insiyab.editor.clean(''), Insiyab.editor.clean(null), Insiyab.editor.clean(undefined), Insiyab.editor.clean(0)].join('|')`);
ok('clean: nothing, null, undefined and 0 give an empty string', nothing === '|||', JSON.stringify(nothing));
const attacks = [
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
  '<svg><style><img src=x onerror=alert(1)></style></svg>',
  '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;/mglyph&gt;&lt;img&Tab;src=1&Tab;onerror=alert(1)&gt;">',
  '<form><math><mtext></form><form><mglyph><svg><mtext><style><path id="</style><img onerror=alert(1) src>">',
  '<a href="https://example.com/" onclick="alert(1)" style="x" rel="opener" target="_blank">x</a><img src=x onerror=alert(1)><script>alert(1)</script>',
  '<p><b onmouseover=alert(1)>x</b></p><iframe srcdoc="<script>alert(1)</script>"></iframe>',
  '<a href="java\tscript:alert(1)" onclick="alert(1)">x</a><a href="//evil.example">y</a><a href="data:text/html,x">z</a>',
  '<table><tr><td><img src=x onerror=alert(1)></td></tr></table><select><option><img src=x onerror=1></option></select>',
  '<a href="java\u0000script:alert(1)">nul</a><a href="java\u001fscript:alert(1)">ctl</a><a href="\u00a0javascript:alert(1)">nbsp</a><a href="\u2028javascript:alert(1)">sep</a>'
];
const audit = await E(`(() => { const attacks = ${JSON.stringify(attacks)}; const allowed = ['P', 'BR', 'H2', 'H3', 'STRONG', 'EM', 'UL', 'OL', 'LI', 'A'];
  return attacks.map((x) => { const out = Insiyab.editor.clean(x); const doc = new DOMParser().parseFromString('<!doctype html><body>' + out, 'text/html'); const bad = [];
    doc.body.querySelectorAll('*').forEach((e) => { if (!allowed.includes(e.tagName)) bad.push(e.tagName); [...e.attributes].forEach((a) => { if (!(e.tagName === 'A' && (a.name === 'href' || a.name === 'rel'))) bad.push(e.tagName + '@' + a.name); }); });
    doc.body.querySelectorAll('a').forEach((a) => { const h = a.getAttribute('href'), explicit = /^[a-z][a-z0-9+.-]*:/i.test(h.trim()); let u; try { u = new URL(h, location.href); } catch (e) { bad.push('href=' + h); return; } if (explicit ? !/^(https?:|mailto:|tel:)$/.test(u.protocol) : u.origin !== location.origin) bad.push('href=' + h + ' -> ' + u.href); });
    return { out, bad, again: Insiyab.editor.clean(out) === out, tokens: /onerror|onclick|<img|<script|javascript:|<iframe|<svg/i.test(out) }; }); })()`);
audit.forEach((a, i) => ok(`clean: attack ${i + 1} leaves only allowed tags and attributes, nothing runnable, and is clean again if cleaned twice`, a.bad.length === 0 && a.again && !a.tokens, JSON.stringify(a)));
const idem = await E(`(() => { const cases = ${JSON.stringify(cases.map((c) => c[1]))}; return cases.filter((c) => { const o = Insiyab.editor.clean(c); return Insiyab.editor.clean(o) !== o; }).length; })()`);
ok('clean: cleaning what is already clean changes nothing (every case above)', idem === 0, idem);
await E(`window.__ran = 0; Insiyab.editor.clean('<img src=x onerror="window.__ran=1"><svg onload="window.__ran=2"></svg><script>window.__ran=3</script>'); 0`);
await b.sleep(200);
ok('clean: cleaning runs nothing and loads nothing', (await E(`window.__ran`)) === 0);

// ------------------------------------------------------------------ light and dark
for (const theme of ['light', 'dark']) {
  await E(`Insiyab.theme('${theme}'); 0`);
  await b.sleep(250);
  await setHtml('fmt', '<p>نص للتنسيق <em>تمييز</em></p>');
  await select('fmt', 'نص');
  await b.click(btn('fmt', 'bold'));
  const look = await E(`(() => {
    const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
    const ratio = (a, c) => { const x = lum(a), y = lum(c); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const under = (el) => { const p = document.createElement('i'); p.style.background = 'Canvas'; document.body.appendChild(p); let c = getComputedStyle(p).backgroundColor.match(/[\\d.]+/g).map(Number); p.remove(); const chain = []; for (let n = el; n; n = n.parentElement) chain.unshift(n); chain.forEach((n) => { const m = getComputedStyle(n).backgroundColor.match(/[\\d.]+/g).map(Number); const a = m.length === 4 ? m[3] : 1; if (a > 0) c = [0, 1, 2].map((i) => m[i] * a + c[i] * (1 - a)); }); return 'rgb(' + c.map(Math.round).join(',') + ')'; };
    const a = document.getElementById('fmt-area'), box = a.parentNode, on = document.querySelector('${btn('fmt', 'bold')}'), off = document.querySelector('${btn('fmt', 'italic')}'), em = a.querySelector('em');
    const bg = under(box);
    return { text: ratio(getComputedStyle(a).color, bg), em: ratio(getComputedStyle(em).color, bg), onBg: getComputedStyle(on).backgroundColor, offBg: getComputedStyle(off).backgroundColor, onInk: getComputedStyle(on).color, offInk: getComputedStyle(off).color,
      border: getComputedStyle(box).borderTopColor, ph: ratio(getComputedStyle(document.getElementById('empty-area'), '::before').color, bg), dis: getComputedStyle(document.getElementById('dis').parentNode).opacity }; })()`);
  ok(`${theme}: the text reads against the field (contrast 4.5 or more), emphasis too`, look.text >= 4.5 && look.em >= 4.5, JSON.stringify(look));
  ok(`${theme}: a pressed tool has a tint and its own ink, an unpressed one none`, look.onBg !== look.offBg && look.onBg !== 'rgba(0, 0, 0, 0)' && look.onInk !== look.offInk && look.offBg === 'rgba(0, 0, 0, 0)', JSON.stringify(look));
  ok(`${theme}: the box has a border, and a disabled editor is dimmed`, look.border !== 'rgba(0, 0, 0, 0)' && look.dis === '0.55', JSON.stringify(look));
  await b.click('#notes-area');
  const focusRing = await E(`(() => { const s = getComputedStyle(document.getElementById('notes').parentNode); return { border: s.borderTopColor, shadow: s.boxShadow }; })()`);
  ok(`${theme}: focus lights the whole box (a different border and a glow)`, focusRing.shadow !== 'none' && focusRing.border !== look.border, JSON.stringify(focusRing));
  await b.click('label[for="en-notes"]');
}
await E(`Insiyab.theme('light'); 0`);

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
