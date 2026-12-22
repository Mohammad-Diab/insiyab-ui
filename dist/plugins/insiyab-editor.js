/*! Insiyab UI v0.7.1 · https://mohammad-diab.github.io/insiyab-ui/demo/ · Apache-2.0 (fonts: OFL 1.1, see fonts/LICENSE-*.txt) */
/* Insiyab · Editor plugin: a <textarea data-ins-editor> becomes a small rich-text editor (headings, bold, emphasis, lists, links) and keeps the clean HTML as its value; the markup, keys and words are in the README. */

(function (window, document) {
  'use strict';

  var Insiyab = window.Insiyab;
  if (!Insiyab || !Insiyab.define) {
    if (window.console) window.console.warn('[insiyab-editor] load insiyab.js before this plugin.');
    return;
  }

  var ALL = ['h2', 'h3', 'bold', 'italic', 'ul', 'ol', 'link'];
  var GROUPS = { h2: 0, h3: 0, bold: 1, italic: 1, ul: 2, ol: 2, link: 3 };
  var KEEP = { P: 'p', DIV: 'p', BR: 'br', H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h3', H5: 'h3', H6: 'h3', STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', UL: 'ul', OL: 'ol', LI: 'li', A: 'a' };
  var DROP = { SCRIPT: 1, STYLE: 1, TEMPLATE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, HEAD: 1, META: 1, LINK: 1, TITLE: 1, NOSCRIPT: 1, SVG: 1, MATH: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1, IMG: 1, INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1 };

  var WORDS = {
    ar: {
      toolbar: 'تنسيق النص', h2: 'عنوان', h3: 'عنوان فرعي', bold: 'غامق', italic: 'تمييز',
      ul: 'قائمة نقطية', ol: 'قائمة مرقمة', link: 'رابط', url: 'عنوان الرابط',
      insert: 'إدراج', unlink: 'إزالة الرابط', cancel: 'إلغاء', badUrl: 'اكتب عنوانًا يبدأ بـ https:// أو mailto:'
    },
    en: {
      toolbar: 'Text formatting', h2: 'Heading', h3: 'Subheading', bold: 'Bold', italic: 'Emphasis',
      ul: 'Bulleted list', ol: 'Numbered list', link: 'Link', url: 'Link address',
      insert: 'Insert', unlink: 'Remove link', cancel: 'Cancel', badUrl: 'Enter an address that starts with https:// or mailto:'
    }
  };

  function lang(node) {
    var host = node.closest('[lang]') || document.documentElement;
    return host.getAttribute('lang') || 'en';
  }
  function words(node) { return Insiyab.words ? Insiyab.words(node, WORDS, 'editor') : WORDS[lang(node).slice(0, 2).toLowerCase()] || WORDS.en; }

  var count = 0;
  function uid() { return 'ins-editor-' + (++count); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* -------------------------------------------------------------- cleaning */
  // An address a link may keep: http(s), mailto, tel, or one on the same site.
  function safeUrl(href) {
    var u = String(href || '').replace(/[\s\u0000-\u001f\u007f\u200b-\u200f\u2060\ufeff]/g, '');
    if (!u) return null;
    var scheme = /^([a-z][a-z0-9+.-]*):/i.exec(u);
    if (scheme && !/^(https?|mailto|tel)$/i.test(scheme[1])) return null;
    if (/^[\\/]{2}/.test(u)) return null;
    return String(href).trim();
  }

  function copy(src, dst, doc) {
    for (var c = src.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { dst.appendChild(doc.createTextNode(c.data)); continue; }
      if (c.nodeType !== 1) continue;
      var name = c.tagName.toUpperCase();
      if (DROP[name]) continue;
      var tag = KEEP[name];
      if (tag === 'a' && !safeUrl(c.getAttribute('href'))) tag = null;
      if (!tag) { copy(c, dst, doc); continue; }
      var out = doc.createElement(tag);
      if (tag === 'a') { out.setAttribute('href', safeUrl(c.getAttribute('href'))); out.setAttribute('rel', 'noopener noreferrer'); }
      if (tag !== 'br') copy(c, out, doc);
      if (tag === 'li' && !/^(UL|OL)$/.test(dst.tagName || '')) { var list = doc.createElement('ul'); list.appendChild(out); dst.appendChild(list); continue; }
      dst.appendChild(out);
    }
  }

  // HTML down to the allowed tags, in a document of its own that runs nothing and loads nothing.
  function clean(html) {
    var doc = new window.DOMParser().parseFromString('<!doctype html><body>' + String(html || ''), 'text/html');
    var box = doc.createElement('div');
    copy(doc.body, box, doc);
    var empties = box.querySelectorAll('p, h2, h3, strong, em, a, li');
    for (var i = empties.length - 1; i >= 0; i--) {
      var e = empties[i];
      if (!e.textContent.trim() && !e.querySelector('br') && e.parentNode) e.parentNode.removeChild(e);
    }
    var lists = box.querySelectorAll('ul, ol');
    for (var j = 0; j < lists.length; j++) if (!lists[j].children.length && lists[j].parentNode) lists[j].parentNode.removeChild(lists[j]);
    if (!box.textContent.trim()) return '';
    return box.innerHTML;
  }

  /* --------------------------------------------------------------- editing */
  function inArea(ed, node) { return !!node && ed.area.contains(node.nodeType === 1 ? node : node.parentNode); }

  function rangeIn(ed) {
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    var r = sel.getRangeAt(0);
    return inArea(ed, r.commonAncestorContainer) ? r : null;
  }

  function restore(ed) {
    ed.area.focus();
    if (!ed.saved) return;
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(ed.saved);
  }

  function exec(cmd, value) {
    try { return document.execCommand(cmd, false, value); } catch (e) { return false; }
  }

  function linkAt(ed) {
    var r = rangeIn(ed), n = r && r.startContainer;
    if (n && n.nodeType !== 1) n = n.parentNode;
    var a = n && n.closest ? n.closest('a') : null;
    return a && ed.area.contains(a) ? a : null;
  }

  function blockIs(tag) {
    var v = '';
    try { v = String(document.queryCommandValue('formatBlock') || ''); } catch (e) { v = ''; }
    return v.replace(/[<>]/g, '').toLowerCase() === tag;
  }

  function state(cmd) {
    try { return document.queryCommandState(cmd); } catch (e) { return false; }
  }

  // The browser tells italic by the computed slant, which the editor's own CSS removes; a class gives it back for the length of the call.
  function slanted(ed, fn) {
    ed.area.classList.add('is-slanted');
    try { return fn(); } finally { ed.area.classList.remove('is-slanted'); }
  }

  function run(ed, cmd) {
    if (ed.readOnly) return;
    if (cmd === 'link') { openLink(ed); return; }
    ed.area.focus();
    if (cmd === 'h2' || cmd === 'h3') exec('formatBlock', blockIs(cmd) ? '<p>' : '<' + cmd + '>');
    else if (cmd === 'ul') exec('insertUnorderedList');
    else if (cmd === 'ol') exec('insertOrderedList');
    else if (cmd === 'italic') slanted(ed, function () { exec('italic'); });
    else exec(cmd);
    sync(ed);
    paint(ed);
  }

  // The buttons pressed where the caret is.
  function paint(ed) {
    var on = !!rangeIn(ed);
    ed.buttons.forEach(function (b) {
      var cmd = b.getAttribute('data-ins-cmd'), pressed = false;
      if (on) {
        if (cmd === 'h2' || cmd === 'h3') pressed = blockIs(cmd);
        else if (cmd === 'ul') pressed = state('insertUnorderedList');
        else if (cmd === 'ol') pressed = state('insertOrderedList');
        else if (cmd === 'link') pressed = !!linkAt(ed);
        else if (cmd === 'italic') pressed = slanted(ed, function () { return state('italic'); });
        else pressed = state(cmd);
      }
      b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    });
  }

  function fire(node, type) {
    var event;
    try { event = new Event(type, { bubbles: true }); }
    catch (e) { event = document.createEvent('Event'); event.initEvent(type, true, false); }
    node.dispatchEvent(event);
  }

  // The field keeps the clean HTML; a change is an `input` on it, so whatever listens to the form hears it.
  function sync(ed) {
    var html = clean(ed.area.innerHTML);
    ed.box.classList.toggle('is-empty', !ed.area.textContent.trim() && !ed.area.querySelector('li, h2, h3'));
    if (html === ed.field.value) return;
    ed.field.value = html;
    fire(ed.field, 'input');
  }

  function load(ed) {
    ed.area.innerHTML = clean(ed.field.value);
    ed.box.classList.toggle('is-empty', !ed.area.textContent.trim());
  }

  /* ------------------------------------------------------------------ link */
  function openLink(ed) {
    var r = rangeIn(ed);
    ed.saved = r ? r.cloneRange() : null;
    var a = linkAt(ed);
    ed.linkBar.hidden = false;
    ed.unlink.hidden = !a;
    ed.url.value = a ? a.getAttribute('href') : '';
    ed.url.removeAttribute('aria-invalid');
    ed.url.focus();
    ed.url.select();
  }

  function closeLink(ed, back) {
    ed.linkBar.hidden = true;
    if (back) restore(ed);
  }

  function applyLink(ed) {
    var href = ed.url.value.trim();
    if (!href) { closeLink(ed, true); return; }
    if (!safeUrl(href)) { ed.url.setAttribute('aria-invalid', 'true'); ed.url.setCustomValidity(words(ed.box).badUrl); ed.url.reportValidity(); ed.url.setCustomValidity(''); return; }
    closeLink(ed, true);
    var a = linkAt(ed);
    if (a) a.setAttribute('href', href);
    else if (!ed.saved || ed.saved.collapsed) {
      var t = el('a', '', href);
      t.setAttribute('href', href);
      exec('insertHTML', t.outerHTML);
    } else exec('createLink', href);
    sync(ed);
    paint(ed);
  }

  function removeLink(ed) {
    closeLink(ed, true);
    var a = linkAt(ed);
    if (a) {
      var r = document.createRange();
      r.selectNodeContents(a);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    exec('unlink');
    sync(ed);
    paint(ed);
  }

  /* ----------------------------------------------------------------- build */
  function build(field) {
    if (field.__insEditor) return field.__insEditor;
    var w = words(field), id = field.id || (field.id = uid());
    var want = (field.getAttribute('data-ins-editor') || '').split(/[\s,]+/).filter(function (c) { return ALL.indexOf(c) !== -1; });
    var cmds = want.length ? ALL.filter(function (c) { return want.indexOf(c) !== -1; }) : ALL;

    var box = el('div', 'ins-editor');
    var bar = el('div', 'ins-editor-bar');
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', w.toolbar);
    bar.setAttribute('aria-controls', id + '-area');
    var buttons = [], group = null;
    cmds.forEach(function (cmd) {
      if (group !== null && GROUPS[cmd] !== group) bar.appendChild(el('span', 'ins-editor-sep')).setAttribute('aria-hidden', 'true');
      group = GROUPS[cmd];
      var b = el('button', 'ins-editor-btn');
      b.type = 'button';
      b.setAttribute('data-ins-cmd', cmd);
      b.setAttribute('aria-label', w[cmd]);
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('data-ins-tip', '');
      b.tabIndex = buttons.length ? -1 : 0;
      bar.appendChild(b);
      buttons.push(b);
    });

    var area = el('div', 'ins-editor-area ins-prose');
    area.id = id + '-area';
    area.setAttribute('role', 'textbox');
    area.setAttribute('aria-multiline', 'true');
    var label = field.labels && field.labels[0];
    if (label) { if (!label.id) label.id = id + '-label'; area.setAttribute('aria-labelledby', label.id); }
    else if (field.getAttribute('aria-label')) area.setAttribute('aria-label', field.getAttribute('aria-label'));
    if (field.getAttribute('aria-describedby')) area.setAttribute('aria-describedby', field.getAttribute('aria-describedby'));
    if (field.required) area.setAttribute('aria-required', 'true');
    if (field.placeholder) area.setAttribute('data-placeholder', field.placeholder);
    if (field.hasAttribute('data-ins-height')) box.setAttribute('data-ins-height', field.getAttribute('data-ins-height'));

    var linkBar = el('div', 'ins-editor-link');
    linkBar.hidden = true;
    var url = el('input', 'ins-input ins-input--sm');
    url.type = 'url';
    url.dir = 'ltr';
    url.placeholder = 'https://';
    url.setAttribute('aria-label', w.url);
    var ok = el('button', 'ins-btn ins-btn--primary ins-btn--sm', w.insert);
    ok.type = 'button';
    var unlink = el('button', 'ins-btn ins-btn--ghost-danger ins-btn--sm', w.unlink);
    unlink.type = 'button';
    var cancel = el('button', 'ins-btn ins-btn--bare ins-btn--sm', w.cancel);
    cancel.type = 'button';
    linkBar.appendChild(url);
    linkBar.appendChild(unlink);
    linkBar.appendChild(cancel);
    linkBar.appendChild(ok);

    field.parentNode.insertBefore(box, field);
    box.appendChild(bar);
    box.appendChild(linkBar);
    box.appendChild(area);
    if (box.hasAttribute('data-ins-height')) area.setAttribute('data-ins-height', box.getAttribute('data-ins-height'));
    box.appendChild(field);
    field.classList.add('ins-editor-source');
    field.setAttribute('tabindex', '-1');
    field.setAttribute('aria-hidden', 'true');

    var ed = { field: field, box: box, bar: bar, area: area, buttons: buttons, linkBar: linkBar, url: url, unlink: unlink, saved: null, readOnly: false };
    field.__insEditor = ed;
    area.__insEditor = ed;
    load(ed);
    setReadOnly(ed);

    bar.addEventListener('mousedown', function (e) { if (e.target.closest('.ins-editor-btn')) e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('.ins-editor-btn');
      if (b) run(ed, b.getAttribute('data-ins-cmd'));
    });
    bar.addEventListener('keydown', function (e) { barKey(ed, e); });
    area.addEventListener('input', function () { sync(ed); });
    area.addEventListener('keydown', function (e) { areaKey(ed, e); });
    area.addEventListener('focus', function () { exec('defaultParagraphSeparator', 'p'); exec('styleWithCSS', false); ed.start = field.value; });
    area.addEventListener('blur', function () {
      if (ed.start !== undefined && ed.start !== field.value) fire(field, 'change');
      ed.start = undefined;
    });
    area.addEventListener('paste', function (e) { paste(ed, e); });
    area.addEventListener('drop', function (e) { drop(ed, e); });
    field.addEventListener('focus', function () { area.focus(); });
    field.addEventListener('invalid', function () { area.setAttribute('aria-invalid', 'true'); });
    field.addEventListener('input', function () { if (field.validity && field.validity.valid) area.removeAttribute('aria-invalid'); });
    url.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyLink(ed); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLink(ed, true); }
    });
    ok.addEventListener('click', function () { applyLink(ed); });
    unlink.addEventListener('click', function () { removeLink(ed); });
    cancel.addEventListener('click', function () { closeLink(ed, true); });
    if (field.form) field.form.addEventListener('reset', function () { setTimeout(function () { load(ed); }, 0); });
    return ed;
  }

  function setReadOnly(ed) {
    ed.readOnly = ed.field.disabled || ed.field.readOnly;
    ed.area.setAttribute('contenteditable', ed.readOnly ? 'false' : 'true');
    ed.area.setAttribute('aria-readonly', ed.readOnly ? 'true' : 'false');
    ed.box.classList.toggle('is-disabled', ed.field.disabled);
    ed.buttons.forEach(function (b) { b.disabled = ed.readOnly; });
  }

  /* ------------------------------------------------------------------ keys */
  // One stop in the toolbar: the arrows move along it the way the page reads, Home and End to its ends.
  function barKey(ed, e) {
    var i = ed.buttons.indexOf(document.activeElement);
    if (i === -1) return;
    var rtl = window.getComputedStyle(ed.bar).direction === 'rtl';
    var next = rtl ? 'ArrowLeft' : 'ArrowRight', prev = rtl ? 'ArrowRight' : 'ArrowLeft', to = -1;
    if (e.key === next) to = (i + 1) % ed.buttons.length;
    else if (e.key === prev) to = (i - 1 + ed.buttons.length) % ed.buttons.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = ed.buttons.length - 1;
    else if (e.key === 'Escape') { e.preventDefault(); ed.area.focus(); return; }
    if (to === -1) return;
    e.preventDefault();
    ed.buttons[i].tabIndex = -1;
    ed.buttons[to].tabIndex = 0;
    ed.buttons[to].focus();
  }

  function areaKey(ed, e) {
    var mod = e.ctrlKey || e.metaKey, code = /^Key([A-Z])$/.exec(e.code || ''), k = code ? code[1].toLowerCase() : (e.key || '').toLowerCase();
    if (e.altKey && e.key === 'F10') { e.preventDefault(); var b = ed.buttons.filter(function (x) { return x.tabIndex === 0; })[0] || ed.buttons[0]; if (b) b.focus(); return; }
    if (!mod || e.altKey) return;
    if (k === 'k') { e.preventDefault(); e.stopPropagation(); if (ed.buttons.some(function (x) { return x.getAttribute('data-ins-cmd') === 'link'; })) openLink(ed); }
    else if (k === 'b' || k === 'i') { e.preventDefault(); if (ed.buttons.some(function (x) { return x.getAttribute('data-ins-cmd') === (k === 'b' ? 'bold' : 'italic'); })) run(ed, k === 'b' ? 'bold' : 'italic'); }
    else if (k === 'u') e.preventDefault();
  }

  /* ----------------------------------------------------- paste and drop */
  function escapeText(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function textHtml(text) {
    return String(text).replace(/\r\n?/g, '\n').split(/\n{2,}/).map(function (p) { return '<p>' + escapeText(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  // Whatever is pasted is brought down to the allowed tags first, so the field never holds more than the toolbar can make.
  function paste(ed, e) {
    var data = e.clipboardData;
    if (!data || ed.readOnly) return;
    e.preventDefault();
    var html = data.getData('text/html'), text = data.getData('text/plain');
    var safe = html ? clean(html) : '';
    if (safe) exec('insertHTML', safe);
    else if (text) exec(/\n/.test(text) ? 'insertHTML' : 'insertText', /\n/.test(text) ? textHtml(text) : text);
    sync(ed);
  }

  function drop(ed, e) {
    var data = e.dataTransfer;
    if (!data || ed.readOnly) return;
    e.preventDefault();
    var at = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (!at && document.caretPositionFromPoint) {
      var pos = document.caretPositionFromPoint(e.clientX, e.clientY);
      if (pos) { at = document.createRange(); at.setStart(pos.offsetNode, pos.offset); }
    }
    ed.area.focus();
    if (at && inArea(ed, at.startContainer)) { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(at); }
    var html = data.getData('text/html'), safe = html ? clean(html) : '';
    if (safe) exec('insertHTML', safe);
    else if (data.getData('text/plain')) exec('insertText', data.getData('text/plain'));
    sync(ed);
  }

  document.addEventListener('selectionchange', function () {
    var sel = window.getSelection(), n = sel && sel.anchorNode;
    var area = n && (n.nodeType === 1 ? n : n.parentNode);
    area = area && area.closest ? area.closest('.ins-editor-area') : null;
    if (area && area.__insEditor) paint(area.__insEditor);
  });

  /* ------------------------------------------------------------------ setup */
  function scan(scope) {
    var fields = scope.querySelectorAll ? scope.querySelectorAll('textarea[data-ins-editor]') : [];
    for (var i = 0; i < fields.length; i++) build(fields[i]);
    if (scope.matches && scope.matches('textarea[data-ins-editor]')) build(scope);
  }

  /* -------------------------------------------------------------------- api */
  // The editor's HTML, or set it (cleaned first); `Insiyab.editor.clean(html)` is the cleaning on its own.
  Insiyab.editor = function (target, html) {
    var field = typeof target === 'string' ? document.querySelector(target) : target;
    if (field && field.tagName !== 'TEXTAREA' && field.closest) {
      var box = field.closest('.ins-editor') || (field.querySelector && field.querySelector('.ins-editor'));
      field = box ? box.querySelector('textarea') : null;
    }
    if (!field || field.tagName !== 'TEXTAREA') return null;
    var ed = build(field);
    if (html === undefined) return field.value;
    field.value = clean(html);
    load(ed);
    setReadOnly(ed);
    fire(field, 'input');
    return field.value;
  };
  Insiyab.editor.clean = clean;

  Insiyab.define('editor', scan);
  if (document.readyState !== 'loading') scan(document);
})(window, document);
