// Product-specific Egyptian regulatory evidence. Not a national optional schedule,
// a clinic availability feed, or authority to change a child's saved records.
const eda = (title, path) => ({title, url:`https://www.edaegypt.gov.eg/media/${path}`})
export const VACCINE_EVIDENCE = {
  rotavirus: {
    title:'فيروس الروتا', status:'product-dependent',
    summary:'عدد الجرعات مش واحد لكل المنتجات: تقرير هيئة الدواء لروتاريكس يذكر جرعتين بفاصل 4 أسابيع على الأقل. تقرير روتاتك يذكر 3 جرعات، وبداية من 6 إلى 12 أسبوعًا. ما ينفعش نفترض إن بندين في التطبيق يكملوا أي منتج.',
    limit:'مواعيد البدء والانتهاء لازم تتراجع مع الطبيب حسب اسم المنتج والسجل. عمر الشهرين والأربعة هنا مش جدول موحّد معتمد.',
    sources:[eda('هيئة الدواء: Rotarix','0xrlhubd/par-rotarix_.pdf'),eda('هيئة الدواء: RotaTeq','lpdlc1oy/par_rotateq-5-2026.pdf')]
  },
  pneumococcal:{
    title:'المكورات الرئوية', status:'schedule-unresolved',
    summary:'تقرير هيئة الدواء لمنتج Prevenar 13 يذكر استخدامه للأطفال من 6 أسابيع. ده لا يثبت جدول الجرعات الموجود هنا عند شهرين و4 و6 و12 شهرًا لكل منتج أو طفل.',
    limit:'عدد الجرعات والفواصل والمنشطة لسه محتاجين جدول مصري واضح للمنتج المستخدم وتقييم سجل الطفل. ما تفسّرش حجم الجرعة المكتوب في التقرير على إنه عدد جرعات الكورس.',
    sources:[eda('هيئة الدواء: Prevenar 13','z3bjmgxa/par-prevenar.pdf')]
  },
  influenza:{
    title:'الإنفلونزا الموسمية', status:'product-age-supported',
    summary:'تقرير هيئة الدواء لمنتج Influvac يذكر استخدامه من عمر 6 شهور. المعلومة تخص المنتج ده، ومش تأكيد لتوفره أو لتركيبة الموسم الحالي.',
    limit:'عدد الجرعات والمنتج المناسب بيتحددوا حسب السن والتطعيمات السابقة وتعليمات الموسم. التطبيق مش بيحسبهم تلقائيًا.',
    sources:[eda('هيئة الدواء: Influvac','wrkj1zbw/influvac.pdf')]
  },
  meningococcal:{
    title:'الحمى الشوكية المقترن الرباعي', status:'age-conflict',
    summary:'تنبيه مهم: تقرير هيئة الدواء المتاح لمنتج Nimenrix يذكر استخدامه من عمر 12 شهرًا، مش 9 شهور. ما تعمّمش سن 9 شهور على أي لقاح رباعي.',
    limit:'وجود السجل هنا تحت 9 شهور للترتيب القديم فقط، مش توصية. تأكد من الاسم التجاري والنشرة الحالية والسن مع الطبيب قبل التطعيم.',
    sources:[eda('هيئة الدواء: Nimenrix','zj1ixkis/par-nimenrix.pdf')]
  },
  varicella:{
    title:'الجديري المائي', status:'schedule-unresolved',
    summary:'تقريرا هيئة الدواء لمنتجي VARIVAX وVaricella Vaccine, Live يذكران الاستخدام من 12 شهرًا. تقرير Varilrix نفسه فيه اختلاف بين 12 شهرًا في بيانات الاستخدام و9 شهور في المناقشة الإكلينيكية.',
    limit:'المصادر دي مش كفاية لتأكيد جرعة ثانية موحّدة عند 18 شهرًا. الطبيب يراجع نشرة المنتج الحالي والفاصل المناسب، من غير نقل نتائج الدراسات لجدول شخصي.',
    sources:[eda('هيئة الدواء: VARIVAX','kkgfp3de/par-v210_egyptvarivax_.pdf'),eda('هيئة الدواء: Varicella Vaccine, Live','nevhnjix/par-varicella.pdf'),eda('هيئة الدواء: Varilrix','iazjdnoo/par-varlirix.pdf')]
  },
  hepatitisA:{
    title:'الالتهاب الكبدي (أ)', status:'product-schedule-supported',
    summary:'تقرير هيئة الدواء لمنتج Havrix Junior 720 يذكر الاستخدام من عمر سنة، وجرعة منشطة بعد 6 إلى 12 شهرًا من الأولى. ده يدعم إمكان 12 ثم 18 شهرًا لهذا المنتج فقط، مش لكل المنتجات أو أي جرعة أولى متأخرة.',
    limit:'اتأكد من اسم المنتج وتاريخ الجرعة الأولى مع الطبيب. التطبيق ما بيستنتجش ميعاد الجرعة التالية من عنوان العمر، وما بيحددش جرعة شخصية.',
    sources:[eda('هيئة الدواء: Havrix Junior 720','alafwazd/par-havrix.pdf')]
  }
}
export const OPTIONAL_VACCINE_EVIDENCE_KEYS={v_r1:'rotavirus',v_r2:'rotavirus',v_pc1:'pneumococcal',v_pc2:'pneumococcal',v_pc3:'pneumococcal',v_pcb:'pneumococcal',v_flu:'influenza',v_men:'meningococcal',v_var1:'varicella',v_var2:'varicella',v_ha1:'hepatitisA',v_ha2:'hepatitisA'}
export const VACCINE_EVIDENCE_CHECKED_AT='2026-11-23'
export function vaccineEvidenceFor(id){return VACCINE_EVIDENCE[OPTIONAL_VACCINE_EVIDENCE_KEYS[id]] || null}
