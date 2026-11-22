> Current source: 2.10.8/build300, unpublished. Last verified public release: 2.10.7/build299. See [current launch readiness](LAUNCH_READINESS.md) and [local content-editor candidate](docs/LOCAL_CONTENT_EDITOR_CANDIDATE.md). The older release notes below are historical and must not be used as current release status or permission to deploy.

# حالة النشر

- آخر APK عام اتتحقق من حزمته وشهادته هو v2.8.0 (Build 280). [التحميل الرسمي](https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk)
- سجل المالك أكد نجاح بناء وتوقيع ورفع الـArtifact الخاص في آخر تشغيل معروض، وفشل قبل تثبيت الترقية عند إقلاع المحاكي. المسار اتعدّل لفصل تشخيص الإقلاع عن الاختبار. بوابة النشر تتطلب نجاح اختبار APK الموقّع فوق العام وقراءة علامة خاصة بعد التثبيت. [تشغيلات Android من main](https://github.com/iamahmedgamal/Rafeeq/actions/workflows/android-apk.yml?query=branch%3Amain)
- بيئة التنفيذ رجّعت 403 من GitHub Actions وVercel، وتعذّر تنزيل الـArtifact الخاص والتحقق من التشغيل الجديد. المالك يقدر يراجع خطوة إقلاع المحاكي وخطوة اختبار الترقية، أو ينزّل الـArtifact الموقّع من صفحة التشغيل لو الإقلاع فشل.
- فهارس الإنتاج وقواعد Firebase وعدد السجلات ونسخة Vercel المنشورة لسه محتاجين تأكيد بحساب مصرح. مفيش كتابة على Firebase الإنتاجي من الجلسة.
