# تفعيل "المتابعة بجوجل" (مرة واحدة بس)

الكود جاهز. الباقي إعدادات من لوحة Firebase بإيدك، وكلها مجانية.

## 1) تفعيل جوجل في Firebase
1. افتح Firebase Console واختار مشروع **rafeeq-22196**.
2. من القايمة: **Authentication** ثم **Sign-in method**.
3. اضغط **Google**، فعّله **Enable**، واختار إيميلك في "Support email"، ثم **Save**.
4. من **Authentication** ثم **Settings** ثم **Authorized domains**: اتأكد إن دومين موقعك على Vercel موجود (مثلاً `xxxx.vercel.app`). لو مش موجود اضغط **Add domain**.

## 2) تسجيل تطبيق الأندرويد (ده اللي بيخلي الزرار يشتغل جوه الـAPK)
1. من **Project settings** (ترس فوق شمال) ثم **General** ثم **Your apps**.
2. اضغط **Add app** واختار أيقونة **Android**.
3. في **Android package name** اكتب بالظبط: `eg.rafeeq.app`
4. في **Debug signing certificate SHA-1** الصق السطر ده:
   `43:4E:E6:95:79:0B:AA:15:34:1F:D2:92:14:89:0E:CE:B6:EA:3D:D0`
   (ده بصمة مفتاح الـdebug الثابت اللي جوه المشروع في ملف `android-debug.keystore`، فمش هتتغير مع كل بناء.)
5. اضغط **Register app** ثم نزّل ملف **google-services.json**.
6. لو عملت أي تغيير بعد كده في الـSHA (خطوة 3 تحت)، نزّل الملف تاني من نفس الصفحة، لأن الملف لازم يبقى أحدث نسخة.

## 3) حط الملف في المشروع
- حط `google-services.json` في **أول مجلد المشروع** جنب `package.json` (مش جوه src ولا public).
- ارفع المشروع على GitHub زي العادة، وشغّل **Build Android APK** من تبويب Actions.
- الـworkflow بينسخ الملف لوحده جوه مشروع الأندرويد. لو الملف مش موجود هتلاقي تحذير واضح في اللوج بدل ما البناء يفشل في صمت.

## 4) لو بتبني نسخة Release موقّعة بمفتاحك (الـSecrets)
بصمة المفتاح ده غير بصمة الـdebug. أضفها هي كمان في Firebase: **Project settings** ثم **Your apps** ثم **Add fingerprint**. ولو نشرت على جوجل بلاي، أضف كمان بصمة **App signing** من Play Console.

## 5) جرّب
- ثبّت الـAPK، افتح **حسابي**، واضغط **المتابعة بجوجل**. لازم تظهر شاشة اختيار حساب جوجل.
- لو ظهرت رسالة "إعداد الدخول بجوجل ناقص": يبقى غالباً الـSHA-1 غلط أو ملف google-services.json قديم أو مش موجود.

## مهم: انشر قواعد Firestore الجديدة
تعديلات الأمان في `firestore.rules` مش بتشتغل غير لما تنشرها:
Firebase Console ثم **Firestore Database** ثم **Rules** ثم الصق محتوى الملف ثم **Publish**.
