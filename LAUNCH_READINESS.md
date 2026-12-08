# رفيق: حالة المصدر غير المنشور، 22 نوفمبر 2026

## المنشور والمصدر الجديد

- آخر فحص للنشر العام كان الساعة19:06 بتوقيت القاهرة:2.10.7، بناء299، Commit يبدأ بـ7abcb84. هذه معلومة عن وقت الفحص، لا فحص جديد للنشر الآن.
- الحالة الحالية في docs/CURRENT_STATUS.md (بناء 349، الإصدار 2.10.23). سطر 2.10.8 / بناء 300 قديم. لم يُدمج في main ولم تُنشر منه قواعد أو استضافة أو نسخة عامة جديدة في هذه الدفعة.
- توجد نسخة APK خاصة موقعة بناء300 من مصدر أقدم من هذا الأرشيف. تثبيتها فوق299 على محاكي Android احتفظ بملف تجريبي واحد. التجربة المصححة194 نجحت في البداية والخدمات والمواصلات والأسرة والعبادات والفواتير وإعادة التشغيل، بهوية شاشة مؤكدة وصور مفحوصة. هذه ليست نسخة من كل المصدر الحالي ولا تجربة هاتف فعلي، ولا اختبارًا لكل وظيفة داخل الأقسام.

## ما أصبح منفذًا محليًا

- محرر محتوى بالصلاحيات داخل API الموجود، مع مراجعة قبل الحفظ، ومنع التعارض، وحفظ النسخة وسجل المراجعة معًا. التغطية:56 نوع طلب،20 ملاحظة بعثة و12 ملاحظة تأشيرة.
-33 بند لقاح يدعم تعديل الاسم وطريقة الإعطاء والمكان بمصدر وتاريخ. الأعمار والجرعات والأدوار وعلامات عدم التحقق وسجلات الأسرة ليست قابلة للتغيير من هذا النموذج. بقيت علامات عدم التحقق لكل12 بندًا إضافيًا.
- نصوص7 مجموعات مميزات للموقع بالعربية والإنجليزية، وحتى60 ملاحظة قطار قصيرة بمصدر وتاريخ. هذا المحرر لا يعدّل مواعيد القطارات وأسعارها.
- المعاينة والاسترجاع ينشئان نسخة جديدة. فشل القراءة لا يعني سجلًا فارغًا مؤكدًا، والبيانات القديمة غير الصالحة لا تُحذف تلقائيًا. النشر من واجهة الإنتاج ما زال مقفولًا.
- إصلاح حالات محددة لقفل التمرير. بلاغ التجمّد العشوائي الأوسع لم يُغلق.
-2571 صف هوية في المصدر، لا2571 منتجًا متحققًا منه.347 مقبولًا و374 معلّقًا في الدفعة الأحدث. الأقدم2224 لم يمروا بمراجعة دلالية جديدة.

## دمج الأدلة المؤهلة في هذه الدفعة

المدارس: فصل10 سجلات مدارس فعلية عن بوابات الخدمة، وإبقاء6 بوابات فعلية، وإضافة5 سجلات NES من مصدر رسمي. دُمج تكرار STEM الإسكندرية مع الاحتفاظ بالاسم البديل، ولم يُختر إحداثي من إحداثيين متعارضين. أُزيلت رسوم قديمة غير مسندة وخط وزارة عام كان يظهر كأنه هاتف مدرسة. لكل حقل مسند مصدره وتاريخه، وليس ختم تحقق لكل السجل. لم تُجرَ بدائل الهوية المتنازع عليها. دبوس الخريطة الدقيق يتطلب إحداثيات موثقة، وإلا يظهر بحث بالاسم.

السفر: تمييز شروط مرحلة الكفيل السعودي عن ملف التقديم الكامل في القاهرة، وحصر معلومات Nusuk والشركات المصرية والفحص الإماراتي في نطاق المصدر. حزمة دبي الأساسية270 درهمًا و24 ساعة عمل ملاحظة مصدرية محددة، وليست إجمالي الإقامة أو وعدًا بزمن آخر. وثيقة العمرة1447 لا تُقدَّم كتحقق لموسم1448. أُضيف تواصل البعثة التركية الرسمي دون افتراض مشغل مواعيد أو رسوم حالية. صُحح عنوان المنامة إلى الماحوز مع إبقاء حدود تحقق المواعيد والخريطة ظاهرة.

وافد: قائمة42 صفًا من الدليل الرسمي مع الاحتفاظ بـ40 هوية سابقة، وتصحيح عنوان الصفا وإضافة صفين.10 دولارات و25 دولارًا بديلان لحجز الموعد العادي والمميز، لا ثمن الكشف ولا إجمالي التأشيرة.

السكك الحديدية:451 ملاحظة سعر ورحلة من24 استعلام اتجاه/تاريخ ليومي23 و24 نوفمبر2026، وليست451 قطارًا مختلفًا أو جدولًا دائمًا. تُربط المحطة والتاريخ والقطار والفئة والسعر بالقراءة نفسها، مع إظهار اليوم التالي عند العبور بعد منتصف الليل. تظهر أسماء التوقفات الملتقطة فقط عند تطابق تاريخ المغادرة تمامًا. لم تُحذف هوية2032 ولم يُفترض أن UPPER EGYPT تعني بشتيل. القائمة الأقدم باقية تحت تنبيه واضح. لا ادعاء بسعر حالي أو توافر مقاعد، ولا ترقية لأسعار أتوبيسات غير مسندة.

## الفحص الحالي

652 اختبار JavaScript ناجحًا على المصدر الحالي، مع نجاح ESLint وبناء الإنتاج. نتيجة73 اختبار قواعد وتكامل هي نتيجة r52 السابقة؛ لم تتغير القواعد أو أي ملفات API والخادم في هذه المتابعة، ولم تُكرّر مراجعاتها المكتملة. فحص اعتماديات الإنتاج السابق سجل صفر ثغرات؛ لم يُعَد تشغيله في هذه الدفعة.

جُرّبت واجهتا تحرير المحتوى ومسارات العميل على بيانات وحسابات معزولة: مراجعة وإلغاء وفشل وتعارض واسترجاع وفشل سجل النسخ وإعادة المحاولة. جُرّبت شاشات المدارس وقراءات القطارات والسفر فعليًا في Chromium بحجم هاتف وفُحصت صورها. ليس ذلك إثباتًا لهاتف فعلي أو لتغطية كل سجل.

تشمل أدلة فحص الداشبورد المستقل المرور على31 قسمًا وبعض العمليات والأدوار، ولا تغلق فحص كل العمليات. أُضيفت حماية للمسودات في محرري المحتوى: إلغاء مغادرة تبويب أو الخروج أو الرجوع والتقدم يحافظ على المسودة. رجوع درج الهاتف يغلق الدرج وحده. عملية الحفظ الجارية تمنع المغادرة، وتحذير إغلاق الصفحة موجود. هذا ليس تعميمًا للحماية على كل نماذج الداشبورد.

تجربة التنقل المصححة194 اكتملت على APK القديم. فُحصت صور الأقسام السبعة، والتحقق من هوية كل شاشة، وبقاء العملية، وعدم وجود استثناء قاتل في السجل الملتقط، وقواعد عزل IPv4 وIPv6 قبل وبعد. الخطأ السابق في تسمية صورة المواصلات كان من تداخل موضع الضغط مع شريط التنقل، وصُحح في أداة الاختبار. لا إثبات لسبب مهلة شجرة الوصول السابقة كتجمّد للتطبيق، ولا ادعاء بهاتف فعلي أو مصدر APK مطابق لهذا الأرشيف. لا توجد محاولة إضافية مجدولة.

مراجعة الموقع C1 مكتملة ومعتمدة محليًا في20:29 بعد قراءة المعيار الأصلي وتقرير الأدلة والصور:55 مسارًا محليًا، والأقسام السبعة، والتنقل بلوحة المفاتيح، والقائمة والأسئلة ومساعدة التثبيت، وأحجام320 و390 و768 و1280، والمظهران وحالات الإخفاء والصيانة. فُحصت الصور الفعلية، بما فيها الخصوصية والحذف وأدلة الخدمات والبطاقات والمنتجات. أُزيلت وعود الأسعار الحالية غير المسندة ووصف برو غير الدقيق، ووُضحت حدود التحقق والحذف. لا ادعاء بتحقق كل بيانات الأدلة.

أُصلح محليًا تعارض قراءة دور community_mod الموجود: الدور نفسه مع صلاحية التذاكر يقرأ المنشورات والتعليقات المحفوظة، مع احترام المنع الصريح. موظف التذاكر العام لا يحصل على هذا الوصول. اختبارات القواعد والواجهة الفعلية ناجحة، والمراجعة المستقلة المحددة نجحت في20:31 على النسخة المعزولة مع الأدوار المخولة والمنع الصريح. لا ترحيل لمشرفين ولا تغيير لمعالج المدفوعات أو نشر للقواعد.

## الباقي وشرط الإصدار

أُغلقت محليًا الملاحظات المحددة المتبقية في صحة المحتوى والإصدارات: لا ختم صلاحية شامل بسبب تاريخ افتراضي، ونطاق الحقول غير المحسومة ظاهر، وبيانات المصدر الفاشل ليست صفرًا، والحفظ والإعلان متوقفان حتى نجاح قراءة إعدادات الإصدار من الخادم. جُرّبت حالات الانتظار والفشل وإعادة المحاولة والعينة المحدودة والصفر المؤكد والبيانات غير الصالحة، وحفظ معزول حافظ على القيم false و0 والسياسة القائمة وحقل غير متعلق بالإصدار. الإشعارات تصف قبول طلبات FCM لا وصولها أو عدد أجهزة فريدًا. الصور النهائية مفحوصة، ولا إرسال خارجي أو حفظ إنتاجي. هذا يغلق هذه الملاحظات فقط؛ لا ترقية لبند B4 أو للنسبة. راجع [تقرير B4 المحلي](docs/B4_HEALTH_RELEASE_LOCAL_R53.md).

تبقى مراجعة عمليات الداشبورد، وتحرير بقية مجموعات البيانات، وبقية التحقق المؤهل من المصادر، وبناء نسخة موقعة مطابقة للمصدر النهائي وفحصها، ووظائف الهاتف والإشعارات والخلفية والتجمّد العشوائي. لا تغييرات بيانات إنتاج تجريبية.

انكشفت بعد r53 ملاحظتان إضافيتان وأُصلحتا محليًا: أعمدة توزيع الإصدارات تقيس النسبة المعروضة نفسها، وانتظار إعادة تحميل الداشبورد لا يبقي الأعداد القديمة كأنها حالية. الفحص الكامل المعزول مرّ من بيانات محمّلة إلى انتظار ثم فشل ثم استعادة بالضغط على التحديث، مع استمرار استقبال تغييرات سجل التذاكر والحضور بعد إعادة الاتصال. راجع [تقرير r54](docs/B4_REFRESH_SHARE_LOCAL_R54.md). لا ترقية لبند B4 أو للنسبة.

التقييم المعتمد بعد إغلاق C1 وحده:5 بنود منجزة محليًا،13 جزئية،3 غير منجزة.11.5/21، أي54.76%، دون تغيير المقام أو المنهج. لا ترقية لبند آخر بسبب نتائج التنقل أو اختبارات المعالجات. هذه درجة تغطية للبنود وليست نسبة جهد أو ضمان جاهزية.

إصدار واحد متوافق بعد إكمال الدفعة المتفق عليها، لا نشر جزئي لكل تعديل. هوية المشروع والتوقيع والخصوصية والأدوار وحد12 API والخدمات المجانية محفوظة. هذا الأرشيف حفظ تقدم للمصدر وليس إذن نشر جديدًا. راجع [تفاصيل المحرر](docs/LOCAL_CONTENT_EDITOR_CANDIDATE.md) وتقارير دمج أدلة المدارس والسفر والنقل داخل docs.


## r55 local Users refresh follow-up

The concrete Users table/filter shared-refresh sequence now passes: provider, Arabic-normalized name search, dormant and Pro filtering, held pending reads, unavailable state, explicit retry, preserved Pro filter and390px mobile recovery. The loaded header now exposes the shared refresh action.646 regular tests, lint and production build pass. B4 remains PARTIAL and54.76% is unchanged. CSV, sorting/pagination, profile-source failure in Pro filtering and user360 actions were not newly exercised. See [r55 note](docs/B4_USERS_REFRESH_LOCAL_R55.md).


## r56 current local follow-up

The Pro-filter profile-source failure is now reproduced, repaired and tested without claiming full B4 acceptance.647 regular tests, lint and production build passed for that repair. Ahmed approved the code-first/data-later split at21:22 on22November2026. Existing remote categories and bundled limitations are documented in [the capability map](docs/REMOTE_DATA_RELEASE_SPLIT_2026-11-22.md). The original full data and dashboard scope remains open. No release, native run or production editor activation has occurred at this checkpoint.

## r56 release ordering guard

The local workflow now builds and checks the same signed candidate through install-in-place upgrade and seven native screen identities before it can qualify for a later explicit publication. Publication selects that exact successful main-commit run, checks its complete native evidence and embedded APK source, and uses the existing signer/package/baseline/rollback guard without rebuilding. Main push no longer automatically publishes an uninspected APK. This changed workflow has652 passing regular tests, lint and production build; it has not yet run remotely. Existing signing identity, project, package, version floor and API count remain unchanged. This is preparation, not native or public-release acceptance. New appContent/siteContent editors remain production-disabled, so those channels are not counted as operational remote editing.


## r57 private proof and public compatibility are independent

The final native build is explicitly dispatched on the hosting-disabled private staging branch. Its source commit must later become the exact main commit before publication is possible. The publication guard accepts a successful main run or a successful explicitly dispatched staging run only with the exact current main SHA, the owning workflow path, one unexpired APK and native evidence, all native identities, embedded-source match and the unchanged signer/package/baseline guard. Main push no longer starts a redundant Android rebuild or automatic APK publication. This lets the one private candidate be tested while rules-deployment access is resolved, without releasing the website or APK early.

The source remains652 passing regular tests, lint and production build. No physical-device or full-scope acceptance is implied. The published Firebase rules were preserved and compared; live alignment is still pending through supported authentication. The browser's unsubmitted rich-editor draft was discarded and its internal source verified equal to the prior published backup.


## r58 clean-checkout correction

The first private candidate run on r57 stopped before any Android build:651/652 regular tests passed and the static-guide trust test found a missing generated Cairo/Giza service guide. Three generated guide files existed in the local build but had been omitted from the archive manifest. r58 includes all three and checks the complete source tree against the package manifest. Their mobile pixels were inspected. The existing all-guides trust test is retained unchanged. The fresh worktree must pass tests before any build or generator is run, so a warmed build cannot hide this gap. No APK, main update or Firebase publication came from the failed run.
