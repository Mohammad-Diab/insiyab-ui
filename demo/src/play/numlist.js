SitePlay.define({
  id: 'numlist',
  title: 'البنود المرقمة',
  owns: 'ins-numlist',
  wide: function (s) { return s.shape !== 'list'; },
  controls: [
    { key: 'shape', label: 'الشكل', type: 'seg', value: 'list', choices: [
      { value: 'list', label: 'قائمة جانبية' },
      { value: 'strip', label: 'شريط', name: 'ins-numlist--strip', desc: 'أرقام في صف يتمرر عرضًا، بلا رأس ولا ذيل ولا نص.' },
      { value: 'wrap', label: 'شريط يلتف', name: 'ins-numlist--wrap', desc: 'مع `ins-numlist--strip`: تلتف الأرقام على أسطر فتظهر كلها معًا.' }
    ] },
    { key: 'folded', label: 'مطوية', type: 'switch', name: 'is-folded', desc: 'على `.ins-numlist`: تبدأ القائمة الجانبية مطوية إلى زرها. ويبدلها الزر بنقرة.' },
    { key: 'judged', label: 'الحالات', type: 'seg', value: 'done', choices: [
      { value: 'done', label: 'قبل الحكم', name: 'ins-numlist-item--done', desc: 'بند أُنجز، بلون العلامة.' },
      { value: 'judged', label: 'بعد الحكم' }
    ] },
    { key: 'flag', label: 'علامة للرجوع', type: 'switch', value: true, name: 'ins-numlist-item--flag', desc: 'علم صغير على زاوية الرقم لبند يريد صاحبه الرجوع إليه. يظهر على كل لون، ولا يحرك الرقم.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-numlist', desc: 'على `<nav>` باسم في `aria-label`، يحوي قائمة البنود ورأسها وذيلها.' },
    { group: 'الأساس', name: 'ins-numlist-items', desc: 'قائمة `<ol>` بالبنود، كل بند في `<li>`. تتمرر وحدها إذا طالت.' },
    { group: 'الأساس', name: 'ins-numlist-item', desc: 'البند: `<button>`، أو `<a>` إن كانت له صفحته. اكتب حاله في `aria-label`، كـ«البند 3، تم».' },
    { group: 'الأساس', name: 'ins-numlist-num', desc: 'الرقم في مربعه.' },
    { group: 'الأساس', name: 'ins-numlist-text', desc: 'سطر بجانب الرقم في القائمة الجانبية، يُقطع بنقاط إن طال.' },
    { group: 'الأساس', name: 'aria-current="step"', desc: 'البند الحالي. يضعها السكربت على ما تختاره، ويبقيه ظاهرًا ومعه ما بعده.' },
    { group: 'الأساس', name: 'data-ins-height="320"', desc: 'على `.ins-numlist`: أقصى ارتفاع للقائمة الجانبية قبل أن تتمرر، وإلا فـ 24rem.' },
    { group: 'الرأس والذيل', name: 'ins-numlist-head', desc: 'رأس القائمة الجانبية: عنوانها ثم زر الطي.' },
    { group: 'الرأس والذيل', name: 'ins-numlist-title', desc: 'عنوان القائمة.' },
    { group: 'الرأس والذيل', name: 'ins-numlist-fold', desc: 'زر الطي، مع `aria-expanded` و`aria-controls` واسم ثابت في `aria-label`. يطوي القائمة إلى نفسه ويبسطها.' },
    { group: 'الرأس والذيل', name: 'ins-numlist-fold-ico', desc: 'أيقونة زر الطي، فارغة ترسمها المكتبة.' },
    { group: 'الرأس والذيل', name: 'ins-numlist-foot', desc: 'ذيل تحت البنود، لعدد ما أُنجز.' },
    { group: 'الحالات', name: 'ins-numlist-item--right', desc: 'بند حُكم بصوابه، بلون النجاح.' },
    { group: 'الحالات', name: 'ins-numlist-item--wrong', desc: 'بند حُكم بخطئه، بلون الخطر.' },
    { group: 'الأحداث', name: 'ins:numlist', kind: 'event', desc: 'عند اختيار بند، وفي `detail` البند `el` ورتبته `index`.' },
    { group: 'الأحداث', name: 'ins:numlist-fold', kind: 'event', desc: 'عند الطي والبسط، وفي `detail` القائمة `el` وحالها `open`.' }
  ],
  events: ['ins:numlist', 'ins:numlist-fold'],
  disable: function (s) { return s.shape !== 'list' ? ['folded'] : []; },
  html: function (s) {
    var list = s.shape === 'list', n = 12, rows = [];
    var stateOf = function (i) {
      if (i > 5) return '';
      if (s.judged === 'done') return i < 5 ? 'done' : '';
      return i === 2 ? 'wrong' : 'right';
    };
    var words = { done: 'تم', right: 'صحيح', wrong: 'خطأ' };
    for (var i = 1; i <= n; i++) {
      var st = stateOf(i), flag = s.flag && (i === 2 || i === 5 || i === 7), cur = i === 5;
      var cls = 'ins-numlist-item' + (st ? ' ins-numlist-item--' + st : '') + (flag ? ' ins-numlist-item--flag' : '');
      var label = 'البند ' + i + (st ? '، ' + words[st] : '') + (flag ? '، عليه علامة' : '');
      rows.push('    <li><button class="' + cls + '" type="button"' + (cur ? ' aria-current="step"' : '') + ' aria-label="' + label + '"><span class="ins-numlist-num">' + i + '</span>' +
        (list ? '<span class="ins-numlist-text">نص البند ' + i + '</span>' : '') + '</button></li>');
    }
    var shape = s.shape === 'list' ? '' : ' ins-numlist--strip' + (s.shape === 'wrap' ? ' ins-numlist--wrap' : '');
    var head = list ? '  <div class="ins-numlist-head">\n    <span class="ins-numlist-title">البنود</span>\n' +
      '    <button class="ins-btn ins-btn--ghost ins-btn--icon ins-btn--sm ins-numlist-fold" type="button" aria-expanded="' + (s.folded ? 'false' : 'true') + '" aria-controls="p-nl-items" aria-label="قائمة البنود"><span class="ins-numlist-fold-ico"></span></button>\n  </div>\n' : '';
    var foot = list ? '\n  <div class="ins-numlist-foot">أُنجز ' + (s.judged === 'done' ? 4 : 5) + ' من 12</div>' : '';
    return '<nav class="ins-numlist' + shape + (list && s.folded ? ' is-folded' : '') + '" aria-label="البنود"' + (list ? ' data-ins-height="320"' : '') + '>\n' + head +
      '  <ol class="ins-numlist-items" id="p-nl-items">\n' + rows.join('\n') + '\n  </ol>' + foot + '\n</nav>';
  },
  notes: function (s) {
    var out = [];
    if (s.shape === 'strip') out.push('ضيّق النافذة، فيتمرر الشريط عرضًا ويبقى البند الحالي ظاهرًا.');
    if (s.shape === 'list' && s.folded) out.push('اضغط زر الطي، فتنبسط القائمة.');
    out.push('اضغط بندًا، أو تنقل بالأسهم ثم اضغط Enter، فيصير الحالي ويظهر الحدث هنا.');
    return out;
  }
});
