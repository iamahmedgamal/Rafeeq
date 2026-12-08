// How long a trip takes, in the app's own words: «2س 40د», «3س», «45د». The day board rows and the saved-read
// cards share it so the same trip is never described two ways on one tab.
export const durationAr = minutes => {
  if (!Number.isFinite(minutes) || minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return `${rest}د`
  return rest ? `${hours}س ${rest}د` : `${hours}س`
}

// Minutes between two stamps written the way the reads carry them (yyyy-mm-ddThh:mm), read as clock times
// rather than as the phone's zone, so the answer is the same wherever the phone is.
export const minutesBetween = (start, end) => {
  const parse = text => {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(text || ''))
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN
  }
  const a = parse(start), b = parse(end)
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 60000) : NaN
}
