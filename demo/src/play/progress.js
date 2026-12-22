SitePlay.define({
  id: 'bar',
  title: 'الشريط',
  owns: 'ins-progress',
  wide: true,
  controls: [
    { key: 'tone', label: 'النبرة', type: 'select', value: '', choices: [
      { value: '', label: 'عادي' },
      { value: 'ok', label: 'نجاح', name: 'ins-progress--ok', desc: 'لما اكتمل، أو يسير كما ينبغي.' },
      { value: 'warn', label: 'تحذير', name: 'ins-progress--warn', desc: 'لنسبة تقترب من حدها، كمساحة تكاد تمتلئ.' },
      { value: 'bad', label: 'خطر', name: 'ins-progress--bad', desc: 'لنسبة بلغت حدها أو تجاوزته.' }
    ] },
    { key: 'size', label: 'المقاس', type: 'seg', value: '', choices: [
      { value: 'sm', label: 'صغير', name: 'ins-progress--sm', desc: 'شريط أنحف، لصف في جدول أو بطاقة.' },
      { value: '', label: 'عادي' },
      { value: 'lg', label: 'كبير', name: 'ins-progress--lg', desc: 'شريط أغلظ، إذا كان التقدم محور الشاشة.' }
    ] },
    { key: 'indet', label: 'مدة غير معروفة', type: 'switch' },
    { key: 'value', label: 'القيمة', type: 'text', value: '64' },
    { key: 'live', label: 'تحديث القيمة', type: 'switch', level: 'advanced' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-progress', desc: 'على عنصر `<progress>` الأصلي، فيعلن قارئ الشاشة قيمته من غير ARIA. ويمتلئ من جهة البداية.' },
    { group: 'الأساس', name: 'value', desc: 'القيمة الحالية، من صفر إلى `max`. فإن خلا منها الشريط دل على عمل جارٍ لا تُعرف نسبته. وإن غيّرتها من جافاسكربت انساب الشريط إلى قيمته الجديدة.' },
    { group: 'الأساس', name: 'max', desc: 'القيمة عند الامتلاء، وهي `1` إن لم تذكرها.' },
    { group: 'الأساس', name: 'aria-label', desc: 'اسم الشريط، يقرؤه قارئ الشاشة مع قيمته.' }
  ],
  disable: function (s) { return s.indet ? ['value', 'live'] : []; },
  html: function (s) {
    var cls = 'ins-progress' + (s.tone ? ' ins-progress--' + s.tone : '') + (s.size ? ' ins-progress--' + s.size : '');
    if (s.indet) return '<progress class="' + cls + '" aria-label="جارٍ التحميل"></progress>';
    var id = s.live ? ' id="up-bar"' : '';
    var bar = '<progress class="' + cls + '"' + id + ' aria-label="التقدم" value="' + s.value + '" max="100">' + s.value + '%</progress>';
    if (!s.live) return bar;
    return '<div class="ins-flex ins-items-center ins-gap-3">\n  ' + bar +
      '\n  <button class="ins-btn ins-btn--secondary ins-btn--sm" onclick="document.getElementById(\'up-bar\').value += 10">تقدم</button>\n</div>';
  },
  notes: function (s) {
    var out = [];
    if (s.indet) out.push('لا قيمة للشريط، فهو يدل على عمل جارٍ لا تُعرف نسبته.');
    if (s.live && !s.indet) out.push('اضغط الزر، فتزيد القيمة وينساب الشريط إليها.');
    return out;
  }
});

SitePlay.define({
  id: 'ring',
  title: 'الحلقة',
  owns: 'ins-ring',
  controls: [
    { key: 'size', label: 'المقاس', type: 'seg', value: '', choices: [
      { value: '', label: 'عادي' },
      { value: 'lg', label: 'كبير', name: 'ins-ring--lg', desc: 'حلقة أكبر، في بطاقة إحصائية أو بجوار عنوان.' }
    ] },
    { key: 'value', label: 'النسبة', type: 'text', value: '72' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-ring', desc: 'تعرض النسبة حين تضيق المساحة، وتدور مع عقارب الساعة في الاتجاهين كما يدور القرص.' },
    { group: 'الأساس', name: 'role="progressbar"', desc: 'فالحلقة ليست عنصرًا أصليًا، ولا يفهمها قارئ الشاشة من غيرها.' },
    { group: 'الأساس', name: 'aria-valuenow="72"', desc: 'القيمة، ومنها تمتلئ الحلقة بنسبتها بين `aria-valuemin` و`aria-valuemax`، فلا تكتب القيمة مرتين.' },
    { group: 'الأساس', name: 'data-ins-size="4rem"', desc: 'قطر الحلقة إن أردت غير المقاسين.' }
  ],
  html: function (s) {
    return '<div class="ins-ring' + (s.size ? ' ins-ring--lg' : '') + '" role="progressbar" aria-label="التقدم" aria-valuenow="' + s.value +
      '" aria-valuemin="0" aria-valuemax="100">' + s.value + '%</div>';
  }
});

SitePlay.define({
  id: 'icon',
  title: 'أيقونة التقدم',
  owns: 'ins-progress-icon',
  controls: [
    { key: 'state', label: 'الحالة', type: 'seg', value: 'value', choices: [
      { value: 'idle', label: 'لا عمل' },
      { value: 'wait', label: 'نسبة غير معروفة' },
      { value: 'value', label: 'بنسبة' }
    ] },
    { key: 'value', label: 'النسبة', type: 'text', value: '40' },
    { key: 'button', label: 'داخل زر', type: 'switch' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-progress-icon', desc: 'يحيط بأيقونة، فتصغر داخل حلقة رفيعة حين يجري لها عمل. والحلقة خارج الأيقونة بأربعة بكسل ولا تأخذ مكانًا، فلا يتغير مقاس ما يحملها.' },
    { group: 'الأساس', name: 'aria-busy="true"', desc: 'العمل جارٍ، فتظهر الحلقة. أزلها حين ينتهي، فتعود الأيقونة إلى حجمها.' },
    { group: 'الأساس', name: 'role="progressbar"', desc: 'ضعها ما دام العمل جاريًا، ليقرأ قارئ الشاشة النسبة.' },
    { group: 'الأساس', name: 'aria-valuenow="40"', desc: 'النسبة من 0 إلى 100، ومنها تمتلئ الحلقة وتنساب إلى كل قيمة جديدة. أغفلها لعمل لم تُعرف نسبته، فيدور قوس قصير.' },
    { group: 'الأساس', name: 'data-ins-size="32"', desc: 'مقاس الأيقونة إن أردت غير 24 بكسل.' }
  ],
  disable: function (s) { return s.state !== 'value' ? ['value'] : []; },
  html: function (s) {
    var busy = s.state !== 'idle', alone = !s.button;
    var attrs = busy ? (alone ? ' role="progressbar" aria-label="تنزيل الملف"' : '') + ' aria-busy="true"' : '';
    if (s.state === 'value') attrs += ' aria-valuenow="' + s.value + '"' + (alone ? ' aria-valuemin="0" aria-valuemax="100"' : '');
    var icon = '<span class="ins-progress-icon"' + attrs + '><svg class="ico"><use href="#i-download"/></svg></span>';
    if (alone) return icon;
    return '<button class="ins-btn ins-btn--ghost ins-btn--icon" aria-label="' + (busy ? 'تنزيل الملف، جارٍ' : 'تنزيل الملف') + '">\n  ' + icon + '\n</button>';
  },
  notes: function (s) {
    var out = [];
    if (s.state === 'value') out.push('في صفحتك تنساب الحلقة إلى النسبة الجديدة وهي تدور، وهنا تظهر فورًا لتقارن.');
    if (s.state === 'wait') out.push('لا نسبة بعد، فيدور قوس قصير مكان الحلقة.');
    if (s.button) out.push('داخل الزر لا يُقرأ الشريط، فاذكر الحالة في اسم الزر. ولا يتغير مقاس الزر حين تظهر الحلقة.');
    return out;
  }
});

SitePlay.define({
  id: 'meter',
  title: 'شريط الأجزاء',
  owns: 'ins-meter',
  wide: true,
  controls: [
    { key: 'tone', label: 'لون الجزء الأول', type: 'select', value: 'ok', choices: [
      { value: '', label: 'الافتراضي' },
      { value: 'ok', label: 'نجاح', name: 'ins-meter-part--ok', desc: 'أخضر.' },
      { value: 'brand', label: 'العلامة', name: 'ins-meter-part--brand', desc: 'لون العلامة الأعمق، يبقى متميزًا عن الأخضر والرمادي بجانبه.' },
      { value: 'info', label: 'معلومة', name: 'ins-meter-part--info', desc: 'أزرق.' },
      { value: 'warn', label: 'تحذير', name: 'ins-meter-part--warn', desc: 'كهرماني.' },
      { value: 'bad', label: 'خطر', name: 'ins-meter-part--bad', desc: 'أحمر.' },
      { value: 'mute', label: 'هادئ', name: 'ins-meter-part--mute', desc: 'رمادي، لجزء لا يستحق الانتباه.' }
    ] },
    { key: 'size', label: 'المقاس', type: 'seg', value: '', choices: [
      { value: '', label: 'عادي' },
      { value: 'lg', label: 'كبير', name: 'ins-meter--lg', desc: 'شريط أغلظ: 12 بكسل بدل 8.' }
    ] },
    { key: 'max', label: 'مساحة باقية', type: 'switch', value: true, name: 'data-ins-max', desc: 'على `.ins-meter`: قيمة الكل. فإن زادت على مجموع الأجزاء بقي الفرق فارغًا في آخر الشريط.' },
    { key: 'hide', label: 'إخفاء جزء', type: 'switch', name: 'hidden', desc: 'على جزء: يخرج من الشريط ومن القائمة معًا.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-meter', desc: 'كل مقسم أجزاءً، كمساحة تخزين. يرسم السكربت الشريط من أجزاء القائمة التي فيه ويعيد رسمه كلما تغيرت.' },
    { group: 'الأساس', name: 'ins-meter-legend', desc: 'قائمة `<ul>` بالأجزاء تحت الشريط، يلتف ما لا يتسع منها إلى سطر جديد.' },
    { group: 'الأساس', name: 'ins-meter-part', desc: 'جزء في القائمة: نقطة بلونه، ثم اسمه، ثم رقمه.' },
    { group: 'الأساس', name: 'data-ins-value="40"', desc: 'على الجزء: قيمته، ومنها طوله في الشريط. والجزء الذي قيمته صفر يبقى في القائمة ولا يأخذ من الشريط شيئًا.' },
    { group: 'الأساس', name: 'ins-meter-figure', desc: 'رقم الجزء كما تريد أن يُقرأ، بخط عريض.' }
  ],
  html: function (s) {
    var part = function (cls, value, name, figure, hide) {
      return '    <li class="ins-meter-part' + (cls ? ' ins-meter-part--' + cls : '') + '" data-ins-value="' + value + '"' + (hide ? ' hidden' : '') + '>' + name + ' <span class="ins-meter-figure">' + figure + '</span></li>';
    };
    return '<div class="ins-meter' + (s.size ? ' ins-meter--lg' : '') + '"' + (s.max ? ' data-ins-max="128"' : '') + ' role="group" aria-label="مساحة التخزين">\n' +
      '  <ul class="ins-meter-legend">\n' +
      part(s.tone, 25, 'الصور', '25 GB', false) + '\n' +
      part('brand', 40, 'التطبيقات', '40 GB', s.hide) + '\n' +
      part('mute', 15, 'الملفات', '15 GB', false) + '\n' +
      '  </ul>\n</div>';
  },
  notes: function (s) { return s.max ? ['الكل 128، ومجموع الأجزاء الظاهرة ' + (s.hide ? 40 : 80) + '، فبقي آخر الشريط فارغًا.'] : []; }
});

SitePlay.define({
  id: 'gauge',
  title: 'المقياس',
  owns: 'ins-gauge',
  controls: [
    { key: 'level', label: 'القيمة', type: 'seg', value: 'good', choices: [
      { value: 'good', label: 'جيدة' },
      { value: 'fair', label: 'مقبولة' },
      { value: 'poor', label: 'ضعيفة' }
    ] },
    { key: 'regions', label: 'مناطق الحكم', type: 'switch', value: true, name: 'low', kind: 'attr', desc: 'مع `high` و`optimum` على `<meter>`: حدود القيم المنخفضة والمرتفعة، والقيمة المثلى. فيتلون الشريط بالأخضر إن كانت القيمة في المنطقة الفضلى، وبالكهرماني إن كانت في التي تليها، وبالأحمر إن كانت أبعد. وبلا هذه السمات يأخذ لون العلامة.' },
    { key: 'size', label: 'المقاس', type: 'seg', value: '', choices: [
      { value: 'sm', label: 'رفيع', name: 'ins-gauge--sm', desc: 'شريط من 4 بكسل.' },
      { value: '', label: 'عادي' },
      { value: 'lg', label: 'غليظ', name: 'ins-gauge--lg', desc: 'شريط من 12 بكسل.' }
    ] }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'ins-gauge', desc: 'على عنصر `<meter>` الأصلي: قيمة في مدى معروف، بين `min` و`max`، يعلنها قارئ الشاشة دون ARIA.' }
  ],
  html: function (s) {
    var v = { good: 85, fair: 45, poor: 15 }[s.level];
    return '<meter class="ins-gauge' + (s.size ? ' ins-gauge--' + s.size : '') + '" min="0" max="100" value="' + v + '"' +
      (s.regions ? ' low="20" high="60" optimum="100"' : '') + ' aria-label="شحن البطارية">' + v + '%</meter>';
  },
  notes: function (s) { return s.regions ? ['المنطقة الفضلى فوق 60، وما بين 20 و60 مقبول، وما دون 20 ضعيف.'] : []; }
});
