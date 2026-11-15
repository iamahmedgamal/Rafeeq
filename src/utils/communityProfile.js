export const COMMUNITY_ROOMS = [
  { id: 'services', label: 'المصالح الحكومية', desc: 'اسأل عن الأوراق والخطوات وتجارب المكاتب' },
  { id: 'transit', label: 'المواصلات والطرق', desc: 'أروح منين لفين، الزحمة، وتحديثات الأجرة' },
  { id: 'family', label: 'الأسرة والأطفال', desc: 'تجارب أولياء الأمور (ليست بديلاً عن الطبيب)' }
]

export const POST_TAGS = [
  { id: 'question', label: 'استفسار', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
  { id: 'experience', label: 'تجربة ناجحة', color: 'bg-emerald/15 text-[#168B78] dark:text-[#BDE5D9]' },
  { id: 'warning', label: 'تحذير', color: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' },
  { id: 'fee_update', label: 'تحديث رسوم', color: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' }
]

// 16 unified vector-style avatars: 12 cute animals/characters (zero pigs) + 4 exclusive Pro avatars
export const AVATARS = [
  { id: 'av_1', label: 'قطة لطيفة', gender: 'unspecified', bg: '#E5F2EE', fg: '#123F46', accent: '#168B78', shape: 'cat', proOnly: false },
  { id: 'av_2', label: 'كلب وفي', gender: 'unspecified', bg: '#FEF3C7', fg: '#78350F', accent: '#D97706', shape: 'dog', proOnly: false },
  { id: 'av_3', label: 'باندا هادئ', gender: 'unspecified', bg: '#F1F5F9', fg: '#0F172A', accent: '#168B78', shape: 'panda', proOnly: false },
  { id: 'av_4', label: 'بومة حكيمة', gender: 'unspecified', bg: '#EDE9FE', fg: '#4C1D95', accent: '#8B5CF6', shape: 'owl', proOnly: false },
  { id: 'av_5', label: 'ثعلب ذكي', gender: 'unspecified', bg: '#FFEDD5', fg: '#9A3412', accent: '#F97316', shape: 'fox', proOnly: false },
  { id: 'av_6', label: 'أسد شجاع', gender: 'male', bg: '#FEF9C3', fg: '#713F12', accent: '#EAB308', shape: 'lion', proOnly: false },
  { id: 'av_7', label: 'أرنب مرح', gender: 'female', bg: '#FCE7F3', fg: '#831843', accent: '#EC4899', shape: 'rabbit', proOnly: false },
  { id: 'av_8', label: 'كوالا لطيف', gender: 'unspecified', bg: '#DBEAFE', fg: '#1E3A8A', accent: '#3B82F6', shape: 'koala', proOnly: false },
  { id: 'av_9', label: 'صقر مصري', gender: 'male', bg: '#CCFBF1', fg: '#134E4A', accent: '#14B8A6', shape: 'falcon', proOnly: false },
  { id: 'av_10', label: 'بطريق ظريف', gender: 'unspecified', bg: '#E0F2FE', fg: '#0C4A6E', accent: '#0284C7', shape: 'penguin', proOnly: false },
  { id: 'av_11', label: 'غزال رشيق', gender: 'female', bg: '#FFE4E6', fg: '#881337', accent: '#F43F5E', shape: 'deer', proOnly: false },
  { id: 'av_12', label: 'دب ودود', gender: 'unspecified', bg: '#DCFCE7', fg: '#14532D', accent: '#22C55E', shape: 'bear', proOnly: false },
  // Pro-exclusive avatars
  { id: 'av_pro_1', label: 'تاج ذهبي', gender: 'unspecified', bg: '#123F46', fg: '#F4B942', accent: '#BDE5D9', shape: 'crown', proOnly: true },
  { id: 'av_pro_2', label: 'درع برو', gender: 'male', bg: '#0B2529', fg: '#F4B942', accent: '#168B78', shape: 'shield', proOnly: true },
  { id: 'av_pro_3', label: 'ماسة برو', gender: 'female', bg: '#1E293B', fg: '#F4B942', accent: '#F472B6', shape: 'gem', proOnly: true },
  { id: 'av_pro_4', label: 'شعلة سفير', gender: 'unspecified', bg: '#123F46', fg: '#FFFFFF', accent: '#F4B942', shape: 'flame', proOnly: true }
]

export const GENDERS = [
  { id: 'male', label: 'ذكر' },
  { id: 'female', label: 'أنثى' },
  { id: 'unspecified', label: 'يفضل عدم التحديد' }
]

export const TIERS = [
  { id: 'new', min: 0, label: 'عضو جديد', bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-700 dark:text-slate-200' },
  { id: 'active', min: 25, label: 'مشارك نشط', bg: 'bg-emerald/15', text: 'text-[#168B78] dark:text-[#BDE5D9]' },
  { id: 'guide', min: 75, label: 'دليل مجتمعي', bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-800 dark:text-purple-200' },
  { id: 'expert', min: 200, label: 'خبير رفيق', bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-900 dark:text-amber-200' },
  { id: 'ambassador', min: 500, label: 'سفير رفيق', bg: 'bg-[#123F46] dark:bg-[#F4B942]', text: 'text-[#F4B942] dark:text-[#123F46]' }
]

export const BADGE_DEFS = {
  first_post: { id: 'first_post', label: 'أول مشاركة', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
  helper_5: { id: 'helper_5', label: 'مساعد نشط', color: 'bg-emerald/15 text-[#168B78] dark:text-[#BDE5D9]' },
  best_answer: { id: 'best_answer', label: 'إجابة معتمدة', color: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' },
  liked_10: { id: 'liked_10', label: 'محبوب المجتمع', color: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' },
  top_expert: { id: 'top_expert', label: 'خبير 200+', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200' },
  pro_supporter: { id: 'pro_supporter', label: 'رفيق برو', color: 'bg-[#123F46] text-[#F4B942] dark:bg-[#F4B942] dark:text-[#123F46]' }
}

// Balanced anti-farming point rules
export const POINTS_RULES = {
  post: 1,
  comment: 1,
  like: 5,
  dislike: -2,
  bestAnswer: 20
}

export function pickDefaultAvatar(uid = '') {
  const free = AVATARS.filter(a => !a.proOnly)
  let sum = 0
  for (let i = 0; i < uid.length; i++) sum += uid.charCodeAt(i)
  return free[sum % free.length]
}

export function getAvatarById(id) {
  return AVATARS.find(a => a.id === id) || AVATARS[0]
}

export function getTierForPoints(points = 0) {
  const p = Number(points) || 0
  let cur = TIERS[0]
  for (const t of TIERS) if (p >= t.min) cur = t
  return cur
}

export function computeEarnedBadges(stats = {}) {
  const out = []
  if ((stats.postsCount || 0) >= 1) out.push('first_post')
  if ((stats.commentsCount || 0) >= 5) out.push('helper_5')
  if ((stats.bestAnswersCount || 0) >= 1) out.push('best_answer')
  if ((stats.likesReceived || 0) >= 10) out.push('liked_10')
  if ((stats.points || 0) >= 200) out.push('top_expert')
  if (stats.isPro) out.push('pro_supporter')
  return out
}
