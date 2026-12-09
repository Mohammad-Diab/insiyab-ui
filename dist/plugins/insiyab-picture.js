/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* Insiyab · picture viewer plugin: a picture in its own dialog, zoomed by the wheel, a pinch, a tap or the keys, and moved by a drag. Load it after insiyab.js with its stylesheet; Insiyab.viewPicture(src, { title, fill }) or data-ins-picture on a button or link. */
(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-picture] load insiyab.js before this plugin.');
    return;
  }

  var WORDS = {
    ar: { close: 'إغلاق', zin: 'تكبير', zout: 'تصغير', fit: 'ملاءمة الإطار', own: 'الحجم الأصلي', zoom: 'التكبير', picture: 'الصورة', fail: 'تعذر فتح الصورة.' },
    en: { close: 'Close', zin: 'Zoom in', zout: 'Zoom out', fit: 'Fit', own: 'Actual size', zoom: 'Zoom', picture: 'Picture', fail: 'The picture could not be opened.' }
  };
  var STEP = 1.25, ARROW = 48, FIT_MOST = 4, TAP_ZOOM = 2.5, WIDE = 600, SLOP = 4;
  var ICON = {
    zin: 'M5 12h14M12 5v14',
    zout: 'M5 12h14',
    fit: 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'
  };
  var lastPointer = 'mouse', count = 0;

  document.addEventListener('pointerdown', function (e) { lastPointer = e.pointerType || 'mouse'; }, true);

  function words(from) {
    var host = (from && from.closest && from.closest('[lang]')) || document.documentElement;
    var lang = (host.getAttribute('lang') || 'en').slice(0, 2).toLowerCase();
    if (Insiyab.words) return Insiyab.words(from, WORDS, 'picture');
    return WORDS[lang] || WORDS.en;
  }

  function svg(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }

  function button(cls, label, inner) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ins-btn ins-btn--ghost ins-btn--icon ins-btn--sm ' + cls;
    b.setAttribute('aria-label', label);
    b.innerHTML = inner;
    return b;
  }

  // The picture inside the stage: centred while smaller, kept over the stage's edges while larger.
  function clamp(s) {
    var w = s.natW * s.z, h = s.natH * s.z;
    s.x = w <= s.W ? (s.W - w) / 2 : Math.min(0, Math.max(s.W - w, s.x));
    s.y = h <= s.H ? (s.H - h) / 2 : Math.min(0, Math.max(s.H - h, s.y));
  }

  function paint(s, glide) {
    if (!s.natW) return;
    clamp(s);
    s.img.classList.toggle('is-gliding', !!glide);
    s.img.style.transform = 'translate(' + s.x + 'px, ' + s.y + 'px) scale(' + s.z + ')';
    var fitted = Math.abs(s.z - s.fit) < 1e-3;
    s.pct.textContent = Math.round(s.z * 100) + '%';
    s.toggle.innerHTML = fitted ? '<span aria-hidden="true">1:1</span>' : svg(ICON.fit);
    s.toggle.setAttribute('aria-label', fitted ? s.t.own : s.t.fit);
    s.zin.disabled = s.z >= s.max - 1e-3;
    s.zout.disabled = fitted;
    s.stage.classList.toggle('is-larger', s.natW * s.z > s.W + .5 || s.natH * s.z > s.H + .5);
  }

  function fitOf(s) {
    var f = Math.min(s.W / s.natW, s.H / s.natH);
    return s.fill ? Math.min(f, FIT_MOST) : Math.min(f, 1);
  }

  // Zooms keeping the picture's point under (px, py) of the stage where it is; the stage's centre when none is given.
  function zoomTo(s, z, px, py, glide) {
    if (!s.natW) return;
    z = Math.max(s.fit, Math.min(s.max, z));
    if (px == null) { px = s.W / 2; py = s.H / 2; }
    var ix = (px - s.x) / s.z, iy = (py - s.y) / s.z;
    s.z = z;
    s.x = px - ix * z;
    s.y = py - iy * z;
    paint(s, glide);
  }

  function measure(s) {
    s.W = s.stage.clientWidth;
    s.H = s.stage.clientHeight;
    if (!s.natW || !s.W || !s.H) return;
    var wasFit = !s.z || Math.abs(s.z - s.fit) < 1e-3;
    s.fit = fitOf(s);
    s.max = Math.max(4, s.fit * 4);
    s.z = wasFit ? s.fit : Math.max(s.fit, Math.min(s.max, s.z));
    paint(s, false);
  }

  function point(s, e) {
    var r = s.stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function wire(s) {
    var stage = s.stage;
    stage.addEventListener('wheel', function (e) {
      if (!e.deltaY || !s.natW) return;
      e.preventDefault();
      var p = point(s, e), f = e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : (e.deltaY < 0 ? STEP : 1 / STEP);
      zoomTo(s, s.z * f, p.x, p.y, false);
    }, { passive: false });

    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !s.natW) return;
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      s.pts[e.pointerId] = point(s, e);
      var ids = Object.keys(s.pts);
      if (ids.length === 2) {
        var a = s.pts[ids[0]], b = s.pts[ids[1]], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        s.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: s.z, ix: (mid.x - s.x) / s.z, iy: (mid.y - s.y) / s.z };
        s.press = null;
      } else if (ids.length === 1) {
        s.press = { x: s.pts[ids[0]].x, y: s.pts[ids[0]].y, ox: s.x, oy: s.y, moved: false };
      }
    });

    stage.addEventListener('pointermove', function (e) {
      if (!s.pts[e.pointerId]) return;
      s.pts[e.pointerId] = point(s, e);
      var ids = Object.keys(s.pts);
      if (s.pinch && ids.length >= 2) {
        var a = s.pts[ids[0]], b = s.pts[ids[1]], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        var z = Math.max(s.fit, Math.min(s.max, s.pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / s.pinch.d));
        s.z = z;
        s.x = mid.x - s.pinch.ix * z;
        s.y = mid.y - s.pinch.iy * z;
        paint(s, false);
        return;
      }
      if (!s.press) return;
      var p = s.pts[e.pointerId], dx = p.x - s.press.x, dy = p.y - s.press.y;
      if (!s.press.moved && Math.hypot(dx, dy) > SLOP) s.press.moved = true;
      if (s.press.moved && s.stage.classList.contains('is-larger')) {
        s.x = s.press.ox + dx;
        s.y = s.press.oy + dy;
        paint(s, false);
      }
    });

    var up = function (e) {
      if (!s.pts[e.pointerId]) return;
      var at = s.pts[e.pointerId];
      delete s.pts[e.pointerId];
      var left = Object.keys(s.pts);
      if (s.pinch) {
        if (left.length < 2) s.pinch = null;
        if (left.length === 1) s.press = { x: s.pts[left[0]].x, y: s.pts[left[0]].y, ox: s.x, oy: s.y, moved: true };
        return;
      }
      var press = s.press;
      s.press = null;
      if (!press || press.moved || e.type === 'pointercancel' || !s.fill) return;
      if (Math.abs(s.z - s.fit) < 1e-3) zoomTo(s, Math.max(s.fit * TAP_ZOOM, 1), at.x, at.y, true);
      else zoomTo(s, s.fit, null, null, true);
    };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);

    stage.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || !s.natW) return;
      var k = e.key;
      if (k === '+' || k === '=') zoomTo(s, s.z * STEP, null, null, true);
      else if (k === '-' || k === '_') zoomTo(s, s.z / STEP, null, null, true);
      else if (k === '0') zoomTo(s, s.fit, null, null, true);
      else if (k === '1') zoomTo(s, 1, null, null, true);
      else if (k === 'ArrowLeft') { s.x -= ARROW; paint(s, true); }
      else if (k === 'ArrowRight') { s.x += ARROW; paint(s, true); }
      else if (k === 'ArrowUp') { s.y -= ARROW; paint(s, true); }
      else if (k === 'ArrowDown') { s.y += ARROW; paint(s, true); }
      else return;
      e.preventDefault();
    });

    s.zin.addEventListener('click', function () { zoomTo(s, s.z * STEP, null, null, true); });
    s.zout.addEventListener('click', function () { zoomTo(s, s.z / STEP, null, null, true); });
    s.toggle.addEventListener('click', function () {
      zoomTo(s, Math.abs(s.z - s.fit) < 1e-3 ? 1 : s.fit, null, null, true);
    });
  }

  function viewPicture(src, o) {
    o = o || {};
    var from = o.from || document.activeElement, t = words(from);
    var fill = !!o.fill || window.innerWidth < WIDE, id = 'ins-picture-' + (++count);
    var d = document.createElement('dialog');
    d.className = 'ins-dialog ins-picture' + (fill ? ' ins-picture--fill' : '') + (lastPointer === 'touch' ? ' ins-picture--touch' : '');
    d.setAttribute('closedby', 'any');
    d.innerHTML = '<div class="ins-dialog-head"><h2 class="ins-dialog-title"></h2><button class="ins-close" type="button" data-ins-dialog-close></button></div>' +
      '<div class="ins-picture-stage" tabindex="0" role="group"><span class="ins-spinner ins-picture-wait" aria-hidden="true"></span><img class="ins-picture-img" alt="" draggable="false"></div>' +
      '<div class="ins-picture-zoom" role="group"><output class="ins-picture-pct">100%</output></div>';
    var head = d.querySelector('.ins-dialog-title'), stage = d.querySelector('.ins-picture-stage'), img = d.querySelector('.ins-picture-img');
    var bar = d.querySelector('.ins-picture-zoom'), pct = bar.querySelector('.ins-picture-pct');
    head.id = id;
    head.textContent = o.title || '';
    if (o.title) d.setAttribute('aria-labelledby', id); else d.setAttribute('aria-label', t.picture);
    d.querySelector('.ins-close').setAttribute('aria-label', t.close);
    stage.setAttribute('aria-label', o.title || t.picture);
    img.alt = o.title || '';
    bar.setAttribute('aria-label', t.zoom);
    var s = { d: d, t: t, stage: stage, img: img, pct: pct, fill: fill, pts: {}, press: null, pinch: null, natW: 0, natH: 0, z: 0, fit: 1, max: 4, x: 0, y: 0, W: 0, H: 0 };
    s.zout = button('ins-picture-out', t.zout, svg(ICON.zout));
    s.zin = button('ins-picture-in', t.zin, svg(ICON.zin));
    s.toggle = button('ins-picture-toggle', t.own, '<span aria-hidden="true">1:1</span>');
    bar.insertBefore(s.zout, pct);
    bar.appendChild(s.zin);
    bar.appendChild(s.toggle);
    if (!fill) {
      stage.style.inlineSize = Math.min(Math.max(Math.round(window.innerWidth * .5), 414), window.innerWidth - 34) + 'px';
      stage.style.blockSize = Math.round(window.innerHeight * .5) + 'px';
    }
    wire(s);
    var ro = window.ResizeObserver ? new ResizeObserver(function () { measure(s); }) : null;
    img.addEventListener('load', function () {
      s.natW = img.naturalWidth || 1;
      s.natH = img.naturalHeight || 1;
      img.style.width = s.natW + 'px';
      img.style.height = s.natH + 'px';
      d.classList.add('is-ready');
      measure(s);
    });
    img.addEventListener('error', function () {
      stage.textContent = t.fail;
      stage.classList.add('is-failed');
    });
    document.body.appendChild(d);
    Insiyab.dialog(d, 'open', from);
    stage.focus();
    if (ro) ro.observe(stage);
    img.src = src;
    return new Promise(function (resolve) {
      d.addEventListener('close', function () {
        if (ro) ro.disconnect();
        setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 400);
        resolve();
      }, { once: true });
    });
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-ins-picture]') : null;
    if (!trigger) return;
    var src = trigger.getAttribute('data-ins-picture') || (trigger.tagName === 'A' ? trigger.getAttribute('href') : '');
    if (!src) return;
    e.preventDefault();
    var thumb = trigger.querySelector('img');
    viewPicture(src, { title: trigger.getAttribute('data-ins-picture-title') || (thumb && thumb.alt) || '', fill: trigger.hasAttribute('data-ins-picture-fill'), from: trigger });
  }, false);

  Insiyab.viewPicture = viewPicture;
}(window, document));
