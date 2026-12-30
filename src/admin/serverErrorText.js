// A server error reaches a screen as a code, never as the server's own words (Ahmed, 17 Dec 2026). The Account
// deletion screen showed «Deletion queue not read: الخدمة غير متاحة على هذا الخادم» inside an English interface,
// because the refusal travelled up as text. api/account.js now sends `code` beside `error`: the code is what this
// map translates, and the old text stays only for builds already installed on a phone, which read `error` raw.
const TEXTS = {
  source_unavailable: { ar: 'المصدر مش متاح دلوقتي؛ جرّب تاني.', en: 'The source is unavailable right now; try again.' },
  feed_unavailable: { ar: 'المجتمع مش متاح دلوقتي', en: 'The community is not available right now' },
  service_unavailable: { ar: 'الخدمة غير متاحة على هذا الخادم', en: 'The service is not available on this server' },
  sign_in_required: { ar: 'لازم تسجيل الدخول الأول', en: 'Sign in first' },
  forbidden: { ar: 'معندكش صلاحية للطلب ده.', en: 'You do not have permission for this request.' },
  invalid_version: { ar: 'رقم إصدار Google Play مش صالح.', en: 'Invalid Google Play version code.' },
  play_unavailable: { ar: 'تعذر جلب تقارير Google Play دلوقتي.', en: 'Google Play reports are unavailable right now.' },
  unknown_action: { ar: 'الطلب مش معروف', en: 'Unknown request' },
  confirmation_required: { ar: 'الطلب محتاج تأكيد صريح', en: 'The request needs explicit confirmation' },
  invalid_uid: { ar: 'بيانات غير صالحة', en: 'Invalid details' },
  request_not_found: { ar: 'الطلب مش موجود', en: 'The request does not exist' },
  request_not_executable: { ar: 'الطلب مش قابل للتنفيذ دلوقتي', en: 'The request cannot be executed now' },
  request_not_cancellable: { ar: 'الطلب مش قابل للإلغاء دلوقتي', en: 'The request cannot be cancelled now' },
  preview_readonly: { ar: 'النسخة دي للقراءة بس', en: 'This build is read-only' },
  filter_review_required: { ar: 'المشاركة محتاجة مراجعة قبل ما تظهر', en: 'This post needs review before it appears' },
  http_error: { ar: 'الطلب ما نجحش', en: 'The request failed' },
  // 25 Dec 2026: a suggestion has a ceiling per member and a ceiling for the queue. Both answer with a code so the
  // English screen says what happened instead of a silent failure.
  product_suggest_daily_limit: { ar: 'وصلت للحد اليومي من اقتراح المنتجات (١٠ في اليوم). جرّب تاني بكرة.', en: 'You have reached the daily limit of product suggestions (10 a day). Try again tomorrow.' },
  product_suggest_queue_full: { ar: 'الاقتراحات المستنية المراجعة كتير النهارده. جرّب تاني بكرة.', en: 'The review queue is full for today. Try again tomorrow.' },
  product_suggest_limit_unavailable: { ar: 'مش قادرين نتأكد من حد الاقتراحات دلوقتي. جرّب تاني بعد شوية.', en: 'We could not check the suggestion limit right now. Try again in a bit.' },
  // 23 Dec 2026: the stop-decision path and the AI run path answer with codes now, so an English dashboard does not
  // print the server's Arabic and the panel says which of the refusals happened.
  stop_id_required: { ar: 'معرّف اقتراح الموقف مطلوب', en: 'A stop suggestion id is required' },
  stop_status_invalid: { ar: 'حالة قرار الموقف غير صالحة', en: 'That is not a valid stop decision' },
  stop_not_found: { ar: 'اقتراح الموقف غير موجود', en: 'That stop suggestion does not exist' },
  stop_already_decided: { ar: 'اقتراح الموقف ده اتقفل خلاص. حدّث القائمة.', en: 'This stop suggestion is already closed. Refresh the list.' },
  stop_decision_conflict: { ar: 'تعذر حفظ قرار اقتراح الموقف بسبب تعارض لحظي.', en: 'The stop decision could not be saved because of a momentary conflict.' },
  tips_not_saved: { ar: 'تعذر حفظ النصائح المولّدة في قاعدة البيانات، ومفيش نصيحة اتسجلت.', en: 'The generated tips could not be saved, and none was recorded.' },
  tips_not_audited: { ar: 'النصائح اتحفظت، لكن العملية نفسها ما اتسجلتش في سجل التدقيق، فالنتيجة مش موثّقة.', en: 'The tips were saved, but the run itself was not written to the audit log, so it is not documented.' },
  audit_unavailable: { ar: 'تعذر تسجيل العملية في سجل التدقيق؛ تم حجب العرض.', en: 'The action could not be recorded in the audit log, so it was blocked.' },
  // 22 Dec 2026: two refusals still travelled as Arabic prose, so an English screen printed Arabic. They are codes now,
  // and the screens that show them translate through this map.
  ai_conversations_delete_failed: { ar: 'ماقدرناش نمسح المحادثات من السيرفر دلوقتي. جرّب تاني.', en: 'Could not delete the saved conversations on the server. Try again.' },
  community_account_state_unavailable: { ar: 'تعذر التحقق من حالة الحساب.', en: 'Could not check the account state.' },
  community_account_banned: { ar: 'تم إيقاف هذا الحساب من المجتمع.', en: 'This account is suspended from the community.' },
  // 28 Dec 2026: the campaign guards answer with codes now. The Arabic words left api/notify.js: an English panel was
  // printing them, and the rule is that the server names the refusal and the screen says it.
  body_too_short: { ar: 'نص الإشعار قصير جدًا. اكتب جملة كاملة تقول للناس إيه الجديد.', en: 'The notification text is too short. Write a full sentence that tells people what is new.' },
  title_required: { ar: 'الحملة لكل الأجهزة لازم يكون ليها عنوان.', en: 'A campaign to every device needs its own title.' },
  broadcast_needs_confirmation: { ar: 'الإرسال لكل الأجهزة لازم يتأكد صراحة (confirmAll).', en: 'Sending to every device has to be confirmed explicitly (confirmAll).' },
  preview_required: { ar: 'الإشعار لازم يتعرض في معاينة قبل الإرسال. اعرض المعاينة وابعت نفس العنوان والنص.', en: 'The notification has to be previewed before it is sent. Show the preview, then send the same title and text.' },
  idempotency_key_required: { ar: 'كل إرسال لازم يكون معاه مفتاح يمنع التكرار.', en: 'Every send needs a key that prevents duplicates.' },
  idempotency_key_invalid: { ar: 'مفتاح منع التكرار غير صالح.', en: 'That duplicate-prevention key is not valid.' },
  idempotency_unavailable: { ar: 'مش عرفنا نسجل هوية الإرسال، فمفيش إرسال.', en: 'The send could not be recorded, so nothing was sent.' },
  // 23 Dec 2026: the money path's own refusals carried no code, so an English dashboard printed the server's Arabic
  // sentence. Each one now names itself here and the screen translates it.
  receipt_too_large: { ar: 'الإيصال أكبر من الحجم اللي بنقدر نحفظه. اقصّ الجزء اللي فيه التحويل أو صغّر الصورة وجرّب تاني.', en: 'The receipt is larger than we can store. Crop it to the transfer part, or shrink the image, and try again.' },
  receipt_invalid: { ar: 'ارفق صورة إيصال أو PDF صالح.', en: 'Attach a valid receipt image or PDF.' },
  receipt_missing: { ar: 'ارفق صورة إيصال أو PDF صالح في حدود الحجم المسموح.', en: 'Attach a valid receipt image or PDF within the allowed size.' },
  owner_only_refund: { ar: 'سحب الاشتراك أو تفعيله محتاج المالك.', en: 'Taking the subscription back or activating it needs the owner' },
  owner_only_settle: { ar: 'تسوية الطلب كمكتمل محتاجة المالك.', en: 'Settling a request as completed needs the owner' },
  owner_only_test_flag: { ar: 'تحويل الطلب بين تجريبي وحقيقي محتاج المالك.', en: 'Moving a request between test and real needs the owner' },
  owner_only_code_status: { ar: 'إيقاف أو إلغاء كود مستخدم بيحتاج المالك.', en: 'Pausing or cancelling a promo code needs the owner' },
  code_too_short: { ar: 'الكود أقصر من الحد الأدنى المسموح.', en: 'The code is shorter than the minimum.' },
  legacy_short_code: { ar: 'الكود ده قديم وأقصر من ٨ حروف، فمش بيتصرف. اطلب من المالك كود جديد.', en: 'This code is older than the eight-character floor, so it cannot be redeemed. Ask the owner for a new one.' },
  cron_secret_missing: { ar: 'سر الكرون مش مضبوط على السيرفر.', en: 'The cron secret is not set on the server.' },
  cron_secret_short: { ar: 'سر الكرون على السيرفر أقصر من ٢٤ حرف، فمفيش نداء كرون بيتقبل.', en: 'The server cron secret is shorter than 24 characters, so no cron call can pass.' },
  cron_secret_mismatch: { ar: 'سر الكرون مش متطابق.', en: 'The cron secret does not match.' },
  cron_header_missing: { ar: 'الطلب من غير سر كرون.', en: 'The request carried no cron secret.' },
  // 24 Dec 2026: creating a family answered with the upstream Firestore text, which can name a document path or a
  // field. The client gets this sentence; the upstream text stays in the log.
  family_create_failed: { ar: 'تعذر إنشاء الأسرة. جرّب تاني.', en: 'Could not create the family. Try again.' },
  // 25 Dec 2026: codes api/ and server/ were already sending with no entry here. A code with no translation reaches
  // the screen as the generic line, so a refusal looked like a broken request in English. Every code the server sends
  // now has both languages (guarded by tests/serverErrorCodesAreTranslated20261217.test.mjs).
  server_error: { ar: 'حصل خطأ في الخادم، حاول مرة أخرى', en: 'Something went wrong on the server. Try again.' },
  already_promoted: { ar: 'الخط اتنشر قبل كده.', en: 'This line has already been promoted.' },
  already_reported: { ar: 'بلّغت عن الخط ده قبل كده.', en: 'You already reported this line.' },
  already_voted: { ar: 'سجّلت تأكيدك على الإصدار ده قبل كده.', en: 'You already confirmed this version.' },
  asset_reward_unconfirmed: { ar: 'مقدرناش نتأكد إن مكافأة الأصل سارية. مفيش حاجة اتغيرت، جرّب تاني.', en: 'We could not confirm the item reward is active. Nothing changed; try again.' },
  asset_unpublished_or_pro: { ar: 'الأصل مش منشور أو محتاج اشتراك ساري.', en: 'This item is unpublished or needs an active subscription.' },
  author_deleted: { ar: 'العضو مسح المحتوى ده بنفسه.', en: 'The member deleted this content themselves.' },
  avatar_not_allowed: { ar: 'الصورة الرمزية محتاجة صلاحية أو مكافأة سارية.', en: 'This avatar needs a permission or an active reward.' },
  avatar_unpublished: { ar: 'الصورة الرمزية مش منشورة.', en: 'This avatar is unpublished.' },
  background_invalid: { ar: 'الخلفية غير صالحة.', en: 'That background is not valid.' },
  commit_refused: { ar: 'الملف اتغيّر أو الحفظ ما اكتملش. مفيش حاجة اتغيرت.', en: 'The file changed or the save did not complete. Nothing was changed.' },
  conflict: { ar: 'حصل تعارض لحظي مع تحديث تاني على الخط. جرّب تاني.', en: 'Someone else updated this line at the same moment. Try again.' },
  points_out_of_range: { ar: 'النقاط لازم تكون عدد صحيح من 0 إلى 10000000.', en: 'Points must be a whole number from 0 to 10,000,000.' },
  packs_conflict: { ar: 'حد تاني عدّل نفس الملف في نفس اللحظة. اتأكد من آخر نسخة وحدّث تاني.', en: 'Someone else changed the same file at the same moment. Check the latest copy and save again.' },
  counters_moved: { ar: 'الأرقام اتغيّرت من حد تاني. حمّل الصفحة تاني وجرّب.', en: 'Someone else changed the numbers. Reload and try again.' },
  daily_gold_unavailable: { ar: 'أسعار الذهب مش متاحة دلوقتي.', en: 'Gold prices are not available right now.' },
  display_name_length: { ar: 'اسم العرض لازم يكون من ١ لـ٤٠ حرف.', en: 'A display name must be 1 to 40 characters.' },
  duplicate_line: { ar: 'الخط ده موجود بالفعل.', en: 'This line already exists.' },
  family_frozen: { ar: 'الحساب العائلي متوقف دلوقتي.', en: 'The family account is frozen right now.' },
  frame_not_allowed: { ar: 'الإطار محتاج صلاحية أو مكافأة سارية.', en: 'This frame needs a permission or an active reward.' },
  fx_unavailable: { ar: 'أسعار العملات مش متاحة دلوقتي.', en: 'Exchange rates are not available right now.' },
  gold_unavailable: { ar: 'أسعار الذهب مش متاحة دلوقتي.', en: 'Gold prices are not available right now.' },
  invalid_date: { ar: 'التاريخ غير صالح.', en: 'That date is not valid.' },
  login_required: { ar: 'سجّل الدخول بحساب مصرّح له.', en: 'Sign in with a verified account.' },
  method_not_allowed: { ar: 'نوع الطلب ده مش مسموح.', en: 'This request method is not allowed.' },
  name_not_allowed: { ar: 'الاسم أو اليوزرنيم مش مسموح.', en: 'That name or username is not allowed.' },
  not_verified: { ar: 'حسابك مش متأكد منه عشان تعمل ده.', en: 'Your account is not verified for this.' },
  packs_write_failed: { ar: 'ما قدرناش نحفظ الحزمة. جرّب تاني.', en: 'We could not save the pack. Try again.' },
  price_subscriptions_unavailable: { ar: 'تنبيهات الأسعار مش متاحة دلوقتي.', en: 'Price alerts are not available right now.' },
  profile_changed: { ar: 'الاسم أو بيانات الحساب اتغيّرت. حمّل الصفحة تاني وجرّب.', en: 'Your name or account details changed. Reload and try again.' },
  profile_unconfirmed: { ar: 'ما قدرناش نتأكد من الملف. جرّب تاني.', en: 'We could not confirm the profile. Try again.' },
  radio_unavailable: { ar: 'الراديو مش متاح دلوقتي.', en: 'The radio is not available right now.' },
  rate_limited: { ar: 'طلبات كتير في وقت قصير. استنى شوية.', en: 'Too many requests in a short time. Wait a moment.' },
  reward_grants_unavailable: { ar: 'المكافآت مش متاحة دلوقتي.', en: 'Rewards are not available right now.' },
  self_points: { ar: 'مينفعش تعدّل النقاط أو الشارات بتاعة حسابك.', en: 'You cannot change your own points or badges.' },
  store_unavailable: { ar: 'بيانات المتجر مش متاحة دلوقتي.', en: 'The store data is not available right now.' },
  username_length: { ar: 'طول اليوزرنيم مش مسموح.', en: 'That username length is not allowed.' },
  username_reserved: { ar: 'اليوزرنيم ده محجوز.', en: 'That username is reserved.' },
  sync_schools_failed: { ar: 'المزامنة ما كملتش، جرّب تاني.', en: 'The sync did not finish. Try again.' },
  // The schools sync answers a person on the dashboard too, not only the cron: each refusal says what state the data
  // is in, because a partial write and a refusal that changed nothing are different answers.
  schools_db_unavailable: { ar: 'تعذر تجهيز الوصول لقاعدة البيانات دلوقتي. مفيش تغيير حصل.', en: 'Could not reach the database right now. Nothing changed.' },
  schools_sync_date_unread: { ar: 'تاريخ المزامنة ما اتقرأش. جرّب تاني.', en: 'The last sync date could not be read. Try again.' },
  schools_list_state_unread: { ar: 'حالة القائمة ما اتقرأتش. جرّب تاني.', en: 'The list state could not be read. Try again.' },
  schools_snapshot_unread: { ar: 'تعذر قراءة النسخة أو القائمة الحالية. مفيش تغيير حصل.', en: 'Could not read the snapshot or the current list. Nothing changed.' },
  schools_directory_unread: { ar: 'دليل المدارس الحالي ما اتقرأش، فمش هكتب عليه من غير ما أعرفه. مفيش تغيير حصل.', en: 'The current schools directory could not be read, so nothing was written. Nothing changed.' },
  schools_restore_log_failed: { ar: 'تعذر حفظ سجل الاستعادة، فالاستعادة ما اتنفذتش.', en: 'The restore log could not be saved, so the restore did not run.' },
  schools_restore_partial: { ar: 'الاستعادة وقفت في النص. اللي اتكتب اتكتب، والباقي زي ما هو. جرّب الاستعادة تاني وهي كمّلت من غير تكرار.', en: 'The restore stopped partway. What was written stays; run it again and it continues without repeating.' },
  schools_count_doc_missing: { ar: 'المدارس اتكتبت، ومستند العدد ما اتكتبش. جرّب الاستعادة تاني عشان يتكتب.', en: 'The schools were written but the count document was not. Run the restore again to write it.' },
  schools_source_unavailable: { ar: 'تعذر جلب المدارس من egyptschools.info حالياً (قد يكون المصدر محجوباً أو غير متاح).', en: 'Could not fetch the schools from egyptschools.info right now (the source may be blocked or down).' },
  schools_list_unread: { ar: 'مش قادر أقرا القائمة الحالية، فمش هكتب عليها من غير ما أعرفها. مفيش تغيير حصل.', en: 'The current list could not be read, so nothing was written. Nothing changed.' },
  schools_sync_log_failed: { ar: 'تعذر حفظ سجل المزامنة، فالمزامنة ما اتنفذتش.', en: 'The sync log could not be saved, so the sync did not run.' },
  schools_sync_partial: { ar: 'المزامنة وقفت في النص. اللي اتكتب اتكتب، والباقي زي ما هو. شغّلها تاني وهي كمّلت من غير تكرار.', en: 'The sync stopped partway. What was written stays; run it again and it continues without repeating.' },
  schools_count_doc_missing_after_sync: { ar: 'السجلات اتكتبت، ومستند العدد ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', en: 'The records were written but the count document was not. Run the sync again to write it.' },
  // Community write paths: each of these answers "nothing was saved", which is the part a person needs to know.
  community_state_unconfirmed: { ar: 'تعذر تأكيد حالة المجتمع.', en: 'Could not confirm the community state.' },
  post_publish_failed: { ar: 'تعذر نشر المشاركة، حاول مرة أخرى.', en: 'The post could not be published. Try again.' },
  reward_policy_invalid: { ar: 'سياسة المكافآت غير صالحة. مفيش تغيير اتحفظ.', en: 'The rewards policy is not valid. Nothing was saved.' },
  member_posts_unread: { ar: 'تعذّر التأكد إن الملف له منشورات. مفيش حذف.', en: 'Could not check whether the profile has posts, so nothing was deleted.' },
  member_profile_unconfirmed: { ar: 'تعذر تأكيد بيانات العضو. مفيش تغيير اتحفظ.', en: "Could not confirm the member's details. Nothing was saved." },
  subscription_unconfirmed: { ar: 'تعذر تأكيد الاشتراك الحالي.', en: 'Could not confirm the current subscription.' },
  review_state_unconfirmed: { ar: 'تعذر تأكيد حالة المراجعة. مفيش تغيير اتحفظ.', en: 'Could not confirm the review state. Nothing was saved.' },
  notifications_unread: { ar: 'تعذر قراءة الإشعارات.', en: 'Could not read the notifications.' },
  github_releases_unavailable: { ar: 'تعذر قراءة قائمة إصدارات GitHub.', en: 'Could not read the GitHub release list.' },
  // Offices catalog and Hijri months: the same three states the schools sync names - nothing changed, a partial write,
  // and a record that was written while its audit row was not.
  offices_db_unavailable: { ar: 'تعذر تجهيز الوصول لقاعدة البيانات دلوقتي. مفيش تغيير حصل.', en: 'Could not reach the database right now. Nothing changed.' },
  offices_state_unread: { ar: 'حالة دليل المكاتب ما اتقرأتش. جرّب تاني.', en: 'The offices directory state could not be read. Try again.' },
  offices_sync_date_unread: { ar: 'تاريخ المزامنة ما اتقرأش. جرّب تاني.', en: 'The last sync date could not be read. Try again.' },
  offices_current_unread: { ar: 'مش قادر أقرا الحالة الحالية، فمش هكتب عليها من غير ما أعرفها. مفيش تغيير حصل.', en: 'Could not read the current state, so nothing was written. Nothing changed.' },
  offices_sync_log_failed: { ar: 'تعذر حفظ سجل المزامنة، فالمزامنة ما اتنفذتش.', en: 'The sync log could not be saved, so the sync did not run.' },
  offices_sync_partial: { ar: 'المزامنة وقفت في النص. اللي اتكتب اتكتب، والباقي زي ما هو. شغّلها تاني وهي كمّلت من غير تكرار.', en: 'The sync stopped partway. What was written stays; run it again and it continues without repeating.' },
  offices_count_doc_missing: { ar: 'السجلات اتكتبت، ومستند العدد ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', en: 'The records were written but the count document was not. Run the sync again to write it.' },
  offices_audit_missing: { ar: 'السجلات اتكتبت، وسجل التدقيق ما اتكتبش. شغّل المزامنة تاني عشان يتكتب.', en: 'The records were written but the audit row was not. Run the sync again to write it.' },
  offices_sync_failed: { ar: 'تعذر إكمال مزامنة دليل المكاتب.', en: 'The offices directory sync did not finish.' },
  hijri_audit_missing: { ar: 'الشهر اتحفظ، وسطر التدقيق ما اتكتبش. شغّل الحفظ تاني عشان يتكتب.', en: 'The month was saved but the audit row was not. Run it again to write the row.' },
  hijri_watch_unavailable: { ar: 'حالة الفحص مش متاحة حاليًا.', en: 'The check state is not available right now.' },
  hijri_save_unavailable: { ar: 'حفظ الشهر مش متاح حاليًا.', en: 'Saving the month is not available right now.' },
  // The rest of the server helpers: a service that is not set up, a batch that was not confirmed, a save that did not
  // land. Each used to be Arabic prose only (or an English internal string) with nothing for a screen to translate.
  notification_templates_unavailable: { ar: 'نصوص الرسائل مش متاحة من الخادم دلوقتي.', en: 'Message templates are not available on the server right now.' },
  notification_templates_save_unavailable: { ar: 'حفظ النصوص مش متاح حاليًا.', en: 'Saving the templates is not available right now.' },
  notification_templates_save_unconfirmed: { ar: 'الحفظ ما اتأكدش. جرّب تاني.', en: 'The save was not confirmed. Try again.' },
  auth_directory_unavailable: { ar: 'خدمة دليل الدخول غير متاحة.', en: 'The sign-in directory is not available.' },
  auth_directory_batch_unconfirmed: { ar: 'دفعة حسابات الدخول ما اتأكدتش. النتائج السابقة محفوظة؛ أعد نفس المحاولة.', en: 'The sign-in accounts batch was not confirmed. Earlier results are kept; run the same attempt again.' },
  customer_export_unavailable: { ar: 'خدمة التصدير مش متاحة.', en: 'The export service is not available.' },
  customer_export_batch_failed: { ar: 'دفعة التصدير ما اتجهزتش. اتأكد من الاتصال وحاول تاني.', en: 'The export batch was not prepared. Check the connection and try again.' },
  settings_save_unavailable: { ar: 'حفظ الإعدادات مش متاح حاليًا.', en: 'Saving the settings is not available right now.' },
  settings_save_failed: { ar: 'تعذر حفظ الإعدادات.', en: 'The settings could not be saved.' },
  stats_snapshot_unavailable: { ar: 'إحصائيات الدخول مش متاحة على الخادم ده.', en: 'Sign-in statistics are not available on this server.' },
  auth_stats_unconfigured: { ar: 'خدمة إحصائيات الدخول غير مهيأة.', en: 'The sign-in statistics service is not set up.' },
  android_release_unverified: { ar: 'تعذر التحقق من إصدار أندرويد المنشور.', en: 'The published Android release could not be verified.' },
  owner_grant_unavailable: { ar: 'خدمة المنح مش متاحة.', en: 'The grants service is not available.' },
  ai_report_failed: { ar: 'تعذر إرسال الإبلاغ، جرّب بعد شوية.', en: 'The report could not be sent. Try again in a moment.' },
  ai_status_unconfirmed: { ar: 'تعذر تأكيد حالة المساعد. حاول تاني بعد شوية.', en: 'The assistant state could not be confirmed. Try again in a moment.' },
  family_invite_code_failed: { ar: 'تعذر إنشاء كود الدعوة.', en: 'The invite code could not be created.' },
  not_configured: { ar: 'التحقق من شراء جوجل بلاي مش متظبّط على السيرفر — ناقص مفتاح حساب الخدمة.', en: 'Play purchase verification is not configured on the server: the service-account key is missing.' },
  notify_not_configured: { ar: 'الإرسال متوقف: إعدادات الإشعارات ناقصة على السيرفر.', en: 'Sending is stopped: the notification settings are missing on the server.' },
  notify_tokens_unavailable: { ar: 'تعذر قراءة أجهزة الإشعارات.', en: 'The notification devices could not be read.' },
  // Promo and subscription reads: a screen that cannot read the current state must not look like a refusal.
  pending_subscriptions_unread: { ar: 'تعذر قراءة الاشتراكات المعلقة.', en: 'Could not read the pending subscriptions.' },
  purchase_record_unread: { ar: 'تعذر قراءة سجل الشراء.', en: 'Could not read the purchase record.' },
  subscription_unread: { ar: 'تعذر قراءة الاشتراك الحالي.', en: 'Could not read the current subscription.' },
  current_prices_unread: { ar: 'تعذر قراءة الأسعار الحالية.', en: 'Could not read the current prices.' },
  user_subscription_unread: { ar: 'تعذر قراءة اشتراك المستخدم.', en: "Could not read the member's subscription." },
}

// fallbackText is what an older server sent as `error`. It is used only when the Arabic interface is showing: an
// English screen must never print the server's Arabic words.
export function serverErrorText(lang, code, fallbackText = '') {
  const entry = code && TEXTS[code]
  if (entry) return lang === 'en' ? entry.en : entry.ar
  if (lang === 'en') return TEXTS.http_error.en
  return fallbackText || TEXTS.http_error.ar
}

export const SERVER_ERROR_CODES = Object.keys(TEXTS)

// Not every refusal is a server response: most admin screens write straight to Firestore, so a caught error is a
// client exception. Text this app wrote for a person is marked and kept; anything else (a Firebase error, a TypeError)
// is logged and replaced with a localized line, because its words are in no one's language and can be Arabic inside an
// English screen.
export class UserFacingError extends Error {
  constructor(message) { super(message); this.userFacing = true; this.name = 'UserFacingError' }
}
export function userFacing(message) { return new UserFacingError(message) }

// at is the screen's own translator. A validator in this app throws the Arabic key it wants shown, and at() turns it
// into the interface language; anything at() does not recognise is not ours and is replaced, not printed.
export function errorText(lang, error, fallbackAr, at) {
  if (error && error.userFacing && error.message) return error.message
  const message = error && error.message
  if (message && typeof at === 'function') {
    const translated = at(message)
    if (translated && translated !== message) return translated
  }
  if (error) console.error(error)
  return serverErrorText(lang, error && error.code, fallbackAr)
}
