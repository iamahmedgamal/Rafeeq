> Current status: see [docs/CURRENT_STATUS.md](docs/CURRENT_STATUS.md) (build 349, 2.10.23). The 2.10.8/build300 line that used to be here is out of date. See [current launch readiness](LAUNCH_READINESS.md) and [local content-editor candidate](docs/LOCAL_CONTENT_EDITOR_CANDIDATE.md). The older release notes below are historical and must not be used as current release status or permission to deploy.

# رفيق (Rafeeq) — v2.0.1 (Build 201) (Build 120)

تطبيق PWA + Android APK (عبر Capacitor 6) مجاني وغير رسمي لتسهيل الخدمات الحكومية، المواصلات، متابعة الأسرة، العبادات، والخزنة المحلية في مصر — بدعم كامل للغة العربية (RTL) والإنجليزية (LTR) والوضع الليلي والنهاري.

## الأقسام الرئيسية
1. **الخدمات الحكومية (`Services`)**: 21 خدمة حكومية + 14 رقم طوارئ + خرائط ومواقع المكاتب (`places.js`) + حاسبة الفواتير + بلاغات الأخطاء.
2. **المواصلات (`Transit`)**: 99 محطة مترو + 30 محطة BRT + القطار الخفيف LRT والمونوريل + السكك الحديدية + خطوط المواصلات المجتمعية (`CommunityTransit`).
3. **الأسرة (`Family`)**: الملف الشخصي الافتراضي + متابعة الأطفال والتطعيمات والأدوية + الأسرة المشتركة (`Family Pro`).
4. **العبادات (`Worship`)**: المصحف بالرسم العثماني مع التحميل المسبق للعمل أوفلاين (`mushafCache.js`)، مواقيت الصلاة، بوصلة القبلة، المسبحة، 61 ذِكر، وإذاعة القرآن الكريم.
5. **الخزنة المحلية (`Vault`)**: حفظ المستندات محلياً بقفل PIN / بصمة مع علامة مائية.
6. **المدارس (`Schools`)**: 14 مدرسة ونموذج + 15 بوابة تقديم رسمية.
7. **المصريون بالخارج (`Abroad`)**: إحداثيات البعثات الدبلوماسية ومواقيت الصلاة والروابط الرسمية.
8. **لوحة الإدارة (`/#admin`)**: إحصائيات، تذاكر دعم، رادار التغييرات الحكومية، إدارة الأكواد والاشتراكات، الإشعارات، وصلاحيات المشرفين.

## التشغيل المحلي (Local Setup)
```bash
cp .env.example .env
npm install
npm run dev
```

فحص البناء للإنتاج:
```bash
npm run build
```

تشغيل الفحص والاختبارات:
```bash
npm run lint
npm test              # اختبارات الوحدة واختبارات أمان الخادم
npm run test:rules    # اختبارات قواعد Firestore على المحاكي (تحتاج Java 11+)
```

> **PAGE_ROUTES**: أي صفحة عامة جديدة لازم تُضاف إلى `PAGE_ROUTES` في `functions/_middleware.js`، وإلا رجعت 404 على Cloudflare Pages. `tests/pagesMiddleware.test.mjs` بيفشل لو صفحة مولّدة ناقصة من القائمة.

خطوات النشر والإعداد راجع `README_APK.md` و`docs/NOTIFICATION_QA.md` و`docs/RELEASE_READINESS.md`.

## النشر والأمان (Firebase & Vercel)
- **Vercel Serverless Endpoints (`api/`)**:
  - `POST /api/family`: قبول دعوات الأسرة بشكل ذري عبر Admin SDK والتحقق من صلاحية الدعوة ومنع تكرار العضوية.
  - `POST /api/transit`: تصويت وبلاغات خطوط المواصلات المجتمعية بشكل ذري مع منع التكرار وحدود الطلبات.
  - `POST /api/promo`: تفعيل أكواد الخصم واشتراكات Pro بحدود طلبات دائمة في Firestore (`rateLimits/promo_${uid}`).
  - `GET /api/radar`: رادار التغييرات الحكومية باستخدام سجل المصادر الموثوقة (`VERIFIED_SOURCES`) والتحقق من النطاق.
  - `POST /api/account`: حذف الحساب بالكامل (حساب الدخول وكل البيانات السحابية المرتبطة).
  - `POST /api/notify`, `GET /api/health`, `GET /api/ip`.
- **متغيرات البيئة**: راجع `.env.example` (لا تضع أي مفاتيح سرية أو ملفات `service_account` داخل الكود أو المستودع).
- **Firestore Rules**: انسخ محتوى `firestore.rules` إلى Firebase Console > Firestore Database > Rules واضغط Publish.
- **التأكد إن النشر نزل (build-info.json)**: `build-info.json` بيتبعت من كاش الحافة على كلاودفلير، فالقراءة العادية ممكن ترجّع **النسخة اللي قبلها** لدقايق بعد ما الجديد يبقى لايف — ده بيخلّي بناء نزل يبان كأنه ما نزلش (٢٠ ديسمبر ٢٠٢٦). أي قياس للـsha لازم يكون بـcache-buster:
  `curl -s "https://rafeeq-eg.pages.dev/build-info.json?_=$(date +%s)"`
  و`scripts/check-deploy.mjs` بيقراه كده (`freshInfo`)، فشيك النشر بيقيس اللي مخدوم فعلًا مش نسخة مخزّنة.

## بناء تطبيق Android (APK)
- يتم البناء عبر GitHub Actions (`.github/workflows/android-apk.yml`) باستخدام `npm install` و`npm run build` و`npx cap sync android` وGradle.
- **ملاحظة العمل أوفلاين**: يعتمد المصحف أوفلاين على Cache Storage (`rafeeq-mushaf-v12_1`) بإصدار CDN مثبت (`v1.0.0`) مع معالجة امتلاء المساحة (`QuotaExceededError`).
- **القيود المعروفة**: لا تتوفر بيئة Firebase Emulator أو Android SDK داخل بيئة الاختبار الآلي المعزولة؛ اختبارات Node تغطي المنطق الخلفي وقواعد التحقق من البيانات وحماية القواعد.

## الملفات المتولّدة (Generated files)

- **أي ملف متولّد محفوظ في الريبو لازم يكون له فحص بيقارنه بتوليد جديد. ملف متولّد من غير فحص = ملف هيكدب بعد أسبوع.**
- `public/**` → `npm run check:generated` · `src/data/dataAuditReport.generated.js` → `npm run check:audit`.
- الفحص بيتشغّل **قبل** المولّد في `prebuild`. لو المولّد اشتغل الأول بيكتب الملف من جديد ويمسح الأثر اللي الفحص موجود عشان يلاقيه.
- **أي كارت خدمة فيه رقم لازم يكون معاه رابط للمصدر اللي بيقول الرقم.** لو الرقمين من مصدرين، يبقى المصدرين. `audit:data` بيحذّر على خدمة من غير رابط (`service_missing_link`) وعلى سطر رسم من غير مصدر (`fee_without_source_link`)، والاتنين لازم يكونوا صفر.

## التحقق من ملف على GitHub

**ملف على `main` مايتحكمش عليه من `raw.githubusercontent.com` — بيرجّع كاش قديم. التحقق من الـcontents API ومعاه إثبات الـsha، وملف الوركفلو بيتفحص YAML + `node --check` للسكريبت اللي جواه، وبعد الدفع بيتشغّل يدوي ويتقرا الـrun.** الخطوات بالتفصيل في `docs/verifying-github-files.md`.

## خطة التطوير والاستمرارية

راجع `UPGRADE_MASTER_PLAN.md` للخطة المعتمدة ومراحل التطوير ومعايير الجودة، و`docs/RELEASE_READINESS.md` لحدود الاختبارات والتحقق.

Rafeeq v2.8.1 — Build 281

مراجعة النسخة الحالية: [جاهزية الإطلاق](LAUNCH_READINESS.md) · [تغطية البيانات](DATA_COVERAGE.md) · [حالة النشر](DEPLOYMENT_STATUS.md) · [النقاط المفتوحة](KNOWN_LIMITATIONS.md).
<!-- redeploy-trigger 2026-11-26T18:15+02:00: no content change; forces a production build to publish main -->
