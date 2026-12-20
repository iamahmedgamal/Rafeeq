// The two letters a brand with no verified logo shows in the app.
//
// A brand logo is the mark and a product photo is not a substitute for it (Ahmed, 20 Dec 2026), so a brand with no
// artwork gets a letter square rather than a stand-in image. Two letters, taken from the name as it is written; a
// one-word name gives its first two letters, and a one-letter name gives that letter.
export function brandInitials(brand) {
  const words = String(brand || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return '؟'
  if (words.length > 1) return (Array.from(words[0])[0] || '') + (Array.from(words[1])[0] || '')
  return Array.from(words[0]).slice(0, 2).join('')
}
