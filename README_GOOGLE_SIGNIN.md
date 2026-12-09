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
4. في **Debug signing certificate SHA-1** مش هتلاقي بصمة جاهزة في المشروع: مفيش ملف `android-debug.keystore` ولا مفتاح debug متحفوظ في الريبو، وأندرويد بيعمل مفتاح debug لوحده على كل جهاز أول بناء في `~/.android/debug.keystore`، فبصمته بتختلف من جهاز لجهاز. لو عايز تسجّل دخول من نسخة debug، اطبع بصمة جهازك:
   `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`
   وخد سطر **SHA1** اللي بيطلع والصقه في الكونسول. (البصمة القديمة اللي كانت مكتوبة هنا — `43:4E:E6:…:3D:D0` — مش مسجّلة في المشروع ولا في الكونسول، ومش بتاعة أي مفتاح موجود، فمتستخدمهاش.)
5. اضغط **Register app** ثم نزّل ملف **google-services.json**.
6. لو عملت أي تغيير بعد كده في الـSHA (خطوة 3 تحت)، نزّل الملف تاني من نفس الصفحة، لأن الملف لازم يبقى أحدث نسخة.

## 3) حط الملف في المشروع
- حط `google-services.json` في **أول مجلد المشروع** جنب `package.json` (مش جوه src ولا public).
- ارفع المشروع على GitHub زي العادة، وشغّل **Build Android APK** من تبويب Actions.
- الـworkflow بينسخ الملف لوحده جوه مشروع الأندرويد. لو الملف مش موجود هتلاقي تحذير واضح في اللوج بدل ما البناء يفشل في صمت.

## 4) بصمة نسخة الـRelease
مفتاح الـrelease المسجّل حالياً في المشروع (المشروع **rafeeq-22196** ← تطبيق `eg.rafeeq.app`) هو نفسه اللي وقّع الـAPK المنشور:
- SHA-1: `FC:79:06:53:BA:1E:68:99:29:A0:66:76:45:10:15:FA:5C:0F:85:33`
- SHA-256: `8B:B2:C3:5B:77:9B:56:AA:6C:19:57:83:1A:B1:2E:D1:1A:EF:40:86:5D:FE:B7:92:94:F9:42:CD:B3:D5:3C:73`

نفس الـSHA-256 موجود في `android-src/release-signer.sha256` وفي `public/.well-known/assetlinks.json`. لو غيّرت مفتاح التوقيع، لازم تسجّل البصمة الجديدة من **Project settings** ثم **Your apps** ثم **Add fingerprint**، وتحدّث الملفين دول. ولو نشرت على جوجل بلاي، أضف كمان بصمة **App signing** من Play Console.

مهم: `google-services.json` مفيهوش أي بصمات (كل الـ`oauth_client` فيه من غير `certificate_hash`)، فمتعتمدش عليه في الموضوع ده — الربط الفعلي بيتم من البصمات المسجّلة في الكونسول.

## 5) جرّب
- ثبّت الـAPK، افتح **حسابي**، واضغط **المتابعة بجوجل**. لازم تظهر شاشة اختيار حساب جوجل.
- لو فشل الدخول، الشاشة بتقول السبب وتحته كود قصير:
  - `auth/popup-blocked` أو `auth/popup-closed-by-user`: المشكلة في المتصفح، مش في الإعدادات.
  - `auth/unauthorized-domain`: بتجرّب من دومين مش مسجّل (زي `127.0.0.1` بدل `localhost`)؛ سجّله أو افتح من التطبيق.
  - `auth/developer-error` أو `ApiException: 10`: بصمة الشهادة مش مسجّلة أو ملف `google-services.json` قديم أو مش موجود.
  - `auth/native-sign-in-unavailable`: النسخة مش فيها بلجن الدخول؛ نزّل آخر تحديث.

## مهم: انشر قواعد Firestore الجديدة
تعديلات الأمان في `firestore.rules` مش بتشتغل غير لما تنشرها:
Firebase Console ثم **Firestore Database** ثم **Rules** ثم الصق محتوى الملف ثم **Publish**.
