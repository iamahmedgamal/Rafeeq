// Product-specific regulatory evidence. Not a national optional schedule,
// a clinic availability feed, or authority to change a child's saved records.
const eda = (title, path) => ({title, url:`https://www.edaegypt.gov.eg/media/${path}`})
const ext = (title, url) => ({title, url})
export const VACCINE_EVIDENCE = {
  rotavirus: {
    title:'فيروس الروتا', status:'product-resolved',
    summary:'الجدول اتحسم حسب المنتج: تقرير هيئة الدواء لروتاريكس (Rotarix) يذكر كورسًا من جرعتين بفاصل 4 أسابيع على الأقل، فبندا شهرين و4 شهور يكملان هذا المنتج. تقرير روتاتك (RotaTeq) يذكر كورسًا من 3 جرعات يبدأ من 6 إلى 12 أسبوعًا بفواصل من شهر لشهرين، فأضفنا بند الجرعة الثالثة عند 6 شهور معلَّمًا بأنه لروتاتك فقط.',
    limit:'اتأكد من اسم المنتج المكتوب في شهادة طفلك: روتاتك يحتاج الجرعة الثالثة وروتاريكس لا يحتاجها. بداية الكورس ونهايته لهما حدود عمرية في تقارير المنتجين، يراجعها الطبيب لو الجدول اتأخر.',
    sources:[eda('هيئة الدواء: Rotarix','0xrlhubd/par-rotarix_.pdf'),eda('هيئة الدواء: RotaTeq','lpdlc1oy/par_rotateq-5-2026.pdf')]
  },
  pneumococcal:{
    title:'المكورات الرئوية', status:'schedule-resolved',
    summary:'اتثبت جدول المنتج المعروض: الملخص الرسمي لخصائص Prevenar 13 يصف 3 جرعات أساسية تبدأ من عمر شهرين بفاصل شهر على الأقل بين الجرعات، وجرعة منشطة بين 11 و15 شهرًا. بنود شهرين و4 و6 شهور والمنشطة عند 12 شهرًا مطابقة لهذا الجدول، والـ12 شهرًا داخل نطاق 11-15 شهرًا.',
    limit:'يوجد جدول بديل معتمد من جرعتين أساسيتين ومنشطة (2+1) حسب السياسة المتبعة؛ لو الطبيب اتبعه فبنود التطبيق لا تلزم طفلك. منتجات غير Prevenar 13 قد يختلف جدولها، فثبّت اسم المنتج مع الطبيب.',
    sources:[eda('هيئة الدواء: Prevenar 13','z3bjmgxa/par-prevenar.pdf'),ext('الملخص الرسمي لخصائص Prevenar 13 (SmPC)','https://www.medicines.org.uk/emc/product/453/smpc')]
  },
  influenza:{
    title:'الإنفلونزا الموسمية', status:'product-age-supported',
    summary:'تقرير هيئة الدواء لمنتج Influvac يذكر استخدامه من عمر 6 شهور. المعلومة تخص المنتج ده، ومش تأكيد لتوفره أو لتركيبة الموسم الحالي.',
    limit:'عدد الجرعات والمنتج المناسب بيتحددوا حسب السن والتطعيمات السابقة وتعليمات الموسم. التطبيق مش بيحسبهم تلقائيًا.',
    sources:[eda('هيئة الدواء: Influvac','wrkj1zbw/influvac.pdf')]
  },
  meningococcal:{
    title:'الحمى الشوكية المقترن الرباعي', status:'age-resolved',
    summary:'اتصحح العمر: تقرير هيئة الدواء لمنتج Nimenrix يذكر استخدامه من عمر 12 شهرًا فأكثر، فالبند اتنقل من 9 شهور إلى 12 شهرًا. ما عندناش مصدر رسمي يدعم سن 9 شهور لهذا اللقاح.',
    limit:'الموضع ده يخص اللقاح الرباعي المقترن (ACWY) المعروض. لو طفلك أخذ الجرعة قبل 12 شهرًا بوصف طبي، سجّلها زي ما حصلت؛ ترتيب التطبيق مش تفسير لحالة فردية.',
    sources:[eda('هيئة الدواء: Nimenrix','zj1ixkis/par-nimenrix.pdf')]
  },
  varicella:{
    title:'الجديري المائي', status:'schedule-resolved',
    summary:'اتحسم الخلاف: تقارير هيئة الدواء لمنتجات VARIVAX وVaricella Vaccine, Live وVarilrix كلها تذكر الاستخدام المعتاد من 12 شهرًا، والنشرة الرسمية لـVarilrix توضح إن 9-11 شهرًا حالات خاصة فقط مش الجدول الروتيني. النشرة نفسها تثبت كورسًا من جرعتين، الثانية بعد 6 أسابيع على الأقل من الأولى ولا يقل الفاصل عن 4 أسابيع أبدًا، فموضع الجرعة الثانية عند 18 شهرًا بعد الأولى عند 12 مطابق.',
    limit:'اختلاف تقرير Varilrix الداخلي (9 شهور في المناقشة الإكلينيكية) ما يغيّرش الاستخدام المعتمد من 12 شهرًا. منتجات أخرى قد تختلف فواصلها؛ الطبيب يراجع نشرة المنتج المستخدم.',
    sources:[eda('هيئة الدواء: VARIVAX','kkgfp3de/par-v210_egyptvarivax_.pdf'),eda('هيئة الدواء: Varicella Vaccine, Live','nevhnjix/par-varicella.pdf'),eda('هيئة الدواء: Varilrix','iazjdnoo/par-varlirix.pdf'),ext('النشرة الرسمية لـVarilrix (SmPC)','https://www.medicines.org.uk/emc/product/1676/smpc')]
  },
  hepatitisA:{
    title:'الالتهاب الكبدي (أ)', status:'product-schedule-supported',
    summary:'تقرير هيئة الدواء لمنتج Havrix Junior 720 يذكر الاستخدام من عمر سنة، وجرعة منشطة بعد 6 إلى 12 شهرًا من الأولى. ده يدعم إمكان 12 ثم 18 شهرًا لهذا المنتج فقط، مش لكل المنتجات أو أي جرعة أولى متأخرة.',
    limit:'اتأكد من اسم المنتج وتاريخ الجرعة الأولى مع الطبيب. التطبيق ما بيستنتجش ميعاد الجرعة التالية من عنوان العمر، وما بيحددش جرعة شخصية.',
    sources:[eda('هيئة الدواء: Havrix Junior 720','alafwazd/par-havrix.pdf')]
  }
}
export const OPTIONAL_VACCINE_EVIDENCE_KEYS={v_r1:'rotavirus',v_r2:'rotavirus',v_r3:'rotavirus',v_pc1:'pneumococcal',v_pc2:'pneumococcal',v_pc3:'pneumococcal',v_pcb:'pneumococcal',v_flu:'influenza',v_men:'meningococcal',v_var1:'varicella',v_var2:'varicella',v_ha1:'hepatitisA',v_ha2:'hepatitisA'}
export const VACCINE_EVIDENCE_CHECKED_AT='2026-11-26'
export function vaccineEvidenceFor(id){return VACCINE_EVIDENCE[OPTIONAL_VACCINE_EVIDENCE_KEYS[id]] || null}
