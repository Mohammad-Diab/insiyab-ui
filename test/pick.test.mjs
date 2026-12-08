// The searchable pick: a trigger over the native select, search by words and keywords with Arabic folding, group headings, the keys, the dialog on a phone, and the popover rules.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
const near = (a, c, tol = 1) => Math.abs(a - c) <= tol;

const state = () => E('(() => { const p = document.querySelector(".ins-pick-pop"), d = document.querySelector("dialog.ins-pick-dialog"), f = document.querySelector(".ins-pick-find"); const vis = [...document.querySelectorAll(".ins-pick-opt:not([hidden])")].map(o => o.textContent); return { pop: !!(p && p.matches(":popover-open")), dialog: !!(d && d.open), vis, active: (document.querySelector(".ins-pick-opt.is-active") || {}).textContent || null, heads: [...document.querySelectorAll(".ins-pick-group:not([hidden]) .ins-pop-label")].filter(h => h.getClientRects().length).length, focus: document.activeElement === f, empty: !!(document.querySelector(".ins-pick-empty") && !document.querySelector(".ins-pick-empty").hidden) }; })()');
const trig = (id) => `#${id} + .ins-pick`;
const view = (id) => E(`(() => { const s = document.getElementById(${JSON.stringify(id)}), t = s.nextElementSibling; return { text: t.querySelector(".ins-pick-text").textContent, empty: t.classList.contains("is-empty"), expanded: t.getAttribute("aria-expanded"), focus: document.activeElement === t, value: s.value, disabled: t.disabled }; })()`);
const clear = () => E('(() => { const f = document.querySelector(".ins-pick-find"); f.value = ""; f.dispatchEvent(new Event("input", { bubbles: true })); return 0; })()');
const rects = (id) => E(`(() => { const t = document.getElementById(${JSON.stringify(id)}).nextElementSibling.getBoundingClientRect(), p = document.querySelector(".ins-pick-pop").getBoundingClientRect(); return { tl: t.left, tr: t.right, tw: t.width, pl: p.left, pr: p.right, pw: p.width, pt: p.top, tb: t.bottom, ph: p.height }; })()`);
const closeKey = async () => { await b.key('Escape'); await b.sleep(300); };

await b.size(1440, 1000);

for (const dir of ['rtl', 'ltr']) {
  await b.goto(`${BASE}/test/fixtures/pick.html`);
  await E(`document.documentElement.setAttribute('dir', '${dir}'); window.__ch = 0; window.__pk = []; document.getElementById('p1').addEventListener('change', () => window.__ch++); document.addEventListener('ins:pick', (e) => window.__pk.push(e.detail.value + ':' + e.detail.option.value + ':' + (e.detail.el.id)));0`);
  await b.mouseTo(5, 990);
  const tag = dir;

  // 1: built.
  const built = await E(`(() => { const s = document.getElementById("p1"), t = s.nextElementSibling, l = document.querySelector('label[for="p1"]'); return { native: s.classList.contains("ins-pick-native"), tab: s.tabIndex, hidden: s.getAttribute("aria-hidden"), tag: t.tagName, cls: t.classList.contains("ins-pick"), text: t.textContent, empty: t.classList.contains("is-empty"), lab: t.getAttribute("aria-labelledby"), lid: l.id, type: t.type, popup: t.getAttribute("aria-haspopup"), exp: t.getAttribute("aria-expanded"), count: document.querySelectorAll(".ins-pick").length }; })()`);
  ok(`${tag}: the select is hidden from the tab order and the tree`, built.native && built.tab === -1 && built.hidden === 'true', JSON.stringify(built));
  ok(`${tag}: a trigger button follows it, reading the placeholder`, built.tag === 'BUTTON' && built.cls && built.text === 'اختر صنفًا' && built.empty && built.type === 'button', JSON.stringify(built));
  ok(`${tag}: the trigger is named by the label and its own text`, built.lid && built.lab.split(' ').includes(built.lid) && built.popup === 'listbox' && built.exp === 'false', built.lab);
  ok(`${tag}: three selects, three triggers`, built.count === 3, String(built.count));

  // 2: the label only focuses.
  await b.click('label[for="p1"]');
  await b.sleep(200);
  let st = await state(), v = await view('p1');
  ok(`${tag}: a press on the label does not open the list`, !st.pop && !st.dialog, JSON.stringify(st));
  ok(`${tag}: and puts the focus on the trigger`, v.focus, JSON.stringify(v));

  // 3: the trigger opens the pop-up under it.
  await b.click(trig('p1'));
  await b.sleep(450);
  st = await state(); v = await view('p1');
  let r = await rects('p1');
  ok(`${tag}: the trigger opens a pop-up with the focus in the search`, st.pop && st.focus && v.expanded === 'true' && !st.dialog, JSON.stringify(st));
  ok(`${tag}: three group headings are shown`, st.heads === 3, String(st.heads));
  ok(`${tag}: the pop-up is at least as wide as the trigger and 220px`, r.pw >= Math.max(220, r.tw) - 1, `${r.pw} vs ${r.tw}`);
  ok(`${tag}: it hangs under the trigger at its start edge`, dir === 'rtl' ? near(r.pr, r.tr) : near(r.pl, r.tl), JSON.stringify(r));
  ok(`${tag}: and below it`, r.pt >= r.tb, `${r.pt} vs ${r.tb}`);
  const roles = await E(`(() => { const f = document.querySelector(".ins-pick-find"), l = document.querySelector(".ins-pick-list"); return { role: f.getAttribute("role"), ctl: f.getAttribute("aria-controls") === l.id, lrole: l.getAttribute("role"), llabel: l.getAttribute("aria-label"), groups: document.querySelectorAll('.ins-pick-group[role="group"][aria-labelledby]').length, opts: document.querySelectorAll('.ins-pick-opt[role="option"]').length, ph: f.placeholder, found: document.querySelectorAll('.ins-pick-opt[hidden]').length }; })()`);
  ok(`${tag}: the search is the combobox over a labelled listbox of grouped options`, roles.role === 'combobox' && roles.ctl && roles.lrole === 'listbox' && roles.llabel === 'الصنف' && roles.groups === 3 && roles.opts === 15, JSON.stringify(roles));
  ok(`${tag}: the search hint is the attribute's text`, roles.ph === 'ابحث عن صنف', roles.ph);

  // 4: the second press closes.
  await b.click(trig('p1'));
  await b.sleep(300);
  st = await state(); v = await view('p1');
  ok(`${tag}: a second press on the trigger closes it`, !st.pop && v.expanded === 'false', JSON.stringify(st));

  // 5: the search.
  await b.click(trig('p1'));
  await b.sleep(400);
  await b.type('طماطم');
  st = await state();
  ok(`${tag}: a keyword finds its option alone`, JSON.stringify(st.vis) === JSON.stringify(['بندورة']), JSON.stringify(st.vis));
  await clear(); await b.type('رمان');
  st = await state();
  ok(`${tag}: plain letters find the vowelled word`, st.vis.includes('رُمّان'), JSON.stringify(st.vis));
  await clear(); await b.type('بسمتي أرز');
  st = await state();
  ok(`${tag}: the words match in any order`, JSON.stringify(st.vis) === JSON.stringify(['أرز بسمتي']), JSON.stringify(st.vis));
  await clear(); await b.type('ارز');
  st = await state();
  ok(`${tag}: a bare alef finds a hamza alef`, JSON.stringify(st.vis) === JSON.stringify(['أرز بسمتي']), JSON.stringify(st.vis));
  await clear(); await b.type('RICE');
  st = await state();
  ok(`${tag}: a Latin keyword finds it, in any case`, JSON.stringify(st.vis) === JSON.stringify(['أرز بسمتي']), JSON.stringify(st.vis));
  const said = await E('document.querySelector(".ins-pick-status").textContent');
  ok(`${tag}: a screen reader hears the result count`, said === 'نتيجة واحدة', said);
  await clear(); await b.type('zzz');
  st = await state();
  ok(`${tag}: nothing matched shows the empty line and no headings`, st.vis.length === 0 && st.empty && st.heads === 0, JSON.stringify(st));
  const emptyTxt = await E('document.querySelector(".ins-pick-empty").textContent');
  ok(`${tag}: the empty line is in the page's language`, emptyTxt === 'لا نتائج', emptyTxt);
  const none = await E('document.querySelector(".ins-pick-status").textContent');
  ok(`${tag}: and hears that nothing matched`, none === 'لا نتائج', none);

  // 6: the arrows move the highlight, not the choice.
  await clear();
  st = await state();
  const first = st.active;
  await b.key('ArrowDown'); await b.key('ArrowDown');
  st = await state();
  const ad = await E('(() => { const f = document.querySelector(".ins-pick-find"), a = document.querySelector(".ins-pick-opt.is-active"); return { same: f.getAttribute("aria-activedescendant") === a.id, value: document.getElementById("p1").value }; })()');
  ok(`${tag}: two ArrowDown move the highlight (${first} to ${st.active}) and the focus stays in the search`, first === 'تفاح' && st.active === 'رُمّان' && st.focus, JSON.stringify(st));
  ok(`${tag}: aria-activedescendant names the highlighted option and nothing is chosen yet`, ad.same && ad.value === '', JSON.stringify(ad));
  await b.key('PageDown'); await b.key('PageDown'); await b.key('PageDown');
  st = await state();
  ok(`${tag}: the disabled option is never highlighted, the last enabled one is`, st.active === 'حمص', st.active);
  await b.key('ArrowUp');
  st = await state();
  ok(`${tag}: ArrowUp moves back`, st.active === 'عدس', st.active);

  // 7: Enter picks.
  await clear(); await b.type('عنب');
  await b.key('Enter');
  await b.sleep(300);
  st = await state(); v = await view('p1');
  const ch = await E('window.__ch');
  ok(`${tag}: Enter picks, closes and returns the focus to the trigger`, !st.pop && v.focus && v.text === 'عنب' && !v.empty && v.expanded === 'false', JSON.stringify(v));
  ok(`${tag}: the select holds grape and fired change once`, v.value === 'grape' && ch === 1, `${v.value} ${ch}`);
  const pk = await E('JSON.stringify(window.__pk)');
  ok(`${tag}: ins:pick carries the value and the option`, pk === '["grape:grape:p1"]', pk);

  // 8: Esc leaves it unchanged.
  await b.click(trig('p1'));
  await b.sleep(400);
  st = await state();
  ok(`${tag}: reopened, the chosen option is the highlighted one and marked`, st.active === 'عنب' && (await E('document.querySelectorAll(".ins-pick-opt[aria-selected=true]").length')) === 1, JSON.stringify(st));
  await b.key('ArrowDown');
  await closeKey();
  st = await state(); v = await view('p1');
  ok(`${tag}: Esc closes with the value unchanged and the focus back on the trigger`, !st.pop && v.value === 'grape' && v.focus && (await E('window.__ch')) === 1, JSON.stringify(v));

  // 9: a letter opens and starts the search.
  await b.key('ب');
  await b.sleep(400);
  st = await state();
  const seed = await E('document.querySelector(".ins-pick-find").value');
  ok(`${tag}: a letter on the trigger opens it with that letter searched`, st.pop && st.focus && seed === 'ب', JSON.stringify({ seed, ...st }));
  await closeKey();
  await b.key('ArrowDown');
  await b.sleep(400);
  st = await state();
  ok(`${tag}: an arrow on the trigger opens it`, st.pop && st.focus, JSON.stringify(st));

  // outside press closes.
  await b.mouse(20, 600);
  await b.sleep(400);
  st = await state(); v = await view('p1');
  ok(`${tag}: a press outside closes it with the value unchanged`, !st.pop && v.expanded === 'false' && v.value === 'grape', JSON.stringify(v));

  // options added or removed while it is open.
  await b.click(trig('p1'));
  await b.sleep(400);
  await E(`(() => { const o = document.createElement('option'); o.value = 'fig'; o.textContent = 'تين'; document.querySelectorAll('#p1 optgroup')[0].appendChild(o); return 0; })()`);
  await b.sleep(100);
  st = await state();
  ok(`${tag}: an option added while open appears in the list`, st.vis.includes('تين') && st.vis.length === 16, JSON.stringify(st.vis.length));
  await E(`document.querySelector('#p1 option[value="fig"]').remove(); 0`);
  await b.sleep(100);
  st = await state();
  ok(`${tag}: and one removed while open leaves it`, !st.vis.includes('تين') && st.vis.length === 15, JSON.stringify(st.vis.length));
  await closeKey();

  // a change made by the page shows on the trigger.
  await E(`(() => { const s = document.getElementById('p1'); s.value = 'carrot'; s.dispatchEvent(new Event('change', { bubbles: true })); window.__ch = 1; return 0; })()`);
  v = await view('p1');
  ok(`${tag}: a change fired by the page updates the trigger`, v.text === 'جزر' && v.value === 'carrot', JSON.stringify(v));
  await E(`(() => { const s = document.getElementById('p1'); s.value = 'grape'; s.dispatchEvent(new Event('change', { bubbles: true })); window.__ch = 1; return 0; })()`);

  // 10: reset.
  await b.click('#pr');
  await b.sleep(150);
  v = await view('p1');
  ok(`${tag}: a form reset returns the trigger to the placeholder`, v.text === 'اختر صنفًا' && v.empty && v.value === '', JSON.stringify(v));

  // a disabled select.
  await E(`document.getElementById('p1').disabled = true; 0`);
  await b.sleep(50);
  v = await view('p1');
  await b.click(trig('p1'));
  await E(`Insiyab.pick('#p1'); 0`);
  await b.sleep(300);
  st = await state();
  ok(`${tag}: a disabled select disables its trigger and nothing opens it`, v.disabled && !st.pop && !st.dialog, JSON.stringify({ v, st }));
  await E(`document.getElementById('p1').disabled = false; 0`);
  await b.sleep(50);
  ok(`${tag}: and enabling it brings the trigger back`, !(await view('p1')).disabled);

  // 11: one group shows no heading.
  await b.click(trig('p3'));
  await b.sleep(400);
  st = await state();
  ok(`${tag}: a single group shows no heading, just its two options`, st.heads === 0 && st.vis.length === 2, JSON.stringify(st));
  await closeKey();

  // 12: the dialog mode.
  await b.click(trig('p2'));
  await b.sleep(600);
  st = await state();
  const d0 = await E('document.querySelector("dialog.ins-pick-dialog").getBoundingClientRect().height');
  const title = await E('document.querySelector("dialog.ins-pick-dialog .ins-dialog-title").textContent');
  const dpos = await E('(() => { const r = document.querySelector("dialog.ins-pick-dialog").getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, vw: innerWidth, vh: innerHeight }; })()');
  ok(`${tag}: data-ins-pick="dialog" opens a modal dialog, not a pop-up`, st.dialog && !st.pop && st.focus, JSON.stringify(st));
  ok(`${tag}: it is centred and titled with the select's name`, near(dpos.cx, dpos.vw / 2, 2) && near(dpos.cy, dpos.vh / 2, 2) && title === 'الوحدة', JSON.stringify({ dpos, title }));
  await b.type('ك');
  const d1 = await E('document.querySelector("dialog.ins-pick-dialog").getBoundingClientRect().height');
  st = await state();
  ok(`${tag}: its height does not change while typing (${d0} to ${d1})`, near(d0, d1, .5) && st.vis.length === 1, JSON.stringify(st.vis));
  await b.key('Enter');
  await b.sleep(600);
  st = await state(); v = await view('p2');
  ok(`${tag}: Enter picks and closes it, the focus is back on the trigger`, !st.dialog && v.focus && v.text === 'كيلو' && v.expanded === 'false', JSON.stringify(v));
  await b.click(trig('p2'));
  await b.sleep(600);
  await clear(); await b.type('غ');
  await b.key('Enter');
  await b.sleep(600);
  v = await view('p2');
  ok(`${tag}: a different pick in the dialog sets the select`, v.value === 'g' && v.text === 'غرام' && v.focus, JSON.stringify(v));
  await b.click(trig('p2'));
  await b.sleep(600);
  await b.key('Escape');
  await b.sleep(600);
  st = await state(); v = await view('p2');
  ok(`${tag}: Esc closes the dialog, nothing changes, focus returns`, !st.dialog && v.value === 'g' && v.focus && v.expanded === 'false', JSON.stringify(v));
  await b.click(trig('p2'));
  await b.sleep(600);
  await b.mouse(10, 10);
  await b.sleep(600);
  st = await state(); v = await view('p2');
  ok(`${tag}: a press outside closes the dialog too`, !st.dialog && v.expanded === 'false' && v.value === 'g', JSON.stringify(v));

  // 13: a phone gets the dialog.
  await b.size(390, 844);
  await b.click(trig('p1'));
  await b.sleep(600);
  st = await state();
  const small = await E('(() => { const r = document.querySelector("dialog.ins-pick-dialog").getBoundingClientRect(); const o = document.querySelector(".ins-pick-opt:not([hidden])").getBoundingClientRect(); return { l: r.left, rt: r.right, w: r.width, t: r.top, b: r.bottom, oh: o.height, vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth }; })()');
  ok(`${tag}: at 390px the default opens the dialog, not a pop-up`, st.dialog && !st.pop && st.focus, JSON.stringify(st));
  ok(`${tag}: and it fits the screen`, small.l >= 0 && small.rt <= small.vw && small.t >= 0 && small.b <= small.vh && small.sw <= small.vw, JSON.stringify(small));
  await b.type('ب');
  const small2 = await E('(() => { const r = document.querySelector("dialog.ins-pick-dialog").getBoundingClientRect(); return { h: r.height, top: r.top }; })()');
  ok(`${tag}: at 390px the dialog does not move or resize while typing`, near(small2.h, small.b - small.t, .5) && near(small2.top, small.t, .5), JSON.stringify({ small, small2 }));
  await b.key('Escape');
  await b.sleep(600);
  await b.size(1440, 1000);

  // 14: programmatic focus.
  await E('document.getElementById("p1").focus(); 0');
  v = await view('p1');
  ok(`${tag}: focusing the select from script focuses the trigger`, v.focus, JSON.stringify(v));

  // a window resized while open keeps the pop-up on its trigger.
  await b.click(trig('p1'));
  await b.sleep(400);
  await b.size(1000, 900);
  await b.sleep(300);
  r = await rects('p1');
  st = await state();
  ok(`${tag}: resized while open, the pop-up follows its trigger`, st.pop && (dir === 'rtl' ? near(r.pr, r.tr) : near(r.pl, r.tl)) && r.pt >= r.tb, JSON.stringify(r));
  await b.size(1440, 1000);
  await closeKey();

  // built on demand and only once.
  const dyn = await E(`(() => { const d = document.createElement('div'); d.innerHTML = '<select class="ins-select" id="p9" aria-label="جديد" data-ins-pick><option value="">اختر</option><option value="a">ألف</option></select>'; document.querySelector('main').appendChild(d); Insiyab.init(d); Insiyab.init(document); return document.querySelectorAll('#p9 + .ins-pick').length + ':' + document.querySelectorAll('.ins-pick').length; })()`);
  ok(`${tag}: a select added later is built on init, and init twice builds it once`, dyn === '1:4', dyn);

  // the library's validation shows on the trigger as it does on a plain select.
  await E(`(() => { const f = document.createElement('form'); f.setAttribute('data-ins-validate', ''); f.onsubmit = (e) => e.preventDefault(); f.innerHTML = '<div class="ins-field"><label class="ins-label" for="v1">مطلوب</label><select class="ins-select" id="v1" required data-ins-pick><option value="">اختر</option><option value="a">ألف</option></select><div class="ins-error"></div></div><div class="ins-field"><label class="ins-label" for="v2">عادي</label><select class="ins-select" id="v2" required><option value="">اختر</option><option value="a">ألف</option></select><div class="ins-error"></div></div><button type="submit" id="vs" class="ins-btn">إرسال</button>'; document.querySelector('main').appendChild(f); Insiyab.init(f); return 0; })()`);
  await b.click('#vs');
  await b.sleep(400);
  await E('document.activeElement.blur(); 0');
  await b.sleep(300);
  const bad = await E(`(() => { const t = document.getElementById('v1').nextElementSibling, p = document.getElementById('v2'); return { cls: t.classList.contains('ins-select--bad'), ai: t.getAttribute('aria-invalid'), bt: getComputedStyle(t).borderTopColor, bp: getComputedStyle(p).borderTopColor }; })()`);
  ok(`${tag}: a reported invalid select shows its trigger invalid, like a plain select`, bad.cls && bad.ai === 'true' && bad.bt === bad.bp, JSON.stringify(bad));
  await b.click('#v1 + .ins-pick');
  await b.sleep(400);
  await b.key('Enter');
  await b.sleep(400);
  const good = await E(`(() => { const t = document.getElementById('v1').nextElementSibling; return { cls: t.classList.contains('ins-select--bad'), ai: t.getAttribute('aria-invalid'), val: document.getElementById('v1').value }; })()`);
  ok(`${tag}: and picking a value clears it`, !good.cls && good.ai === null && good.val === 'a', JSON.stringify(good));

  // inside a dialog: the list opens over it, Esc closes the list first, picking leaves the dialog open.
  await E(`(() => { const d = document.createElement('dialog'); d.className = 'ins-dialog'; d.id = 'dg'; d.innerHTML = '<div class="ins-dialog-head"><h2 class="ins-dialog-title">نافذة</h2><button class="ins-close" type="button" data-ins-dialog-close></button></div><div class="ins-dialog-body"><div class="ins-field"><label class="ins-label" for="p4">داخل نافذة</label><select class="ins-select" id="p4" data-ins-pick><option value="">اختر</option><option value="a">ألف</option><option value="b">باء</option></select></div></div>'; document.body.appendChild(d); Insiyab.init(d); Insiyab.dialog(d, 'open'); return 0; })()`);
  await b.sleep(600);
  await b.click('#p4 + .ins-pick');
  await b.sleep(450);
  const inDlg = await E(`(() => { const p = document.querySelector('.ins-pick-pop'), d = document.getElementById('dg'), t = document.querySelector('#p4 + .ins-pick').getBoundingClientRect(), r = p.getBoundingClientRect(); return { open: p.matches(':popover-open'), inside: p.parentNode === d, below: r.top >= t.bottom }; })()`);
  ok(`${tag}: in a dialog the list opens inside it, under the trigger`, inDlg.open && inDlg.inside && inDlg.below, JSON.stringify(inDlg));
  await b.key('Escape');
  await b.sleep(400);
  const esc1 = await E(`({ pop: document.querySelector('.ins-pick-pop').matches(':popover-open'), dlg: document.getElementById('dg').open, focus: document.activeElement === document.querySelector('#p4 + .ins-pick') })`);
  ok(`${tag}: Esc closes the list and leaves the dialog open with the focus on the trigger`, !esc1.pop && esc1.dlg && esc1.focus, JSON.stringify(esc1));
  await b.click('#p4 + .ins-pick');
  await b.sleep(400);
  await b.type('باء');
  await b.key('Enter');
  await b.sleep(400);
  const pk2 = await E(`({ pop: document.querySelector('.ins-pick-pop').matches(':popover-open'), dlg: document.getElementById('dg').open, val: document.getElementById('p4').value })`);
  ok(`${tag}: picking in a dialog sets the select and leaves the dialog open`, !pk2.pop && pk2.dlg && pk2.val === 'b', JSON.stringify(pk2));
  await b.key('Escape');
  await b.sleep(600);
  ok(`${tag}: a second Esc closes the dialog`, !(await E(`document.getElementById('dg').open`)));
}

// 15: dark.
await b.goto(`${BASE}/test/fixtures/pick.html`);
await E(`document.documentElement.setAttribute('data-ins-theme', 'dark'); 0`);
await b.click(trig('p1'));
await b.sleep(400);
const dark = await E(`(() => { const a = document.querySelector('.ins-pick-opt.is-active'), p = document.createElement('div'); p.style.background = 'rgba(var(--ins-primary-rgb), .10)'; document.body.appendChild(p); const want = getComputedStyle(p).backgroundColor; p.remove(); return { bg: getComputedStyle(a).backgroundColor, want, color: getComputedStyle(a).color, text: getComputedStyle(document.querySelector('.ins-pick-opt')).color }; })()`);
ok('dark: the highlighted option is the brand tint', dark.bg === dark.want && dark.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(dark));
ok('dark: its text is the normal text colour', dark.color === dark.text, JSON.stringify(dark));
await closeKey();

// effects off: no transition on the pop-up.
await E(`document.documentElement.setAttribute('data-ins-fx', 'off'); 0`);
const fx = await E(`getComputedStyle(document.querySelector('.ins-pick-pop')).transitionProperty`);
ok('effects off: the pop-up has no transition', fx === 'none', fx);

// 16: no console errors.
ok('no console errors', b.logs.length === 0, b.logs.join(' | '));

await b.close();
end();
