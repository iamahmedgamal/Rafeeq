# تغطية التحرير من الداشبورد: جرد

20 ديسمبر 2026. كل صف مبني على مسار مقروء في الكود: شاشة في `src/admin/`، ومكان بيتكتب فيه، ومكان التطبيق بيقرا منه.

**الرقم: ٨ من ١٦ مجموعة بيانات بتتعدل من الداشبورد ومن غير تحديث، ٤ محتاجة تأكيد، و٤ مقفولة بملف مبني.**

## بتتعدل من الداشبورد (٨)

| المجموعة | الشاشة | مكان الكتابة | التطبيق بيقرا من |
| --- | --- | --- | --- |
| نصوص التطبيق والموقع | `AdminAppContent` · `AdminSiteContent` | `settings/app` | `App.jsx` — قراءة مباشرة |
| الإشعارات وقوالبها | `AdminNotifications` · `AdminAudio` | `settings/notificationTemplates` + `advicePolicy` | السيرفر (`storedNotification`) والجهاز (`notificationCopy.js`) |
| الخدمات الحكومية | `AdminServices` | مجموعة `services` | `loadRefCollection('services')` |
| المواصلات داخل المدينة | `AdminBundledTransit` + محررات التصحيح | مجموعة `transitData` | `loadRefCollection('transitData')` |
| المواصلات بين المدن | `AdminTransitRecords` | `intercityData` | `loadRefCollection('intercityData')` |
| المنتجات | `AdminProducts` | مجموعة `products` | `collection(db,'products')` في التطبيق |
| المكاتب والعناوين | `OfficeCatalogSync` · `OfficeCorrectionEditor` | `officesDirectory` | `collection(db,'officesDirectory')` + عدّاد |
| المدارس والحضانات | `AdminSchools` · `SchoolDirectoryForm` | `schoolsCatalog` | `packClient` / `catalogImport` |

## محتاجة تأكيد (٤) — الشاشة بتكتب، بس مسار القراءة مش متأكد

| المجموعة | الشاشة | اللي اتأكد | الناقص |
| --- | --- | --- | --- |
| بطاقة الصلاة | `AdminPrayerCard` | بتكتب عبر `adminApi('/api/account')` | مش متأكد إن التطبيق بيقرا اللي اتكتب من غير تحديث |
| التقويم الهجري | `AdminHijri` | نفس المسار | نفس الشيء |
| النقاط والمكافآت | `AdminRewards` | بتكتب عبر `adminApi('/api/community')` | نفس الشيء |
| قوالب الكروت | `AdminCardsStudio` | بتكتب `settings/cardTemplates` | التطبيق مش بيقرا المستند ده في أي مكان لقيته |

## مقفولة بملف مبني (٤)

| المجموعة | الحجم | اللي ناقص |
| --- | --- | --- |
| مرجع المقاطعة (`boycottBrandReference`) | ٢٦٥٤٦ سطر · ٢٥٩٠ صف | مفيش شاشة بتحرّر الصفوف نفسها؛ `AdminBrandReference` بتقرا وتصنّف مش بتكتب |
| أسماء العلامات (`brandAliases`) | ١٧٤٧ سطر | ملف مبني، مفيش شاشة |
| شعارات العلامات (`brandLogos*`) | ٦ ملفات · ~٢٠٠ ألف بايت | الصور في `public/` والسجل مبني، مفيش شاشة |
| التنقل والأقسام (`AdminNavigation`) | — | الشاشة موجودة ومفيش كتابة لقتها |

## خلاصة الفجوة

اللي بيمنع التحرير الحقيقي في الحالتين الأكبر (المرجع والشعارات) هو إن **التطبيق بيقرا ملف مبني**، مش مستند.
أي شغل هناك معناه: مجموعة في Firestore + قراءة وقت التشغيل بترتيب (مستند ← ملف)، وده شغل تنفيذ مش جرد.
