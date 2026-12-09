// مكان نص البطاقة على الصورة: بين الحد العلوي وسطر المصدر، وبيتوسّط رأسيًا في المساحة دي،
// فالفراغ فوق وتحت بيبقى متساوي. والخط بيكبر لحد ما النص ياخد نسبة من المساحة (fit-to-fill بسقف).
export const CARD_TEXT_TOP=88
export const CARD_FOOTER_RESERVE=170   // سطر المصدر عند h-134 والفوتر تحته، فالنص ما يدخلش هنا
export const TEXT_FILL=.78             // نسبة المساحة المتاحة اللي النص المفروض ياخدها
export const MAX_TYPE_FILL=2.4         // سقف تكبير الخط، عشان نص قصير ما يطلعش بوستر

export function cardTextBox(h){
  const available=h-CARD_TEXT_TOP-CARD_FOOTER_RESERVE
  return {available,target:Math.round(available*TEXT_FILL)}
}
export function cardTextTop({available,height}){
  return CARD_TEXT_TOP+Math.round(Math.max(0,available-height)/2)
}
export function cardTypeFill({natural,target,devotional=false}){
  if(devotional)return 1
  return Math.min(MAX_TYPE_FILL,Math.max(1,target/Math.max(1,natural)))
}
