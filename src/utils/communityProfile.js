import { HEALTH_FEATURES } from './features.js'
export const COMMUNITY_ROOMS = [
  { id: 'services', label: 'ورقك ومصالحك', desc: 'الأوراق والرسوم وخطوات المكاتب والخدمات الحكومية وتجارب الناس فيها' },
  { id: 'transit', label: 'مواصلاتك', desc: 'مترو وقطارات وسوبر جيت وميكروباص: الطرق والزحمة والأسعار والتحديثات' },
  { id: 'family', label: 'بيتك وأسرتك', desc: (HEALTH_FEATURES?'البيت والعيلة والأولاد والمدارس والصحة اليومية (مش بديل عن الطبيب)':'البيت والعيلة والأولاد والمدارس') }
]

export const POST_TAGS = [
  { id: 'question', label: 'استفسار', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
  { id: 'experience', label: 'تجربة ناجحة', color: 'bg-emerald/15 text-brand dark:text-mint' },
  { id: 'warning', label: 'تحذير', color: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' },
  { id: 'fee_update', label: 'تحديث رسوم', color: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' }
]

export const APP_THEMES = [
  { id: 'classic', label: 'رفيق الكلاسيكي', preview: 'linear-gradient(135deg, #123F46, #168B78)', proOnly: false },
  { id: 'emerald_calm', label: 'زمردي هادئ', preview: '#0F766E', proOnly: false },
  { id: 'nile_mist', label: 'نيلي سماوي', preview: '#1D4ED8', proOnly: false },
  { id: 'graphite_slate', label: 'رمادي جرافيت', preview: 'linear-gradient(135deg, #1E293B, #475569)', proOnly: false },
  { id: 'papyrus_sand', label: 'رمال البردي الدافئة', preview: 'linear-gradient(135deg, #78350F, #D97706)', proOnly: true },
  { id: 'mediterranean_breeze', label: 'نسيم المتوسط', preview: 'linear-gradient(135deg, #0C4A6E, #0284C7)', proOnly: true },
  { id: 'emerald_night', label: 'زمردي عميق', preview: 'linear-gradient(135deg, #064E3B, #10B981)', proOnly: true },
  { id: 'midnight_indigo', label: 'نيلي عصري', preview: 'linear-gradient(135deg, #1E3A8A, #0284C7)', proOnly: true },
  { id: 'warm_night', label: 'عنبري دافئ', preview: '#B45309', proOnly: true },
  { id: 'royal_gold', label: 'ذهبي ملكي', preview: 'linear-gradient(135deg, #123F46, #B45309, #F4B942)', proOnly: true },
  { id: 'nubian_terracotta', label: 'طمي النوبة الأصيل', preview: 'linear-gradient(135deg, #7C2D12, #EA580C)', proOnly: true },
  { id: 'burgundy_velvet', label: 'عنابي فاخر', preview: 'linear-gradient(135deg, #4C0519, #E11D48)', proOnly: true },
  { id: 'royal_violet', label: 'بنفسجي ملكي', preview: 'linear-gradient(135deg, #3B0764, #7C3AED)', proOnly: true }
]

export const PRO_NAME_COLORS = [
  { id: 'default', label: 'افتراضي', hex: '' },
  { id: 'gold', label: 'ذهبي ملكي', hex: '#D97706' },
  { id: 'emerald', label: 'زمردي النيل', hex: '#0D9488' },
  { id: 'sky', label: 'ياقوتي سماوي', hex: '#0284C7' },
  { id: 'rose', label: 'عنابي دافئ', hex: '#BE123C' },
  { id: 'violet', label: 'بنفسجي ملكي', hex: '#7C3AED' }
]

export const STAFF_TAG_SUGGESTIONS = [
  { label: 'فريق رفيق', bg: '#123F46', text: '#F4B942' },
  { label: 'مؤسس رفيق', bg: '#7C2D12', text: '#FDE68A' },
  { label: 'مشرف اسأل مجرب', bg: '#1E3A8A', text: '#BAE6FD' },
  { label: 'خبير معتمد', bg: '#065F46', text: '#A7F3D0' },
  { label: 'VIP داعم', bg: '#4C1D95', text: '#DDD6FE' }
]

// 38 unified vector avatars: 16 classic + 8 Egyptian/Arab Flat Vector characters + 6 Egyptian thematic icons + 8 animated Pro + 6 hidden Admin-only VIP (zero pigs)
export const AVATARS = [
  { id: 'av_1', label: 'قطة لطيفة', gender: 'unspecified', bg: '#E4F2EE', fg: '#123F46', accent: '#168B78', shape: 'cat', proOnly: false },
  { id: 'av_2', label: 'كلب وفي', gender: 'unspecified', bg: '#FEF3C7', fg: '#78350F', accent: '#D97706', shape: 'dog', proOnly: false },
  { id: 'av_3', label: 'باندا هادئ', gender: 'unspecified', bg: '#EBF3F0', fg: '#0F172A', accent: '#168B78', shape: 'panda', proOnly: false },
  { id: 'av_4', label: 'بومة حكيمة', gender: 'unspecified', bg: '#EDE9FE', fg: '#4C1D95', accent: '#8B5CF6', shape: 'owl', proOnly: false },
  { id: 'av_5', label: 'ثعلب ذكي', gender: 'unspecified', bg: '#FFEDD5', fg: '#9A3412', accent: '#F97316', shape: 'fox', proOnly: true },
  { id: 'av_6', label: 'أسد شجاع', gender: 'male', bg: '#FEF9C3', fg: '#713F12', accent: '#EAB308', shape: 'lion', proOnly: true },
  { id: 'av_7', label: 'أرنب مرح', gender: 'female', bg: '#FCE7F3', fg: '#831843', accent: '#EC4899', shape: 'rabbit', proOnly: true },
  { id: 'av_8', label: 'كوالا لطيف', gender: 'unspecified', bg: '#DBEAFE', fg: '#1E3A8A', accent: '#3B82F6', shape: 'koala', proOnly: true },
  { id: 'av_9', label: 'صقر مصري', gender: 'male', bg: '#CCFBF1', fg: '#134E4A', accent: '#14B8A6', shape: 'falcon', proOnly: true },
  { id: 'av_10', label: 'بطريق ظريف', gender: 'unspecified', bg: '#E0F2FE', fg: '#0C4A6E', accent: '#0284C7', shape: 'penguin', proOnly: true },
  { id: 'av_11', label: 'غزال رشيق', gender: 'female', bg: '#FFE4E6', fg: '#881337', accent: '#F43F5E', shape: 'deer', proOnly: true },
  { id: 'av_12', label: 'دب ودود', gender: 'unspecified', bg: '#DCFCE7', fg: '#14532D', accent: '#22C55E', shape: 'bear', proOnly: true },
  { id: 'av_13', label: 'جمل الصحراء', gender: 'male', bg: '#FEF3C7', fg: '#92400E', accent: '#F59E0B', shape: 'camel', proOnly: true },
  { id: 'av_14', label: 'زهرة اللوتس', gender: 'female', bg: '#FCE7F3', fg: '#9D174D', accent: '#EC4899', shape: 'lotus', proOnly: true },
  { id: 'av_15', label: 'رائد فضاء', gender: 'unspecified', bg: '#E0E7FF', fg: '#1E1B4B', accent: '#6366F1', shape: 'astronaut', proOnly: true },
  { id: 'av_16', label: 'بوصلة المغامر', gender: 'unspecified', bg: '#CCFBF1', fg: '#115E59', accent: '#0D9488', shape: 'compass', proOnly: true },
  // 8 Egyptian/Arab Flat Vector human character avatars
  { id: 'av_17', label: 'شاب مصري', gender: 'male', bg: '#E5F2EE', fg: '#123F46', accent: '#168B78', shape: 'h_man', proOnly: false },
  { id: 'av_18', label: 'شاب بالنظارة', gender: 'male', bg: '#E0F2FE', fg: '#123F46', accent: '#0284C7', shape: 'h_man_glasses', proOnly: false },
  { id: 'av_19', label: 'فتاة محجبة', gender: 'female', bg: '#FCE7F3', fg: '#123F46', accent: '#168B78', shape: 'h_hijab', proOnly: false },
  { id: 'av_20', label: 'أم مصرية', gender: 'female', bg: '#FEF3C7', fg: '#123F46', accent: '#D97706', shape: 'h_hijab2', proOnly: true },
  { id: 'av_21', label: 'فتاة عصرية', gender: 'female', bg: '#FFE4E6', fg: '#123F46', accent: '#E11D48', shape: 'h_girl_hair', proOnly: false },
  { id: 'av_22', label: 'جد حكيم', gender: 'male', bg: '#F1F5F9', fg: '#123F46', accent: '#64748B', shape: 'h_elder', proOnly: false },
  { id: 'av_23', label: 'جدة حنونة', gender: 'female', bg: '#EDE9FE', fg: '#123F46', accent: '#7C3AED', shape: 'h_elder_f', proOnly: true },
  { id: 'av_24', label: 'مبدع تقني', gender: 'male', bg: '#CCFBF1', fg: '#123F46', accent: '#0D9488', shape: 'h_tech', proOnly: true },
  // 6 New Egyptian Heritage & Profession Flat Duotone Vector Avatars (Free)
  { id: 'av_25', label: 'مركب النيل (فلوكة)', gender: 'unspecified', bg: '#E0F2FE', fg: '#0C4A6E', accent: '#0284C7', shape: 'nile_felucca', proOnly: true },
  { id: 'av_26', label: 'فانوس التراث', gender: 'unspecified', bg: '#FEF3C7', fg: '#78350F', accent: '#F59E0B', shape: 'islamic_lantern', proOnly: true },
  { id: 'av_27', label: 'واحة النخيل', gender: 'unspecified', bg: '#DCFCE7', fg: '#14532D', accent: '#16A34A', shape: 'palm_oasis', proOnly: true },
  { id: 'av_28', label: 'تاج الحضارة', gender: 'unspecified', bg: '#FEF9C3', fg: '#713F12', accent: '#D97706', shape: 'pharaoh_crown', proOnly: true },
  { id: 'av_29', label: 'طبيب العائلة', gender: 'unspecified', bg: '#CCFBF1', fg: '#115E59', accent: '#0D9488', shape: 'doctor_care', proOnly: true },
  { id: 'av_30', label: 'مهندس البناء', gender: 'unspecified', bg: '#FFEDD5', fg: '#9A3412', accent: '#EA580C', shape: 'engineer_helmet', proOnly: true },
  // 8 Animated Pro-exclusive avatars — own art since Dec 5 2026 (royal/glow accessories, their own motion)
  { id: 'av_pro_1', label: HEALTH_FEATURES ? 'أمير النيل (Pro)' : 'أمير النيل', gender: 'male', bg: '#0B3B36', fg: '#F4B942', accent: '#34D399', shape: 'pro_1', proOnly: true },
  { id: 'av_pro_2', label: HEALTH_FEATURES ? 'رائدة النور (Pro)' : 'رائدة النور', gender: 'female', bg: '#1B2A4A', fg: '#FDE68A', accent: '#38BDF8', shape: 'pro_2', proOnly: true },
  { id: 'av_pro_3', label: HEALTH_FEATURES ? 'مبدع رفيق (Pro)' : 'مبدع رفيق', gender: 'male', bg: '#101A2E', fg: '#7DD3FC', accent: '#F4B942', shape: 'pro_3', proOnly: true },
  { id: 'av_pro_4', label: HEALTH_FEATURES ? 'نجمة المجتمع (رفيق برو)' : 'نجمة المجتمع', gender: 'female', bg: '#3B0A2A', fg: '#FBCFE8', accent: '#F59E0B', shape: 'pro_4', proOnly: true },
  { id: 'av_pro_5', label: HEALTH_FEATURES ? 'حكيم العائلة (Pro)' : 'حكيم العائلة', gender: 'male', bg: '#122B22', fg: '#FDE68A', accent: '#34D399', shape: 'pro_5', proOnly: true },
  { id: 'av_pro_6', label: HEALTH_FEATURES ? 'ست الكل (Pro)' : 'ست الكل', gender: 'female', bg: '#1E1B4B', fg: '#FDE68A', accent: '#A5B4FC', shape: 'pro_6', proOnly: true },
  { id: 'av_pro_7', label: HEALTH_FEATURES ? 'فارس الأناقة (Pro)' : 'فارس الأناقة', gender: 'male', bg: '#2A1035', fg: '#FDE047', accent: '#C084FC', shape: 'pro_7', proOnly: true },
  { id: 'av_pro_8', label: HEALTH_FEATURES ? 'رفيقة الأسرة (Pro)' : 'رفيقة الأسرة', gender: 'female', bg: '#3A1020', fg: '#FDE68A', accent: '#FB7185', shape: 'pro_8', proOnly: true },
  // Animated additions (Dec 2026): variety of Egyptian characters; one more free (av_31), the rest Pro
  { id: 'av_31', label: 'بنت بفيونكة', gender: 'female', bg: '#FEF3C7', fg: '#123F46', accent: '#EC4899', shape: 'h_girl_bow', proOnly: false },
  { id: 'av_32', label: 'شاب بدقن', gender: 'male', bg: '#FFEDD5', fg: '#123F46', accent: '#EA580C', shape: 'h_man_beard', proOnly: true },
  { id: 'av_33', label: 'ولد بكاب', gender: 'male', bg: '#E0F2FE', fg: '#123F46', accent: '#DC2626', shape: 'h_boy_cap', proOnly: true },
  { id: 'av_34', label: 'بنت شعر مجعد', gender: 'female', bg: '#CCFBF1', fg: '#123F46', accent: '#0D9488', shape: 'h_girl_curly', proOnly: true },
  { id: 'av_35', label: 'بنت بوب', gender: 'female', bg: '#E0E7FF', fg: '#123F46', accent: '#6366F1', shape: 'h_girl_bob', proOnly: true },
  // 6 Hidden Admin-only VIP avatars
  { id: 'av_vip_1', label: 'تنين الزمرد (VIP)', gender: 'unspecified', bg: '#022C22', fg: '#34D399', accent: '#F4B942', shape: 'flame', anim: 'flame', proOnly: true, vipOnly: true },
  { id: 'av_vip_2', label: 'نجم المجرة (VIP)', gender: 'unspecified', bg: '#0F172A', fg: '#E879F9', accent: '#38BDF8', shape: 'star', anim: 'float', proOnly: true, vipOnly: true },
  { id: 'av_vip_3', label: 'تاج السفير (VIP)', gender: 'unspecified', bg: '#450A0A', fg: '#FDE047', accent: '#FB7185', shape: 'crown', anim: 'flame', proOnly: true, vipOnly: true },
  { id: 'av_vip_4', label: 'سيف العدالة (VIP)', gender: 'unspecified', bg: '#172554', fg: '#93C5FD', accent: '#F4B942', shape: 'shield', anim: 'pulse', proOnly: true, vipOnly: true },
  { id: 'av_vip_5', label: 'جوهرة القمر (VIP)', gender: 'unspecified', bg: '#2E1065', fg: '#F0ABFC', accent: '#FDE68A', shape: 'gem', anim: 'float', proOnly: true, vipOnly: true },
  { id: 'av_vip_6', label: 'شعار رفيق الذهبي (VIP)', gender: 'unspecified', bg: '#123F46', fg: '#F4B942', accent: '#FFFFFF', shape: 'star', anim: 'pulse', proOnly: true, vipOnly: true }
]

export const GENDERS = [
  { id: 'male', label: 'ذكر' },
  { id: 'female', label: 'أنثى' },
  { id: 'unspecified', label: 'يفضل عدم التحديد' }
]

export const TIERS = [
  { id: 'new', min: 0, label: 'عضو جديد', en: 'New', bg: 'bg-slate-100 dark:bg-slate-700', text: 'text-slate-700 dark:text-slate-200' },
  { id: 'active', min: 25, label: 'مشارك نشط', en: 'Active', bg: 'bg-emerald/15', text: 'text-brand dark:text-mint' },
  { id: 'guide', min: 75, label: 'دليل مجتمعي', en: 'Guide', bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-800 dark:text-purple-200' },
  { id: 'expert', min: 200, label: 'خبير رفيق', en: 'Expert', bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-900 dark:text-amber-200' },
  { id: 'ambassador', min: 500, label: 'سفير رفيق', en: 'Ambassador', bg: 'bg-nile dark:bg-brass', text: 'text-brass dark:text-nile' }
]

export const BADGE_DEFS = {
  first_post: { id: 'first_post', label: 'أول مشاركة', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
  helper_5: { id: 'helper_5', label: 'مساعد نشط', color: 'bg-emerald/15 text-brand dark:text-mint' },
  best_answer: { id: 'best_answer', label: 'إجابة معتمدة', color: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200' },
  liked_10: { id: 'liked_10', label: 'محبوب المجتمع', color: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200' },
  top_expert: { id: 'top_expert', label: 'خبير 200+', color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200' },
  pro_supporter: { id: 'pro_supporter', label: HEALTH_FEATURES ? 'رفيق برو' : 'عضو مميز', color: 'bg-nile text-brass dark:bg-brass dark:text-nile' },
  vip_founder: { id: 'vip_founder', label: 'VIP مميز', color: 'bg-gradient-to-r from-amber-500 to-rose-500 text-white' },
  organized: { id: 'organized', label: 'منظم', color: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200' },
  family_companion: { id: 'family_companion', label: 'رفيق الأسرة', color: 'bg-emerald/15 text-brand dark:text-mint' },
  explorer: { id: 'explorer', label: 'مستكشف', color: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200' },
  pro_leader: { id: 'pro_leader', label: HEALTH_FEATURES ? 'قائد ملهم Pro' : 'قائد ملهم', proOnly: true, color: 'bg-gradient-to-r from-teal-700 to-amber-600 text-white' },
  pro_impact: { id: 'pro_impact', label: HEALTH_FEATURES ? 'صانع أثر Pro' : 'صانع أثر', proOnly: true, color: 'bg-gradient-to-r from-emerald-700 to-teal-900 text-amber-200' }
}

export const POINTS_RULES = {
  post: 1,
  comment: 1,
  like: 5,
  dislike: 0,
  bestAnswer: 20,
  dailyActionCap: 10,
  dailyLikeCap: 25,
  minAccountAgeHours: 0
}

export function normalizeUsername(raw = '') {
  return String(raw || '').trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 20)
}

export function pickDefaultAvatar(uid = '') {
  const free = AVATARS.filter(a => !a.proOnly && !a.vipOnly)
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

// The badges computeEarnedBadges can award, and what each one counts, so a card can show a badge that is not earned
// yet as progress towards it instead of as an award. Anything else in BADGE_DEFS is granted by hand or comes from a
// subscription, so it is never shown as something a member is still working towards.
export const EARNED_BADGE_IDS = ['first_post', 'helper_5', 'best_answer', 'liked_10', 'top_expert']
export const EARNED_BADGE_PROGRESS = {
  first_post: { stat: 'postsCount', target: 1 },
  helper_5: { stat: 'commentsCount', target: 5 },
  best_answer: { stat: 'bestAnswersCount', target: 1 },
  liked_10: { stat: 'likesReceived', target: 10 },
  top_expert: { stat: 'points', target: 200 }
}

// A badge that has a rule to earn it is never granted by hand, and رفيق برو comes from the subscription, so neither may
// arrive as a manual grant. Everything else in BADGE_DEFS exists only to be given, and those are the only ids a manual
// grant may carry: the award rule starts from manualBadges, so anything left there stays earned for good.
export function canGrantBadgeManually(id) {
  return !!BADGE_DEFS[id] && id !== 'pro_supporter' && !EARNED_BADGE_IDS.includes(id)
}

export function computeEarnedBadges(stats = {}) {
  const out = Array.isArray(stats.manualBadges) ? [...stats.manualBadges] : []
  if ((stats.postsCount || 0) >= 1 && !out.includes('first_post')) out.push('first_post')
  if ((stats.commentsCount || 0) >= 5 && !out.includes('helper_5')) out.push('helper_5')
  if ((stats.bestAnswersCount || 0) >= 1 && !out.includes('best_answer')) out.push('best_answer')
  if ((stats.likesReceived || 0) >= 10 && !out.includes('liked_10')) out.push('liked_10')
  if ((stats.points || 0) >= 200 && !out.includes('top_expert')) out.push('top_expert')
  if (stats.isPro && !out.includes('pro_supporter')) out.push('pro_supporter')
  return out
}

export function suggestUsername(displayName = '', email = '', uid = '', minLen = 5, withSuffix = false) {
  const baseFromName = normalizeUsername(displayName)
  const baseFromEmail = normalizeUsername(String(email || '').split('@')[0])
  let base = (baseFromName.length >= 3 ? baseFromName : baseFromEmail).slice(0, 16)
  if (base.length < 3) base = 'rafeeq'
  if (!withSuffix && base.length >= minLen) return base
  const suffix = String(uid || '').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toLowerCase() || String(Math.floor(100 + Math.random() * 900))
  return `${base}_${suffix}`.slice(0, 20)
}

export const AVATAR_FRAMES = [
  { id: 'default', label: 'كلاسيكي', ring: 'ring-1 ring-slate-200 dark:ring-night-line', proOnly: false, vipOnly: false },
  { id: 'emerald', label: 'زمردي', ring: 'ring-2 ring-brand', proOnly: false, vipOnly: false },
  { id: 'achievement', label: 'إطار الإنجاز', ring: 'ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-white dark:ring-offset-[#103238]', proOnly: false, vipOnly: false },
  { id: 'gold', label: HEALTH_FEATURES ? 'ذهبي Pro' : 'ذهبي', ring: 'ring-2 ring-brass', proOnly: true, vipOnly: false },
  { id: 'flame', label: HEALTH_FEATURES ? 'متوهج Pro' : 'متوهج', ring: 'ring-2 ring-amber-500 rf-av-pulse', proOnly: true, vipOnly: false },
  { id: 'vip_royal', label: 'تاج VIP مخفي', ring: 'ring-2 ring-violet-500 rf-av-flame', proOnly: true, vipOnly: true }
]

export function getFrameById(id) {
  return AVATAR_FRAMES.find(f => f.id === id) || AVATAR_FRAMES[0]
}

export const SPECIAL_EMOTES = [
  { id: 'none', label: 'بدون إيموت', icon: '', proOnly: false, vipOnly: false },
  { id: 'star', label: 'نجمة', icon: '★', proOnly: false, vipOnly: false },
  { id: 'crown', label: HEALTH_FEATURES ? 'تاج Pro' : 'تاج', icon: '♛', proOnly: true, vipOnly: false },
  { id: 'flame', label: HEALTH_FEATURES ? 'شعلة Pro' : 'شعلة', icon: '✦', proOnly: true, vipOnly: false },
  { id: 'vip_gem', label: 'جوهرة VIP (مخفي)', icon: '◆', proOnly: true, vipOnly: true },
  { id: 'vip_shield', label: 'درع المؤسس (مخفي)', icon: '⛨', proOnly: true, vipOnly: true }
]

export function referralCodeForUid(uid = '') {
  const s = String(uid || '')
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return 'RFQ' + (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6)
}

export function formatPoints(n = 0) {
  const v = Math.max(0, Number(n) || 0)
  if (v < 1000) return String(Math.round(v))
  const k = Math.floor(v / 100) / 10
  return (Number.isInteger(k) ? String(k) : k.toFixed(1).replace(/\.0$/, '')) + 'k'
}

