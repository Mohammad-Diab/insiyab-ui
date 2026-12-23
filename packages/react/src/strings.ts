/* The words the components say on their own: a close button's name, a pager's «السابق», a confirmation's buttons. Arabic and English, here and nowhere else; `<InsiyabProvider lang strings>` picks the language and replaces any of them, and every one is still a prop on its component. The core's own words (the calendar, the confirmation the core builds, the plugins) are the core's, set through the same provider with `Insiyab.strings()`. */

export interface WrapperStrings {
  close: string;
  loading: string;
  menu: string;
  breadcrumb: string;
  prev: string;
  next: string;
  finish: string;
  showPassword: string;
  decrease: string;
  increase: string;
  confirm: string;
  cancel: string;
  confirmTitle: string;
  /** Under a type-to-confirm field: what to type. */
  typeToConfirm: (word: string) => string;
  /** A confirmation whose action failed with nothing to say. */
  failed: string;
  notifications: string;
  markAllRead: string;
  noNotifications: string;
  /** Before a chip's own text, on its × button. */
  remove: string;
  /** A table with no rows. */
  noData: string;
  /** A row's checkbox, and the header's. */
  selectRow: string;
  selectAll: string;
  /** The bulk bar's count. */
  selectedCount: (n: number) => string;
  /** The bulk bar's button that lets the selection go. */
  clearSelection: string;
  /** A row's open-in-place toggle. */
  showDetails: string;
  /** A sortable list's handle. */
  reorder: string;
  /** Read after a judged tile's title, since its verdict is only a colour and a mark. */
  verdictOk: string;
  verdictBad: string;
  /** The tag on a matrix's suggested choice; the core's word too. */
  suggested: string;
  /** The words of the generated-content mark; the core's word too. */
  generated: string;
  /** A repeatable row's remove button. */
  removeRow: string;
  /** Read out after a row is added or removed. */
  rowAdded: (count: number) => string;
  rowRemoved: (count: number) => string;
}

export const WRAPPER_STRINGS: Record<'ar' | 'en', WrapperStrings> = {
  ar: {
    close: 'إغلاق',
    loading: 'جارٍ التحميل',
    menu: 'القائمة',
    breadcrumb: 'مسار التنقّل',
    prev: 'السابق',
    next: 'التالي',
    finish: 'إنهاء',
    showPassword: 'إظهار كلمة المرور',
    decrease: 'إنقاص',
    increase: 'زيادة',
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    confirmTitle: 'هل أنت متأكد؟',
    typeToConfirm: (word) => `اكتب «${word}» للتأكيد`,
    failed: 'تعذّر إتمام العملية.',
    notifications: 'الإشعارات',
    markAllRead: 'تعليم الكل مقروءًا',
    noNotifications: 'لا إشعارات',
    remove: 'إزالة',
    noData: 'لا توجد بيانات',
    selectRow: 'تحديد الصف',
    selectAll: 'تحديد الكل',
    selectedCount: (n) => {
      const r = n % 100;
      return n === 1 ? 'عنصر واحد محدد' : n === 2 ? 'عنصران محددان' : n + (r >= 3 && r <= 10 ? ' عناصر محددة' : r >= 11 ? ' عنصرًا محددًا' : ' عنصر محدد');
    },
    clearSelection: 'إلغاء التحديد',
    showDetails: 'عرض التفاصيل',
    reorder: 'اسحب لإعادة الترتيب',
    verdictOk: '، صحيح',
    verdictBad: '، خطأ',
    suggested: 'مقترح',
    generated: 'توليد آلي',
    removeRow: 'حذف الصف',
    rowAdded: (n) => `أُضيف صف جديد، وصار عدد الصفوف ${n}.`,
    rowRemoved: (n) => `حُذف الصف، وبقي ${n}.`
  },
  en: {
    close: 'Close',
    loading: 'Loading',
    menu: 'Menu',
    breadcrumb: 'Breadcrumb',
    prev: 'Previous',
    next: 'Next',
    finish: 'Finish',
    showPassword: 'Show password',
    decrease: 'Decrease',
    increase: 'Increase',
    confirm: 'Confirm',
    cancel: 'Cancel',
    confirmTitle: 'Are you sure?',
    typeToConfirm: (word) => `Type “${word}” to confirm`,
    failed: 'Something went wrong.',
    notifications: 'Notifications',
    markAllRead: 'Mark all as read',
    noNotifications: 'No notifications',
    remove: 'Remove',
    noData: 'No data',
    selectRow: 'Select row',
    selectAll: 'Select all',
    selectedCount: (n) => (n === 1 ? '1 selected' : n + ' selected'),
    clearSelection: 'Clear selection',
    showDetails: 'Show details',
    reorder: 'Drag to reorder',
    verdictOk: ', correct',
    verdictBad: ', wrong',
    suggested: 'Suggested',
    generated: 'Generated',
    removeRow: 'Remove row',
    rowAdded: (n) => `Row added, ${n} ${n === 1 ? 'row' : 'rows'}.`,
    rowRemoved: (n) => `Row removed, ${n} left.`
  }
};

/* A language's set: its own, else English, with the page's replacements on top. */
export function wrapperStrings(lang: string, own?: Partial<WrapperStrings>): WrapperStrings {
  const key = lang.slice(0, 2).toLowerCase();
  const base = key === 'ar' || key === 'en' ? WRAPPER_STRINGS[key] : WRAPPER_STRINGS.en;
  return own ? { ...base, ...own } : base;
}
