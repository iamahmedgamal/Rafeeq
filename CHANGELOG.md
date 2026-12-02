## 2.10.50 (source candidate, 2026-12-02, build 380)

- Avatars (10 free static, rest Pro animated) and redesigned widgets merged; Quick widget removed; prayer widget self-refreshing; expenses quick-add with pending queue. Native Java/manifest/layouts are NOT compiled or device-tested.
- Rename «اسأل مجرّب»; «آخر ما فتحته» removed; hero title fit; «اسأل رفيق» on home and on the right.
- Vaccine date fixes, gas wording and CNG 13 EGP row, poison center number, account-deletion write chunking.
- Data: brand patch K, BX37/BX38 (Reckitt), products batch a.
- Version floor 380 (site build; may diverge from Play 379).
- Launch build ships with empty release notes (Ahmed 02/12/2026); notes start with the first post-launch update.

## 2.10.49 (source candidate, 2026-12-01)

- Play metadata/source compliance, medical catalogue boundary, privacy/deletion links, and release checks.
- Targeted app, website and dashboard UX improvements; bundled government-data quality panel.
- Data: brand list BX10-BX17 merged, UHIA contributions, income-tax brackets (new row), Alexandria electricity, NOSI offices, SMC hospitals. Independence note moved to page ends. Adhan label renamed; Pro word removed from picker labels.
- Version floor 379; signed release and full build not verified. See docs/RELEASE_2_10_49_AR.md.

## تغييرات main قيد التحقق — 2026-11-20

- فصل إقلاع محاكي Android عن اختبار الترقية، وإتاحة سجلات تشخيص خاصة، وربط النشر بنجاح الترقية.
- تثبيت الواجهة على العربي، وعرض الأوقات والأرقام بصيغة لاتينية.
- مسح باركود بالكاميرا أو صورة، واستيراد بيانات المدارس بمصدر وإحداثيات قابلة للمراجعة.

## v2.8.0 (Build 280) — 2026-11-19 · نسخة التسليم
### الإشعارات
- إشعارات السيرفر (ردود الدعم، المجتمع، الحملات) بقت بتتبعت بأولوية عالية على قناة «رسائل رفيق» اللي التطبيق بيعملها، بنفس الشكل من كل مكان (`fcmMessage`).
- الأجهزة اللي اتمسح منها التطبيق بتتشال من `fcmTokens` تلقائياً بعد أول إرسال فاشل.
- الجهاز بيتربط بإشعارات السيرفر أول ما تسمح بالإشعارات من كارت «حسابي» (قبل كده كان بيستنى لحد ما تقفل التطبيق وتفتحه).
- «إشعار فوري» كان بيبعت إشعارين؛ بقى واحد.
### التطبيق
- التطبيق مبقاش يطلب صلاحية الموقع أول ما يفتح. الطقس ومواقيت الصلاة بيستخدموا الموقع بس لو اتسمح بيه قبل كده، وإلا المدينة المحفوظة.
- زر «إجراءات سريعة» العائم كان متصغر لحجم الأيقونة (كلاس غير موجود)؛ اتصلح.
- حذف مكتبين مرور مكررين (المنصورة، نادي طنطا) — فاحص البيانات بقى صفر تكرار.
### لوحة التحكم
- إصلاح تحذيرات مفاتيح مكررة في «الدعوات» و«المهام التلقائية».
- شريط التنبيهات مبيظهرش في صفحتي الدعم الفني والمدفوعات نفسهم.
### البناء والجودة
- اختبارين كانوا فاشلين في 2.7.0 (رقم إصدار قديم في اختبار، ونص اتغير في الواجهة) — اتصلحوا.
- اختبارات الإصدار بقت بتقرا رقم الإصدار من `public/version.json`، فرفع الإصدار مش محتاج تعديل 8 ملفات اختبار.
- ESLint بقى بيمسك أي مكوّن React مش متعرّف (`react/jsx-no-undef`).
- GitHub Actions: غياب مفتاح التوقيع بقى تحذير مش فشل، والـ APK بيفضل متاح في الـ Artifacts.
- ملفات الهوية (الشعارات بصيغة SVG ودليل الهوية PDF) في `public/brand` و `docs/brand`.

## v2.7.0 (Build 270) — 2026-11-19
- تفعيل تسجيل إشعارات Firebase Push الخارجية على أندرويد وربط الضغط على الإشعارات بفتح المنشور والتعليق المحدد مباشرة.
- إصلاح خطأ التحديث الداخلي (`addListener(...).catch is not a function`) وتثبيت جلسة Google لمنع الخروج المفاجئ.
- إصلاح عرض اسم العضو بدل الإيميل في إشعارات الإعجاب، وتحديث كل التعليقات والمنشورات القديمة تلقائياً عند تغيير الاسم أو الصورة.
- ربط إذاعة القرآن الكريم من القاهرة وتلاوات السور بمشغل أندرويد بالخلفية (`RafeeqAudioService`) مع إشعار MediaStyle أنيق بالأيقونة وأزرار التشغيل.
- إعادة تصميم الـ 4 Widgets ومزامنة مواقيت الصلاة والطقس المحلي حسب إحداثيات GPS تلقائياً عند فتح التطبيق.
- إعادة تنظيم الصفحة الرئيسية، وتحويل «كمّل يومك» لبابل عائمة قابلة للتحريك، وتحسين نافذة «اسأل رفيق» وتفعيل الضغط مرتين للخروج من التطبيق وتثبيت الواجهة العربية.
- إضافة مكافأة نقاط قابلة للتخصيص من الداشبورد عند اعتماد اقتراحات خطوط المواصلات.

## v2.6.9 (Build 269) — 2026-11-19
- إكمال دعم اللغة الإنجليزية الكامل في الخزنة والمجتمع والعبادات والفواتير.
- توحيد فحص رقم البناء (`2.6.9` / `269`) في اختبارات الإصدار لضمان نجاح البناء على GitHub Actions و Vercel.
- إصلاح تداخل علامات التنصيص في `Vault.jsx` و `Worship.jsx` وتحسين إشعارات التشغيل وبث إذاعة القرآن الكريم من القاهرة.
- تشديد إعدادات الـ CORS لحصرها في النطاقات الرسمية للتطبيق وتقسيم حزم البناء (Code Splitting) لتسريع التحميل على الشبكات الضعيفة.

## v2.6.8 (Build 268) — 2026-11-19
- واجهة رئيسية أهدأ، تباين أوضح، وتنقل أسهل في لوحة التحكم.
- تحسين زر الرجوع في النوافذ والخزنة والمجتمع، وضبط هاشتاجات النشر.
- تحسين الانضمام للأسرة وحفظ الملفات على أندرويد الحديث.
- إصلاح تنظيف إشعارات الصوت وجدولة مواقيت الصلاة المؤرخة وتحديث الويدجت من التقويم المحفوظ.
- نقل مساعدات السيرفر خارج api/ للحفاظ على 12 ملف فقط.
- فحص Android في طلبات الدمج ومنع نشر debug APK كتحديث رسمي؛ دون تغيير مفاتيح التوقيع.


## v2.5.6 (Build 256)
- إصلاح نشر المشاركات في المجتمع وجعل العنوان اختيارياً فعلاً كما يظهر للمستخدم.
- تثبيت رسائل التنبيه في المجتمع بأسفل الشاشة وإصلاح إزالة المشاركات المحذوفة.
- تحسين مثبت التحديثات داخل التطبيق ومنع فتح المتصفح التلقائي عند أخطاء الشبكة.
- تحكم كامل في اهتزاز اللمس (خفيف افتراضياً) وزر مستقل لهزاز الإشعارات.

## v2.5.5 (Build 255)
- إضافة تحكم كامل في اهتزاز اللمس (إيقاف / خفيف افتراضياً / متوسط / قوي) من حسابي.
- توسيع الاهتزاز اللطيف ليشمل التنقل الرئيسي وتسجيل الصلاة والجرعات والحفظ.
- إضافة زر تشغيل/إيقاف هزاز الإشعارات بشكل مستقل مع قنوات أندرويد مخصصة.
- إصلاحات واستقرار شامل لصفحة صلاتك والمجتمع وتحديثات التطبيق المباشرة.
## [2.5.4] - Build 254
- Hardened `Worship.jsx` state initializers and native media listener.
- Deep-linked Community push/inbox notifications directly to `postId` and auto-refreshed feed on 404.

## [2.5.2] - Build 252
- Upgraded `RafeeqAudioService` with `MediaSession`/`MediaStyle`, `AudioFocus` (auto-pause & auto-resume on calls), headphone-unplug pause, monochrome status-bar icon, and 3x stream reconnect.
- Upgraded `PrayerWidgetProvider` with exact-minute `AlarmManager` refresh at each prayer time.
- Aligned `APP_RELEASE_NOTES`, `public/version.json`, and `PROJECT_STATUS.md`.

## v2.2.0 (Build 220) — 2026-11-18

### الإشعارات على أندرويد (إصلاح أساسي)
- السبب الحقيقي إن «اسمح بالإشعارات» وأزرار التجربة مكانوش بيعملوا حاجة: الكود كان بيستنى (await) كائن إضافة الإشعارات نفسه، وده في أندرويد بيفضل مستني للأبد، فطلب الإذن مكانش بيوصل للنظام أصلاً. نفس المشكلة كانت موقفة الاهتزاز. اتصلح، وفيه اختبار بيمنع رجوعها.
- إضافة أندرويد جديدة صغيرة (RafeeqSystem) بتقرا الحالة الحقيقية: الإذن، «المنبهات والتذكيرات»، توفير البطارية، والقنوات المقفولة، وبتفتح شاشة الإعدادات الصح بضغطة.
- كارت الإشعارات بقى قائمة فحص: كل بند مكسور جنبه زرار يصلّحه. لو الإذن اترفض قبل كده (أندرويد مش بيسأل تاني) الزرار بيفتح الإعدادات مباشرة.
- «إشعار فوري» بقى بيظهر في نفس اللحظة بدل ما يتجدول، وتجربة الصلاة بتتأكد إن التنبيه اتسجل فعلاً وبتقولك لو هيتأخر بسبب «المنبهات والتذكيرات».
- نسخة الـ APK المباشرة فيها صلاحية المنبهات الدقيقة عشان الأذان يوصل في ميعاده (نسخة Google Play من غيرها).
- رقم الإصدار في الـ APK بقى بيتاخد تلقائي من version.json (كان ثابت 2.0.1 / 201).
- «تفاصيل للدعم الفني» في الكارت: نسخة أندرويد والموبايل وحالة كل صلاحية، عشان أي مشكلة تتبعت بصورة واحدة.

### حسابي
- تصميم جديد بالكامل بأسلوب الإعدادات: كارت بروفايل (الاسم، اليوزر، النقاط، المستوى، عدد الدعوات) وكود الدعوة ومشاركته، وبعدين مجموعات مرتبة: الإشعارات، المظهر واللغة، المساعدة، ادعم رفيق، الحساب.
- التعديلات الطويلة (تعديل البروفايل، تنبيهات الصلاة والنغمات، ثيمات الألوان) بقت في نوافذ من تحت بدل ما تفرد الصفحة.
- كل الوظائف القديمة موجودة.

### لوحة التحكم — المساعد الذكي
- كل محادثات الناس مع رفيق بتتحفظ دلوقتي، للمسجلين بجوجل والزوار، وكمان الأسئلة اللي اتردت برد احتياطي.
- صفحة المحادثات بقت زي الماسنجر: القائمة جنب المحادثة، بحث في نص كل المحادثات، تصفية (مسجلين، زوار، رد احتياطي)، كل محادثات مستخدم معيّن، ملفه، نسخ وتحميل المحادثة، تصدير CSV، وتحميل الأقدم.
- الفتح مبقاش محتاج كتابة سبب، لكن كل فتح بيتسجل في سجل التدقيق باسمك.
- لو سيرفر المساعد مش متاح، الصفحة بتقرا المحادثات مباشرة (قواعد قاعدة البيانات بتسمح بالقراءة بس لصاحب صلاحية المساعد).
- سياسة الخصوصية وجملة تحت خانة الكتابة في المساعد بيقولوا للمستخدم إن المحادثات بتتحفظ.

### الموقع
- موقع تسويقي جديد بالكامل: عنوان واضح، صور حقيقية من التطبيق جوه إطار موبايل، أرقام حقيقية من بيانات التطبيق، عرض تفاعلي للأقسام، 3 خطوات للبدء، الدعوات والنقاط، الباقات، أسئلة شائعة، وفوتر بالروابط.
- بعد الضغط على التحميل بتظهر خطوات تثبيت الـ APK، والتحميلات بتتسجل كحدث (landing_download).
- صورة مشاركة جديدة لما الرابط يتبعت على واتساب وفيسبوك، وبيانات منظمة لمحركات البحث.
- اتشالت صور ومكوّنات قديمة مش مستخدمة (حوالي 2.3 ميجا).

### للمطورين
- اختبارات جديدة: 7 (منها اختبار بيثبت إن انتظار كائن إضافة Capacitor بيعلّق). الإجمالي 192 + 19 قواعد.

## v2.1.0 (Build 210) — 2026-11-18

### لوحة التحكم (إعادة بناء)
- هيكل جديد: قائمة جانبية ثابتة مقسّمة لمجموعات (الرئيسية، المستخدمون والتفاعل، المحتوى والبيانات، الإيرادات، المنتج، النظام)، شريط علوي ثابت فيه اسم الصفحة والبحث والوضع الليلي، ويتطوي على الموبايل. كل الصفحات القديمة موجودة.
- «نظرة عامة» جديدة: إجمالي الحسابات، النشطين (يومي/أسبوعي/شهري)، الجدد مقارنة بالأسبوع اللي قبله، Pro، المتصلين، الإشعارات، رسوم بيانية يومية للحسابات والنشاط (7/30/90 يوم)، طريقة التسجيل، المنصة، الإصدارات، قمع التحويل، وقائمة «يحتاج انتباهك».
- صفحة «المستخدمون»: جدول بحث وترتيب وتصفية (طريقة التسجيل، نشط/خامل/Pro) وتصدير CSV، وفتح ملف المستخدم من أي صف.
- عدد المسجلين بجوجل من Firebase Authentication مباشرة (`/api/admin`)، مع عدّاد للحسابات المحذوفة بدون بيانات شخصية.
- صفحة «المساعد الذكي»: الاستخدام وأسباب الرد الاحتياطي وزمن الرد، والمحادثات المحفوظة — فتح أي محادثة يتطلب كتابة سبب ويتسجل في سجل التدقيق.
- صفحة «الدعوات»: سجل مين دعا مين (جديد)، أكتر الناس دعوة، والنقاط الموزعة.
- صفحة «الإصدارات والتحديثات»: تحديث اختياري/إجباري/بدون إشعار، أقل Build مدعوم، بصمة SHA-256، نص «الجديد في رفيق» عربي وإنجليزي مع معاينة، وزر إشعار الكل بالتحديث.
- أداة «إشعار تجريبي لجهازي» في صفحة الإشعارات.
- إصلاح: سجلات المستخدمين كانت بتتحمل من غير المعرّف، فالبحث وفتح ملف المستخدم مكانش بيشتغل.

### التطبيق
- المساعد الذكي: كان ممكن يفضل «بيكتب» للأبد — دلوقتي كل طلب لـ Gemini له مهلة 12 ثانية والطلب كله 22 ثانية، وفي التطبيق 25 ثانية مع زر «حاول تاني». بقى يفتكر آخر 6 رسائل، بيحفظ المحادثات (على الجهاز وفي الحساب لو داخل بجوجل) مع قائمة محادثات وزر مسح، زر نسخ، أيقونة رفيق كصورة للمساعد، والخلفية مبقتش بتتحرك وانت بتسحب جوه المحادثة.
- الرسوم: إجمالي «100-150» كان بيطلع 100150 — دلوقتي بيتحسب كنطاق (مثلاً 150–200 ج) مع دعم الأرقام العربية و«مجاناً» و«+».
- رسوم جواز السفر اتحدثت كنطاقات مع ذكر المصدرين المتعارضين (يناير وأبريل 2026).
- الإشعارات: كارت واضح أعلى «حسابي» بيعرض الحالة الحقيقية، وطريقة الإصلاح لو مقفولة، و3 أزرار تجربة (صلاة، دوا، فوري) بتقول نجحت ولا ليه فشلت. اتشال الكارت المكرر من آخر الصفحة.
- النوافذ المنبثقة (زي بروفايل عضو في المجتمع) كانت بتفتح أعلى الصفحة بدل مكانك — السبب كان أنيميشن الانتقال، واتصلح لكل الأقسام.
- «اقترح خط مواصلات» بقى زرار أعلى صفحة المواصلات بدل آخرها.
- المظهر: فاتح، غامق، أسود كامل (AMOLED)، وزي الموبايل.
- التحديثات: اختيارية مع «بعدين»، أو إجبارية من الداشبورد، وشاشة «الجديد في رفيق» مرة واحدة بعد التحديث.
- «حسابي» اتقسّم لمجموعات (حسابي، الإشعارات، المظهر واللغة، المساعدة، ادعم رفيق) مع شريط تنقل سريع.

### الموقع
- اسم «رفيق» في أول الصفحة كان غامق على خلفية غامقة — بقى واضح. وزراير الهيدر مبقتش بتتكسر على سطرين في الموبايل.

### للمطورين
- وضع المحاكي المحلي: `npm run emulators` ثم `npm run seed` ثم `npm run dev:emulators` — بيانات تجريبية واقعية ودخول تجريبي للداشبورد بدون لمس الإنتاج.
- اختبارات جديدة: 15 (رسوم، تحديثات، المساعد، التحليلات، النوافذ، الإشعارات، AMOLED، الداشبورد) + 2 لقواعد قاعدة البيانات. الإجمالي 184 + 19 قواعد.

## V2.0.0 (Build 200) + Hotfix 1 — 2026-11-18
- Hotfix 3: اكتشاف موديلات Gemini تلقائياً وإظهار سبب الفشل الحقيقي، معاينة الداشبورد صارت التطبيق الحقيقي، تبسيط اسم «المهام التلقائية»، صفحات SEO ثابتة (50 صفحة) وsitemap، تحديث إصدارات GitHub Actions، والسماح بالـ iframe من نفس الموقع فقط.
- Hotfix 2: تبسيط الموقع (بدون برو/معاينات/FAQ، صور وزر تحميل)، المجتمع (إزالة تكرار «استفسار» وإظهار النقاط بجانب الاسم)، تبويب «الاستماع» (قارئ وسورة وتشغيل تلقائي للتالية)، إصلاح رد الـ AI (حد التوكنز وعرض سبب الفشل)، وذكر مصادر «اسلك» و egyptschools.info.
- إصلاح كراش شاشة الأسرة (`ShieldCheck` و`FIRST_AID_GUIDES`) وزر تفعيل الإشعارات (`requestAllNotificationPermissions` و`perm` كحالة React).
- كاش Service Worker: `rafeeq-v2_000-app` مع تنظيف كاش 1.7 (كاش المصحف مستقل).
- الأتمتة: المهام غير المنفذة تظهر `not_implemented` بدل نجاح وهمي، والفشل يظهر `local_fallback` أو `unavailable`، ومنع التسجيل المزدوج، وإزالة تنبيه الحصة غير القابل للوصول.
- المصداقية: حذف الشهادات الافتراضية، وترقية المجتمع صارت «إرسال للمراجعة التحريرية» بدون FAQ رسمية تلقائية.
- القبلة: حساب من موقع المستخدم عند الطلب (القاهرة افتراضي معلن).
- الاختبارات: 164/164 + ESLint نظيف.

## [1.8.0-phase1] - 2026-11-18
### Phase 0 (Audit) & Phase 1 (Stability & Foundation)
- **Audit Docs (`docs/`):** Added `PRE_IMPLEMENTATION_AUDIT.md`, `EXISTING_FEATURES_MATRIX.md`, `API_LICENSE_AUDIT.md`, `SECURITY_REVIEW.md`, `IMPLEMENTATION_PLAN.md`, `TEST_REPORT.md`, `API_SOURCES.md`, and `IMPLEMENTATION_NOTES.md`.
- **Location Foundation:** Added `src/utils/placesSchema.js` (18-field schema, freshness badges, Arabic+Haversine duplicate detector) and `src/utils/locationProviders.js` (OSM/Nominatim/OSRM provider abstraction with throttling, caching, and offline fallback).
- **Security & Cost Hardening:** Fixed `auditLogs` -> `auditLog` mismatch in `src/Admin.jsx`; added prompt-injection sanitization & 6h response caching in `api/ai.js`; added `ai_` rate-limit cleanup in `api/account.js`.
- **Design System Foundation:** Added semantic tokens (`--c-success`, `--c-warning`, `--c-danger`, `--c-info`, `--r-card`, `--r-pill`) in `src/index.css` and `OfflineBanner`/`FreshnessBadge`/`SectionCard` in `src/components/ui/StateViews.jsx`.
- **Tests:** 155 / 155 passing (`tests/v1_8_0_phase1.test.mjs`).

# سجل تغييرات رفيق (Rafeeq Changelog)

## V1.7.0 — Global Release (نوفمبر 2026 · Build 174)
1. **تطوير المصحف الشريف (`src/utils/mushafCache.js`, `src/components/Worship.jsx`, `src/data/worship.js`)**:
   - إصلاح جذري لمشكلة تلف الكاش بين ملفات `image/png` و `image/svg+xml` وعرض صفحات مصحف المدينة المنورة المصوّرة بدقة عالية متمركزة في منتصف الشاشة بدون أي قص في الهوامش الجانبية.
   - إضافة **التلاوة آية بآية من الصفحة الحالية** (`EveryAyah %03d%03d.mp3` لـ 8 قراء معتمدين: الحصري، المنشاوي، عبد الباسط، العفاسي، ماهر المعيقلي، السديس، ياسر الدوسري، أبو بكر الشاطري) مع الانتقال التلقائي للآية التالية وقلب الصفحة تلقائياً عند انتهاء الصفحة، بالإضافة لخيار تلاوة السورة كاملة.
   - إضافة نافذة **التفسير التفاعلي (`التفسير الميسر` لمجمع الملك فهد + `تفسير الجلالين`)** لكل صفحة مع الحفظ الأوفلاين والاستماع لأي آية بضغطة زر، و3 أوضاع للقراءة (نهاري كريمي، ورقي مصحف المدينة، وليلي مريح للعين).
2. **توسعة قسم المواصلات والقطارات من الهندسة العكسية لتطبيق «اسلك» (`src/data/transit.js`, `src/components/Transit.jsx`)**:
   - إضافة جميع محطات القطار الكهربائي الخفيف (`قطار العاصمة LRT` — 13 محطة)، ومونوريل شرق النيل (24 محطة)، ومونوريل غرب النيل (13 محطة) مع حاسبة تفاعلية للمسار والتذكرة.
   - إضافة حاسبة الأتوبيس الترددي الدائري (`BRT` — 30 محطة و7 شرائح أسعار من 5 إلى 35 ج.م)، وتوسعة محطات وقطارات سكك حديد مصر (22 محطة رئيسية + فلتر درجات تالجو / VIP / ثالثة مكيفة / تهوية / نوم)، وجداول الاشتراكات الرسمية (شهري، ربع سنوي 3 شهور، وسنوي للجمهور والطلاب وكبار السن وأصحاب الهمم)، وسجل مصاريف المشاوير الشخصي.
3. **تطوير قسم الأسرة وصحة الطفل بوحي من تطبيق `Jojo: Child Health Records` (`src/components/Family.jsx`, `src/data/family.js`)**:
   - إضافة **الخط الزمني الموحد للحرارة والجرعات (`سجل الحرارة والأدوية`)** مع تذكير اختياري لإعادة قياس الحرارة.
   - تطوير سجل الأدوية والروشتات ليدعم اسم الطبيب المعالج والتشخيص مع الإكمال التلقائي (`Autocomplete`)، ونمط **«مستمر يومياً (فيتامين / مكمل غذائي)»** مع زر إيقاف في أي وقت، وقوالب سريعة جاهزة.
   - دعم تدوين تاريخ أخذ التطعيم الفعلي وملاحظات مكتب الصحة/رقم التشغيلة، وإرفاق صورة تقرير التحاليل محلياً على الجهاز.
4. **تطوير الداشبورد ومركز الأتمتة واستخراج البيانات الذكي (`src/Admin.jsx`, `src/AdminRadar.jsx`, `api/radar.js`)**:
   - بناء **مركز الأتمتة واستخراج البيانات الذكي من الإنترنت** لـ 6 قطاعات (المصالح الحكومية، المواصلات والخطوط الجديدة، القطارات، الأسرة والطفل، المدارس، والنصائح اليومية) مع استخراج مهيكل من أي رابط ويب أو جدول خارجي إلى طابور المراجعة والاعتماد بضغطة زر.
   - توحيد دالة حفظ الإعدادات وإزالة تكرار إعدادات الويب سايت وإضافة عارض سجل التدقيق (`Audit Logs`).
5. **الهوية البصرية v2.0 والأفاتارات والإشعارات (`src/index.css`, `src/utils/communityProfile.js`, `src/components/AvatarSvg.jsx`, `src/utils/notificationPrefs.js`)**:
   - تطبيق لوحة ألوان `Brand Palette v2.0` (`#F4F7F6` Crisp Porcelain) وإلغاء التوهج الوردي الفاقع للاسم واستبداله بستايل برو معدني راقٍ، وإضافة 3 ثيمات جديدة و6 أفاتارات فيكتور مصرية/تراثية ومهنية جديدة.
   - ترقية قنوات إشعارات الأندرويد الصوتية إلى `v6`/`v7` مع حذف القنوات القديمة تلقائياً واستعادة ملفات `.github/workflows/android-apk.yml`.

## V1.6.9 (Build 173)
- **أصوات الصلاة والنغمات**: استبدال تسجيلات الصلوات الخمس بنسخ أوضح، ورفع قنوات Android إلى `v5` للصلاة و`v6` لنغمات التطبيق حتى تصل للمستخدمين القدامى.
- **النغمة الافتراضية للموبايل**: خيار صريح بدون `sound` مخصص في القناة `rafeeq_family_default_v2`؛ إشعارات الأسرة تستخدم نغمة المستخدم المختارة.
- **المصحف**: وضع قراءة ليلي (يحفظ التفضيل)، زر «كمّل من هنا» أوضح، عدّاد الصفحات المحفوظة أوفلاين، وذكر مصدر مصحف المدينة.
- **الهوية البصرية والتسويق**: حزمة `docs/BRAND_IDENTITY_KIT.md` (ألوان، شعار، نبرة، بوستات، SEO checklist).
- **الموقع والـ SEO**: ميتا Open Graph/Twitter/كلمات مفتاحية/canonical، وبانر إخلاء مسؤولية ثابت (غير رسمي) في صفحة الهبوط.
- **التوثيق**: تحديث `docs/AUDIO_ASSETS.md` و`version.json` و`manifest.json`.

## V1.6.7 (Build 171)
- **النغمات الـ 6 وتنبيهات الصلاة**: استبدال النغمات القديمة بـ 5 نغمات واضحة (`نغمة 1` إلى `نغمة 5`) + النغمة الافتراضية للموبايل، وتوحيد نصوص تنبيهات الصلاة في `حسابي`.
- **إصلاح صفحات المصحف و`ErrorBoundary`**: إزالة القص الجانبي لـ SVG المصحف (`mushafCache.js`) وإظهار تفاصيل أي خطأ داخل `ErrorBoundary`.
- **تنسيق احترافي شامل للواجهات**: إصلاح هيدر المجتمع (`Community.jsx`)، إزالة الزر المكرر في `Family.jsx`، ضبط بادج المحطات في `Transit.jsx`، وزيادة الهامش السفلي (`pb-28`).
- **البيانات والمستورد الموحد والـ AI**: دمج 47 خط نقل جماعي بالقاهرة و5 مدارس دولية و12 إرشاداً أسرياً، وإضافة مستورد JSON موحد ذكي + زر فحص اتصال Gemini في الداشبورد.

## V1.6.6 (Build 170)
- **أصوات الصلوات الخمس والنغمات**: دمج تسجيلات الصلوات الخمس (`prayer_fajr.mp3`..`prayer_isha.mp3`) بقنوات أندرويد مستقلة، وإضافة 4 نغمات إشعارات (`rafeeq_chime`, `rafeeq_bell`, `rafeeq_soft`, `rafeeq_pulse`) مع خيار نغمة الموبايل الافتراضية.
- **إعادة تنظيم الداشبورد**: فصل المدارس عن الإعدادات العامة، وإضافة تبويبات مستقلة لـ **الويب سايت** و**الأذان والنغمات** و**الأسرة والخزنة** مع تحكم كامل في كل الأصوات والنغمات من الداشبورد.
- **إصلاح GitHub Actions (`EINTEGRITY`)**: إزالة كاش npm المعطوب وتنظيف الكاش قبل `npm install`.

## V1.6.5 (Build 169)
- **فصل مسار Google Play عن النشر المباشر**: استخراج `app-release.aab` نظيف بدون `REQUEST_INSTALL_PACKAGES` للمتجر، واستخراج `rafeeq.apk` بالتحديث الداخلي للنشر المباشر.
- **الأصوات والإشعارات**: إضافة نغمة رفيق المميزة (`rafeeq_chime.mp3`) ونغمة تنبيه الصلاة الهادئة (`prayer_alert.mp3`) مع إمكانية التبديل بينها وبين نغمة الموبايل الافتراضية، وإزالة الاعتماد على التحميل الخارجي أثناء البناء.
- **رعاية الأسرة والخزنة والمواصلات**: إضافة بطاقة الصحة والأدوية كصورة PNG للمشاركة في `Family.jsx`، وتصدير/استيراد نسخة احتياطية مشفّرة في `Vault.jsx`، وحفظ آخر 3 مشاوير مترو في `Transit.jsx`.
- **البحث الشامل والأمان والداشبورد**: توسيع البحث الشامل في الرئيسية (مواقف الميكروباص والطوارئ)، وتطبيق سقف النقاط اليومي على اللايكات المستلمة في `api/community.js`، وإضافة شريط ملخص اليوم في الداشبورد.

## V1.6.4.8 (Build 168)
- **إصلاح تشغيل الأندرويد (APK)**: إصلاح توليد `MainActivity.java` في `.github/workflows/android-apk.yml` بحيث لا يُمسح أثناء البناء، وضمان تسجيل `ApkInstallerPlugin`.
- **إصلاح قسم المواصلات (`Transit.jsx`)**: إصلاح خطأ التهيئة (`allMetro` TDZ) وحماية مصفوفة الخطوط للبيانات السحابية.
- **مساعد رفيق الذكي (`AiAssistant.jsx`)**: إعادة تصميم الواجهة بالكامل إلى شات عصري شبيه بماسنجر متجاوب على الموبايل والديسكتوب.
- **التحكم الكامل في الويب سايت من الداشبورد**: إضافة تحكم شامل في نصوص الموقع، الشارة، شريط الإعلان، إظهار/إخفاء الأقسام، وأسعار باقة Pro من تبويب الإعدادات.

## V1.6.4.7 (Build 167)
- **الأسرة والأطفال**: ربط إرشادات الأطفال بالسحابة (`familyGuides`) مع أداة استيراد وحذف JSON في الداشبورد، وتصحيح تنبيه الحرارة العاجل للرضع أقل من 3 شهور (≥38°م).

## V1.6.4.6 (Build 166)
- **التحديث التلقائي داخل التطبيق**: إضافة `apkUrl` الثابت في `public/version.json` لرابط `rafeeq.apk` على GitHub Releases.
- **تأمين المساعد الذكي (`api/ai.js`)**: جلب سياق الخدمات من Firestore على السيرفر مباشرة، إضافة سقف يومي عام لحماية حصة Gemini، اعتماد IP للضيوف، وإضافة تنبيه خصوصية تحت خانة السؤال وفي سياسة الخصوصية.
- **الأمان والتوثيق**: تحديث `.gitignore` لحماية ملفات البيئة والمفاتيح السرية، وتحديث `sw.js` و`PROJECT_STATUS.md`.

## V1.6.4 (Build 164)
- **صلاتك والمواقيت**: فتح تبويب صلاتك افتراضياً على **المواقيت**، ونقل شريط الوقت المتبقي والـ GPS من المصحف إلى المواقيت مع تنسيق اللون حسب الثيم النشط.
- **الريفيرال ومشاركة التطبيق**: إظهار كود الدعوة الفريد وزرار مشاركة التطبيق لكل الحسابات في تبويب حسابي، وإضافة عدد الدعوات والمدعو منه في **ملف المستخدم** بالداشبورد وربطه بالتذاكر.
- **المواصلات والبيانات السحابية**: إظهار تبويبات المواصلات في صفين بدون سلايدر، إصلاح لون زر `اسأل مجرّب`، توسيع خطوط القطارات والسوبر جيت والنقل العام، وإتاحة استيراد/حذف بيانات المواصلات (JSON) عن بُعد من الداشبورد.
- **الإعدادات والويبسايت والأطفال**: إصلاح تخطيط قائمة المؤذن و`استماع`، تنقية أسماء المؤذنين، إضافة 6 أفاتارات مجانية، تنظيف نصوص الويبسايت وترجمة الأسئلة الشائعة، وتوسيع إرشادات الأطفال.

# Changelog

## [1.6.0] - 2026-11-17 (Build 160)
- Enforced English digits (`0-9` & `ar-EG-u-nu-latn`) across the entire app.
- Fixed `Worship.jsx` crash (`getFastingReminder` argument order).
- Added unique Referral Code (`RFQ...`) card in Profile & onboarding, plus Community Admin indicator & public tag (`مشرف المجتمع`).
- Cleaned Profile glow, separated rank & points badges, added emojis across Profile and Transit tabs, removed stale counts from Landing & SubscriptionCard, and added 24-48h Pro activation + Refund policy in Privacy/Terms.

## [1.5.0] - 2026-11-17 (Build 150)
### Security & Stability
- Fixed React Rules-of-Hooks order in `Vault.jsx` (moved expiry `useEffect` before early returns).
- Replaced wildcard `Access-Control-Allow-Origin: *` across all 11 APIs with strict allowlist (`api/_cors.js`) covering Web, Vercel previews, and Capacitor Android (`capacitor://localhost`, `http://localhost`, `https://localhost`).
- Updated `firestore.rules` for `pointsLedger`, `aiUsageLogs`, `aiNotificationBank`, `intercityData`, and granular `payments` permissions.
- Added `.env.example` with placeholder values only.

### Adhan & Notifications
- Upgraded `notificationPrefs.js` and `.github/workflows/android-apk.yml` to bundle real Adhan recordings plus 11-second 2-takbirat cuts (`ffmpeg`) with dedicated Android channels for both full and takbirat styles.

### Points, Payments & Grounded AI
- Unified community points with `pointsLedger`, configurable `communityPointsRules` in Dashboard, zero Dislike deduction (`dislike: 0`), and required admin reason.
- Added `isTest` flag and full payment status workflow (`pending`, `processing`, `completed`, `trial`, `refunded`, `cancelled`, `failed`) with `proAuditLogs` via `admin_update_payment`.
- Hardened `api/ai.js` (`buildSafeGeminiPrompt`, `guestKeyFromReq`, atomic `updateTime` quota reservation, `aiUsageLogs` telemetry) and hid floating AI button in Vault and Worship tabs.

### Visuals, Datasets & Play Store Readiness
- Added OLED Pure Black dark mode (`data-oled="true"`), Canva-inspired Pro/Free badges, and Pro frame animations.
- Expanded `profanityFilter.js`, `services.js`, `schools.js`, `family.js` (`PARENTING_TIPS`), and added `INTERCITY_BUSES` (Go Bus, Blue Bus, SuperJet, East Delta, West Delta, Golden Horse) + remote `intercityData` sync.
- Added `public/robots.txt` and `public/sitemap.xml`.

## V2.0.1 (Build 201) — 2026-11-18

### Notifications & reliability
- Added a consistent in-app notification onboarding prompt for Android and supported web browsers after the first-run disclaimer.
- Android permission requests now happen from the explicit user action; already-denied permissions show actionable settings guidance instead of silently requesting again.
- Fixed the Profile notification activation path: web now completes Firebase Cloud Messaging token registration instead of only requesting browser permission.
- Added a shared notification-permission status check so Android status is not inferred from the WebView Notification API. Background schedulers no longer trigger permission prompts unexpectedly; only explicit user actions request access. Startup prayer reminders are restored only after permission is granted.
- Family and document-vault reminder master switches now cancel their existing scheduled reminders when disabled.
- Added progress, disabled/loading states, and actionable error feedback to notification activation and test controls.
- Test notifications now clear their previous scheduled ID before rescheduling, preventing stale/colliding test entries.
- Added HTTPS/service-worker capability checks for browser push and aligned the Firebase messaging service worker SDK with the app's Firebase version.
- Added notification-click handling to return users to Rafeeq.
- Fixed Admin broadcast batching: the previous loop could repeat a full broadcast once per 100-token chunk. Broadcast-all now calls the server endpoint once; targeted notifications remain chunked by UID.

### Validation notes
- Automated Node tests: 159 existing tests passed, plus 9 release-hotfix checks passed (168 total). The ESLint-spawning check and Vite production build could not run because npm dependency installation timed out in this environment.
- A real Android device/emulator and deployed Firebase/Vercel environment are still required to verify OS permission dialogs, scheduled delivery, FCM delivery, and lock-screen behavior.
