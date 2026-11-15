# رفيق (Rafeeq) — v9.0

تطبيق PWA مجاني وغير رسمي، مع إعدادات جاهزة لتغليفه كـ Android APK عبر Capacitor لتسهيل المصالح الحكومية والحياة اليومية في مصر.

## البوابات المتاحة
1. **الخدمات الحكومية** (18 خدمة + إحداثيات المكاتب + بلاغات الأخطاء).
2. **المواصلات** (89 محطة مترو عاملة + الخط الرابع، القطار الخفيف LRT، المونوريل، والسكك الحديدية).
3. **الأسرة** (تطعيمات وزارة الصحة وVACSERA، أدوية وجرعات يدوية وتذكيرات، نمو، تحاليل، أسئلة وأجوبة).
4. **العبادات** (المصحف بالرسم العثماني الموثوق، مواقيت الصلاة، متابعة صلوات الأطفال، الأذكار، إذاعة القرآن).
5. **الخزنة المحلية** (حفظ المستندات محلياً على الجهاز بقفل PIN/بصمة مع علامة مائية).
6. **المدارس** (بوابات التقديم الرسمية + مدارس النيل واليابانية وSTEM بالإحداثيات).
7. **الأهداف والإنجازات** لمتابعة الخطط الشخصية محلياً على الجهاز.
8. **المصريين بالخارج** (إحداثيات 10 بعثات دبلوماسية + مواقيت الصلاة + الروابط الرسمية).
9. **لوحة الإدارة (`/#admin`)** (إحصائيات، تذاكر وخدمة عملاء، بحث المستخدمين، رسائل وإشعارات، صلاحيات المشرفين).

## التشغيل والرفع
1. محلياً: `npm install && npm run build` (أو ارفع المشروع مباشرة على GitHub المتصل بـ Vercel، Framework: Vite).
2. Firebase Console:
   - Authentication > Sign-in method: فعّل Google وAnonymous، وأضف نطاق Vercel في Authorized domains.
   - Firestore Database > Rules: انسخ محتوى `firestore.rules` واضغط Publish.
   - عند أول نشر: افتح `/#admin` ثم تبويب "الخدمات" واضغط "رفع الخدمات الأساسية".
3. تفعيل إشعارات Push المجانية (اختياري):
   - في Firebase Console > Project Settings > Cloud Messaging: أنشئ Web Push certificate وضع المفتاح في `VAPID_KEY` داخل `src/config.js`.
   - في Vercel > Settings > Environment Variables: أضف `FIREBASE_SERVICE_ACCOUNT` (محتوى JSON لحساب الخدمة من Firebase) ليتم الإرسال عبر `/api/notify`.


## Rafeeq v9.0

This release uses the approved Option 1 R-path logo, Alexandria typography, a responsive public landing page, and a local goals/achievements area. See `PROJECT_SUMMARY_v9_0.md`, `RAFEEQ_BRAND_GUIDE_v9.md`, and `RELEASE_NOTES_v9_0.md` for the release details and validation limitations.

### Local setup

```bash
npm ci
npm run dev
```

Production bundle check:

```bash
npm run build
```
