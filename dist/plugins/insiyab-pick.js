/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* Insiyab · searchable pick plugin: a native <select data-ins-pick> gains a trigger whose list searches as you type, with group headings, keywords and Arabic folding; in a dialog on a phone. */
(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-pick] load insiyab.js before this plugin.');
    return;
  }

  var WORDS = {
    ar: { search: 'ابحث', empty: 'لا نتائج', close: 'إغلاق', count: function (n) { return n === 0 ? 'لا نتائج' : n === 1 ? 'نتيجة واحدة' : n === 2 ? 'نتيجتان' : n + (n <= 10 ? ' نتائج' : ' نتيجة'); } },
    en: { search: 'Search', empty: 'No results', close: 'Close', count: function (n) { return n === 0 ? 'No results' : n === 1 ? '1 result' : n + ' results'; } }
  };
  var PHONE = '(max-width: 34rem)', PAGE = 8;
  var hasPopover = typeof HTMLElement !== 'undefined' && HTMLElement.prototype.hasOwnProperty('popover');
  var norm = Insiyab.norm;
  var count = 0, open = null, pressed = null, pop = null, dlg = null, body = null;

  function words(el) {
    var host = (el.closest && el.closest('[lang]')) || document.documentElement;
    if (Insiyab.words) return Insiyab.words(el, WORDS, 'pick');
    return WORDS[(host.getAttribute('lang') || 'en').slice(0, 2).toLowerCase()] || WORDS.en;
  }

  function dirOf(el) { return ((el.closest && el.closest('[dir]')) || document.documentElement).getAttribute('dir') || 'ltr'; }

  function labelText(sel) {
    if (sel.labels && sel.labels.length) return sel.labels[0].textContent.trim();
    return sel.getAttribute('aria-label') || '';
  }

  function sync(sel) {
    var btn = sel.__insPick, opt = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
    btn.querySelector('.ins-pick-text').textContent = opt ? opt.textContent : '';
    btn.classList.toggle('is-empty', !opt || opt.value === '');
    btn.disabled = sel.disabled;
    var reported = sel.hasAttribute('data-ins-reported') && !sel.validity.valid;
    btn.classList.toggle('ins-select--bad', reported || sel.classList.contains('ins-select--bad'));
    if (reported || sel.getAttribute('aria-invalid') === 'true') btn.setAttribute('aria-invalid', 'true'); else btn.removeAttribute('aria-invalid');
    var desc = sel.getAttribute('aria-describedby');
    if (desc) btn.setAttribute('aria-describedby', desc); else btn.removeAttribute('aria-describedby');
  }

  function build(sel) {
    if (sel.__insPick) { sync(sel); return; }
    var n = ++count, btn = document.createElement('button'), text = document.createElement('span'), ids = [];
    btn.type = 'button';
    btn.className = 'ins-select ins-pick' + (sel.classList.contains('ins-select--sm') ? ' ins-select--sm' : '') + (sel.classList.contains('ins-select--lg') ? ' ins-select--lg' : '');
    btn.id = 'ins-pick-' + n;
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    text.className = 'ins-pick-text';
    text.id = btn.id + '-text';
    btn.appendChild(text);
    for (var i = 0; sel.labels && i < sel.labels.length; i++) {
      var label = sel.labels[i];
      if (!label.id) label.id = btn.id + '-label-' + i;
      ids.push(label.id);
      label.addEventListener('click', function (e) { e.preventDefault(); if (!btn.disabled) btn.focus(); });
    }
    if (ids.length) btn.setAttribute('aria-labelledby', ids.concat(text.id).join(' '));
    else if (sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label'));
    sel.classList.add('ins-pick-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    sel.parentNode.insertBefore(btn, sel.nextSibling);
    sel.__insPick = btn;
    btn.__insPick = sel;
    sel.addEventListener('change', function () { sync(sel); });
    sel.addEventListener('focus', function () { btn.focus(); });
    if (window.MutationObserver) {
      new MutationObserver(function () {
        sync(sel);
        if (open && open.sel === sel) { fill(); filter(); }
      }).observe(sel, { attributes: true, childList: true, subtree: true, attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby', 'class', 'label', 'data-ins-keywords', 'data-ins-reported'] });
    }
    sync(sel);
  }

  function bodyEl() {
    if (body) return body;
    body = document.createElement('div');
    body.className = 'ins-pick-body';
    body.innerHTML = '<div class="ins-search ins-pick-search"><svg class="ins-search-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input class="ins-input ins-input--sm ins-pick-find" type="text" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="ins-pick-list" autocomplete="off" spellcheck="false"></div>' +
      '<div class="ins-pick-list" id="ins-pick-list" role="listbox"></div><p class="ins-pick-empty" hidden></p><p class="ins-sr-only ins-pick-status" role="status" aria-live="polite"></p>';
    var find = body.querySelector('.ins-pick-find'), list = body.querySelector('.ins-pick-list');
    find.addEventListener('input', function () { filter(); });
    find.addEventListener('keydown', onKey);
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('.ins-pick-opt');
      if (o) choose(o);
    });
    list.addEventListener('pointermove', function (e) {
      var o = e.target.closest && e.target.closest('.ins-pick-opt');
      if (o && !o.classList.contains('is-active') && o.getAttribute('aria-disabled') !== 'true') activate(o, false);
    });
    return body;
  }

  function popLayer() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'ins-pick-pop';
    if (hasPopover) pop.setAttribute('popover', 'manual'); else pop.hidden = true;
    document.body.appendChild(pop);
    return pop;
  }

  function dialogLayer() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'ins-dialog ins-dialog--sm ins-pick-dialog';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-labelledby', 'ins-pick-title');
    dlg.innerHTML = '<div class="ins-dialog-head"><h2 class="ins-dialog-title" id="ins-pick-title"></h2><button class="ins-close" type="button" data-ins-dialog-close></button></div><div class="ins-dialog-body ins-pick-dialog-body"></div>';
    dlg.addEventListener('close', function () {
      if (open && open.dialog) { open.btn.setAttribute('aria-expanded', 'false'); open = null; }
    });
    document.body.appendChild(dlg);
    return dlg;
  }

  // The list from the select: its options, each <optgroup> as a group under its heading; the placeholder is left out.
  function fill() {
    var sel = open.sel, list = bodyEl().querySelector('.ins-pick-list'), n = 0;
    list.textContent = '';
    list.classList.toggle('is-one-group', sel.querySelectorAll('optgroup').length < 2);
    var add = function (host, opt) {
      if (opt === sel.options[0] && opt.value === '') return;
      var o = document.createElement('div');
      o.className = 'ins-pick-opt';
      o.id = 'ins-pick-opt-' + (n++);
      o.setAttribute('role', 'option');
      o.setAttribute('aria-selected', String(opt.selected && opt.value !== ''));
      if (opt.disabled || (opt.parentNode.tagName === 'OPTGROUP' && opt.parentNode.disabled)) o.setAttribute('aria-disabled', 'true');
      o.textContent = opt.textContent;
      o.setAttribute('data-find', norm(opt.textContent + ' ' + (opt.getAttribute('data-ins-keywords') || '')));
      o.__insOpt = opt;
      host.appendChild(o);
    };
    for (var c = sel.firstElementChild; c; c = c.nextElementSibling) {
      if (c.tagName === 'OPTION') add(list, c);
      else if (c.tagName === 'OPTGROUP') {
        var g = document.createElement('div'), h = document.createElement('div');
        g.className = 'ins-pick-group';
        g.setAttribute('role', 'group');
        h.className = 'ins-pop-label';
        h.id = 'ins-pick-head-' + (n++);
        h.textContent = c.label;
        g.setAttribute('aria-labelledby', h.id);
        g.appendChild(h);
        for (var k = c.firstElementChild; k; k = k.nextElementSibling) if (k.tagName === 'OPTION') add(g, k);
        list.appendChild(g);
      }
    }
  }

  function options(visible) {
    var all = bodyEl().querySelectorAll('.ins-pick-opt'), out = [];
    for (var i = 0; i < all.length; i++) {
      if (visible && (all[i].hidden || all[i].getAttribute('aria-disabled') === 'true')) continue;
      out.push(all[i]);
    }
    return out;
  }

  function activate(o, scroll) {
    var find = bodyEl().querySelector('.ins-pick-find'), prev = bodyEl().querySelector('.ins-pick-opt.is-active');
    if (prev) prev.classList.remove('is-active');
    if (!o) { find.removeAttribute('aria-activedescendant'); return; }
    o.classList.add('is-active');
    find.setAttribute('aria-activedescendant', o.id);
    if (scroll && o.scrollIntoView) o.scrollIntoView({ block: 'nearest' });
  }

  // Every typed word anywhere in the option's text or keywords, Arabic folded; with nothing typed the chosen one is highlighted.
  function filter() {
    var b = bodyEl(), q = norm(b.querySelector('.ins-pick-find').value), terms = q ? q.split(/\s+/) : [];
    var all = options(false), first = null, any = false, hits = 0;
    for (var i = 0; i < all.length; i++) {
      var f = all[i].getAttribute('data-find'), hit = true;
      for (var j = 0; j < terms.length && hit; j++) hit = f.indexOf(terms[j]) !== -1;
      all[i].hidden = !hit;
      if (hit) { any = true; hits++; if (!first && all[i].getAttribute('aria-disabled') !== 'true') first = all[i]; }
    }
    var groups = b.querySelectorAll('.ins-pick-group');
    for (var g = 0; g < groups.length; g++) groups[g].hidden = !groups[g].querySelector('.ins-pick-opt:not([hidden])');
    b.querySelector('.ins-pick-empty').hidden = any;
    b.querySelector('.ins-pick-status').textContent = terms.length && open ? words(open.sel).count(hits) : '';
    var chosen = b.querySelector('.ins-pick-opt[aria-selected="true"]:not([hidden])');
    activate(terms.length ? first : (chosen || first), true);
  }

  function openPick(sel, seed) {
    if (open) closePick(false);
    var btn = sel.__insPick, t = words(sel), b = bodyEl(), find = b.querySelector('.ins-pick-find');
    var asDialog = sel.getAttribute('data-ins-pick') === 'dialog' || !!(window.matchMedia && window.matchMedia(PHONE).matches);
    open = { sel: sel, btn: btn, dialog: asDialog };
    find.placeholder = sel.getAttribute('data-ins-pick-search') || t.search;
    find.setAttribute('aria-label', find.placeholder);
    b.querySelector('.ins-pick-list').setAttribute('aria-label', labelText(sel));
    b.querySelector('.ins-pick-empty').textContent = sel.getAttribute('data-ins-pick-empty') || t.empty;
    find.value = seed || '';
    fill();
    btn.setAttribute('aria-expanded', 'true');
    if (asDialog) {
      var d = dialogLayer();
      d.dir = dirOf(sel);
      d.querySelector('.ins-dialog-title').textContent = labelText(sel);
      d.querySelector('.ins-close').setAttribute('aria-label', t.close);
      d.querySelector('.ins-pick-dialog-body').appendChild(b);
      Insiyab.dialog(d, 'open', btn);
    } else {
      var p = popLayer();
      p.dir = dirOf(sel);
      p.appendChild(b);
      p.style.inlineSize = Math.max(220, btn.offsetWidth) + 'px';
      Insiyab._layer.open(p, { trigger: btn, anchor: btn, align: 'start', move: true, toggle: 'class', close: function (why) { closePick(why === 'escape'); } });
    }
    find.focus();
    filter();
  }

  function closePick(refocus) {
    if (!open) return;
    var o = open;
    open = null;
    o.btn.setAttribute('aria-expanded', 'false');
    if (o.dialog) { if (dlg && dlg.open) Insiyab.dialog(dlg, 'close'); return; }
    Insiyab._layer.shut(pop);
    if (refocus) o.btn.focus();
  }

  function choose(o) {
    if (!o || !open || o.getAttribute('aria-disabled') === 'true') return;
    var sel = open.sel, opt = o.__insOpt, changed = !opt.selected;
    opt.selected = true;
    closePick(true);
    sync(sel);
    if (!changed) return;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    sel.dispatchEvent(new CustomEvent('ins:pick', { bubbles: true, detail: { el: sel, value: sel.value, option: opt } }));
  }

  function onKey(e) {
    var opts = options(true), at = opts.indexOf(bodyEl().querySelector('.ins-pick-opt.is-active'));
    var k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'PageDown' || k === 'PageUp') {
      e.preventDefault();
      if (!opts.length) return;
      var step = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : k === 'PageDown' ? PAGE : -PAGE;
      activate(opts[Math.max(0, Math.min(opts.length - 1, (at === -1 ? (step > 0 ? -1 : opts.length) : at) + step))], true);
    } else if (k === 'Enter') {
      e.preventDefault();
      if (at !== -1) choose(opts[at]);
    } else if (k === 'Escape' && open && !open.dialog) {
      e.preventDefault();
      e.stopPropagation();
      closePick(true);
    } else if (k === 'Tab' && open && !open.dialog) {
      closePick(false);
    }
  }

  function scan(scope) {
    var nodes = [].slice.call(scope.querySelectorAll ? scope.querySelectorAll('select[data-ins-pick]') : []);
    if (scope !== document && scope.matches && scope.matches('select[data-ins-pick]')) nodes.push(scope);
    for (var i = 0; i < nodes.length; i++) build(nodes[i]);
  }

  document.addEventListener('pointerdown', function (e) { pressed = e.target.closest ? e.target.closest('.ins-pick') : null; }, true);
  // A real press of the trigger, or a key on it (a click with no detail), opens it; a second one closes it.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.ins-pick');
    if (!btn || !btn.__insPick) return;
    var real = pressed === btn || e.detail === 0;
    pressed = null;
    if (!real || btn.disabled) return;
    if (open && open.btn === btn) closePick(false); else openPick(btn.__insPick, '');
  }, false);
  // Arrows open the closed list; a letter opens it and starts the search with that letter.
  document.addEventListener('keydown', function (e) {
    var btn = e.target.closest && e.target.closest('.ins-pick');
    if (!btn || !btn.__insPick || btn.disabled || (open && open.btn === btn)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openPick(btn.__insPick, ''); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openPick(btn.__insPick, e.key); }
  }, false);
  document.addEventListener('focusout', function (e) {
    var to = e.relatedTarget;
    if (open && !open.dialog && pop && pop.contains(e.target) && to && !pop.contains(to) && !open.btn.contains(to)) closePick(false);
  }, false);
  document.addEventListener('reset', function (e) {
    var form = e.target;
    setTimeout(function () {
      var sels = form.querySelectorAll ? form.querySelectorAll('select[data-ins-pick]') : [];
      for (var i = 0; i < sels.length; i++) if (sels[i].__insPick) sync(sels[i]);
    });
  }, false);

  // Insiyab.pick(select) opens its list.
  Insiyab.pick = function (target) {
    var sel = typeof target === 'string' ? document.querySelector(target) : target;
    if (sel && sel.__insPick && !sel.disabled) openPick(sel, '');
    return sel || null;
  };

  Insiyab.define('pick', scan);
  if (document.readyState !== 'loading') scan(document);
}(window, document));
