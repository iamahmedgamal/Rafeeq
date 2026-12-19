# شكل باكدج الداتا: المقاس، والتصحيح، وقاعدة النشر

19 ديسمبر 2026. كل رقم هنا مقاس، ومصدره مكتوب جنبه.

## اللي كان منشور

مقروء من `https://rafeeq-eg.pages.dev/api/account?action=pack_manifest` الساعة 11:54،
`publishedAt = 2026-12-18T02:58:08.095Z`، وبعده جسم الباكدج نفسه:

| الباكدج | مفاتيح الجسم | الصفوف |
| --- | --- | --- |
| `transitData` (`149b6c91…`) | `schemaVersion, class, version, publishedAt, rows` | **1** |
| `services` (`f1eca835…`) | نفس الظرف | **184** |

الصف الوحيد في `transitData`: `id=cairo_collective_129` · `type=bus` · `no="نقل جماعي 129"` ·
`route` · `source` · `sourceDocumentDate=2026-03-12` · `note` · `currentOperationConfirmed=false` ·
`contentEdit`.

## الملفات المدمجة اللي التطبيق بيقراها

مقاسة من `app/src/main/assets/data/` (قراءة فقط، الريبو النيتف ما اتعدلش):

| الملف | المقاس |
| --- | --- |
| `bus-data.json` | `cta_lines` 149 · `collective_minibus_lines` 139 · `stops` 2997 · `gtfs_routes` 1011 · `fares_official` 7 · `sources` 6 مفاتيح · `meta` 4 مفاتيح |
| `services.json` | `BUILTIN` 107 · `EMERGENCY` 16 |

مفاتيح صف `cta_lines` في الملف: `line, fare_egp, route_ar, pdf_page, operator, gtfs_route_ids,
gtfs_stop_count, gtfs_first_stop, gtfs_last_stop, gtfs_match, id, line_label`.
مفاتيح صف `stops`: `stop_id, stop_name, lat, lon, official_cta_lines`.
مفاتيح صف `collective_minibus_lines`: `line, route_ar` بس.

## الشكل اللي بقى بينشر

`buildPack` في `server/_packs.js` بينشر الشكلين في جسم واحد: `rows` زي ما هو بالحرف،
ومعاه مفاتيح الملف المدمج بنفس الأسماء والتداخل، مبنيّة **من الصفوف نفسها فقط**:

- `transitData`: `meta` · `sources` · `cta_lines` · `collective_minibus_lines` · `stops` ·
  `gtfs_routes` · `fares_official`
- `services`: `BUILTIN` (نفس الصفوف) · `EMERGENCY`

**حقل مش موجود في الصف بيتنشر فاضي، ومش بيتاخد من الملف المدمج:** الملف المدمج هو أرضية
الجهاز، وقيمة المصدر ما قالهاش ما ينفعش تتفوّق عليها.

على الصف الحي الواحد: `fare_egp` · `pdf_page` · `operator` · `gtfs_route_ids` = **4 من 7**
مفاتيح مالهاش مصدر. والصفحة مكتوبة جوه نص الملاحظة («صفحة 5») ومش مستخرجة من نص.

## التصحيح اللي لازم يتسجل

**كولكشن `transitData` مش الداتا — دي طبقة تصحيحات.** صف واحد (`cairo_collective_129`)
مش نسخة من 149 خط و2997 محطة. فـ«تحديث الداتا من غير تحديث التطبيق» مش هيحصل بترحيل
التصحيحات؛ محتاج ترحيل الداتا نفسها للكولكشن، وده البند الكبير المؤجّل.

## قاعدة النشر

**باكدج فيه صف واحد مش بديل للملف المدمج.** لو القارئ فضّل الباكدج على الملف، الشاشة
بتفضى: 149 خط و2997 محطة و1011 مسار يختفوا. فالنشر من الداشبورد **متأجل** لحد ما
الكولكشن يبقى فيه الداتا الكاملة، أو لحد ما القارئ يتأكد إنه بيدمج مش بيستبدل.

## ناحية النيتف

`transitData` مش موجود في سجل الباكدجات في التطبيق (`DataPacks.REGISTRY` فيه `bus-data` →
`data/bus-data.json`)، و`DataPacks.DOCUMENT_PACK_IDS` = `prayerCard, cardTemplates` بس.
يعني حتى لو الجسم بقى صح، مفيش جهاز بيطلب class اسمه `transitData`.

## ما ينتظر النشر

**الرسوم اللي اتصلحت في `389f935b` (ثلاث كروت بقت بتقول رسم الورقة بدل «مفيش رسم منشور»)
موجودة في المصدر وفي بناء الويب، ولسه مش حيّة عند المستخدم المنزّل.** الطريق الوحيد للـAPK
هو باكدج الداتا، والباكدج موقوف بقرار (19 ديسمبر). **لما ينشر، الرسوم تبقى حيّة — ودي أول
حاجة تتأكد بعد النشر.**
