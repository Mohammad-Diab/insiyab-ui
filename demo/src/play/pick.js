SitePlay.define({
  id: 'pick',
  title: 'الاختيار من قائمة طويلة',
  owns: 'ins-pick',
  wide: true,
  controls: [
    { key: 'mode', label: 'تفتح في', type: 'seg', value: '', choices: [
      { value: '', label: 'قائمة منبثقة' },
      { value: 'dialog', label: 'نافذة حوار', name: 'data-ins-pick="dialog"', desc: 'تفتح القائمة في نافذة حوار في كل شاشة، لا في الهاتف وحده.' }
    ] },
    { key: 'chosen', label: 'فيه اختيار', type: 'switch', name: 'selected', desc: 'على `<option>`: الخيار المختار، يظهر على الزر وعليه علامة في القائمة.' },
    { key: 'groups', label: 'مجموعات', type: 'switch', value: true, name: 'optgroup', kind: 'element', desc: 'كل `<optgroup>` مجموعة تحت عنوانها، ولا تظهر العناوين إلا إن كانت المجموعات أكثر من واحدة.' },
    { key: 'size', label: 'المقاس', type: 'seg', value: '', choices: [
      { value: 'sm', label: 'صغير', name: 'ins-select--sm', desc: 'زر أصغر، كما في القائمة العادية.' },
      { value: '', label: 'عادي' },
      { value: 'lg', label: 'كبير', name: 'ins-select--lg', desc: 'زر أكبر.' }
    ] }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'data-ins-pick', desc: 'على `<select>`: يصير زرًا تفتح منه قائمة فيها حقل بحث. والخيار الأول بقيمة فارغة نص الزر قبل الاختيار، ولا يظهر في القائمة.' },
    { group: 'الأساس', name: 'data-ins-keywords', desc: 'على `<option>`: كلمات أخرى يوجد بها الخيار، كاسمه بلغة ثانية.' },
    { group: 'الأساس', name: 'data-ins-pick-search', desc: 'النص الباهت في حقل البحث، وإلا فـ«ابحث».' },
    { group: 'الأساس', name: 'data-ins-pick-empty', desc: 'ما يظهر حين لا يطابق البحث شيئًا، وإلا فـ«لا نتائج».' },
    { group: 'الأساس', name: 'ins-pick', desc: 'الزر الذي يبنيه السكربت بعد الـ `<select>`، فلا تكتبه بنفسك.' },
    { group: 'الأحداث', name: 'ins:pick', kind: 'event', desc: 'عند الاختيار، من الـ `<select>`، وفي `detail` قيمته `value` والخيار `option`.' }
  ],
  events: ['ins:pick'],
  html: function (s) {
    var data = [
      ['فواكه', [['apple', 'تفاح', 'apple'], ['orange', 'برتقال', 'orange'], ['pomegranate', 'رُمّان', 'pomegranate'], ['grape', 'عنب', 'grape'], ['apricot', 'مشمش', 'apricot']]],
      ['خضار', [['tomato', 'بندورة', 'طماطم tomato'], ['carrot', 'جزر', 'carrot'], ['cucumber', 'خيار', 'cucumber'], ['eggplant', 'باذنجان', 'eggplant'], ['potato', 'بطاطا', 'potato']]],
      ['حبوب', [['wheat', 'قمح', 'wheat'], ['rice', 'أرز بسمتي', 'basmati rice'], ['lentil', 'عدس', 'lentils'], ['chickpea', 'حمص', 'chickpeas']]]
    ];
    var opt = function (o, pad) {
      return pad + '<option value="' + o[0] + '" data-ins-keywords="' + o[2] + '"' + (s.chosen && o[0] === 'tomato' ? ' selected' : '') + '>' + o[1] + '</option>';
    };
    var rows = data.map(function (g) {
      if (!s.groups) return g[1].map(function (o) { return opt(o, '    '); }).join('\n');
      return '    <optgroup label="' + g[0] + '">\n' + g[1].map(function (o) { return opt(o, '      '); }).join('\n') + '\n    </optgroup>';
    }).join('\n');
    return '<div class="ins-field">\n  <label class="ins-label" for="p-pick">الصنف</label>\n' +
      '  <select class="ins-select' + (s.size ? ' ins-select--' + s.size : '') + '" id="p-pick" name="kind" data-ins-pick' + (s.mode ? '="dialog"' : '') + ' data-ins-pick-search="ابحث عن صنف">\n' +
      '    <option value="">اختر صنفًا</option>\n' + rows + '\n  </select>\n</div>';
  },
  notes: function () { return ['افتح القائمة واكتب «طماطم» أو «رمان» أو «rice»، فتجد الصنف بكلماته وإن اختلف التشكيل.']; }
});
