/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* Insiyab · Sortable plugin: a list put in order by dragging or from the keys; the markup, keys, events and words are in the README. */

(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-sortable] load insiyab.js before this plugin.');
    return;
  }

  var LIST = '[data-ins-sortable]';
  var CONTROL = 'a[href], button, input, select, textarea, label, summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"]';
  var HOLD = 250, SLOP = 6, EDGE = 48, SPEED = 18;

  var WORDS = {
    ar: {
      handle: 'اسحب لإعادة الترتيب',
      help: 'اضغط المسافة لالتقاط العنصر، ثم الأسهم لتحريكه، والمسافة لإفلاته، وEscape للإلغاء.',
      picked: function (name, at, n) { return 'التُقط ' + name + '، الموضع ' + at + ' من ' + n + '.'; },
      moved: function (name, at, n) { return name + ' في الموضع ' + at + ' من ' + n + '.'; },
      dropped: function (name, at, n) { return 'أُفلت ' + name + ' في الموضع ' + at + ' من ' + n + '.'; },
      cancelled: function (name, at, n) { return 'أُلغي، عاد ' + name + ' إلى الموضع ' + at + ' من ' + n + '.'; }
    },
    en: {
      handle: 'Drag to reorder',
      help: 'Press Space to pick the item up, the arrow keys to move it, Space to drop it and Escape to cancel.',
      picked: function (name, at, n) { return 'Picked up ' + name + ', position ' + at + ' of ' + n + '.'; },
      moved: function (name, at, n) { return name + ' is at position ' + at + ' of ' + n + '.'; },
      dropped: function (name, at, n) { return 'Dropped ' + name + ' at position ' + at + ' of ' + n + '.'; },
      cancelled: function (name, at, n) { return 'Cancelled, ' + name + ' is back at position ' + at + ' of ' + n + '.'; }
    }
  };

  function lang(node) {
    var host = node.closest('[lang]') || document.documentElement;
    return host.getAttribute('lang') || 'en';
  }
  function words(node) { return Insiyab.words ? Insiyab.words(node, WORDS, 'sortable') : WORDS[lang(node).slice(0, 2).toLowerCase()] || WORDS.en; }

  function still() {
    return document.documentElement.getAttribute('data-ins-fx') === 'off' ||
      !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function items(list) {
    var out = [];
    for (var c = list.firstElementChild; c; c = c.nextElementSibling) if (c.tagName !== 'TEMPLATE') out.push(c);
    return out;
  }

  function itemOf(list, node) {
    while (node && node.parentNode !== list) node = node.parentNode;
    return node && node.parentNode === list && node.tagName !== 'TEMPLATE' ? node : null;
  }

  function handleOf(item) {
    var h = item.querySelector('.ins-sortable-handle');
    return h && itemOf(item.parentNode, h) === item ? h : null;
  }

  function horizontal(list) { return list.getAttribute('data-ins-sortable') === 'x'; }
  function rtl(list) { return window.getComputedStyle(list).direction === 'rtl'; }
  function off(list) { return list.getAttribute('aria-disabled') === 'true'; }
  function fixed(item) { return item.hasAttribute('data-ins-sortable-fixed'); }

  function nameOf(item) {
    var own = item.getAttribute('data-ins-sortable-label');
    if (own) return own;
    var text = (item.textContent || '').replace(/\s+/g, ' ').trim();
    return text.length > 40 ? text.slice(0, 40) + '…' : text;
  }

  /* --------------------------------------------------------------- speech */
  /* One live region and one set of instructions per language, in <body>, outside any list a framework draws. */
  function live() {
    var box = document.getElementById('ins-sortable-live');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ins-sortable-live';
      box.className = 'ins-sr-only';
      box.setAttribute('aria-live', 'assertive');
      box.setAttribute('aria-atomic', 'true');
      document.body.appendChild(box);
    }
    return box;
  }

  function say(text) {
    var box = live();
    box.textContent = '';
    window.setTimeout(function () { box.textContent = text; }, 30);
  }

  function helpId(list) {
    var key = lang(list).slice(0, 2).toLowerCase(), id = 'ins-sortable-help-' + key;
    if (!document.getElementById(id)) {
      var help = document.createElement('div');
      help.id = id;
      help.className = 'ins-sr-only';
      help.hidden = true;
      help.textContent = words(list).help;
      document.body.appendChild(help);
    }
    return id;
  }

  /* ----------------------------------------------------------------- setup */
  /* What only needs attributes: a focus stop on each item that has no handle, a name on a handle that has none, and the instructions on both. */
  function prepare(list) {
    var w = words(list), help = helpId(list), all = items(list);
    for (var i = 0; i < all.length; i++) {
      var item = all[i], handle = handleOf(item), target = handle || (fixed(item) ? null : item);
      if (!handle && !fixed(item) && !item.hasAttribute('tabindex')) item.setAttribute('tabindex', '0');
      if (handle && !handle.hasAttribute('aria-label') && !handle.textContent.trim()) handle.setAttribute('aria-label', w.handle);
      if (handle && handle.tagName !== 'BUTTON' && !handle.hasAttribute('tabindex')) { handle.setAttribute('tabindex', '0'); handle.setAttribute('role', 'button'); }
      if (target) {
        var by = (target.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
        if (by.indexOf(help) === -1) { by.push(help); target.setAttribute('aria-describedby', by.join(' ')); }
      }
    }
  }

  function setup(list) {
    prepare(list);
    if (list.__insSortable) return;
    list.__insSortable = true;
    if (window.MutationObserver) {
      list.__insSortWatch = new window.MutationObserver(function () { if (list.isConnected) prepare(list); });
      list.__insSortWatch.observe(list, { childList: true });
    }
  }

  function scan(scope) {
    var lists = scope.querySelectorAll ? scope.querySelectorAll(LIST) : [];
    for (var i = 0; i < lists.length; i++) setup(lists[i]);
    if (scope.matches && scope.matches(LIST)) setup(scope);
  }

  /* ------------------------------------------------------------- scrolling */
  function scrollerOf(node) {
    for (var p = node.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      var cs = window.getComputedStyle(p);
      if (/(auto|scroll|overlay)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight || p.scrollWidth > p.clientWidth)) return p;
    }
    return document.scrollingElement || document.documentElement;
  }

  function viewOf(scroller) {
    if (scroller === document.scrollingElement || scroller === document.documentElement) return { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth };
    return scroller.getBoundingClientRect();
  }

  /* ---------------------------------------------------------------- motion */
  function rects(list) {
    var all = items(list), map = [];
    for (var i = 0; i < all.length; i++) map.push({ el: all[i], r: all[i].getBoundingClientRect() });
    return map;
  }

  function clear(el) {
    el.style.transform = '';
    el.style.transition = '';
  }

  /* Every item from where it was drawn (`before`) to where it is now. */
  function glide(before) {
    if (still()) return;
    var moved = [];
    before.forEach(function (b) {
      if (!b.el.isConnected) return;
      var r = b.el.getBoundingClientRect(), dx = b.r.left - r.left, dy = b.r.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      b.el.style.transition = 'none';
      b.el.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
      moved.push(b.el);
    });
    if (!moved.length) return;
    void moved[0].offsetHeight;
    moved.forEach(function (el) {
      el.style.transition = 'transform var(--ins-t-enter) var(--ins-ease)';
      el.style.transform = '';
      var done = function (e) {
        if (e.target !== el) return;
        el.style.transition = '';
        el.removeEventListener('transitionend', done);
      };
      el.addEventListener('transitionend', done);
    });
  }

  function fire(list, item, from, to, keyboard) {
    var ev, detail = { el: list, item: item, from: from, to: to, keyboard: !!keyboard };
    try { ev = new CustomEvent('ins:sortable', { detail: detail, bubbles: true, cancelable: true }); }
    catch (e) { ev = document.createEvent('CustomEvent'); ev.initCustomEvent('ins:sortable', true, true, detail); }
    document.dispatchEvent(ev);
    return !ev.defaultPrevented;
  }

  /* Moves `item` from one place to another: asks first, moves it if nobody said no, and once the list is in its new order (now, or when the page that cancelled redraws it) glides every item from where it was drawn. A page that neither moves nor redraws has its items glide back. `after` runs once it has settled. */
  function commit(list, item, from, to, keyboard, after) {
    var before = rects(list);
    var settled = false;
    list.__insBusy = true;
    /* The drag's transforms stay until the new order is in, so nothing jumps back for a frame while a page that cancelled is still drawing the list. */
    var settle = function () {
      if (settled) return;
      settled = true;
      list.__insBusy = false;
      if (watch) watch.disconnect();
      window.clearTimeout(timer);
      items(list).forEach(clear);
      before.forEach(function (b) { if (!b.el.isConnected) clear(b.el); });
      glide(before);
      if (after) after();
    };
    var watch = null, timer = 0;
    if (from === to) { settle(); return; }
    var go = fire(list, item, from, to, keyboard);
    if (go) {
      var all = items(list);
      all.splice(from, 1);
      list.insertBefore(item, all[to] || null);
      settle();
      return;
    }
    if (window.MutationObserver) {
      watch = new window.MutationObserver(settle);
      watch.observe(list, { childList: true });
    }
    timer = window.setTimeout(settle, 160);
  }

  /* --------------------------------------------------------------- pointer */
  var drag = null;

  function axisOf(list) {
    var h = horizontal(list), back = h && rtl(list);
    return {
      h: h,
      /* Where a rect starts and ends along the list, as numbers that grow from the first item to the last. */
      lo: function (r) { return h ? (back ? -r.right : r.left) : r.top; },
      hi: function (r) { return h ? (back ? -r.left : r.right) : r.bottom; },
      /* A pointer's position along the list, the same way. */
      at: function (e) { return h ? (back ? -e.clientX : e.clientX) : e.clientY; },
      sign: back ? -1 : 1
    };
  }

  function start(list, item, event) {
    var all = items(list), from = all.indexOf(item), ax = axisOf(list);
    var map = all.map(function (el) { return el.getBoundingClientRect(); });
    var scroller = scrollerOf(list);
    drag = {
      list: list, item: item, all: all, from: from, to: from, map: map, ax: ax,
      origin: ax.at(event), point: ax.at(event), x: event.clientX, y: event.clientY,
      scroller: scroller, scroll0: ax.h ? scroller.scrollLeft : scroller.scrollTop,
      size: ax.hi(map[from]) - ax.lo(map[from]),
      gap: all.length > 1 ? Math.max(0, from < all.length - 1 ? ax.lo(map[from + 1]) - ax.hi(map[from]) : ax.lo(map[from]) - ax.hi(map[from - 1])) : 0,
      frame: 0
    };
    item.classList.add('is-dragging');
    list.classList.add('is-sorting');
    all.forEach(function (el) { if (el !== item) el.style.transition = still() ? 'none' : 'transform var(--ins-t-pop) var(--ins-ease)'; });
    loop();
  }

  function scrolled() {
    var s = drag.ax.h ? drag.scroller.scrollLeft : drag.scroller.scrollTop;
    return (s - drag.scroll0) * (drag.ax.h ? drag.ax.sign : 1);
  }

  function place() {
    var d = drag, ax = d.ax, shift = d.point - d.origin + scrolled();
    var r = d.map[d.from], mid = (ax.lo(r) + ax.hi(r)) / 2 + shift, to = d.from;
    for (var i = 0; i < d.all.length; i++) {
      if (i === d.from) continue;
      var m = (ax.lo(d.map[i]) + ax.hi(d.map[i])) / 2;
      if (i < d.from && mid < m) { to = Math.min(to, i); }
      if (i > d.from && mid > m) { to = Math.max(to, i); }
    }
    d.to = to;
    var px = function (v) { return ax.h ? 'translateX(' + (v * ax.sign) + 'px)' : 'translateY(' + v + 'px)'; };
    d.item.style.transform = px(shift);
    var step = d.size + d.gap;
    for (var k = 0; k < d.all.length; k++) {
      if (k === d.from) continue;
      var by = d.from < to && k > d.from && k <= to ? -step : d.from > to && k >= to && k < d.from ? step : 0;
      d.all[k].style.transform = by ? px(by) : '';
    }
  }

  /* Scrolls the box the list is in while the pointer is held near its edge. */
  function loop() {
    if (!drag) return;
    var view = viewOf(drag.scroller), ax = drag.ax;
    var near = ax.h
      ? (drag.x < view.left + EDGE ? -(view.left + EDGE - drag.x) : drag.x > view.right - EDGE ? drag.x - (view.right - EDGE) : 0)
      : (drag.y < view.top + EDGE ? -(view.top + EDGE - drag.y) : drag.y > view.bottom - EDGE ? drag.y - (view.bottom - EDGE) : 0);
    if (near) {
      var by = Math.max(-1, Math.min(1, near / EDGE)) * SPEED;
      if (ax.h) drag.scroller.scrollLeft += by; else drag.scroller.scrollTop += by;
      place();
    }
    drag.frame = window.requestAnimationFrame(loop);
  }

  function finish(cancelled) {
    var d = drag;
    drag = null;
    if (!d) return;
    window.cancelAnimationFrame(d.frame);
    d.item.classList.remove('is-dragging');
    d.list.classList.remove('is-sorting');
    /* The click a drop would otherwise make on the item. */
    var swallow = function (e) { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', swallow, true);
    window.setTimeout(function () { document.removeEventListener('click', swallow, true); }, 0);
    var intact = d.list.isConnected && d.item.parentNode === d.list && items(d.list).length === d.all.length;
    if (!intact) { d.all.forEach(clear); return; }
    var w = words(d.list);
    commit(d.list, d.item, d.from, cancelled ? d.from : d.to, false, function () {
      if (!cancelled && d.to !== d.from) say(w.dropped(nameOf(d.item), d.to + 1, d.all.length));
    });
  }

  document.addEventListener('pointerdown', function (event) {
    if (event.button > 0 || drag) return;
    var t = event.target, list = t.closest ? t.closest(LIST) : null;
    if (!list || off(list) || list.__insKey) return;
    var item = itemOf(list, t);
    if (!item || fixed(item)) return;
    var handle = handleOf(item), onHandle = handle && handle.contains(t);
    if (handle && !onHandle) return;
    if (!handle) {
      var ctl = t.closest(CONTROL);
      if (ctl && item.contains(ctl) && ctl !== item) return;
    }
    setup(list);
    var touch = event.pointerType === 'touch', wait = touch && !onHandle;
    var x0 = event.clientX, y0 = event.clientY, id = event.pointerId, live = false, held = !wait, timer = 0;
    if (onHandle || !touch) event.preventDefault();
    if (onHandle) handle.focus({ preventScroll: true });
    if (wait) timer = window.setTimeout(function () { held = true; }, HOLD);

    var move = function (e) {
      if (e.pointerId !== id) return;
      if (!live) {
        var far = Math.abs(e.clientX - x0) > SLOP || Math.abs(e.clientY - y0) > SLOP;
        if (!far) return;
        if (!held) { stop(); return; }
        live = true;
        try { list.setPointerCapture(id); } catch (err) { /* old engine */ }
        start(list, item, { clientX: x0, clientY: y0 });
      }
      drag.x = e.clientX; drag.y = e.clientY; drag.point = drag.ax.at(e);
      place();
    };
    var up = function (e) {
      if (e.pointerId !== id) return;
      stop();
      if (live) finish(e.type === 'pointercancel');
    };
    var key = function (e) { if (e.key === 'Escape' && live) { e.preventDefault(); stop(); finish(true); } };
    /* A finger held on an item without a handle: once the drag has begun the page must not scroll under it, and only a touchmove can say so. */
    var hold = function (e) { if (live) e.preventDefault(); };
    /* Nor bring up the long-press menu. */
    var menu = function (e) { if (live || (wait && held)) e.preventDefault(); };
    var stop = function () {
      window.clearTimeout(timer);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('touchmove', hold);
      document.removeEventListener('contextmenu', menu);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    document.addEventListener('keydown', key, true);
    document.addEventListener('touchmove', hold, { passive: false });
    document.addEventListener('contextmenu', menu);
  }, false);

  /* -------------------------------------------------------------- keyboard */
  function grabTarget(list, node) {
    var item = itemOf(list, node);
    if (!item || fixed(item)) return null;
    var handle = handleOf(item);
    if (handle ? node !== handle : node !== item) return null;
    return item;
  }

  function refocus(list, item) {
    var target = handleOf(item) || item;
    if (document.activeElement !== target && target.isConnected) target.focus({ preventScroll: true });
    target.scrollIntoView && target.scrollIntoView({ block: 'nearest' });
  }

  function drop(list, how) {
    var k = list.__insKey;
    if (!k) return;
    list.__insKey = null;
    k.item.classList.remove('is-grabbed');
    var w = words(list), n = items(list).length, name = nameOf(k.item);
    if (how === 'cancel') {
      var now = items(list).indexOf(k.item);
      if (now !== k.start && now !== -1) commit(list, k.item, now, k.start, true, function () { refocus(list, k.item); });
      say(w.cancelled(name, k.start + 1, n));
    } else if (how === 'drop') {
      say(w.dropped(name, items(list).indexOf(k.item) + 1, n));
    }
  }

  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    var t = event.target, list = t.closest ? t.closest(LIST) : null;
    if (!list || off(list)) return;
    var item = grabTarget(list, t);
    if (!item) return;
    var k = list.__insKey, w = words(list), key = event.key;
    if (!k) {
      if (key !== ' ' && key !== 'Enter') return;
      event.preventDefault();
      setup(list);
      var at = items(list).indexOf(item);
      list.__insKey = { item: item, start: at };
      item.classList.add('is-grabbed');
      say(w.picked(nameOf(item), at + 1, items(list).length));
      return;
    }
    if (k.item !== item) return;
    if (key === ' ' || key === 'Enter') { event.preventDefault(); drop(list, 'drop'); return; }
    if (key === 'Escape') { event.preventDefault(); drop(list, 'cancel'); return; }
    if (key === 'Tab') { drop(list, 'drop'); return; }
    var h = horizontal(list), back = h && rtl(list);
    var prev = h ? (back ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    var next = h ? (back ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    var all = items(list), from = all.indexOf(item), to = from;
    if (key === prev) to = from - 1;
    else if (key === next) to = from + 1;
    else if (key === 'Home') to = 0;
    else if (key === 'End') to = all.length - 1;
    else return;
    event.preventDefault();
    /* One move at a time: the next waits until the list has its new order. */
    if (list.__insBusy) return;
    to = Math.max(0, Math.min(all.length - 1, to));
    if (to === from) return;
    commit(list, item, from, to, true, function () {
      refocus(list, item);
      say(w.moved(nameOf(item), items(list).indexOf(item) + 1, items(list).length));
    });
  }, false);

  /* Focus leaving a picked-up item puts it down where it is. */
  document.addEventListener('focusout', function (event) {
    var t = event.target, list = t.closest ? t.closest(LIST) : null;
    if (!list || !list.__insKey) return;
    var k = list.__insKey;
    window.setTimeout(function () {
      if (list.__insKey !== k) return;
      var target = handleOf(k.item) || k.item;
      if (document.activeElement === target) return;
      if (!k.item.isConnected) { list.__insKey = null; return; }
      drop(list, 'drop');
    }, 200);
  }, false);

  /* ------------------------------------------------------------------- api */
  /* Prepares a list (one built after the page loaded, say) and gives its items. */
  function api(target) {
    var list = typeof target === 'string' ? document.querySelector(target) : target;
    if (!list) return null;
    setup(list);
    return items(list);
  }
  Insiyab.sortable = api;

  Insiyab.define('sortable', scan);
  if (document.readyState !== 'loading') scan(document);
})(window, document);
