## v1.2.0 (Build 120) — إصلاحات أمنية وسلامة البيانات (2026-11-16)

### ثغرات أمنية
- خادم المجتمع: سد ثغرة تجاوز المسار؛ كل معرّف يمر بفحص صارم قبل دخوله في مسار قاعدة البيانات.
- خادم المجتمع: كل أوامر التعديل (الحظر، الكتم، التثبيت، القفل، الإخفاء، الحذف، تعديل المشرف، منح برو) بقت تعدّل الحقول المطلوبة فقط بدل استبدال المستند كله.
- فحص المشرفين يشترط بريداً موثّقاً في كل مكان.
- رادار التغييرات: التحقق بسر الكرون بدل ترويسة يمكن تزويرها.
- الحسابات المجهولة مرفوضة في التصويت والبلاغ على الخطوط وأكواد الخصم ودعوات الأسرة والمجتمع.
- الإشعار الجماعي محصور على صلاحية الرسائل، مع قراءة كل الأجهزة على صفحات وإرسال متوازي.
- المجتمع: حد دقيقة بين المنشورات، نقل نقاط أفضل إجابة عند التبديل بدل تكرارها، والإخفاء التلقائي يحسب بلاغات الحسابات الموثوقة فقط.
- سبب الحظر واسم المشرف انتقلوا لمجموعة خاصة بالمشرفين، والاسم الافتراضي لم يعد يكشف البريد.
- حدود محاولات أكواد الخصم بقت ذرية.
- أكواد الخصم والدعوات بمولّد عشوائي آمن (10 حروف للأكواد).
- رسائل أخطاء عامة للمستخدم بدل تفاصيل الخادم.
- قواعد قاعدة البيانات: قوائم حقول مسموحة وأطوال قصوى للتذاكر والخطوط والأحداث وطلبات الدفع وسجل المستخدم والبلاغات؛ تسجيل الجرعات وسجل الأسرة باسم المستخدم نفسه فقط.
- ترويسات أمان للموقع.
- تحديث فايربيز إلى 11.10 وأداة البناء إلى 6.4: صفر ثغرات معروفة في اعتماديات الإنتاج.

### الخصوصية
- الخزنة مشفرة على الجهاز بمفتاح مشتق من الرقم السري (6 أرقام على الأقل) مع إبطاء المحاولات الخاطئة، وترحيل تلقائي للخزنة القديمة عند أول فتح.
- حذف الحساب بقى حذفاً حقيقياً من الخادم (حساب الدخول وكل المجموعات المرتبطة) مع مسح الخزنة من الجهاز.
- سياسة الخصوصية وصفحة الحذف محدّثين بما يُجمع فعلاً.

### أعطال
- صفحة صحة الإدارة، حذف فرد من الأسرة، أزرار إشراف المجتمع، كارت الصلاة في الرئيسية.
- تسجيل بيانات المستخدم كان يفشل دائماً بسبب القواعد.
- مالك الأسرة يقدر يشيل أعضاء بعد انتهاء اشتراكه.
- الخادم لم يعد يحوّل التواريخ إلى نصوص عند التحديث.
- رادار الأخبار يتحقق من موقع الناشر الحقيقي.
- عامل الخدمة: تخزين الملفات الثابتة بقى يعمل.
- أصوات الأذان: الأسماء بقت محايدة لأن الملفات الحالية نغمات مؤقتة، وكل صوت له قناة إشعار على أندرويد.

### جودة وبنية
- لوحة الإدارة بتتحمّل عند الحاجة فقط: الحزمة الرئيسية نزلت من 541 إلى 496 ك.ب.
- فحص ثابت للكود، و30 اختبار جديد (17 على محاكي القواعد + 13 للخادم + 5 للخزنة)، وخط بناء واحد يشغّل الفحص والاختبارات وفحص الاعتماديات.
- توحيد رقم الإصدار 1.2.0.

## v1.0.1 (Build 101) - إصلاحات حرجة
- إصلاح قواعد Firestore (دوال غير معرّفة كانت تمنع نشر القواعد)
- إصلاح تبويب مواقيت الصلاة (كان يقع بسبب متغيرات ناقصة)
- إصلاح تفعيل أكواد Pro (سجل التدقيق كان يكسر الاستجابة بعد التفعيل)
- إصلاح إشعارات المنشن في المجتمع
- إصلاح مسار صوت الأذان في بناء الـ APK
- إصلاح تكرار مفتاح ration-card الذي كان يمسح بيانات مكاتب التموين

# CHANGELOG.md — Rafeeq V10

## V10.0 — Complete Release (2026-11-15)
- **Phase 1 (Security & Support):** Blocked reopening closed tickets in `firestore.rules` & `App.jsx`; restricted `presence` & `auditLog`; added `StateViews.jsx` and `tests/phase1.test.mjs`.
- **Phase 2 (Offline Mushaf & Worship):** Fixed cross-origin SVG caching in `public/sw.js` and `src/utils/mushafCache.js` with Cache Storage, Juz navigation, bookmarks, and controlled range download; removed child prayer-tracking (`kids` / `familyRooms`) from `Worship.jsx`.
- **Phase 3 (Pro & Promo Codes):** Added `api/promo.js` (atomic Firestore transactions, rate-limit, admin bulk/single generation), `src/utils/pro.js`, `SubscriptionCard.jsx`, `ProGate.jsx`, and `AdminPromos.jsx`.
- **Phase 4 (Family Pro):** Added `FamilyHousehold.jsx` & `src/utils/familySafety.js` supporting family creation, 24h role-scoped invites, member revocation, medication administration logs, and duplicate-dose warnings.
- **Phase 5 (Community Transit & Datasets):** Added `CommunityTransit.jsx`, `AdminTransit.jsx`, `transitModeration.js`, and `src/data/datasets.js` with `"غير مؤكد"` default status, 1-vote-per-user-per-version, reporting, and Egypt coordinate validation.
- **Phase 6 (12-Category Radar & Docs):** Added `AdminRadar.jsx`, `radarSchema.js`, upgraded `api/radar.js`, and added `API_SOURCES.md`, `DATABASE_SCHEMA.md`, `DEPLOYMENT.md`, and `tests/v10.test.mjs`.

## V10.4 (2026-11-15)
- Added standalone `public/privacy.html` (`/privacy` route) for Google Play Console compliance.
- Added `MARKETING_AND_STORE_KIT.md` (Play Store listing + 5 Reels/Flow scripts + 8 social posts).
- Expanded `places.js` & `schools.js` to cover Shibin El Kom, Damanhour, Banha, Beni Suef, Qena, Fayoum, Suez, Sadat City, and Port Said.

## V12.2.0 (build 122) — الدفعة 1: إصلاحات
- تسجيل الدخول بجوجل: زرار "المتابعة بجوجل" هو الأساسي، والبريد وكلمة المرور خيار ثانوي. على الأندرويد بيستخدم `@capacitor-firebase/authentication` بدل النافذة المنبثقة، وبيربط الحساب بالمستخدم المجهول الحالي عشان رسايله وتذاكره متضيعش.
- المصحف: الرابط مثبّت على commit `ae5786ab` والمسار `SVG V1.01` مع بديل من raw.githubusercontent. قارئ ملء الشاشة بالسحب يمين وشمال، واسم السورة والجزء ورقم الصفحة في الشريط العلوي (من بيانات الـSVG نفسه، تشتغل أوفلاين).
- `public/sw.js`: اسم كاش المصحف موحّد مع `mushafCache.js`.
- إذاعة القرآن: رابط رئيسي جديد مع بدائل وجلب من واجهة mp3quran، وتجربة تلقائية للبديل.
- الأمان: `isProUser()` بتفحص `expiresAt` | الرادار: نطاق `.gov.eg` غير المسجّل بقى `needs_verification` وغير موثّق | الدعوات: من غير `expiresAt` تعتبر منتهية + حد 8 محاولات كل 15 دقيقة | المواصلات: بلاغ واحد لكل مستخدم لكل إصدار خط، ورسائل الخطأ بقت دقيقة.
- مفتاح debug ثابت (`android-debug.keystore`) عشان بصمة SHA-1 متتغيرش. الخطوات في `README_GOOGLE_SIGNIN.md`.
