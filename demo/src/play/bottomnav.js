SitePlay.define({
  id: 'bottomnav',
  title: 'شريط التنقل السفلي',
  owns: 'ins-bottomnav',
  wide: true,
  controls: [
    { key: 'count', label: 'الأقسام', type: 'seg', value: '4', choices: [
      { value: '3', label: 'ثلاثة' },
      { value: '4', label: 'أربعة' },
      { value: '5', label: 'خمسة' }
    ] },
    { key: 'badge', label: 'عدد', type: 'switch', value: true, name: 'ins-bottomnav-badge', desc: 'عدد صغير على أيقونة القسم، بعد اسمه في الشيفرة ليُقرأ بعده.' },
    { key: 'dot', label: 'نقطة الجديد', type: 'switch', name: 'data-ins-dot', desc: 'على القسم: نقطة لجديد بلا عدد. واذكر الجديد في اسمه لقارئ الشاشة.' },
    { key: 'fab', label: 'مع زر عائم', type: 'switch', name: 'ins-btn--fab', desc: 'الزر العائم يرتفع فوق الشريط ما دام ظاهرًا.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-bottomnav', desc: 'على `<nav>` باسم في `aria-label`، آخر الصفحة. يلتصق بأسفل الشاشة ويبتعد عن حافتها السفلية.' },
    { group: 'الأساس', name: 'ins-bottomnav-item', desc: 'القسم: رابط إلى صفحته، أو زر في تطبيق من صفحة واحدة.' },
    { group: 'الأساس', name: 'ins-bottomnav-ico', desc: 'يحيط بأيقونة القسم، وعليه الكبسولة.' },
    { group: 'الأساس', name: 'ins-bottomnav-label', desc: 'اسم القسم، يُقطع بنقاط إن طال.' },
    { group: 'الأساس', name: 'aria-current="page"', desc: 'القسم الحالي. ينقلها السكربت إلى الزر الذي تضغطه، ومعها الكبسولة.' },
    { group: 'الأحداث', name: 'ins:bottomnav', kind: 'event', desc: 'عند كل ضغطة على قسم، وفي `detail` القسم `el` ورتبته `index`، و`again` إن كان هو الحالي.' }
  ],
  events: ['ins:bottomnav'],
  html: function (s) {
    var all = [['home', 'الرئيسية'], ['search', 'البحث'], ['inbox', 'الوارد'], ['user', 'الحساب'], ['cog', 'الإعدادات']];
    var n = +s.count, keep = n === 3 ? [0, 2, 3] : n === 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4];
    var items = keep.map(function (k, i) {
      var name = all[k][1], cur = i === 0, inbox = all[k][0] === 'inbox', user = all[k][0] === 'user';
      return '  <button class="ins-bottomnav-item" type="button"' + (cur ? ' aria-current="page"' : '') + (s.dot && user ? ' data-ins-dot' : '') + '>' +
        '<span class="ins-bottomnav-ico"><svg class="ico"><use href="#i-' + all[k][0] + '"/></svg></span>' +
        '<span class="ins-bottomnav-label">' + name + (s.dot && user ? '<span class="ins-sr-only">، فيه جديد</span>' : '') + '</span>' +
        (s.badge && inbox ? '<span class="ins-bottomnav-badge">3</span>' : '') + '</button>';
    }).join('\n');
    var fab = s.fab ? '\n<button class="ins-btn ins-btn--primary ins-btn--fab" aria-label="إضافة"><svg class="ico"><use href="#i-plus"/></svg></button>' : '';
    return '<nav class="ins-bottomnav" aria-label="الأقسام">\n' + items + '\n</nav>' + fab;
  },
  notes: function () { return ['اضغط قسمًا، فتنتقل إليه الكبسولة ويظهر الحدث هنا، ثم اضغطه مرة أخرى.']; }
});
