// The screen strings the dashboard is allowed to rewrite. Each entry is the text the app ships with, and it is also
// the length cap: the layout was built for this sentence, so a dashboard value may only ever be shorter than it.
// A key that is not listed here cannot be overridden, which keeps a typo in the dashboard from creating a string
// nobody reads.
export const UI_TEXT = Object.freeze({
  'report-rate-section': 'قيّم أو بلّغ',
  'report-rate-button': 'قيّم رفيق',
  'report-feedback-button': 'ادّينا رأيك',
  'report-report-button': 'بلّغ عن مشكلة',
  'report-kind-label': 'نوع البلاغ',
  'report-details-label': 'تفاصيل البلاغ',
  'report-details-placeholder': 'إيه اللي حصل؟ ماتكتبش بياناتك الشخصية.',
  'report-send-button': 'إرسال',
  'report-sending-button': 'جاري الإرسال…',
  'report-short-alert': 'اكتب كلمتين على الأقل عشان نفهم المشكلة.',
  'report-failed-alert': 'البلاغ ما اتبعتش. اتأكد من النت وجرّب تاني، وكلامك لسه موجود.',
  'report-sent-status': 'وصلنا بلاغك، شكراً ليك.',
  // The guide that opens the first time someone enters a section: its heading, its one-line summary and the short
  // label on the card. Its numbered steps stay in code, because most of them carry a figure, a plan name or a claim.
  'tour-expenses-about': 'سجّل مصروفك في ثواني',
  'tour-expenses-title': 'مصروفاتك',
  'tour-expenses-subtitle': 'سجّل مصروفك في ثواني',
  'tour-cards-about': 'بطاقة جديدة كل يوم، احفظها وابعتها',
  'tour-cards-title': 'بطاقة اليوم',
  'tour-cards-subtitle': 'بطاقة جديدة كل يوم، احفظها وابعتها',
  'tour-products-about': 'ابحث بالاسم أو الباركود',
  'tour-products-title': 'بدّل منتجك',
  'tour-products-subtitle': 'ابحث بالاسم أو الباركود',
  'tour-services-about': 'الأوراق والرسوم وأقرب مكتب',
  'tour-services-title': 'دليل المصالح والأوراق',
  'tour-services-subtitle': 'جهّز ورقك ومشوارك قبل ما تنزل',
  'tour-transit-about': 'مترو، ترددي، وقطارات',
  'tour-transit-title': 'دليل المواصلات والخطوط',
  'tour-family-about': 'تطعيمات، أدوية، ونمو',
  'tour-family-title': 'قسم الأسرة والأطفال',
  'tour-family-subtitle': 'تطعيمات، أدوية أوفلاين، ومتابعة النمو',
  'tour-worship-about': 'مصحف أوفلاين، مواقيت، وأذكار',
  'tour-worship-title': 'العبادات والمصحف أوفلاين',
  'tour-worship-subtitle': 'المصحف، مواقيت الصلاة، المسبحة، والإذاعة',
  'tour-community-about': 'غرف نقاش ونقاط وبادجات',
  'tour-community-title': 'مجتمع رفيق والنقاط',
  'tour-community-subtitle': 'اسأل، ساعد غيرك، واكسب رتب وبادجات',
  'tour-abroad-about': 'عملات ودهب وتأشيرات وسفارات',
  'tour-abroad-title': 'سفر وفلوس',
  'tour-abroad-subtitle': 'العملات أولًا، والتأشيرات والسفارات في تبويبات مستقلة',
  'tour-schools-about': 'بوابات ومواقع',
  'tour-schools-title': 'دليل المدارس والمصروفات',
  'tour-schools-subtitle': 'تصفية حسب المحافظة والمنطقة والنوع',
  'tour-vault-about': 'مستنداتك بقفل',
  'tour-vault-title': 'الخزنة المحلية المشفّرة',
  'tour-bills-about': 'حاسبة شرائح الكهرباء والمياه',
  'tour-bills-title': 'حاسبة الكهرباء والمياه',
  'tour-goals-title': 'الأهداف والالتزامات',
  'tour-goals-subtitle': 'خطط لمشاويرك ومدخراتك بوضوح',
  'tour-emergency-about': 'أرقام ساخنة',
  'tour-emergency-title': 'أرقام الطوارئ السريعة',
  'tour-emergency-subtitle': 'اتصال مباشر بضغطة واحدة',
  // The goals screen. Its milestone cards and its category picker stay in code: the milestones are tied to counts,
  // and the category option text is the value that gets stored with every goal, not just a label.
  'goals-kicker': 'رحلتك خطوة بخطوة',
  'goals-title': 'أهدافك وإنجازاتك',
  'goals-subtitle': 'حوّل اللي في بالك لخطوات صغيرة تقدر تتابعها وتحتفل بإنجازها.',
  'goals-done-label': 'هدف تم إنجازه',
  'goals-progress-label': 'نسبة التقدم',
  'goals-all-done': 'كل أهدافك الحالية خلصت — برافو عليك',
  'goals-add-title': 'ضيف هدف جديد',
  'goals-add-button': 'إضافة الهدف',
  'goals-list-title': 'قائمة أهدافك',
  'goals-filter-all': 'الكل',
  'goals-filter-active': 'لسه',
  'goals-filter-done': 'اتعملت',
  'goals-due-label': 'الموعد المستهدف',
  'goals-mark-undone': 'إلغاء الإنجاز',
  'goals-mark-done': 'تحديد كمنجز',
  'goals-delete': 'حذف الهدف',
  'goals-empty-filter': 'مفيش أهداف في الفلتر ده',
  'goals-empty-none': 'لسه مفيش أهداف',
  'goals-empty-hint': 'ابدأ بهدف صغير، وكل خطوة هتفرق.',
  'goals-achievements': 'إنجازاتك',
  'cards-preview-failed': 'المعاينة ما اتجهّزتش.',
  'cards-preview-generating': 'جاري تجهيز المعاينة',
  'cards-source': 'المصدر',
  'cards-export-failed': 'البطاقة ما اتصدّرتش.',
  'cards-title': 'بطاقة اليوم',
  'cards-subtitle': 'كل يوم بطاقة جديدة: تذكرة أو معلومة أو دعاء تقدر تحفظها كصورة وتبعتها لحد.',
  'cards-today': 'بطاقة النهارده',
  'cards-format-label': 'مقاس الصورة',
  'cards-style-label': 'شكل البطاقة',
  'cards-classic': 'الكلاسيك',
  'cards-share': 'احفظها أو ابعتها كصورة',
  'cards-loading': 'جاري تحميل البطاقات المنشورة…',
  'cards-gone': 'البطاقة دي مش متاحة.',
  'cards-none': 'لسه مفيش بطاقات منشورة.',
  'cards-offline': 'ما قدرناش نحدّث البطاقات. راجع الاتصال.',
  'cards-unavailable': 'البطاقات المنشورة مش متاحة حاليًا.',
  'cards-archive': 'بطاقات الأيام اللي فاتت',
  'places-locate-error': 'مفيش إحداثيات صالحة للمقارنة في الدليل ده. ابحث بالاسم والعنوان.',
  'places-locating': 'بنحدد موقعك...',
  'places-nearest-button': 'أقرب مكتب ليا',
  'places-hide-branches': 'إخفاء باقي الفروع',
  'places-evening-filter': 'فترة مسائية',
  'places-evening-badge': 'مسائي',
  'places-details': 'التفاصيل',
  'places-no-match': 'لا توجد فروع مطابقة للفلتر الحالي.',
  'places-close': 'إغلاق',
  'places-fav-on': '★ محفوظ في المفضلة',
  'places-fav-off': '☆ حفظ في المفضلة',
  'places-route': 'ابدأ المسار',
  'places-search-map': 'ابحث في الخريطة',
  'places-search-name': 'ابحث بالاسم والعنوان',
  'places-website': 'الموقع',
  'offices-load-error': 'القائمة ما اتحمّلتش. جرّب تاني.',
  'offices-loading': 'جاري التحميل…',
  'offices-region-label': 'المنطقة الضريبية',
  'offices-governorate-label': 'المحافظة',
  'offices-all-regions': 'المنطقة',
  'offices-all-governorates': 'المحافظة',
  'offices-search-label': 'ابحث بالاسم أو العنوان',
  'offices-search-placeholder': 'ابحث',
  'offices-no-results': 'مفيش نتائج.',
  'family-home-title': 'بيتك وأسرتك',
  'family-members-label': 'أفراد الأسرة',
  'family-expenses-link': 'مصروفاتك ←',
  'family-card-menu': 'بطاقة متابعة الأدوية',
  'family-include-vaccines': 'تضمين التطعيمات',
  'family-card-busy': 'جاري تجهيز الصورة…',
  'family-card-preview': 'معاينة الصورة',
  'family-save-edit': 'حفظ التعديل',
  'family-save': 'حفظ',
  'family-nickname-placeholder': 'اللقب العائلي (مثال: الطفل الثاني)',
  'family-custom-rel-placeholder': 'اكتب الصفة (مثلاً: جدي، أختي)',
  'family-sections-label': 'أقسام متابعة الأسرة',
  'family-tab-vaccines': 'التطعيمات',
  'family-tab-meds': 'الأدوية والجرعات',
  'family-tab-vitals': 'قراءاتي',
  'family-tab-emergency': 'طوارئ',
  'family-tab-fever': 'سجل الحرارة',
  'family-tab-growth': 'النمو',
  'family-tab-labs': 'التحاليل',
  'family-tab-qa': 'أسئلة تربوية',
  'family-tab-firstaid': 'إسعافات وطوارئ',
  'family-vac-filter-all': 'الكل',
  'family-vac-filter-mandatory': 'تطعيمات الصحة',
  'family-vac-filter-optional': 'التطعيمات الإضافية',
  'family-vac-past-none': 'مفيش جرعات إجبارية محتاجة تعليم.',
  'family-vac-note-placeholder': 'ملاحظة / مكتب الصحة / رقم التشغيلة',
  'family-vac-note-faxera': 'ملاحظة / فرع فاكسيرا',
  'family-vac-optional-badge': 'اختياري'
})
export const uiTextKeys = Object.keys(UI_TEXT)
export const uiTextMax = key => Object.hasOwn(UI_TEXT, key) ? UI_TEXT[key].length : 0

// A lookup built once per render: the published overrides, falling back to the shipped text for any key the
// dashboard did not set, and for any key whose stored value is not a string.
export const uiTextMap = content => {
  const overrides = {}
  for (const item of Array.isArray(content?.items) ? content.items : [])
    if (item?.kind === 'uiText' && typeof item.itemId === 'string' && typeof item.patch?.text === 'string' && item.patch.text) overrides[item.itemId] = item.patch.text
  return key => overrides[key] || UI_TEXT[key] || ''
}
export const uiTextValue = (content, key) => uiTextMap(content)(key)

// One rule, used by the writer and the reader: a value must exist, must not be longer than the text it replaces, and
// must not carry a placeholder. Sentences with a figure inside them are templates, not strings, and stay in code.
export function uiTextIssue(key, text) {
  const shipped = UI_TEXT[key]
  if (!shipped) return 'unknown-key'
  const value = typeof text === 'string' ? text.trim() : ''
  if (!value) return 'empty'
  if (value.length > shipped.length) return 'too-long'
  if (/[{}]/.test(value)) return 'placeholder'
  return ''
}
