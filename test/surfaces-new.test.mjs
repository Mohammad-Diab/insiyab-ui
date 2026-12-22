// The newer surfaces on test/fixtures/surfaces-new.html: table cell tones (each tone, over a selected row, on hover, while editing), a card with a cover and its ratio, media frames that shimmer until they load, a document viewer in a split pane (the body scrolls, not the pane, an iframe as a link target), wrapped brand names, a formula as a left-to-right island in an Arabic sentence, blanks in running text and gauges; in both directions and both themes where looks matter.
import { launch, BASE } from './lib/cdp.mjs';
import { suite } from './lib/check.mjs';

const { ok, end } = suite();
const b = await launch();
const E = (js) => b.evaluate(js);
await b.size(1280, 900);
await b.goto(`${BASE}/test/fixtures/surfaces-new.html`);
await b.sleep(400);
await E(`window.__h = (() => { const nums = (c) => c.match(/[\\d.]+/g).map(Number);
  const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lum = (c) => { const m = nums(c); return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const base = () => { const p = document.createElement('i'); p.style.background = 'Canvas'; document.body.appendChild(p); const c = nums(getComputedStyle(p).backgroundColor); p.remove(); return c; };
  const over = (c, top) => { const m = nums(top), a = m.length === 4 ? m[3] : 1; return [0, 1, 2].map((i) => m[i] * a + c[i] * (1 - a)); };
  const eff = (el) => { let c = base(); const chain = []; for (let n = el; n; n = n.parentElement) chain.unshift(n); chain.forEach((n) => { const m = nums(getComputedStyle(n).backgroundColor); if ((m.length === 4 ? m[3] : 1) > 0) c = over(c, getComputedStyle(n).backgroundColor); }); return c; };
  const rgb = (c) => 'rgb(' + c.map(Math.round).join(', ') + ')';
  const ratio = (a, c) => { const x = lum(a), y = lum(c); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const resolve = (v, prop) => { const p = document.createElement('i'); p.style[prop || 'color'] = 'var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p)[prop || 'color']; p.remove(); return c; };
  return { nums, lum, eff, rgb, over, ratio, resolve }; })(); 0`);
const rect = (sel) => E(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; })()`);
const near = (a, c, tol = 1.5) => Math.abs(a - c) <= tol;
const themes = async (fn) => { for (const theme of ['light', 'dark']) { await E(`Insiyab.theme('${theme}'); 0`); await b.sleep(250); await fn(theme); } await E(`Insiyab.theme('light'); 0`); };
const norm = (c) => String(c).replace(/^rgba\((\d+), (\d+), (\d+), 1\)$/, 'rgb($1, $2, $3)');
const dirs = async (fn) => { for (const dir of ['rtl', 'ltr']) { await E(`document.documentElement.setAttribute('dir', '${dir}'); 0`); await b.sleep(150); await fn(dir); } await E(`document.documentElement.setAttribute('dir', 'rtl'); 0`); };

// ------------------------------------------------------------------ cell tones
const TONES = ['ok', 'warn', 'bad', 'info', 'brand', 'mute'];
await themes(async (theme) => {
  const t = await E(`(() => { const H = __h; const out = {}; ${JSON.stringify(TONES)}.forEach((n) => { const td = document.getElementById('c-' + n), s = getComputedStyle(td), row = td.closest('tr');
      const tint = s.getPropertyValue('--ins-cell-tone').trim(), want = getComputedStyle(document.documentElement).getPropertyValue('--ins-tone-' + n + '-bg').trim();
      const under = H.eff(td), shown = H.over(under, H.resolve('--ins-tone-' + n + '-bg', 'backgroundColor'));
      out[n] = { color: s.color, wantInk: H.resolve('--ins-tone-' + n), tintIsTone: tint === want && tint !== '', weight: s.fontWeight, image: s.backgroundImage.includes('linear-gradient'), ratio: H.ratio(s.color, H.rgb(shown)) }; });
    const plain = getComputedStyle(document.getElementById('c-plain')); out.plain = { color: plain.color, weight: plain.fontWeight, image: plain.backgroundImage };
    return out; })()`);
  ok(`${theme}: each tone paints its own tint and ink on the cell (six, all different)`, TONES.every((n) => t[n].tintIsTone && t[n].color === t[n].wantInk) && new Set(TONES.map((n) => t[n].color)).size === 6, JSON.stringify(t));
  ok(`${theme}: the tint is a layer over the row (a background image), the cell is bolder than a plain one`, TONES.every((n) => t[n].image && t[n].weight === '600') && t.plain.weight !== '600' && t.plain.image === 'none', JSON.stringify(t.plain));
  ok(`${theme}: every tone reads on its tint over the row's fill (4.5 or more; the grey is the pill's own 4.28)`, TONES.every((n) => t[n].ratio >= (n === 'mute' ? 4.25 : 4.5)), JSON.stringify(TONES.map((n) => [n, +t[n].ratio.toFixed(2)])));
});
ok('tone: a cell with no tone, or a value that is not one, is a plain cell', await E(`(() => { const td = document.getElementById('c-plain'); td.setAttribute('data-ins-tone', 'purple'); const s = getComputedStyle(td); const r = { img: s.backgroundImage, w: s.fontWeight, ink: s.color === getComputedStyle(document.getElementById('c-none')).color }; td.removeAttribute('data-ins-tone'); return r.img === 'none' || r.img.includes('rgba(0, 0, 0, 0)'); })()`));
ok('tone: set later from script, it takes effect at once', await E(`(() => { const td = document.getElementById('c-plain'); const before = getComputedStyle(td).color; td.setAttribute('data-ins-tone', 'bad'); const after = getComputedStyle(td).color; td.removeAttribute('data-ins-tone'); return before !== after && after === __h.resolve('--ins-tone-bad'); })()`));
await themes(async (theme) => {
  const s = await E(`(() => { const td = document.getElementById('c-sel'), s = getComputedStyle(td), p = getComputedStyle(td.nextElementSibling); const n = (s.backgroundImage.match(/linear-gradient/g) || []).length;
    const e = getComputedStyle(document.getElementById('c-edit')); return { layers: n, image: s.backgroundImage.slice(0, 160), bg: s.backgroundColor, plainBg: p.backgroundColor, plainImg: p.backgroundImage, editImg: e.backgroundImage, editInk: e.color, text1: __h.resolve('--ins-text-1') }; })()`);
  ok(`${theme}: on a selected row the tone is laid over the selection's tint, not instead of it`, s.layers >= 2, JSON.stringify(s));
  ok(`${theme}: a cell being edited drops its tone and shows the text colour`, s.editImg === 'none' && s.editInk === s.text1, JSON.stringify(s));
});
const still = await E(`[getComputedStyle(document.getElementById('c-ok')).backgroundImage, getComputedStyle(document.getElementById('t-ok').children[0]).backgroundImage]`);
await b.hover('#t-ok td:nth-child(2)');
await b.sleep(250);
const hov = await E(`(() => { const s = getComputedStyle(document.getElementById('c-ok')); return { image: s.backgroundImage.includes('linear-gradient'), ink: s.color === __h.resolve('--ins-tone-ok'), plain: getComputedStyle(document.getElementById('t-ok').children[2]).backgroundColor }; })()`);
ok('tone: under the pointer the row\'s hover fill shows and the cell keeps its tone', hov.image && hov.ink, JSON.stringify(hov));
const moved = await E(`[getComputedStyle(document.getElementById('c-ok')).backgroundImage, getComputedStyle(document.getElementById('t-ok').children[0]).backgroundImage]`);
ok('tone: the hover shows on the toned cell and on the plain cells beside it, as a shade over their fill', moved[0] !== still[0] && moved[0].split('linear-gradient').length === 3 && moved[1] !== still[1] && moved[1].includes('linear-gradient'), JSON.stringify({ still, moved }));
await b.mouseTo(5, 5);

// ------------------------------------------------------------------ a card with a cover
const RATIOS = { a: 16 / 9, b: 4 / 3, c: 1, d: 21 / 9, e: 16 / 9 };
for (const [k, want] of Object.entries(RATIOS)) {
  const r = await rect('#media-' + k);
  ok(`card: the cover is ${k === 'a' || k === 'e' ? '16:9 by default' : 'at its data-ins-ratio'} (${want.toFixed(2)})`, near(r.w / r.h, want, 0.03) && near(r.w, 384, 2), `${(r.w / r.h).toFixed(3)} ${r.w}x${r.h}`);
}
const pic = await E(`(() => { const p = document.getElementById('media-e'), i = p.querySelector('img'), a = p.getBoundingClientRect(), b = i.getBoundingClientRect(); return Math.abs(a.height - b.height) <= 1 && Math.abs(a.width - b.width) <= 1; })()`);
ok('card: a <picture> as the cover is filled by its image', pic);
const cs = await E(`(() => { const c = document.getElementById('card-a'), m = document.getElementById('media-a'), body = document.getElementById('body-a'), ms = getComputedStyle(m), bs = getComputedStyle(body), cc = getComputedStyle(c), plain = getComputedStyle(document.getElementById('card-f'));
  const cr = c.getBoundingClientRect(), mr = m.getBoundingClientRect(); const kids = [...body.children].map((x) => getComputedStyle(x).marginTop + '/' + getComputedStyle(x).marginBottom);
  return { overflow: cc.overflow, plainOverflow: plain.overflow, tl: ms.borderTopLeftRadius, bl: ms.borderBottomLeftRadius, bb: ms.borderBottomWidth, fit: ms.objectFit, pad: bs.padding, gap: bs.rowGap, dir: bs.flexDirection, kids: kids.join(' '), flush: Math.abs(mr.top - cr.top) <= 1.5 && Math.abs(mr.left - cr.left) <= 1.5, wide: Math.abs(mr.width - cr.width) <= 2 }; })()`);
ok('card: the card clips its cover to its corners, the cover is rounded on top only and ends in a rule', cs.overflow === 'hidden' && cs.plainOverflow !== 'hidden' && cs.tl !== '0px' && cs.bl === '0px' && cs.bb === '1px' && cs.fit === 'cover', JSON.stringify(cs));
ok('card: the body is a padded column with no margins on its children', cs.pad === '16px 20px 20px' && cs.dir === 'column' && cs.gap === '6px' && cs.kids === '0px/0px 0px/0px', JSON.stringify(cs));
ok('card: the cover sits flush across the top of the card', cs.flush && cs.wide, JSON.stringify(cs));
await E(`document.getElementById('media-a').setAttribute('data-ins-ratio', '1'); 0`);
await b.sleep(80);
ok('ratio: changed on the element it follows', near((await rect('#media-a')).w / (await rect('#media-a')).h, 1, 0.02));
await E(`document.getElementById('media-a').setAttribute('data-ins-ratio', '3:2'); 0`);
await b.sleep(80);
ok('ratio: a colon is as good as a slash', near((await rect('#media-a')).w / (await rect('#media-a')).h, 1.5, 0.03));
await E(`document.getElementById('media-a').removeAttribute('data-ins-ratio'); 0`);
await b.sleep(80);
ok('ratio: taken away, it is 16:9 again', near((await rect('#media-a')).w / (await rect('#media-a')).h, 16 / 9, 0.03), `${(await rect('#media-a')).w / (await rect('#media-a')).h}`);
await themes(async (theme) => {
  const f = await E(`getComputedStyle(document.getElementById('media-a')).filter`);
  ok(`${theme}: the cover is ${theme === 'dark' ? 'dimmed a little' : 'shown as it is'}`, theme === 'dark' ? /brightness\(0\.9\)/.test(f) : f === 'none', f);
});
await dirs(async (dir) => {
  const r = await E(`(() => { const c = document.getElementById('card-a').getBoundingClientRect(), t = document.querySelector('#body-a h3'), r = document.createRange(); r.selectNodeContents(t); const tr = r.getBoundingClientRect(); return { start: ${JSON.stringify(dir)} === 'rtl' ? c.right - tr.right : tr.left - c.left }; })()`);
  ok(`${dir}: the text under the cover starts at the leading edge, 20px in`, near(r.start, 20, 2.5), JSON.stringify(r));
});

// ------------------------------------------------------------------ media frames
await b.sleep(300);
const fa = await E(`(() => { const f = document.getElementById('frame-a'), s = getComputedStyle(f), i = f.querySelector('iframe').getBoundingClientRect(), r = f.getBoundingClientRect();
  return { loaded: f.classList.contains('is-loaded'), anim: s.animationName, w: r.width, h: r.height, radius: s.borderTopLeftRadius, border: s.borderTopWidth, overflow: s.overflow, fill: Math.abs(i.width - (r.width - 2)) <= 1 && Math.abs(i.height - (r.height - 2)) <= 1, pos: getComputedStyle(f.querySelector('iframe')).position, js: document.documentElement.hasAttribute('data-ins-js') }; })()`);
ok('media: a frame is 16:9 at the width of its box, rounded, bordered, clipped, its content filling it', near(fa.w / fa.h, 16 / 9, 0.03) && fa.radius !== '0px' && fa.border === '1px' && fa.overflow === 'hidden' && fa.pos === 'absolute' && fa.fill, JSON.stringify(fa));
ok('media: a loaded iframe stops shimmering', fa.loaded && fa.anim === 'none', JSON.stringify(fa));
const fe = await E(`(() => { const s = getComputedStyle(document.getElementById('frame-empty')); return { loaded: document.getElementById('frame-empty').classList.contains('is-loaded'), anim: s.animationName, img: s.backgroundImage.includes('linear-gradient') }; })()`);
ok('media: an empty frame shimmers (the skeleton animation on a gradient)', !fe.loaded && fe.anim === 'ins-skel' && fe.img, JSON.stringify(fe));
await E(`(() => { const im = new Image(); im.alt = ''; im.src = document.getElementById('frame-img-el').src; document.getElementById('frame-empty').appendChild(im); return 0; })()`);
await b.sleep(250);
ok('media: an image put in later and loaded ends it', await E(`document.getElementById('frame-empty').classList.contains('is-loaded') && getComputedStyle(document.getElementById('frame-empty')).animationName === 'none'`));
const fv = await E(`(() => { const f = document.getElementById('frame-video'); return { loaded: f.classList.contains('is-loaded'), anim: getComputedStyle(f).animationName, ratio: f.getBoundingClientRect().width / f.getBoundingClientRect().height }; })()`);
ok('media: a video that has not loaded shimmers, in the ratio given', !fv.loaded && fv.anim === 'ins-skel' && near(fv.ratio, 4 / 3, 0.03), JSON.stringify(fv));
await E(`document.getElementById('vid').dispatchEvent(new Event('loadeddata')); 0`);
await b.sleep(80);
ok('media: once its data has loaded it stops, and the frame goes black behind it', await E(`document.getElementById('frame-video').classList.contains('is-loaded') && getComputedStyle(document.getElementById('frame-video')).backgroundColor === 'rgb(0, 0, 0)'`));
ok('media: an image already in the markup is loaded by the first scan or its load event', await E(`document.getElementById('frame-img').classList.contains('is-loaded')`));
ok('media: a square frame by data-ins-ratio="1"', near((await rect('#frame-img')).w / (await rect('#frame-img')).h, 1, 0.02));
await E(`(() => { const f = document.createElement('div'); f.className = 'ins-media'; f.id = 'frame-late'; document.querySelector('#frame-empty').parentNode.appendChild(f); return 0; })()`);
await E(`document.documentElement.setAttribute('data-ins-fx', 'off'); 0`);
ok('media: with effects off nothing shimmers', (await E(`getComputedStyle(document.getElementById('frame-late')).animationName`)) === 'none');
await E(`document.documentElement.removeAttribute('data-ins-fx'); document.getElementById('frame-late').remove(); 0`);
await themes(async (theme) => {
  const s = await E(`(() => { const s = getComputedStyle(document.getElementById('frame-a')); return { bg: s.backgroundColor, border: s.borderTopColor, base: __h.resolve('--ins-skel-base', 'backgroundColor') }; })()`);
  ok(`${theme}: a loaded frame is on the skeleton base colour, its border visible`, s.bg === s.base && s.border !== 'rgba(0, 0, 0, 0)', JSON.stringify(s));
});

// ------------------------------------------------------------------ the document viewer
const v = await E(`(() => { const R = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }; const pane = document.getElementById('pane-b'), ps = getComputedStyle(pane), body = document.getElementById('viewer-body'), bs = getComputedStyle(body), ifr = document.getElementById('doc'), is = getComputedStyle(ifr);
  const bar = document.querySelector('#viewer .ins-viewer-bar'), title = document.getElementById('viewer-title'), ts = getComputedStyle(title);
  return { pane: R('pane-b'), viewer: R('viewer'), bar: (() => { const r = bar.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; })(), body: R('viewer-body'), ifr: R('doc'), btn: R('viewer-btn'), overflow: ps.overflowY, bodyOverflow: bs.overflowY, overscroll: bs.overscrollBehaviorY, border: is.borderTopWidth, display: is.display,
    ellipsis: ts.textOverflow === 'ellipsis' && ts.whiteSpace === 'nowrap' && title.scrollWidth > title.clientWidth, titleWidth: R('viewer-title').width, pos: bs.position, barDisplay: getComputedStyle(bar).display, handle: !!document.querySelector('#split > .ins-split-handle') }; })()`);
ok('viewer: it fills its pane, and the pane clips it instead of scrolling', v.overflow === 'hidden' && near(v.viewer.h, v.pane.h, 1) && near(v.viewer.w, v.pane.w, 22), JSON.stringify({ pane: v.pane, viewer: v.viewer, o: v.overflow }));
ok('viewer: a bar on top, the body fills what is left and scrolls by itself', v.barDisplay === 'flex' && near(v.bar.t, v.viewer.t) && near(v.body.t, v.bar.b) && near(v.body.b, v.viewer.b, 1.5) && v.bodyOverflow === 'auto' && v.overscroll === 'contain', JSON.stringify(v));
ok('viewer: an iframe in the body fills it, with no border', near(v.ifr.h, v.body.h, 1.5) && near(v.ifr.w, v.body.w, 1.5) && v.border === '0px' && v.display === 'block', JSON.stringify({ ifr: v.ifr, body: v.body }));
ok('viewer: a long title is cut with an ellipsis and its button is still inside the pane', v.ellipsis && v.btn.l >= v.pane.l - 1 && v.btn.r <= v.pane.r + 1, JSON.stringify({ btn: v.btn, pane: v.pane, t: v.titleWidth }));
await E(`document.getElementById('viewer-t-art').innerHTML = Array.from({ length: 60 }, (_, i) => '<p>فقرة رقم ' + (i + 1) + ' من النص الطويل الذي يملأ المستند حتى يحتاج إلى تمرير.</p>').join(''); 0`);
await b.sleep(80);
const tx = await E(`(() => { const R = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { w: r.width, h: r.height }; }; const body = document.getElementById('viewer-t-body'), pane = document.getElementById('pane-t'), art = document.getElementById('viewer-t-art'), s = getComputedStyle(art); const bar = document.querySelector('#viewer-t .ins-viewer-bar');
  return { scrolls: body.scrollHeight > body.clientHeight + 50, paneFits: pane.scrollHeight - pane.clientHeight <= 1, pad: s.padding, barTop: bar.getBoundingClientRect().top, body: R('viewer-t-body') }; })()`);
ok('viewer: a long text in the body scrolls in the body, and the pane does not grow a scrollbar', tx.scrolls && tx.paneFits && tx.pad === '20px 24px', JSON.stringify(tx));
await E(`document.getElementById('viewer-t-body').scrollIntoView({ block: 'center', behavior: 'instant' }); 0`);
await b.sleep(100);
const tx2 = await E(`document.querySelector('#viewer-t .ins-viewer-bar').getBoundingClientRect().top`);
const wheel = await rect('#viewer-t-body');
await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: wheel.l + wheel.w / 2, y: wheel.t + wheel.h / 2, deltaX: 0, deltaY: 400 });
await b.sleep(400);
const after = await E(`(() => { const body = document.getElementById('viewer-t-body'), pane = document.getElementById('pane-t'); return { body: body.scrollTop, pane: pane.scrollTop, barTop: document.querySelector('#viewer-t .ins-viewer-bar').getBoundingClientRect().top, page: window.scrollY }; })()`);
ok('viewer: wheeled over the body, the body moves, the bar and the pane stay put', after.body > 100 && after.pane === 0 && near(after.barTop, tx2, 1), JSON.stringify(after));
const im = await E(`(() => { const body = document.getElementById('viewer-i-body'), img = document.getElementById('viewer-img'), bs = body.getBoundingClientRect(), ir = img.getBoundingClientRect(), s = getComputedStyle(img); return { fits: ir.width <= body.clientWidth + 1, ratio: ir.width / ir.height, centred: Math.abs((ir.left - bs.left) - (bs.right - ir.right)) <= 14, display: s.display, scrolls: body.scrollHeight > body.clientHeight }; })()`);
ok('viewer: an image in the body is held to its width, keeps its ratio and is centred', im.fits && near(im.ratio, 4 / 3, 0.02) && im.display === 'block' && im.scrolls, JSON.stringify(im));

await b.click('#cite');
await b.sleep(700);
const doc = await E(`(() => { const w = document.getElementById('doc').contentWindow; return { hash: w.location.hash, path: w.location.pathname.split('/').pop(), scrolled: w.scrollY > 800, page: location.pathname.split('/').pop() }; })()`);
ok('target: a link whose target is the iframe\'s name opens in the iframe, at the place cited, and the page stays', doc.path === 'surfaces-doc.html' && doc.hash === '#p4' && doc.scrolled && doc.page === 'surfaces-new.html', JSON.stringify(doc));
await b.click('#cite-top');
await b.sleep(600);
ok('target: and the next one goes to its own place', (await E(`document.getElementById('doc').contentWindow.location.hash`)) === '#top' && (await E(`document.getElementById('doc').contentWindow.scrollY`)) < 100);
await themes(async (theme) => {
  const s = await E(`(() => { const bar = getComputedStyle(document.querySelector('#viewer .ins-viewer-bar')), t = getComputedStyle(document.getElementById('viewer-title')); return { bg: bar.backgroundColor, line: bar.borderBottomColor, ratio: __h.ratio(t.color, __h.rgb(__h.eff(document.getElementById('viewer-title')))), weight: t.fontWeight }; })()`);
  ok(`${theme}: the bar is a tinted strip with a rule under it, its title readable and bold`, s.bg !== 'rgba(0, 0, 0, 0)' && s.line !== 'rgba(0, 0, 0, 0)' && s.ratio >= 4.5 && s.weight === '700', JSON.stringify(s));
});
await dirs(async (dir) => {
  const r = await E(`(() => { const t = document.getElementById('viewer-title').getBoundingClientRect(), bt = document.getElementById('viewer-btn').getBoundingClientRect(), bar = document.querySelector('#viewer .ins-viewer-bar').getBoundingClientRect(); return { titleAtStart: ${JSON.stringify(dir)} === 'rtl' ? t.right > bt.right : t.left < bt.left, inside: bt.left >= bar.left - 1 && bt.right <= bar.right + 1 }; })()`);
  ok(`${dir}: the title comes first and the button after it, inside the bar`, r.titleAtStart && r.inside, JSON.stringify(r));
});
await b.size(500, 900);
await b.sleep(300);
const phone = await E(`(() => { const R = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { w: r.width, h: r.height }; }; return { split: R('split'), pane: R('pane-b'), body: R('viewer-body'), ifr: R('doc'), handle: getComputedStyle(document.querySelector('#split > .ins-split-handle')).display, page: document.documentElement.scrollWidth <= window.innerWidth }; })()`);
ok('phone: stacked, with no handle, the document still has room to be read and nothing pushes the page sideways', phone.handle === 'none' && phone.body.h > 100 && phone.ifr.h > 100 && phone.page, JSON.stringify(phone));
await b.size(1280, 900);
await b.sleep(200);

// ------------------------------------------------------------------ a long name in the shell's brand
const nameOf = (id) => E(`(() => { const n = document.getElementById('${id}'), s = getComputedStyle(n), r = n.getBoundingClientRect(); return { h: r.height, w: r.width, fs: s.fontSize, ws: s.whiteSpace, clamp: s.webkitLineClamp, over: s.overflow, cut: n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1, lh: parseFloat(s.lineHeight), balance: s.textWrapStyle }; })()`);
const pl = await nameOf('name-plain'), wr = await nameOf('name-wrap'), wl = await nameOf('name-wrap-long'), ws = await nameOf('name-wrap-short'), we = await nameOf('name-wrap-en');
ok('brand: without the modifier a long name stays on one line, cut with an ellipsis, at 15px', pl.ws === 'nowrap' && pl.fs === '15px' && pl.h <= pl.lh + 1 && pl.cut, JSON.stringify(pl));
ok('brand: with --wrap the name is a step smaller (13px), balanced on two lines, shown whole', wr.fs === '13px' && wr.ws === 'normal' && wr.clamp === '2' && wr.h > wr.lh * 1.8 && wr.h < wr.lh * 2.2 && !wr.cut && wr.balance === 'balance', JSON.stringify(wr));
ok('brand: a name too long even for two lines is cut at two', wl.h < wl.lh * 2.2 && wl.cut && wl.over === 'hidden', JSON.stringify(wl));
ok('brand: a short name stays on one line', ws.h < ws.lh * 1.2 && !ws.cut, JSON.stringify(ws));
ok('brand: an English name on a left-to-right block wraps the same way', we.fs === '13px' && we.h > we.lh * 1.8 && we.h < we.lh * 2.2, JSON.stringify(we));
await dirs(async (dir) => {
  const r = await E(`(() => { const mark = document.querySelector('#brand-wrap .ins-shell-mark').getBoundingClientRect(), n = document.getElementById('name-wrap').getBoundingClientRect(), box = document.getElementById('brand-wrap').getBoundingClientRect(); return { markFirst: ${JSON.stringify(dir)} === 'rtl' ? mark.left > n.left : mark.left < n.left, inside: n.left >= box.left - 1 && n.right <= box.right + 1 }; })()`);
  ok(`${dir}: the mark leads and the wrapped name stays inside its box`, r.markFirst && r.inside, JSON.stringify(r));
});

// ------------------------------------------------------------------ a formula in an Arabic sentence
const mathIs = await E(`(() => { const out = {}; ['m-inline', 'k-span', 'mj'].forEach((id) => { const s = getComputedStyle(document.getElementById(id)); out[id] = s.direction + '/' + s.unicodeBidi; }); return out; })()`);
ok('math: <math>, a KaTeX and a MathJax container are left-to-right isolates', mathIs['m-inline'] === 'ltr/isolate' && mathIs['k-span'] === 'ltr/isolate' && mathIs.mj === 'ltr/isolate', JSON.stringify(mathIs));
const order = await E(`(() => { const L = (id) => document.getElementById(id).getBoundingClientRect().left; const p = document.getElementById('math-p'); const t1 = document.createRange(); t1.selectNodeContents(p.firstChild); const t2 = document.createRange(); t2.selectNodeContents(p.lastChild); const m = document.getElementById('m-inline').getBoundingClientRect(), a = t1.getBoundingClientRect(), c = t2.getBoundingClientRect();
  return { formula: L('mi') < L('mn'), before: a.left >= m.right - 2, after: c.right <= m.left + 2, katex: L('k-a') < L('k-b'), mj: L('mj-a') < L('mj-b'), sameLine: Math.abs(a.top - c.top) < 6 }; })()`);
ok('math: x + 2 reads left to right inside the sentence, the sentence around it right to left', order.formula && order.before && order.after && order.sameLine, JSON.stringify(order));
ok('math: so do the pieces of a KaTeX and a MathJax span', order.katex && order.mj, JSON.stringify(order));
await E(`(() => { const m = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'math'); m.setAttribute('display', 'block'); m.id = 'm-wide'; const row = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mrow');
  for (let i = 1; i <= 90; i++) { const n = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mn'); n.textContent = String(i * 1111); row.appendChild(n); const o = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'mo'); o.textContent = '+'; row.appendChild(o); }
  m.appendChild(row); document.getElementById('math-slot').appendChild(m);
  const kd = document.createElement('div'); kd.className = 'katex-display'; kd.id = 'k-display'; kd.innerHTML = '<span style="display:inline-block;width:2400px;height:1.5rem">wide</span>'; document.getElementById('math-slot').appendChild(kd);
  const mj = document.createElement('mjx-container'); mj.id = 'mj-display'; mj.setAttribute('display', 'true'); mj.style.display = 'block'; mj.innerHTML = '<span style="display:inline-block;width:2400px;height:1.5rem">wide</span>'; document.getElementById('math-slot').appendChild(mj); return 0; })()`);
await b.sleep(150);
const wide = await E(`(() => { const out = {}; ['m-wide', 'k-display', 'mj-display'].forEach((id) => { const e = document.getElementById(id), s = getComputedStyle(e), r = e.getBoundingClientRect(); out[id] = { overflowX: s.overflowX, w: Math.round(r.width), sw: e.scrollWidth, cw: e.clientWidth }; }); out.prose = Math.round(document.getElementById('prose').getBoundingClientRect().width); out.page = document.documentElement.scrollWidth <= window.innerWidth; return out; })()`);
ok('math: a block formula too wide for its line is held to the line and scrolls sideways', wide['m-wide'].overflowX === 'auto' && wide['m-wide'].w <= wide.prose + 1 && wide['m-wide'].sw > wide['m-wide'].cw + 50, JSON.stringify(wide));
ok('math: a KaTeX display and a MathJax display do the same', wide['k-display'].w <= wide.prose + 1 && wide['k-display'].sw > wide['k-display'].cw + 50 && wide['mj-display'].w <= wide.prose + 1 && wide['mj-display'].sw > wide['mj-display'].cw + 50, JSON.stringify(wide));
ok('math: and the page itself does not scroll sideways', wide.page);
await E(`document.getElementById('m-wide').scrollLeft = 0; 0`);
const sc = await E(`(() => { const e = document.getElementById('k-display'); e.scrollLeft = -200; const a = e.scrollLeft; e.scrollLeft = 200; return Math.max(Math.abs(a), Math.abs(e.scrollLeft)); })()`);
ok('math: the sideways scroll really moves', sc > 100, sc);
const starts = await E(`(() => { const out = {}; ['m-wide', 'k-display', 'mj-display'].forEach((id) => { const e = document.getElementById(id); e.scrollLeft = 0; const c = e.getBoundingClientRect(), k = (e.firstElementChild || e).getBoundingClientRect(); out[id] = { dir: getComputedStyle(e).direction, childLeft: Math.round(k.left - c.left) }; }); return out; })()`);
ok('math: a wide display starts at its left end, where a formula begins, not scrolled to its tail', starts['m-wide'].childLeft >= -1 && starts['k-display'].childLeft >= -1 && starts['mj-display'].childLeft >= -1, JSON.stringify(starts));
ok('math: the paragraph after it is an ordinary right-to-left one', (await E(`getComputedStyle(document.getElementById('plain-p')).direction`)) === 'rtl');

// ------------------------------------------------------------------ a blank in running text
const bl = await E(`(() => { const a = document.getElementById('b1'), s = getComputedStyle(a), p = getComputedStyle(document.getElementById('blank-p'));
  return { display: s.display, size: s.fontSize === p.fontSize, family: s.fontFamily === p.fontFamily, align: s.verticalAlign, bw: s.borderBottomWidth, bl: s.borderLeftWidth, radius: s.borderTopLeftRadius, hp: document.getElementById('blank-p').offsetHeight, hr: document.getElementById('blank-ref').offsetHeight, minw: s.minWidth, w: a.getBoundingClientRect().width, bg: s.backgroundColor, margin: s.marginInlineStart }; })()`);
ok('blank: an inline box that takes the text\'s own font, size and baseline', bl.display === 'inline-block' && bl.size && bl.family && bl.align === 'baseline', JSON.stringify(bl));
ok('blank: underlined by a 2px rule, tinted, rounded on top only', bl.bw === '2px' && bl.bl === '0px' && bl.radius === '4px' && bl.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(bl));
ok('blank: it leaves the line height alone (the paragraph is as tall as one with plain text)', near(bl.hp, bl.hr, 1), JSON.stringify(bl));
await b.click('#b1');
const w0 = (await rect('#b1')).w;
await b.type('كلمة طويلة جدا جدا');
const w1 = (await rect('#b1')).w;
ok('blank: with no size it grows with what is typed (field-sizing)', w1 > w0 + 40, `${w0} -> ${w1}`);
ok('blank: and the paragraph is still one line after it', near(await E(`document.getElementById('blank-p').offsetHeight`), bl.hr, 2));
const s0 = (await rect('#b2')).w;
await b.click('#b2');
await b.type('هذا نص أطول بكثير من ست خانات');
ok('blank: with size="6" its width is fixed', near((await rect('#b2')).w, s0, 1), `${s0} -> ${(await rect('#b2')).w}`);
await b.mouseTo(5, 5);
await themes(async (theme) => {
  await b.mouseTo(5, 5);
  const k = await E(`(() => { const g = (id) => { const s = getComputedStyle(document.getElementById(id)); return { rule: s.borderBottomColor, bg: s.backgroundColor, op: s.opacity, cursor: s.cursor }; };
    return { plain: g('b1'), ok: g('b3'), bad: g('b4'), inv: g('b5'), dis: g('b6'), okInk: __h.resolve('--ins-tone-ok'), badInk: __h.resolve('--ins-tone-bad'), brandBg: __h.resolve('--ins-tone-brand-bg', 'backgroundColor'), okBg: __h.resolve('--ins-tone-ok-bg', 'backgroundColor'), badBg: __h.resolve('--ins-tone-bad-bg', 'backgroundColor') }; })()`);
  ok(`${theme}: --ok is green, --bad and aria-invalid are red, each with its tint`, norm(k.ok.rule) === norm(k.okInk) && k.ok.bg === k.okBg && k.bad.rule === k.badInk && k.bad.bg === k.badBg && k.inv.rule === k.badInk && k.inv.bg === k.badBg, JSON.stringify(k));
  ok(`${theme}: a plain one is the brand tint, a disabled one is dimmed and refuses`, k.plain.bg === k.brandBg && k.dis.op === '0.6' && k.dis.cursor === 'not-allowed', JSON.stringify(k));
  await b.click('#b3');
  const foc = await E(`(() => { const s = getComputedStyle(document.getElementById('b3')); return { shadow: s.boxShadow, rule: s.borderBottomColor }; })()`);
  ok(`${theme}: focus gives it a ring`, foc.shadow !== 'none', JSON.stringify(foc));
  await E(`document.activeElement.blur(); 0`);
  await b.mouseTo(5, 5);
  await b.hover('#b4');
  await b.sleep(250);
  const hb = await E(`getComputedStyle(document.getElementById('b4')).borderBottomColor`);
  ok(`${theme}: under the pointer a wrong blank is still red`, hb === k.badInk, hb + ' vs ' + k.badInk);
  await b.hover('#b3');
  await b.sleep(250);
  const ho = await E(`getComputedStyle(document.getElementById('b3')).borderBottomColor`);
  ok(`${theme}: and a right one still green`, ho === k.okInk, ho + ' vs ' + k.okInk);
  await b.mouseTo(5, 5);
});
await E(`document.getElementById('b2').value = ''; 0`);
const en = await E(`(() => { const a = document.getElementById('b7'), s = getComputedStyle(a); return { display: s.display, align: s.verticalAlign, dir: s.direction }; })()`);
ok('blank: in an English sentence it is the same box', en.display === 'inline-block' && en.align === 'baseline', JSON.stringify(en));

// ------------------------------------------------------------------ a gauge
const gg = await E(`(() => { const R = (id) => document.getElementById(id).getBoundingClientRect(); const s = getComputedStyle(document.getElementById('g-brand')); return { w: R('g-brand').width, h: R('g-brand').height, sm: R('g-sm').height, lg: R('g-lg').height, radius: s.borderTopLeftRadius, display: s.display, box: document.getElementById('g-brand').parentNode.getBoundingClientRect().width }; })()`);
ok('gauge: a block as wide as its box, 8px tall, 4px small and 12px large, with round ends', near(gg.w, gg.box, 1) && gg.h === 8 && gg.sm === 4 && gg.lg === 12 && gg.display === 'block' && gg.radius !== '0px', JSON.stringify(gg));
const pixel = async (sel, frac, down = 0.5) => {
  await E(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: 'center', behavior: 'instant' }); 0`);
  await b.sleep(80);
  const r = await rect(sel);
  const at = await E(`({ x: scrollX, y: scrollY, rtl: getComputedStyle(document.querySelector(${JSON.stringify(sel)})).direction === 'rtl' })`);
  const x = at.rtl ? r.r - r.w * frac : r.l + r.w * frac, y = r.t + r.h * down;
  const shot = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.floor(x + at.x) - 1, y: Math.floor(y + at.y) - 1, width: 3, height: 3, scale: 1 } });
  return E(`new Promise((res) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(1, 1, 1, 1).data; res([d[0], d[1], d[2]]); }; im.src = 'data:image/png;base64,' + ${JSON.stringify(shot.result.data)}; })`);
};
const hue = ([r, g, c]) => { const R = r / 255, G = g / 255, B = c / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn; if (!d) return -1; let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };
await themes(async (theme) => {
  await b.mouseTo(5, 5);
  await b.sleep(700);
  const px = { brand: await pixel('#g-brand', 0.3), good: await pixel('#g-good', 0.45), fair: await pixel('#g-fair', 0.25), poor: await pixel('#g-poor', 0.05), lowGood: await pixel('#g-low-good', 0.05), track: await pixel('#g-brand', 0.9) };
  const h = Object.fromEntries(Object.entries(px).map(([k, v]) => [k, Math.round(hue(v))]));
  ok(`${theme}: with no low, high or optimum the bar is the brand's violet`, h.brand >= 250 && h.brand <= 285, JSON.stringify({ px, h }));
  ok(`${theme}: a good value is green, a fair one amber, a poor one red`, h.good >= 110 && h.good <= 160 && h.fair >= 25 && h.fair <= 50 && (h.poor <= 12 || h.poor >= 348), JSON.stringify({ px, h }));
  const edge = { top: await pixel('#g-lg', 0.3, 0.2), bottom: await pixel('#g-lg', 0.3, 0.8) };
  ok(`${theme}: the bar fills the track's full height, its lower edge as coloured as its upper`, [edge.top, edge.bottom].every((v) => { const x = hue(v); return x >= 250 && x <= 285; }), JSON.stringify(edge));
  ok(`${theme}: a low value is good when the best value is low`, h.lowGood >= 110 && h.lowGood <= 160, JSON.stringify({ px, h }));
  ok(`${theme}: past the value the track shows, in neither bar colour`, px.track.join() !== px.brand.join() && Math.abs(px.track[0] - px.track[2]) < 60, JSON.stringify(px.track));
});
ok('gauge: it keeps the native <meter> semantics', await E(`(() => { const m = document.getElementById('g-good'); return m.tagName === 'METER' && m.value === 90 && m.max === 100; })()`));

ok('no console errors, warnings or exceptions', b.logs.length === 0, b.logs.join(' | '));
await b.close();
end();
