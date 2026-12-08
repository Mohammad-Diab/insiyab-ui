// Judged and dense choice tiles, the danger switch and the warning line, in light and dark, both directions.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';
const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);

await b.size(1440, 1000);
await b.goto(`${BASE}/test/fixtures/components.html`);
await b.mouseTo(5, 990);

const MARKUP = `
<div class="ins-tile-grid" style="inline-size:640px">
  <label class="ins-tile ins-tile--ok" id="t-ok"><input type="radio" name="tt" checked disabled><span class="ins-tile-title">أ</span></label>
  <label class="ins-tile ins-tile--bad" id="t-bad"><input type="radio" name="tt2" checked disabled><span class="ins-tile-title">ب</span></label>
  <label class="ins-tile" id="t-off"><input type="radio" name="tt3" disabled><span class="ins-tile-title">ج</span></label>
  <label class="ins-tile ins-tile--dense" id="t-dense"><input type="checkbox"><span class="ins-tile-title">د</span></label>
</div>
<label class="ins-switch ins-switch--danger" id="sw-d"><input type="checkbox" checked><span class="ins-switch-track"></span><span class="ins-switch-text"><span class="ins-switch-label">خ</span></span></label>
<label class="ins-switch" id="sw-n"><input type="checkbox" checked><span class="ins-switch-track"></span><span class="ins-switch-text"><span class="ins-switch-label">ع</span></span></label>
<div class="ins-field" id="f-w"><label class="ins-label" for="f-wi">اسم</label><input class="ins-input" id="f-wi"><p class="ins-warning">تنبيه</p></div>
<div class="ins-field" id="f-p"><label class="ins-label" for="f-pi">اسم</label><input class="ins-input" id="f-pi"></div>`;

const token = (prop, name) => E(`(() => { const p = document.createElement('div'); p.style.${prop} = 'var(--ins-${name})'; document.body.appendChild(p); const c = getComputedStyle(p).${prop === 'color' ? 'color' : 'backgroundColor'}; p.remove(); return c; })()`);

const read = (js) => E(`(() => { const $ = (s) => document.querySelector(s); const cs = (e, p) => getComputedStyle(e, p); return ${js}; })()`);

for (const theme of ['light', 'dark']) {
  for (const dir of ['rtl', 'ltr']) {
    const tag = `${theme} ${dir}`;
    await E(`(() => {
      document.documentElement.setAttribute('data-ins-theme', ${JSON.stringify(theme)});
      document.documentElement.setAttribute('dir', ${JSON.stringify(dir)});
      document.getElementById('fs-box')?.remove();
      const f = document.createElement('div');
      f.id = 'fs-box';
      f.style.cssText = 'position:fixed;inset:20px auto auto 20px;z-index:99999;inline-size:700px;padding:16px;background:var(--ins-bg, #fff)';
      f.innerHTML = ${JSON.stringify(MARKUP)};
      document.body.appendChild(f);
      Insiyab.init(document);
      return 0; })()`);
    await b.sleep(500);

    const toneOk = await token('color', 'tone-ok');
    const toneBad = await token('color', 'tone-bad');
    const toneWarn = await token('color', 'tone-warn');
    const primaryMid = await token('background', 'primary-mid');

    for (const [id, tone, name] of [['t-ok', toneOk, 'ok'], ['t-bad', toneBad, 'bad']]) {
      const r = JSON.parse(await read(`JSON.stringify((() => {
        const t = $('#${id}'), title = t.querySelector('.ins-tile-title'), a = cs(title, '::after');
        return { border: cs(t).borderTopColor, opacity: cs(t).opacity, ink: cs(title).color, content: a.content, bg: a.backgroundColor,
                 pos: a.position, end: parseFloat(a.insetInlineEnd), right: a.right, left: a.left };
      })())`));
      ok(`${tag} judged ${name}: border is the verdict tone`, r.border === tone, `${r.border} vs ${tone}`);
      ok(`${tag} judged ${name}: locked tile keeps full ink`, r.opacity === '1', r.opacity);
      ok(`${tag} judged ${name}: title takes the tone`, r.ink === tone, `${r.ink} vs ${tone}`);
      ok(`${tag} judged ${name}: mark is drawn in the tone`, r.content === '""' && r.bg === tone, `${r.content} ${r.bg}`);
      ok(`${tag} judged ${name}: mark is 16px from the end edge`, r.pos === 'absolute' && r.end === 16 && (dir === 'ltr' ? r.right : r.left) === '16px', `${r.pos} ${r.end} right ${r.right} left ${r.left}`);
    }
    ok(`${tag} disabled tile without a verdict is dimmed`, await read(`cs($('#t-off')).opacity`) === '0.5');

    const d = JSON.parse(await read(`JSON.stringify({ h: $('#t-dense').offsetHeight, pad: cs($('#t-dense')).paddingTop, top: cs($('#t-dense'), '::before').top })`));
    ok(`${tag} dense tile: at least 48px high`, d.h >= 48, d.h);
    ok(`${tag} dense tile: 11px of padding above`, d.pad === '11px', d.pad);
    ok(`${tag} dense tile: its mark sits 15px from the top`, d.top === '15px', d.top);

    const swD = await read(`cs($('#sw-d .ins-switch-track')).backgroundColor`);
    const swN = await read(`cs($('#sw-n .ins-switch-track')).backgroundColor`);
    ok(`${tag} danger switch: the track takes the bad tone`, swD === toneBad, `${swD} vs ${toneBad}`);
    ok(`${tag} plain switch: the track keeps the brand`, swN === primaryMid, `${swN} vs ${primaryMid}`);

    const w = JSON.parse(await read(`JSON.stringify((() => {
      const m = $('#f-w .ins-warning'), i = $('#f-wi'), p = $('#f-pi'), mask = cs(m, '::before');
      return { ink: cs(m).color, mask: (mask.maskImage && mask.maskImage !== 'none' ? mask.maskImage : mask.webkitMaskImage) || '', id: m.id,
               desc: i.getAttribute('aria-describedby') || '', invalid: i.hasAttribute('aria-invalid'), bw: cs(i).borderTopColor, bp: cs(p).borderTopColor };
    })())`));
    ok(`${tag} warning line: takes the warning tone`, w.ink === toneWarn, `${w.ink} vs ${toneWarn}`);
    ok(`${tag} warning line: draws the triangle mark`, w.mask.includes('M10.3'), w.mask.slice(0, 60));
    ok(`${tag} warning line: described by the field`, w.id !== '' && w.desc.split(/\s+/).includes(w.id), `${w.id} in ${w.desc}`);
    ok(`${tag} warning line: the field is not marked invalid`, !w.invalid);
    ok(`${tag} warning line: the field border stays plain`, w.bw === w.bp, `${w.bw} vs ${w.bp}`);
  }
}

ok('no console errors or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
