// The audio and template fields are drawn from settings/app. Until that document has answered, every control on the
// screen is showing the panel's own defaults, not what is stored, and a save would write those defaults back. The
// screen says so, and the saves stay off until the read lands.
export const AUDIO_SETTINGS_UNREAD = 'إعدادات الأصوات والقوالب مش مقروءة من الخادم. اللي تحت قيم افتراضية للعرض، مش الإعدادات المحفوظة، والحفظ متوقف لحد ما تتقرأ.'
export const AUDIO_SUMMARY_UNREAD = 'ملخص القوالب مش متاح لحد ما تتقرأ الإعدادات.'

export function audioSettingsKnown(state) {
  return state === 'ready' || state === 'empty'
}
