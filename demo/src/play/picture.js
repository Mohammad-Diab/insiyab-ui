SitePlay.define({
  id: 'picture',
  title: 'عارض الصور',
  owns: 'ins-picture',
  controls: [
    { key: 'fill', label: 'ملء النافذة', type: 'switch', name: 'data-ins-picture-fill', desc: 'تملأ الصورة النافذة كلها إلا هامشًا، وتكبرها نقرة حول موضعها وتعيدها نقرة ثانية، وتكبرها بإصبعين، وتحركها إلى كل حافة.' },
    { key: 'title', label: 'بعنوان', type: 'switch', value: true, name: 'data-ins-picture-title', desc: 'عنوان النافذة واسم الصورة لقارئ الشاشة. وإلا فنص `alt` لصورة مصغرة داخل الزر إن وجدت.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'data-ins-picture', desc: 'على زر: رابط الصورة. وعلى رابط تكفي فارغة فيؤخذ `href`. وإن كانت فارغة على زر لم يفعل شيئًا.' },
    { group: 'الأساس', name: 'ins-picture', desc: 'نافذة الحوار التي يبنيها السكربت، فلا تكتبها بنفسك.' },
    { group: 'الأساس', name: 'ins-picture--fill', desc: 'النافذة في ملء الشاشة، يضعها السكربت.' },
    { group: 'الأساس', name: 'ins-picture--touch', desc: 'آخر ما لمس الشاشة إصبع، فلا أزرار تكبير. يضعها السكربت.' }
  ],
  html: function (s) {
    return '<button class="ins-btn ins-btn--secondary" data-ins-picture="assets/picture-sample.svg"' + (s.title ? ' data-ins-picture-title="منظر طبيعي"' : '') + (s.fill ? ' data-ins-picture-fill' : '') + '>عرض الصورة</button>';
  },
  notes: function (s) {
    return [s.fill ? 'اضغط الزر، ثم انقر الصورة فتكبر حول موضع النقر، وانقرها ثانية فتعود.' : 'اضغط الزر، ثم كبّر الصورة بعجلة الفأرة أو بالأزرار تحتها، واسحبها.'];
  }
});
