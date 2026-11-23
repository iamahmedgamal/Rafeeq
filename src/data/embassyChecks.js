// Per-mission contact cross-check against pages we fetched and read on EMBASSY_CHECKED_AT.
// That date is when we read the page, NOT the page's publication date.
// `supported` lists only the fields the source page actually shows (map coordinates are never checked).
// status: matched = every field in `supported` agrees with the source; partial = some fields agree, the note says the rest;
// conflict = the field could not be resolved to one source-backed value; unconfirmed = no official source was read.
// hideTel / hideMap / hoursUnverified remove the tappable phone / map button when the value is unresolved.
export const EMBASSY_CHECKED_AT = '2026-11-22'
export const EMBASSY_CHECKS = {
  Washington: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://egyptembassy.net/' },
  London: { status: 'matched', supported: 'العنوان والتليفون وفترات التقديم والاستلام', source: 'https://egyptconsulate.co.uk/contact-info/', checkedAt: '2026-11-23', note: 'دي القنصلية العامة، مش السفارة في 26 South St. صفحة التواصل والرئيسية بتذكر نفس فترات التقديم والاستلام. ده نص المصدر وقت قراءته، مش تأكيد فتح اليوم أو إعفاء من تعليمات الخدمة.' },
  Berlin: { status: 'matched', supported: 'العنوان والتليفون ومواعيد القسم القنصلي', source: 'https://egyptian-embassy.de/index.php/en/contacts' },
  Ottawa: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://mrif.gouv.qc.ca/en/protocole/repertoire/representations?pays=EGY', note: 'المصدر دليل حكومة كيبك للبعثات.' },
  Canberra: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://protocol.dfat.gov.au/Public/Missions/61', note: 'المصدر دليل الخارجية الأسترالية للبعثات.' },
  Ankara: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://cd.mfa.gov.tr/mission/MissionDetail?CountryId=150076', note: 'المصدر دليل الخارجية التركية. القنصلية في إسطنبول منفصلة.' },
  'Kuala Lumpur': { status: 'matched', supported: 'العنوان والتليفون ومواعيد العمل', source: 'https://www.mfa.gov.bn/Pages/dfm_Egypt.aspx', note: 'المصدر قائمة الخارجية البروناوية، مش موقع البعثة.' },
  Muscat: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://www.fm.gov.om/en/missions/fo-eg-muscat-em/', note: 'المصدر دليل الخارجية العُمانية. العنوان اتصحح لصيغتها، فزر الخريطة اتشال لحد ما الإحداثيات تتأكد منه.', hideMap: true },
  'Abu Dhabi': { status: 'partial', supported: 'التليفون والعنوان بالنص', source: 'https://www.protocol.dubai.ae/en/diplomatic-directory/diplomatic-directory-categories/diplomatic-consular-corps-in-uae/?_continent=1133', note: 'الدليل بيحدد "طريق المطار القديم، الحي الدبلوماسي" من غير رقم مبنى، فزر الخريطة اتشال لحد ما الموقع يتأكد.', hideMap: true },
  Dubai: { status: 'matched', supported: 'مواعيد العمل بالساعات (الأيام غير مذكورة)', source: 'https://cs.mfa.gov.eg/en/DUB/home', note: 'الصفحة بتذكر العنوان (منطقة القنصليات، أم هرير 1) من غير تليفون.' },
  Milan: { status: 'matched', supported: 'العنوان والتليفون (التليفون اتصحح)', source: 'https://egyconsmil.com/contactUs', note: 'الرقم القديم كان رقم الفاكس. نفس الرقم +39 02 2951 6360 منشور على موقع القنصلية وفي دليل ICE الإيطالي.' },
  Rome: { status: 'partial', supported: 'العنوان', source: 'https://www.ice.it/it/mercati/egitto/indirizzi-e-link-utili', note: 'دليل ICE بيذكر أرقام 06 98962035 و06 84401976 وما بعدها، ومعندناش تأكيد لأي رقم تاني، فزر الاتصال اتشال.', hideTel: true },
  'New York': { status: 'matched', supported: 'العنوان والتليفون ومواعيد العمل', source: 'https://www.egypt-nyc.com/contact-us/', checkedAt: '2026-11-23', corroboratingSources: ['https://portal.311.nyc.gov/article/?kanumber=KA-01023', 'https://egyptembassy.net/the-embassy/embassy-staff-contacts/egyptian-offices-in-us/'], note: 'العنوان اتصحح إلى 866 United Nations Plaza، Suite 586. دليل حكومة مدينة نيويورك NYC311 بيربط نفس موقع القنصلية ويؤكد العنوان والهاتف والمواعيد؛ دليل السفارة بواشنطن يؤكد رقم الجناح. زر الخريطة لسه مخفي لأن الإحداثيات القديمة ما اتراجعتش.', hideMap: true },
  'Kuwait City': { status: 'conflict', supported: '', source: 'http://old.egkw.com/pageViewer.aspx?Lang_ID=1&Page_ID=79', note: 'المصدر الوحيد اللي اتقرأ قديم وبيذكر عنوان وأرقام مختلفة، ومفيش مصدر حديث. زر الاتصال والخريطة اتشالوا.', hideTel: true, hideMap: true, hoursUnverified: true },
  Doha: { status: 'matched', supported: 'العنوان والتليفون (التليفون اتصحح)', source: 'https://mofa.gov.qa/en/qatar-and-the-world?country=eg', note: 'الرقم +974 4483 2424 منشور على موقع الخارجية القطرية وموقع القسم القنصلي للسفارة.' },
  Amman: { status: 'matched', supported: 'العنوان والتليفون (اتصححوا)', source: 'https://www.emigration.gov.eg/DefaultAr/Pages/mapdetails.aspx?EmID=4', note: 'المصدر صفحة وزارة الهجرة المصرية. العنوان اتغيّر، فزر الخريطة اتشال لحد ما الإحداثيات تتأكد من العنوان الجديد.', hideMap: true },
  Riyadh: { status: 'matched', supported: 'التليفون والحي والشارع (التليفون اتصحح)', source: 'https://www.emigration.gov.eg/DefaultAr/Pages/mapdetails.aspx?EmID=10', note: 'المصدر صفحة وزارة الهجرة المصرية، وبتصف البعثة بإنها قنصلية عامة. رقم المبنى مش مذكور.' },
  Paris: { status: 'matched', supported: 'العنوان والتليفون', source: 'https://www.diplomatie.gouv.fr/spip.php?id_rubrique=12239&page=mfe_imprime_fiche&titre=France', note: 'دي قنصلية نويي سور سين، والسفارة منفصلة في 56 avenue d\'Iéna.' },
  Jeddah: { status: 'unconfirmed', supported: '', source: 'https://jeddah.egyptconsulates.org/', note: 'الرقم والعنوان ظاهرين في دلائل غير رسمية فقط.' },
  Manama: {
  "status": "matched",
  "supported": "العنوان والتليفون فقط",
  "source": "https://www.mofa.gov.bh/en/foreign-missions-and-accredited-organizations",
  "note": "عنوان الماحوز ورقم التليفون من دليل خارجية البحرين، اتقرأ 22/11/2026. الإحداثيات وساعات العمل مش متحققة، فزر الخريطة مش ظاهر.",
  "hideMap": true,
  "hoursUnverified": true
}
}
