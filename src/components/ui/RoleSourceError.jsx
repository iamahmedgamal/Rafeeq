export default function RoleSourceError({retry}){
 return <section role="alert" dir="rtl" className="mx-auto my-8 max-w-md space-y-4 rounded-3xl border border-amber-300 bg-white p-6 text-center text-nile dark:border-amber-700 dark:bg-night-2 dark:text-white">
  <h2 className="font-bold">تعذّر التحقق من جلسة الفريق</h2>
  <p className="text-sm leading-7">التحقق من الخادم اتأخر أو فشل. ده مش حكم على صلاحيات حسابك، ومش هنفتح شاشة الفريق ببيانات قديمة. راجع الاتصال وجرب تاني.</p>
  <button type="button" onClick={retry} className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white">إعادة التحقق</button>
  <a href="/" className="block text-sm font-bold text-brand underline">العودة للموقع</a>
 </section>
}
