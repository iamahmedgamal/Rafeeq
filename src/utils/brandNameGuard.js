// A flavour or a product type is not a brand.
//
// The products directory infers a brand from the first word of a product name when the catalogue row
// carries no brand field, so that a row reading «Almarai milk» joins the Almarai group. The same rule
// put a drink called «Mango juice» under the Mango brand row and an «apple vinegar» under the Apple
// row, and the card then showed that brand's verdict for a bottle of juice. Measured on 19 December
// 2026: 46 catalogue products were being given a brand this way.
//
// The list below is the barrier. A token on it never names a brand, whatever row the reference holds
// for the same spelling - the Mango clothing label stays a real brand row, it just cannot be reached
// from the word «mango» on a food pack. A token that turns out to be a brand comes off this list and
// gets a verdict like any other, the same rule the non-token list follows.
const FLAVOUR_TOKENS = [
  // fruit and flavour words
  'mango', 'مانجو', 'مانجا', 'strawberry', 'فراولة', 'فراوله', 'apple', 'تفاح', 'orange', 'برتقال',
  'برتقاله', 'cocktail', 'كوكتيل', 'lemon', 'ليمون', 'vanilla', 'فانيليا', 'chocolate', 'شوكولاتة',
  'شوكولاته', 'mixed', 'مشكل', 'fruit', 'فواكه', 'guava', 'جوافة', 'جوافه', 'peach', 'خوخ', 'berry',
  'توت', 'banana', 'موز', 'pineapple', 'اناناس', 'أناناس', 'coconut', 'جوز الهند', 'caramel', 'كراميل',
  'honey', 'عسل', 'dates', 'تمر', 'تمر هندي',
  // product types that read like a brand
  'cheese', 'جبنة', 'جبنه', 'جبن', 'juice', 'عصير', 'milk', 'حليب', 'لبن', 'water', 'مياه', 'مياة',
  'tea', 'شاي', 'coffee', 'قهوة', 'sugar', 'سكر', 'rice', 'ارز', 'أرز', 'oil', 'زيت', 'flour', 'دقيق',
  'salt', 'ملح', 'butter', 'زبدة', 'cream', 'كريمة', 'yogurt', 'زبادي', 'chips', 'شيبس', 'biscuit',
  'بسكويت', 'cake', 'كيك', 'wafer', 'ويفر', 'candy', 'حلوى', 'pasta', 'مكرونة', 'مكرونه', 'sauce',
  'صوص', 'ketchup', 'كاتشب', 'tuna', 'تونة', 'تونه', 'meat', 'لحمة', 'لحم', 'chicken', 'دجاج', 'فراخ',
  'fish', 'سمك', 'egg', 'بيض', 'bread', 'خبز', 'توست', 'toast', 'snack', 'سناك', 'protein', 'بروتين',
  'energy', 'طاقة', 'diet', 'دايت', 'light', 'لايت', 'zero', 'زيرو', 'mini', 'ميني', 'max', 'ماكس',
  'premium', 'بريميوم', 'original', 'أصلي', 'اصلي', 'classic', 'كلاسيك', 'natural', 'طبيعي', 'fresh',
  'طازج', 'frozen', 'مجمدة', 'معلبة', 'معلب', 'instant', 'فوري', 'pure', 'بيور', 'extra', 'اكسترا',
]

const normalize = (value) => String(value || '').trim().toLowerCase().replace(/[.,،:;!?()[\]"'«»]/g, '')

export const BLOCKED_BRAND_TOKENS = new Set(FLAVOUR_TOKENS.map(normalize))

// True when the token may not name a brand. An empty token is blocked too: nothing to match on.
export function blockedBrandToken(token) {
  const key = normalize(token)
  return !key || BLOCKED_BRAND_TOKENS.has(key)
}
