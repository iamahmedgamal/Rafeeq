# مسح أسعار الخدمات — ١٩ ديسمبر ٢٠٢٦
الملف ده سجل للتحقق، مش مصدر أسعار جديد. القاعدة: **مفيش رقم يتكتب في البيانات إلا لو صفحة رسمية نشرته**، والباقي يفضل من غير رقم زي ما هو.
## الأرقام
| الحالة | عدد الخدمات |
|---|---|
| إجمالي الخدمات في `src/data/services.js` | 103 |
| فيها رقم سعر منشور | 27 |
| رسمية بتقول «بدون رسوم» | 3 (`tax-card`, `tax-card-extract`, `takaful`) |
| حكم من غير رقم (الفجوة الحقيقية) | 73 |
> ملاحظة على أرقام التكليف (١٠٧ / ٣٢ / ٧٥): عندنا ١٠٣ خدمة في الويب، و٣٠ منهم إما برقم أو بـ«بدون رسوم». الفرق غالبًا إن العدّ شمل صفوف رسوم مش خدمات، أو نسخة تانية من الملف. الأرقام فوق محسوبة من الملف الحالي.
## اللي اتفحص النهاردة (١٥ مصدر رسمي)
| المصدر | الخدمة | النتيجة |
|---|---|---|
| https://psm.gov.eg/services/384 | تجديد رخصة القيادة | الصفحة بتقول «يجب اختيار محافظة ومنطقة أولا» — الرسوم بتظهر بعد اختيار المحافظة، مفيش رقم منشور على الصفحة. |
| https://psm.gov.eg/Services/381 | رخصة القيادة أول مرة | نفس الحالة: اختيار المحافظة مطلوب قبل أي رسوم. |
| https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx | جدول رسوم قانون المرور | منشور فعلاً: ١ جنيه لرخصة ٥ سنوات، ٢ جنيه لبدل فاقد. دي رسوم قانون ٦٦/١٩٧٣ مش تكلفة الخدمة الحقيقية — مينفعش تتحط كسعر. |
| https://traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-lost.aspx | بدل فاقد رخصة | الصفحة إجراءات بس، مفيش رسوم. |
| https://www.khadamatmisr.gov.eg/node/66 | القيد العائلي | المستندات المطلوبة بس، مفيش رسوم. |
| https://digital.gov.eg/categories/terms/اصدار-شهادة-وفاة-مميكنة-مطبوعه-مسبقا | شهادة وفاة مميكنة | الصفحة فاضية للماسح (محتوى بيتحمّل بالجافاسكريبت) — مفيش رقم مقروء. |
| https://digital.gov.eg/categories/terms/تحرير-توكيل-عام-رسمي-عن-نفسه | توكيل عام رسمي | نفس الحالة، مفيش رقم. |
| https://digital.gov.eg/categories/terms/استخراج-شهادة-قيد | شهادة قيد | نفس الحالة، مفيش رقم. |
| https://egyptpost.gov.eg/ar-eg/home/information-services/خدمة-الاحوال-المدنية/ | خدمات الأحوال المدنية عبر البريد | وصف الخدمة بس، مفيش رسوم. |
| https://www.nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx | الرقم التأميني | مفيش رسوم في الصفحة. |
| https://cso.moi.gov.eg/questions | أسئلة الأحوال المدنية | مفيش رسوم في الصفحة. |
| https://www.moi.gov.eg/home/directoryservices | دليل خدمات الوزارة | دليل بس، مفيش رسوم. |
| https://seglat.mod.gov.eg/Application.aspx | شهادة الجيش / التجنيد | مفيش رسوم في الصفحة. |
| https://tagned.mod.gov.eg/18militaryServiceTravelPermissionC.aspx | تصريح السفر | الصفحة شبه فاضية للماسح (١٦٨ حرف)، مفيش رقم. |
| https://portal.eta.gov.eg/.../guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf | دليل مصلحة الضرائب | الدليل بيقول «لا توجد رسوم» لخدمات التسجيل والبطاقة الضريبية — وده متسجّل عندنا خلاص في tax-card و tax-card-extract و takaful. |

**الخلاصة:** أغلب الصفحات الرسمية مبتنشرش رقم. الحالة `not_published` في البيانات دقيقة، ومالهاش حل غير إن الرقم ييجي من قرار وزارة منشور أو من الصفحة بعد اختيار المحافظة. **مفيش رقم اتضاف في الكوميت ده.**

## الفجوة (٧٣ خدمة، بترتيب الملف)
| id | الاسم | المصدر المذكور |
|---|---|---|
| lost-driving-license | بدل فاقد أو تالف رخصة القيادة | https://traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-lost.aspx |
| legal-aid-notary | توكيل رسمي عام في القضايا | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83% |
| post-services | خدمات الأحوال المدنية عبر البريد المصري | https://egyptpost.gov.eg/ar-eg/home/information-services/%D8%AE%D8%AF%D9%85%D8%A9-%D8%A7%D |
| notary | توثيق الشهر العقاري والتوكيلات | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83% |
| driving | رخصة القيادة الخاصة (أول مرة) | https://psm.gov.eg/Services/381?serviceName=%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8 |
| insurance | الرقم التأميني وبرنت التأمينات | https://www.nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx |
| driving-renew | تجديد رخصة القيادة الخاصة | https://psm.gov.eg/services/384 |
| death-cert | شهادة الوفاة المميكنة (استخراج نسخة) | https://digital.gov.eg/categories/terms/%D8%A7%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B4%D9%87%D8%A7% |
| family-record | القيد العائلي | https://www.khadamatmisr.gov.eg/node/66 |
| military-cert | شهادة الجيش (الموقف من التجنيد) | https://seglat.mod.gov.eg/Application.aspx |
| address-change | تغيير محل الإقامة في البطاقة | https://cso.moi.gov.eg/questions |
| travel-permit | تصريح السفر (للشباب في سن التجنيد) | https://tagned.mod.gov.eg/18militaryServiceTravelPermissionC.aspx |
| work-stub | كعب العمل (شهادة القيد) | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4% |
| ration-card | بطاقة التموين: بدل فاقد أو تالف، النقل، وضم الأفراد | https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%AF%D9%84- |
| work-permit | استخراج أو تجديد تصريح العمل بالخارج | https://www.moi.gov.eg/home/directoryservices |
| traffic-fines | الاستعلام وسداد مخالفات المرور والتظلم | https://digital.gov.eg/categories/terms/%D8%B3%D8%AF%D8%A7%D8%AF-%D9%85%D8%AE%D8%A7%D9%84% |
| smart-electricity-meter | التقديم على عداد كهرباء كودي أو ذكي | https://eservices.eehc.gov.eg/ |
| marriage-cert | مستخرج وثيقة زواج أو طلاق مميكنة | https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88% |
| car-poa | توكيل بيع سيارة (الشهر العقاري) | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83% |
| power-bill-installment | جدولة مديونية أو تظلم فاتورة الكهرباء | https://eehc.gov.eg/cMSeehc/services/all.pdf |
| ration-card-service | خدمات بطاقة التموين (بدل تالف / فصل / نقل) | https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%AF%D9%84- |
| social-insurance-print | استخراج برنت تأمينات اجتماعية (الرقم التأميني) | https://www.nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx |
| vehicle-inspection-renew | تجديد رخصة سيارة ملاكي (فحص ودفع أونلاين) | https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx |
| water-meter-install | توصيل وتركيب عداد مياه | https://dsp.hcww.com.eg/ |
| cairo-giza-civil-malls | مراكز السجل المدني المميكنة بالمولات (القاهرة والجيزة) | https://cso.moi.gov.eg/news1 |
| cairo-giza-traffic-units | وحدات المرور المميكنة والملصق الإلكتروني (القاهرة والجيزة) | https://traffic.moi.gov.eg/Arabic/Pages/default.aspx |
| cairo-giza-passport-offices | مكاتب الجوازات في القاهرة والجيزة (الاختصاص المكاني) | https://moi.gov.eg/passports/home/index |
| e-invoice-receipt | الفاتورة الإلكترونية والإيصال الإلكتروني (للممولين) | https://eta.gov.eg/ar/node/1381 |
| vehicle-ownership-transfer | نقل قيد أو ملكية مركبة | https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?Servi |
| vehicle-license-lost | بدل فاقد أو تالف رخصة السيارة (رخصة التسيير) | https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?Servi |
| divorce-doc-mechanized | وثيقة الطلاق المميكنة (مركز خدمات مصر) | https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%82%D8%B3%D9%8A% |
| marital-affairs-poa | توكيل في الأمور الزوجية (مركز خدمات مصر) | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83% |
| vehicle-first-license | استخراج رخصة تسيير مركبة لأول مرة (ترخيص سيارة جديدة) | https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?Servi |
| vehicle-data-certificate | شهادة بيانات مركبة (للمرور أو للشهر العقاري) | https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?Servi |
| iscore-bounced-cheques | الاستعلام عن الشيكات المرتدة (iScore) | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D |
| iscore-credit-report | الاستعلام عن التقرير الائتماني (iScore) | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D |
| skill-measure-cert | استخراج شهادة قياس مستوى المهارة | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4% |
| practice-license | استخراج ترخيص مزاولة مهنة | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA% |
| work-stub-profession-change | تغيير المهنة في شهادة القيد (كعب العمل) | https://digital.gov.eg/categories/terms/%D8%AA%D8%BA%D9%8A%D9%8A%D8%B1-%D8%A7%D9%84%D9%85% |
| work-stub-verify | التحقق من صحة شهادة القيد | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%AA%D8%AD%D9%82%D9%82-%D9%85%D9%86- |
| case-data-inquiry | الاستعلام عن بيانات دعوى (للمحامين) | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9% |
| property-dispositions-cert | استخراج شهادة تصرفات عقارية | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4% |
| notary-appointment-booking | حجز ميعاد في مكتب توثيق | https://digital.gov.eg/categories/terms/%D8%AD%D8%AC%D8%B2-%D9%85%D9%8A%D8%B9%D8%A7%D8%AF- |
| marriage-doc-copy | استخراج صورة رسمية من وثيقة زواج (مسلمين) | https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88% |
| divorce-doc-copy | استخراج صورة رسمية من وثيقة طلاق | https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88% |
| travel-declaration-family | إقرار رسمي بسفر الزوجة أو الابن | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%A7%D9%82%D8%B1% |
| civil-case-filing-lawyer | إقامة دعوى مدنية بتوكيل عن مدعين (للمحامين) | https://digital.gov.eg/categories/terms/%D8%A5%D9%82%D8%A7%D9%85%D8%A9-%D8%AF%D8%B9%D9%88% |
| case-inquiries-lawyer | الاستعلام عن رول دعوى، أو حدوث استئناف، أو مطالبات (للمحامين) | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9% |
| dg-7551f8c9 | استمارة تحديث بيانات المواطن | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA% |
| dg-e315192c | استمارة تقديم على السكن البديل | https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA% |
| dg-3dc64d7b | إضافة منشأة مسجله (غير مدرجه داخل شركاتى) | https://digital.gov.eg/categories/terms/%D8%A5%D8%B6%D8%A7%D9%81%D8%A9-%D9%85%D9%86%D8%B4% |
| dg-446c7c53 | طلب موافقة فحص أمني | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D9%85%D9%88%D8%A7%D9%81%D9%82% |
| dg-f606e914 | تسجيل محامٍ | https://digital.gov.eg/categories/terms/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D9%85%D8%AD%D8%A7% |
| dg-f9f3cca5 | تحديث بيانات كارنية النقابة الخاص بالمحامي | https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%AF%D9%8A%D8%AB-%D8%A8%D9%8A%D8%A7% |
| dg-36cd89bc | طلب فتوى | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D9%81%D8%AA%D9%88%D9%89 |
| dg-0aa92537 | إستخراج موافقة فنية لمشروع ثروة حيوانية | https://digital.gov.eg/categories/terms/%D8%A5%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D9%85% |
| dg-7ef66d52 | طلب استخراج تراخيص مناحل ومنتجاتها | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1% |
| dg-d46626d1 | طلب إصدار تراخيص تشغيل مزارع الدواجن ومعامل التفريخ | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1- |
| dg-b797442b | طلب موافقة إحلال وتجديد مشروع الدواجن | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D9%85%D9%88%D8%A7%D9%81%D9%82% |
| dg-a328c462 | صك الأضحية | https://digital.gov.eg/categories/terms/%D8%B5%D9%83-%D8%A7%D9%84%D8%A3%D8%B6%D8%AD%D9%8A% |
| dg-3aef3ecc | صك الإطعام | https://digital.gov.eg/categories/terms/%D8%B5%D9%83-%D8%A7%D9%84%D8%A5%D8%B7%D8%B9%D8%A7% |
| dg-1fcfbe2e | عمارة المساجد | https://digital.gov.eg/categories/terms/%D8%B9%D9%85%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D9%85% |
| dg-8287338a | النذور | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D9%86%D8%B0%D9%88%D8%B1 |
| dg-67a10574 | حجز دور المناسبات | https://digital.gov.eg/categories/terms/%D8%AD%D8%AC%D8%B2-%D8%AF%D9%88%D8%B1-%D8%A7%D9%84 |
| dg-1bd80d68 | طلب تجديد عقد | https://digital.gov.eg/categories/terms/%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B9%D9%82%D8%AF |
| dg-9c79a761 | الاستعلام عن المديونيات | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D |
| dg-55a7e264 | حجز الوحدات السكنية | https://digital.gov.eg/categories/terms/%D8%AD%D8%AC%D8%B2-%D8%A7%D9%84%D9%88%D8%AD%D8%AF% |
| dg-d586f7cd | طلب تراخيص المحال العامة | https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A% |
| dg-9d777963 | تسجيل اقرار الذمة المالية للموظفين | https://digital.gov.eg/categories/terms/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D8%A7%D9%82%D8%B1% |
| dg-426679d0 | الاستعلام عن إقرار الذمة المالية | https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D |
| dg-33434c39 | سداد الرسوم النهائية لتراخيص المحال العامة | https://digital.gov.eg/categories/terms/%D8%B3%D8%AF%D8%A7%D8%AF-%D8%A7%D9%84%D8%B1%D8%B3% |
| gafi-dsid3 | تأسيس شركة الشخص الواحد (GAFI) | https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=3 |
| gafi-dsid6 | تأسيس شركة مساهمة (GAFI) | https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6 |

## تحديث ٢ — سعر رسمي واحد اتضاف، وجدول رسوم الأحوال المدنية

`https://cso.moi.gov.eg/about` (اتقرأ **١٩ ديسمبر ٢٠٢٦**) فيه جدول «الرسوم المقررة» بالنص:

```
- (25) جنيه لقيد المواليد
- (45) جنيه لقيد المواليد اول مرة
- (25) جنيه لقيد الوفاة
- (25) جنيه للقيد العائلي
- (40) جنيه للقيد الزواج
- (40) جنيه للقيد الطلاق
- (50) جنيه للرقم القومي العادي / (125) العاجلة / (175) الخاصة
- (45) جنيه لشهادة الميلاد المميكنه لاول مرة / (25) تانى مرة
```

**اتضاف:** `family-record` (القيد العائلي) → «٢٥ جنيهًا» · `state: current` · مصدر `cso.moi.gov.eg/about` · `readAt: 2026-12-19`. ده مطابق بالاسم للبند في الجدول.

**ما اتضافش وليه:**
- `death-cert` — الجدول فيه «قيد الوفاة ٢٥» وده **تسجيل الوفاة**، والخدمة عندنا **استخراج نسخة**. مش نفس البند.
- `marriage-cert` / `divorce-doc-mechanized` — نفس الحكاية: «قيد الزواج/الطلاق ٤٠» تسجيل، مش مستخرج.
- `work-stub` / `work-stub-verify` / `work-stub-profession-change` — مش في الجدول.

## حالة المسح (١٩ ديسمبر ٢٠٢٦)

| البند | العدد |
|---|---|
| مصادر مفحوصة بالمتصفح/الجالب النصي | ١٩ |
| مصادر رجعت فاضية لأنها صفحات بتتبني بالجافاسكريبت | ٧٤ صفحة `digital.gov.eg`/`cso.moi.gov.eg` |
| أسعار اتضافت | **١** (`family-record`) |

**عن الـ٧٤ الفاضية:** `curl` بيرجع صفر بايت و`web_fetch` بيرجع ١٠٠–٤٠٠ حرف (عنوان الصفحة بس) لأن المحتوى بيتبني في المتصفح. يعني الحكم عليها «مفيش رقم منشور» **مش مثبت** — المثبت إنها مش قابلة للقراءة من غير متصفح. اللي يخلصها: متصفح حقيقي على كل صفحة، أو إرسالها لميوز.

## فجوة النيتف (٤ خدمات)

`app/src/main/assets/data/services.json` في ريبو `Rafeeq-native` فيه **١٠٧** خدمة، والويب **١٠٣**. الأربعة اللي في النيتف بس:

| id | الاسم |
|---|---|
| `marriage-health-cert` | الشهادة الصحية للمقبلين على الزواج |
| `poison-centers` | التسمم والطوارئ: الإسعاف ومراكز السموم |
| `state-treatment` | قرار العلاج على نفقة الدولة |
| `universal-health` | التسجيل في التأمين الصحي الشامل |

**كلهم صحة.** ومفيش فلتر في النيتف بيخفيهم، ومش موجودين في `servicesRemoved.js` في الويب. القرار بتاع ١١ ديسمبر ٢٠٢٦ (شيل المحتوى الطبي من نسخة Play) هو اللي بيفسّر غيابهم عن الويب — فده **قرار منتج مش نقص بيانات**، وأي نقل لازم يكون بقرار مش نسخ.

## تحديث ٣ — فحص بمتصفح حقيقي (١٩ ديسمبر ٢٠٢٦، بعد ٢:٢٥ ص)

الطريقة: متصفح فعلي على الصفحة، انتظار ٦–٩ ثواني لحد ما المحتوى يتبني، وبعدها قراءة `innerText` والبحث عن أي رقم ملاصق لكلمة «جنيه».

| # | الصفحة | الخدمة | اللي طلع |
|---|---|---|---|
| ١ | `psm.gov.eg/services/384` | تجديد رخصة قيادة | الصفحة بتطلب محافظة + منطقة. اخترت «القاهرة» ثم «حي الزاوية الحمراء»، والموقع نفسه رجّع **404** على اللينك اللي ولّده (`district_id=2&governorate_id=1`). مفيش رقم مقروء. |
| ٢ | `digital.gov.eg/.../تحرير-توكيل-عام-رسمي-عن-نفسه` | توكيل عام | الصفحة بترسم فعلاً (وصف + شروط + «أوافق على الشروط»)، **مفيش رسوم**. |
| ٣ | `digital.gov.eg/.../اصدار-شهادة-وفاة-مميكنة-مطبوعه-مسبقا` | شهادة وفاة | ٧٤٣ حرف، مفيش رسوم. |
| ٤ | `digital.gov.eg/.../مستخرج-صورة-رسمية-من-وثيقة-زواج` | مستخرج زواج | ١٠٤٦ حرف، مفيش رسوم. |
| ٥ | `digital.gov.eg/.../استخراج-شهادة-قيد` | كعب العمل | ٩٩٠ حرف، مفيش رسوم. |
| ٦ | `moi.gov.eg/passports/home/getpassport/1` | تجديد جواز | ~~مفيش رقم~~ — **اتصحح تحت**: الرقم موجود، قراية المتصفح كانت بدري. |
| ٧ | `moi.gov.eg/passports/certificate` | شهادة تحركات | فيه «١٠٠ جنيه» (الخدمة العاجلة) — وده مسجّل عندنا بالفعل. |
| ٨ | `eta.gov.eg/ar/node/1381` | ضرائب | ٣٠٢٩ حرف، مفيش رسوم. |
| ٩ | `egyptera.org/en/TarrifApril2026.aspx` | تعريفة الكهرباء | ١٢٦٠ حرف، مفيش أرقام في النص (التعريفة غالبًا جدول صورة/PDF). |
| ١٠ | `dsp.hcww.com.eg` | مياه | ٢٣٨٥ حرف، مفيش أرقام. |
| ١١ | `eservices.eehc.gov.eg` | كهرباء | ٢٣٠١ حرف، مفيش أرقام. |
| ١٢ | `seglat.mod.gov.eg/Application.aspx` | شهادة الجيش | ٤٢٥٤ حرف، مفيش رسوم. |

**العدّاد:** ١٢ صفحة اتحققت بالمتصفح في التشغيلة دي · **٠ سعر جديد** · إجمالي المفحوص ٣١ صفحة · إجمالي الأسعار المضافة في اليوم: **١** (`family-record`).

### تصحيح: ٧٠٥ جنيه موجودة، والمشكلة كانت في القراية مش في المصدر

المتصفح قرا الصفحة بعد ٦–٩ ثواني فشاف ١٦٤٢ حرف من غير الأرقام. الجالب النصي (`web_fetch`) على نفس اللينك رجّع النص الكامل، وفيه حرفيًا:

```
• قيمة رسم جواز السفر المميكن مبلغ (705) جنيهاً سبعمائة وخمسة جنيهاً .
• قيمة رسم طلب جواز بدل فاقد أو تالف فأن الرسم المقرر مبلغ (1155) ألف مائة وخمسة وخمسون جنيهاً
• … خدمة اختيارية مميزة … مقابل مبلغ (500) جنيهاً.
• … يوم العمل التالي … مقابل مبلغ قدره (100) جنيهاً.
```

نفس الأرقام اللي عندنا (`passport` و`passport-renew`: ٧٠٥ · ١٬١٥٥ · +٥٠٠ · +١٠٠). فالمصدر سليم ومش محتاج يتشال؛ اللي اتعمل: ختم `readAt: 2026-12-19` على صفوف الرسوم السبعة اللي مصدرها الصفحة دي، عشان يبان تاريخ آخر تحقق.

**درس للطريقة:** الصفحة بتبني قائمتها بعد فترة أطول من ٩ ثواني، فقراية المتصفح لوحدها مش كافية — الأفضل نجمع قراية المتصفح مع الجالب النصي، والحكم النهائي للأرقام من النص الكامل.

## تحديث ٤ — ٤ صفحات كمان بالجالب النصي (١٢:٢٣)

| # | الصفحة | الخدمة | اللي طلع |
|---|---|---|---|
| ١ | `traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-lost.aspx` | بدل فاقد رخصة قيادة | ٥٠١ حرف: شروط وأحكام (موافقة المالك، براءة ذمة) — **مفيش رسوم**. |
| ٢ | `traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx` | تجديد رخصة مركبة | ٩٦٥ حرف: شروط التجديد (نوع الترخيص، دراجة/ملاكي) — **مفيش رسوم**. |
| ٣ | `nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx` | الرقم التأميني | ٨٣١ حرف: وصف الخدمة بس — **مفيش رسوم**. |
| ٤ | `tagned.mod.gov.eg/18militaryServiceTravelPermissionC.aspx` | تصريح سفر | **رفض من الـWAF** («Request Rejected» + Support ID). محتاجة متصفح حقيقي أو مش متاحة. |

**العدّاد:** ٤ صفحات النهاردة (التشغيلة دي) · **٠ سعر جديد** · إجمالي المفحوص **٣٥ صفحة** · الأسعار المضافة في اليوم: **١** (`family-record`). فاضل **٦٢ صفحة** من الـ٧٤.

**درس:** صفحات `traffic.moi.gov.eg` «الشروط والأحكام» مكتوب فيها الشروط بس، الرسوم مش منشورة فيها — فالغياب هنا مطابق للمصدر، مش فشل قراية.
