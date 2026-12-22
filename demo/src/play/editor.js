SitePlay.define({
  id: 'editor',
  title: 'المحرر',
  owns: 'ins-editor',
  wide: true,
  controls: [
    { key: 'tools', label: 'الأدوات', type: 'seg', value: '', choices: [
      { value: '', label: 'كلها' },
      { value: 'bold italic link', label: 'بعضها', name: 'data-ins-editor="bold italic link"', desc: 'قيمة السمة الأدوات التي تريدها من `h2 h3 bold italic ul ol link`، وبلا قيمة تظهر كلها.' }
    ] },
    { key: 'filled', label: 'فيه نص', type: 'switch', value: true, desc: '' },
    { key: 'disabled', label: 'معطل', type: 'switch', name: 'disabled', kind: 'attr', desc: 'على الـ `<textarea>`: يُقرأ النص ولا يُعدل، وتتعطل الأدوات. ومثله `readonly` دون أن يبهت.' }
  ],
  extra: [
    { group: 'الأساس', first: true, name: 'data-ins-editor', desc: 'على `<textarea>`: يصير محررًا، ويبقى هو حقل النموذج بنص HTML نظيف. وتسميته `<label for>` وتلميحه وكلمة `placeholder` تنتقل إلى المحرر.' },
    { group: 'الأساس', name: 'data-ins-height', desc: 'على الـ `<textarea>`: أقل ارتفاع للكتابة، وإلا فـ 9rem. ويطول المحرر مع النص حتى 60% من الشاشة ثم يتمرر.' },
    { group: 'الأساس', name: 'ins-editor', desc: 'المحرر الذي يبنيه السكربت حول الحقل، فلا تكتبه بنفسك.' }
  ],
  html: function (s) {
    var text = s.filled ? '&lt;h2&gt;ملاحظات الاجتماع&lt;/h2&gt;&lt;p&gt;اتفقنا على &lt;strong&gt;موعد التسليم&lt;/strong&gt;، وبقي:&lt;/p&gt;&lt;ul&gt;&lt;li&gt;مراجعة العقد&lt;/li&gt;&lt;li&gt;إرسال &lt;a href="https://example.com"&gt;الملف&lt;/a&gt;&lt;/li&gt;&lt;/ul&gt;' : '';
    return '<div class="ins-field">\n  <label class="ins-label" for="p-notes">الملاحظات</label>\n' +
      '  <textarea class="ins-textarea" id="p-notes" name="notes" data-ins-editor' + (s.tools ? '="' + s.tools + '"' : '') +
      ' placeholder="اكتب ملاحظاتك"' + (s.disabled ? ' disabled' : '') + '>' + text + '</textarea>\n</div>';
  },
  notes: function () { return ['حدد كلمة واضغط زرًا، أو الصق نصًا من صفحة أخرى، فلا يبقى منه إلا ما في الشريط.']; }
});
