SitePlay.define({
  id: 'repeat',
  title: 'الصفوف المتكررة',
  owns: 'ins-repeat',
  wide: true,
  controls: [
    { key: 'min', label: 'صف واحد على الأقل', type: 'switch', value: true, name: 'data-ins-repeat-min', desc: 'أقل عدد من الصفوف: يُملأ إليه عند البدء، ويتعطل زر الحذف عنده.' },
    { key: 'max', label: 'أربعة صفوف على الأكثر', type: 'switch', name: 'data-ins-repeat-max', desc: 'أكثر عدد من الصفوف: يتعطل زر الإضافة عنده.' },
    { key: 'num', label: 'رقم الصف', type: 'switch', value: true, name: 'ins-repeat-num', desc: 'يكتب السكربت فيه رقم الصف من الواحد، ويعيد كتابته بعد كل تغيير.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'data-ins-repeat', desc: 'على القائمة، وقيمته اسم الحقول، مثل `items`: كل ابن فيها صف، إلا `<template>` الذي فيها، فهو الصف الجديد.' },
    { group: 'الأساس', name: 'ins-repeat', desc: 'قائمة بلا نقاط، بين صفوفها مسافة.' },
    { group: 'الأساس', name: 'ins-repeat-row', desc: 'الصف: حقوله في سطر واحد يلتف إن ضاق، داخل إطار هادئ.' },
    { group: 'الأساس', name: 'data-ins-repeat-add', desc: 'على زر يضيف صفًا إلى القائمة التي قبله أو بعده، أو إلى التي يسميها: `data-ins-repeat-add="#items"`. وينتقل التركيز إلى أول حقل في الصف الجديد.' },
    { group: 'الأساس', name: 'data-ins-repeat-remove', desc: 'على زر في الصف يحذفه، فينتقل التركيز إلى الصف الذي حل محله. وبلا نص يأخذ اسم «حذف الصف».' },
    { group: 'الأساس', name: 'ins-repeat-remove', desc: 'هيئة زر الحذف: سلة مهملات تحمر تحت المؤشر.' },
    { group: 'الأساس', name: 'data-ins-repeat-template', level: 'advanced', desc: 'على القائمة: قالب الصف في مكان آخر من الصفحة، إن لم يكن فيها.' },
    { group: 'الأحداث', name: 'ins:repeat', kind: 'event', desc: 'من القائمة بعد إضافة صف وقبل حذفه، وفي `detail` القائمة `el` و`action` (`add` أو `remove`) والصف `row` وموضعه `index` والعدد `count`. ويمنع إلغاؤه الحذف.' }
  ],
  events: ['ins:repeat'],
  html: function (s) {
    var row = function (i, value) {
      return '    <li class="ins-repeat-row">\n' + (s.num ? '      <span class="ins-repeat-num">' + (i === '#' ? '' : i + 1) + '</span>\n' : '') +
        '      <input class="ins-input" name="items[' + i + '][name]" aria-label="الصنف"' + (value ? ' value="' + value + '"' : '') + '>\n' +
        '      <input class="ins-input" name="items[' + i + '][qty]" type="number" min="1" value="1" aria-label="الكمية">\n' +
        '      <button class="ins-repeat-remove" type="button" data-ins-repeat-remove></button>\n    </li>\n';
    };
    return '<form>\n  <ol class="ins-repeat" data-ins-repeat="items"' + (s.min ? ' data-ins-repeat-min="1"' : '') + (s.max ? ' data-ins-repeat-max="4"' : '') + ' aria-label="بنود الطلب">\n' +
      row(0, 'قهوة') + '    <template>\n' + row('#', '').replace(/^(?=.)/gm, '  ') + '    </template>\n  </ol>\n' +
      '  <button class="ins-btn ins-btn--ghost ins-mt-3" type="button" data-ins-repeat-add>إضافة بند</button>\n</form>';
  },
  notes: function (s) {
    var out = ['أضف بنودًا واحذفها، ثم انظر في أسماء الحقول: تبقى مرقمة من الصفر بلا فجوات.'];
    if (s.max) out.push('عند البند الرابع يتعطل زر الإضافة.');
    return out;
  }
});
