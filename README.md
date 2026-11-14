# رفيق (Rafeeq) v5.1
1. `npm install && npm run build` (أو ارفع المشروع على Vercel مباشرة، Framework: Vite).
2. Firebase Console:
   - Authentication > Sign-in method: فعّل **Google** و **Anonymous**، وأضف نطاق Vercel في Authorized domains.
   - أنشئ Firestore، ثم الصق محتوى `firestore.rules` في Rules واضغط Publish.
3. افتح `/#admin` وسجّل بحساب المالك، ثم "الخدمات" > "رفع الخدمات الأساسية".
4. من الإعدادات في لوحة الإدارة ضع رابط الـ APK.
5. للـ APK: pwabuilder.com. ولّد أيقونة PNG 512 من public/icon.svg.
الإشعارات: مؤجلة لآخر مرحلة .
