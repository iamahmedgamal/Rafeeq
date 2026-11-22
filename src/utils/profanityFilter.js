export const REVIEW_WORD_ADDITIONS = ['kosomak', 'kosomko', 'kosomkom', 'kossomak', 'kossomk', 'kosomek', 'sharmoota', 'sharmootah', 'sharmout', 'metnaak', 'mtnaka', 'm3aras', 'ya khawal', 'ebn el kalb', 'ibn el kalb', 'ابن الجزمة', 'يا جزمة', 'هقتلك', 'هفضحك', 'هأذيك', 'هاذيك', 'هكسر عضمك', 'fck', 'phuck', 'phuk', 'stfu']
export const DEFAULT_BLOCKED_WORDS = [
  // Arabic profanity & abuse (normalized)
  'كس', 'كسم', 'احا', 'شرموط', 'شرموطه', 'عرص', 'خول', 'متناك', 'منيوك', 'قحب', 'لبوه', 'وسخ', 'زباله', 'ابن الكلب', 'ابن الحرام', 'يلعن', 'عاهر', 'كلب', 'حمار', 'غبي', 'حيوان', 'تافه', 'حقير', 'زبال', 'نجس', 'سافل', 'منحط', 'كسمك', 'كس امك', 'يا ابن',
  'مخنث', 'داعر', 'زاني', 'لوطي', 'فاجر', 'فاجرة', 'ساقط', 'ساقطة', 'قذر', 'قذرة', 'منيوكة', 'متناكة', 'كسمين', 'كسختك', 'يلعن دين', 'يلعن ابوك', 'يلعن امك', 'تفه عليك', 'الله ياخدك', 'غور في داهية', 'يا واطي', 'واطي', 'نصاب', 'حرامي', 'مرتشي', 'بلطجي', 'رخم', 'معرص', 'متخلف', 'اهبل', 'عبيط', 'مجنون', 'كلب ابن كلب', 'بنت كلب', 'ولاد كلب', 'يا كلب', 'يا حمار', 'يا خول', 'يا عرص', 'زبي', 'طيز', 'طيزك', 'زبك', 'بزاز', 'مص زبي', 'شرمطة', 'وساخة', 'قذارة', 'ابن وسخة', 'بنت وسخة', 'ابن متناكة', 'شاذ', 'خنيث',
  // Franco-Arab & additional Egyptian/Arabic profanity & harassment
  'kosomk', 'ksmk', 'kosom', 'a7a', 'ahaa', 'sharmoot', 'sharmota', 'sharmouta', '3ars', 'aars', 'khawal', '5awal', 'metnak', 'mtnak', 'manyook', 'mnyok', 'labwa', 'lbwa', 'zeby', 'zebi', 'teez', 'teezk',
  'يا معرص', 'يا متناك', 'يا منيوك', 'يا شرموط', 'يا شرموطة', 'يا لبوة', 'يا قحبة', 'ابن المتناكة', 'ابن الشرموطة', 'ابن القحبة', 'ابن الوسخة', 'ابن العرص', 'ابن الخول', 'بنت الشرموطة', 'بنت المتناكة',
  'كسمكم', 'كسمها', 'كسمه', 'كس امه', 'كس امها', 'كس اختك', 'كس عرضك', 'شرموطتكم', 'تعريص', 'معرصين', 'خولات', 'شراميط', 'منايك', 'متناكين', 'قحاب', 'لباوي', 'نيك', 'انيكك', 'هنيكك', 'يتناك', 'تتناك',
  'زبر', 'زبري', 'كسك', 'طيزها', 'طيزه', 'مصمص', 'بعبص', 'بعبصة', 'تحرش', 'متحرش', 'قواد', 'ديوث', 'قرني', 'مأجور', 'كلاب', 'حمير', 'بهايم', 'بهيمة', 'خنزير', 'خنازير', 'ملعون', 'لعنة الله عليك',
  'يلعن سلسفيل', 'يلعن ميتين', 'ميتين امك', 'ميتين ابوك', 'كفر', 'زنديق', 'ملحد كلب', 'انتحر', 'موت نفسك', 'احرق نفسك',
  ...REVIEW_WORD_ADDITIONS,
  // Spam / scam / phishing keywords
  'اربح مليون', 'كود شحن مجاني', 'هكر حسابات', 'تواصل واتساب فقط للربح', 'فوركس مضمون', 'استثمار مضمون 100%',
  // English profanity & abuse
  'fuck', 'fucker', 'fucking', 'motherfucker', 'shit', 'bullshit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'slut', 'whore', 'cunt', 'nigger', 'nigga', 'faggot', 'retard', 'idiot', 'moron', 'scumbag', 'dumbass', 'jackass', 'son of a bitch', 'kill yourself', 'kys'
]

export function normalizeModerationText(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    // Remove Arabic diacritics & tatweel
    .replace(/[\u064B-\u0652\u0640]/g, '')
    // Normalize Arabic letters
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Replace common symbol obfuscations
    .replace(/[*_.\-~`|/\\@#$%^&+=!?،؛]+/g, ' ')
    .replace(/(.)\1{2,}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function checkProfanity(text = '', { blockedWords = DEFAULT_BLOCKED_WORDS, whitelistWords = [] } = {}) {
  const normText = normalizeModerationText(text)
  if (!normText) return { ok: true, matchedWord: null }

  const wlSet = new Set((whitelistWords || []).map(w => normalizeModerationText(w)).filter(Boolean))
  // Strip whitelisted phrases from text before scanning
  let scanText = normText
  for (const w of wlSet) {
    if (w) scanText = scanText.split(w).join(' ')
  }

  const tokens = scanText.split(' ').filter(Boolean)
  // Obfuscation like "ك س م ك": join runs of 1-2 letter fragments only. Letters of neighbouring
  // ordinary words are never joined, so "فوركس مضمون" no longer reads as a blocked word.
  const spaced = []
  let run = ''
  for (const tk of [...tokens, '']) {
    if (tk && [...tk].length <= 2) { run += tk; continue }
    if ([...run].length >= 3) spaced.push(run)
    run = ''
  }

  for (const rawWord of (blockedWords || [])) {
    const w = normalizeModerationText(rawWord)
    if (!w || wlSet.has(w)) continue
    if (w.includes(' ')) {
      if ((' '+scanText+' ').includes(' '+w+' ')) return { ok: false, matchedWord: rawWord }
    } else {
      if (tokens.includes(w)) return { ok: false, matchedWord: rawWord }
      if (w.length >= 3 && spaced.some(sp => sp.includes(w))) return { ok: false, matchedWord: rawWord }
    }
  }
  return { ok: true, matchedWord: null }
}
