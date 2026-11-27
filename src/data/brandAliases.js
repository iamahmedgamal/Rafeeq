// Search aliases only: the Arabic spelling people type for a brand name that is stored in Latin letters.
// This is transliteration for finding records. It says nothing about who owns a brand or its boycott status.
export const BRAND_ALIASES = {
  'eva': ['إيفا', 'ايفا'],
  'fresh': ['فريش'],
  'kiriazi': ['كريازي'],
  'tornado': ['تورنيدو', 'تورنادو'],
  'oxi': ['أوكسي', 'اوكسي'],
  'dettol': ['ديتول'],
  'harpic': ['هاربيك'],
  'vanish': ['فانيش'],
  'finish': ['فينيش'],
  'molfix': ['مولفيكس'],
  'molped': ['مولبيد'],
  'papia': ['بابيا'],
  'olympic electric': ['أوليمبيك إلكتريك', 'اوليمبيك الكتريك', 'أوليمبيك', 'اوليمبيك'],
  'arma': ['أرما', 'ارما'],
  'domty': ['دومتي', 'domty plus', 'domty fresh'], 'obour land': ['عبور لاند'], 'lamar': ['لمار'], 'beyti': ['بيتي'],
  'bisco misr': ['بسكو مصر'], 'spiro spathis': ['سبيرو سباتس', 'سبيرو سباتيس'],
  'corona chocolate': ['كورونا للشوكولاتة', 'كورونا شوكولاتة'],
  'juhayna': ['جهينة'], 'coca cola': ['كوكاكولا', 'كوكا كولا'], 'pepsi': ['بيبسي'],
  'nestle': ['نستله', 'نسلة'], 'nescafe': ['نسكافيه'], 'almarai': ['المراعي'],
  'edita': ['إيديتا', 'ايديتا', 'مولتو', 'تودو', 'هوهوز', 'بيك رولز', 'بيك ستيكس', 'مورو'], 'lays': ['ليز'], 'chipsy': ['شيبسي'], 'cadbury': ['كادبوري'],
  'heinz': ['هاينز'], 'sunsilk': ['صن سيلك', 'صنسيلك'], 'fanta': ['فانتا'], 'sprite': ['سبرايت'],
  'oreo': ['أوريو', 'اوريو'], 'galaxy': ['جالاكسي'], 'kitkat': ['كيت كات'], 'doritos': ['دوريتوس'],
  'red bull': ['ريد بول'], 'carrefour': ['كارفور'], 'danone': ['دانون'], 'dina farms': ['دينا فارمز'],
  'abu auf': ['أبو عوف', 'ابو عوف'], 'rich bake': ['ريتش بيك'], 'tiger': ['تايجر'],
  'chevron': ['شيفرون'], 'intel': ['إنتل', 'انتل'], 'dell': ['ديل'],
  'siemens': ['سيمنز'], 'hp': ['إتش بي', 'اتش بي', 'هيوليت باكارد'],
  'microsoft': ['مايكروسوفت', 'ميكروسوفت'], 'axa': ['أكسا', 'اكسا'], 'reebok': ['ريبوك'],
  'disney plus': ['ديزني بلس', 'disney+'], 'teva': ['تيفا'], 'sodastream': ['صودا ستريم', 'سودا ستريم'],
  'remax': ['ريماكس', 'ري ماكس'], 'mcdonalds': ['ماكدونالدز', 'ماكدونالد'],
  'burger king': ['برجر كنج', 'برجر كينج'], 'papa johns': ['بابا جونز'], 'pizza hut': ['بيتزا هت', 'بيتزا هات'],
  'dominos': ['دومينوز', 'دومينوز بيتزا'], 'wix': ['ويكس'], 'google': ['جوجل', 'غوغل'],
  'amazon': ['أمازون', 'امازون'], 'booking': ['بوكينج', 'بوكنج', 'booking.com'], 'airbnb': ['اير بي ان بي', 'إير بي إن بي'],
  'expedia': ['اكسبيديا', 'إكسبيديا'], 'kfc': ['كنتاكي', 'كي اف سي'], 'krispy kreme': ['كريسبي كريم'],
  'hardees': ['هارديز'], 'starbucks': ['ستاربكس', 'ستارباكس'], 'ariel': ['اريال', 'أريال'], 'tide': ['تايد'],
  'omo': ['اومو', 'أومو'], 'sunlight': ['صن لايت'], 'adidas': ['اديداس', 'أديداس'], 'nike': ['نايك', 'نايكي'],
  'zara': ['زارا'], 'hm': ['اتش اند ام', 'إتش أند إم', 'h&m'], 'pepsico': ['بيبسيكو'],
  'la roche posay': ['لاروش بوزيه', 'لا روش بوزيه'], 'johnson johnson': ['جونسون اند جونسون', 'جونسون وجونسون'],
  'unilever': ['يونيليفر'], 'netflix': ['نتفليكس', 'نتفلكس'], 'schweppes': ['شويبس'],
  'loreal': ['لوريال', 'لوريأل'], 'marlboro': ['مارلبورو'], 'glad': ['جلاد'], 'zest': ['زيست'],
  'head shoulders': ['هيد اند شولدرز', 'هيد آند شولدرز'], 'americana': ['امريكانا', 'أمريكانا', 'أميركانا', 'americana quality'], 'pantene': ['بانتين'],
  'dolphin': ['دولفين'], 'rose garden': ['روز جاردن'], 'lino': ['لينو'], 'v7': ['في سفن','فيكولا','في كولا','vicola','v cola'],
  'caltex': ['كالتكس'], 'texaco': ['تكساكو'], 'marvel': ['مارفل'], 'ring': ['رينج'], 'hewlett packard enterprise': ['هيوليت باكارد انتربرايز'],
  'camay': ['كاميه'], 'twix': ['تويكس'], 'pampers': ['بامبرز'], 'union air': ['يونيون إير'], 'hugo': ['هوجو'], 'kodak': ['كوداك'], 'lux': ['لوكس'], 'axe': ['أكس للعطور'], 'rexona': ['ريكسونا'], 'dove': ['دوف'], 'lipton': ['ليبتون'], 'volvo': ['فولفو'], 'comfort': ['كومفورت'], 'spotify': ['سبوتيفاي'], 'ikea': ['إكيكا'], 'scania': ['سكانيا'], 'vaseline': ['فازلين'], 'lifebuoy': ['لايف بوي'], 'knorr': ['كينور'], 'kellogg\'s': ['كيلوجز'], 'philips': ['فيليبس'], 'chiclets': ['تشيلكتس'], 'dasani': ['دساني'], 'olay': ['أولاي'], 'braun': ['براون'], 'maggi': ['ماجي'], 'cheetos': ['شيتوس'], '7up': ['سفن آب'], 'pringles': ['برينجلز'], 'dairy milk': ['ديري ميلك'], 'bubbly': ['بابلي'], 'flake': ['فلاك'], 'mars': ['مارس'], 'bounty': ['باونتي'], 'snickers': ['سنيكرز'], 'signal': ['سيجنال'], 'mirinda': ['ميرندا'], 'danette': ['دانيت'], 'activia': ['اكتيفيا'], 'halls': ['هولز'], 'tuc': ['توك'], 'clear': ['كلير'], 'trident': ['ترايدنت'], 'clorets': ['كلورتس'], 'pert': ['بيرت'], 'aquafina': ['أكوافينا', 'اكوافينا'], 'tang': ['تانج'], 'kraft': ['كرافت'], 'persil': ['بيرسيل'], 'johnson\'s': ['جونسون'],
'mcvitie\'s': ['ماكفيتيز'],
  'breadfast': ['بريدفاست'],
  'farm frites': ['فارم فريتس'],
  'yopolis': ['يوبوليس'],
  'hero': ['هيرو'],
  'imtenan': ['امتنان'],
  'atyab': ['أطياب', 'اطياب'],
  'indomie': ['اندومي', 'إندومي'],
  'president': ['بريزيدون', 'بريزيدنت'],
  'haribo': ['هاريبو'],
  'mountain dew': ['ماونتن ديو'],
  'quaker': ['كويكر'],
  'downy': ['داوني'],
  'baraka': ['بركة'],
  'safi': ['صافي'],
  'elano': ['إيلانو', 'ايلانو'],
  'dixie mills': ['ديكسي ميلز'],
  'faragalla': ['فرج الله', 'فرجالو', 'faragello'],
  'panda': ['باندا'],
}
const aliasKey = value => String(value || '').normalize('NFKD').replace(/\+/g, 'plus').replace(/\p{M}/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
export const normalizeBrandAlias = aliasKey
// Build once. Classification runs for whole catalog pages; rescanning and normalizing
// every alias inside every reference comparison blocks the UI thread on entry.
const canonicalByAlias = new Map()
const aliasesByCanonical = new Map()
for (const [name, aliases] of Object.entries(BRAND_ALIASES)) {
  const canonical = aliasKey(name)
  if (!aliasesByCanonical.has(canonical)) aliasesByCanonical.set(canonical, [name, ...aliases])
  for (const value of [name, ...aliases]) {
    const key = aliasKey(value)
    if (!canonicalByAlias.has(key)) canonicalByAlias.set(key, canonical)
  }
}
export function canonicalBrandKey(value) {
  const key = aliasKey(value)
  return canonicalByAlias.get(key) || key
}
export function brandAliasesFor(searchText) {
  return [...(aliasesByCanonical.get(canonicalBrandKey(searchText)) || [])]
}

