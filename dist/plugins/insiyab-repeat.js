/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* Insiyab · Repeat plugin: a list of field groups that grows from a <template> and shrinks, its field names numbered by place; the markup, keys, events and words are in the README. */

(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-repeat] load insiyab.js before this plugin.');
    return;
  }

  var LIST = '[data-ins-repeat]';
  var FIELD = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"]';
  var OTHER = 'a[href], button:not([disabled]):not(.ins-sortable-handle), [tabindex="0"]';
  var REFS = ['name', 'id', 'for', 'aria-labelledby', 'aria-describedby', 'aria-controls'];

  var WORDS = {
    ar: {
      remove: 'حذف الصف',
      added: function (n) { return 'أُضيف صف جديد، وصار عدد الصفوف ' + n + '.'; },
      removed: function (n) { return 'حُذف الصف، وبقي ' + n + '.'; }
    },
    en: {
      remove: 'Remove row',
      added: function (n) { return 'Row added, ' + n + (n === 1 ? ' row.' : ' rows.'); },
      removed: function (n) { return 'Row removed, ' + n + ' left.'; }
    }
  };

  function lang(node) {
    var host = node.closest('[lang]') || document.documentElement;
    return host.getAttribute('lang') || 'en';
  }
  function words(node) { return Insiyab.words ? Insiyab.words(node, WORDS, 'repeat') : WORDS[lang(node).slice(0, 2).toLowerCase()] || WORDS.en; }

  function resolve(target) {
    if (typeof target !== 'string') return target || null;
    try { return document.querySelector(target); } catch (e) { return null; }
  }

  function rowsOf(list) {
    var out = [];
    for (var c = list.firstElementChild; c; c = c.nextElementSibling) if (c.tagName !== 'TEMPLATE' && !c.classList.contains('is-leaving')) out.push(c);
    return out;
  }

  function templateOf(list) {
    for (var c = list.firstElementChild; c; c = c.nextElementSibling) if (c.tagName === 'TEMPLATE') return c;
    var other = list.getAttribute('data-ins-repeat-template');
    return other ? resolve(other) : null;
  }

  function limit(list, name, fallback) {
    var v = parseInt(list.getAttribute(name), 10);
    return isNaN(v) ? fallback : v;
  }

  // The row a control sits in: its ancestor that is a child of a list.
  function rowOf(node) {
    while (node && node.parentNode) {
      if (node.parentNode.nodeType === 1 && node.parentNode.hasAttribute('data-ins-repeat') && node.tagName !== 'TEMPLATE') return node;
      node = node.parentNode;
    }
    return null;
  }

  // The list an add button feeds: the one it names, else the nearest before it, else after it, at its own level and then further out.
  function listFor(btn) {
    var named = btn.getAttribute('data-ins-repeat-add');
    if (named) return resolve(named);
    for (var node = btn; node && node !== document.body; node = node.parentNode) {
      var sib, hit;
      for (sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
        hit = sib.matches(LIST) ? sib : sib.querySelector(LIST);
        if (hit) return hit;
      }
      for (sib = node.nextElementSibling; sib; sib = sib.nextElementSibling) {
        hit = sib.matches(LIST) ? sib : sib.querySelector(LIST);
        if (hit) return hit;
      }
    }
    return null;
  }

  /* ---------------------------------------------------------------- numbers */
  function escape(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function patterns(list) {
    var key = list.getAttribute('data-ins-repeat');
    if (!key) return null;
    var k = escape(key);
    return {
      name: new RegExp('(^' + k + '\\[|\\[' + k + '\\]\\[)(\\d+|#)(\\])'),
      id: new RegExp('((?:^|[\\s_-])' + k + '-)(\\d+|#)(?=$|[\\s_-])', 'g')
    };
  }

  function each(root, fn) {
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      fn(all[i]);
      if (all[i].tagName === 'TEMPLATE' && all[i].content) each(all[i].content, fn);
    }
  }

  // Every name and id in each row takes the row's place in the list; a number shown in `.ins-repeat-num` its place from one.
  function renumber(list) {
    var re = patterns(list), rows = rowsOf(list);
    rows.forEach(function (row, i) {
      if (re) {
        var fix = function (el) {
          for (var a = 0; a < REFS.length; a++) {
            var v = el.getAttribute && el.getAttribute(REFS[a]);
            if (!v) continue;
            var next = REFS[a] === 'name' ? v.replace(re.name, '$1' + i + '$3') : v.replace(re.id, '$1' + i);
            if (next !== v) el.setAttribute(REFS[a], next);
          }
        };
        fix(row);
        each(row, fix);
      }
      var nums = row.querySelectorAll('.ins-repeat-num');
      for (var n = 0; n < nums.length; n++) if (nums[n].closest(LIST) === list) nums[n].textContent = String(i + 1);
    });
  }

  /* ----------------------------------------------------------------- limits */
  // The add buttons turn off at the most rows, the remove buttons at the fewest.
  function sync(list) {
    var n = rowsOf(list).length, max = limit(list, 'data-ins-repeat-max', Infinity), min = limit(list, 'data-ins-repeat-min', 0), w = words(list);
    var adds = document.querySelectorAll('[data-ins-repeat-add]');
    for (var i = 0; i < adds.length; i++) if (listFor(adds[i]) === list) adds[i].disabled = n >= max;
    var removes = list.querySelectorAll('[data-ins-repeat-remove]');
    for (var j = 0; j < removes.length; j++) {
      var r = rowOf(removes[j]);
      if (!r || r.parentNode !== list || r.classList.contains('is-leaving')) continue;
      removes[j].disabled = n <= min;
      if (!removes[j].hasAttribute('aria-label') && !removes[j].textContent.trim()) removes[j].setAttribute('aria-label', w.remove);
    }
  }

  /* ----------------------------------------------------------------- speech */
  function say(text) {
    var box = document.getElementById('ins-repeat-live');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ins-repeat-live';
      box.className = 'ins-sr-only';
      box.setAttribute('aria-live', 'polite');
      box.setAttribute('aria-atomic', 'true');
      document.body.appendChild(box);
    }
    box.textContent = '';
    window.setTimeout(function () { box.textContent = text; }, 30);
  }

  function fire(list, detail, cancelable) {
    var event;
    try { event = new CustomEvent('ins:repeat', { detail: detail, bubbles: true, cancelable: !!cancelable }); }
    catch (e) { event = document.createEvent('CustomEvent'); event.initCustomEvent('ins:repeat', true, !!cancelable, detail); }
    list.dispatchEvent(event);
    return event;
  }

  function changed(list) {
    var event;
    try { event = new Event('change', { bubbles: true }); }
    catch (e) { event = document.createEvent('Event'); event.initEvent('change', true, false); }
    list.dispatchEvent(event);
  }

  function still() {
    return document.documentElement.getAttribute('data-ins-fx') === 'off' ||
      !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function focusIn(row) {
    var f = row && (row.querySelector(FIELD) || row.querySelector(OTHER));
    if (f) { f.focus(); return true; }
    return false;
  }

  /* ---------------------------------------------------------------- actions */
  function add(list, quiet) {
    var rows = rowsOf(list), tpl = templateOf(list);
    if (!tpl || !tpl.content || rows.length >= limit(list, 'data-ins-repeat-max', Infinity)) return null;
    var row = tpl.content.cloneNode(true).firstElementChild;
    if (!row) return null;
    var last = rows[rows.length - 1];
    list.insertBefore(row, last ? last.nextSibling : list.firstChild);
    renumber(list);
    if (Insiyab.init) Insiyab.init(row);
    sync(list);
    if (quiet) return row;
    if (!still()) {
      row.classList.add('is-added');
      window.setTimeout(function () { row.classList.remove('is-added'); }, 400);
    }
    var n = rowsOf(list).length;
    focusIn(row);
    fire(list, { el: list, action: 'add', row: row, index: n - 1, count: n });
    changed(list);
    say(words(list).added(n));
    return row;
  }

  // A row removed by its button leaves the count at once; on screen it fades and folds shut first, its fields switched off so a form sent meanwhile skips them.
  function leave(list, row, animate) {
    if (!animate || still()) { list.removeChild(row); return; }
    var h = row.offsetHeight;
    var parts = row.querySelectorAll('input, select, textarea, button');
    for (var i = 0; i < parts.length; i++) parts[i].disabled = true;
    row.inert = true;
    row.setAttribute('aria-hidden', 'true');
    row.style.setProperty('--ins-repeat-h', h + 'px');
    row.classList.remove('is-added');
    row.classList.add('is-leaving');
    var done = false;
    var gone = function () { if (done) return; done = true; if (row.parentNode) row.parentNode.removeChild(row); };
    row.addEventListener('animationend', gone);
    window.setTimeout(gone, 400);
  }

  function remove(list, row, animate) {
    var rows = rowsOf(list), at = rows.indexOf(row);
    if (at === -1 || rows.length <= limit(list, 'data-ins-repeat-min', 0)) return false;
    if (fire(list, { el: list, action: 'remove', row: row, index: at, count: rows.length - 1 }, true).defaultPrevented) return false;
    var hadFocus = row.contains(document.activeElement);
    leave(list, row, animate);
    renumber(list);
    sync(list);
    var left = rowsOf(list), next = left[at] || left[at - 1];
    if (hadFocus || !document.activeElement || document.activeElement === document.body) {
      if (!focusIn(next)) {
        var adds = document.querySelectorAll('[data-ins-repeat-add]');
        for (var i = 0; i < adds.length; i++) if (listFor(adds[i]) === list && !adds[i].disabled) { adds[i].focus(); break; }
      }
    }
    changed(list);
    say(words(list).removed(left.length));
    return true;
  }

  /* ------------------------------------------------------------------ setup */
  function setup(list) {
    var min = limit(list, 'data-ins-repeat-min', 0);
    while (rowsOf(list).length < min && add(list, true)) continue;
    renumber(list);
    sync(list);
    if (list.__insRepeat) return;
    list.__insRepeat = true;
    if (window.MutationObserver) {
      new window.MutationObserver(function () { if (list.isConnected) { renumber(list); sync(list); } }).observe(list, { childList: true });
    }
  }

  function scan(scope) {
    var lists = scope.querySelectorAll ? scope.querySelectorAll(LIST) : [];
    for (var i = 0; i < lists.length; i++) setup(lists[i]);
    if (scope.matches && scope.matches(LIST)) setup(scope);
  }

  document.addEventListener('click', function (event) {
    var t = event.target.closest ? event.target.closest('[data-ins-repeat-add], [data-ins-repeat-remove]') : null;
    if (!t || t.disabled || event.defaultPrevented) return;
    if (t.hasAttribute('data-ins-repeat-add')) {
      var list = listFor(t);
      if (list) { event.preventDefault(); add(list); }
      return;
    }
    var row = rowOf(t);
    if (row) { event.preventDefault(); remove(row.parentNode, row, true); }
  }, false);

  /* -------------------------------------------------------------------- api */
  // The rows of a list; 'add' adds one and gives it, 'remove' takes away a row (or the row at an index) and says whether it went.
  Insiyab.repeat = function (target, action, which) {
    var list = resolve(target);
    if (!list) return null;
    setup(list);
    if (action === 'add') return add(list, false);
    if (action === 'remove') {
      var row = typeof which === 'number' ? rowsOf(list)[which] : which;
      return row ? remove(list, row) : false;
    }
    return rowsOf(list);
  };

  Insiyab.define('repeat', scan);
  if (document.readyState !== 'loading') scan(document);
})(window, document);
