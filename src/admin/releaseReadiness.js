// Which release the save is compared against. The refusal sentences live with the rest of the form's
// warnings in releaseMetrics.releaseFormError, so there is one place that decides what a refusal says. This
// only says which refusal applies, so the screen can put the action that settles it next to the sentence.

export const RELEASE_MODE_LABELS = { optional: 'اختياري', mandatory: 'إجباري', silent: 'بدون إشعار', none: 'مش منطبق' }

export const publishedOf = manifest => {
  const build = Number(manifest?.build)
  return Number.isSafeInteger(build) && build > 0 ? build : null
}

export function releaseSaveState({ settingsState, manifestState, manifest, latestBuild }) {
  if (settingsState !== 'ready') return null
  const published = publishedOf(manifest)
  if (manifestState !== 'ready' || published === null) return 'published-unread'
  const draft = Number(latestBuild)
  if (!Number.isSafeInteger(draft) || draft <= 0 || draft === published) return null
  return 'build-mismatch'
}
