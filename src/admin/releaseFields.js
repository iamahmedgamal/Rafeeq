// The six fields /api/account?action=app_update serves, checked before the dashboard may save them (23 Dec 2026).
//
// A floor above the build the channel serves tells every device below it to update with nothing to move to; a digest
// that is not a digest makes the install page's verification section a lie; a link to another version's file hands a
// person a build that is not the one the page names. Each of those is refused here, by code, so the dashboard shows one
// sentence and the save button stays off.
export const UPDATE_MODES = Object.freeze(['optional', 'mandatory', 'silent'])

export function releaseFieldsProblem(fields = {}, { publishedBuild = 0 } = {}) {
  const version = String(fields.version ?? '').trim()
  if (!/^\d+\.\d+\.\d+$/.test(version)) return 'version-not-semver'
  const build = Number(fields.build)
  if (!Number.isSafeInteger(build) || build <= 0) return 'build-not-a-build'
  const url = String(fields.apkUrl ?? '').trim()
  if (!/^https:\/\//.test(url)) return 'apk-url-not-https'
  if (!url.endsWith(`/v${version}/rafeeq.apk`)) return 'apk-url-other-version'
  if (!/^[a-f0-9]{64}$/.test(String(fields.sha256 ?? '').trim().toLowerCase())) return 'sha-not-a-digest'
  if (!UPDATE_MODES.includes(fields.updateMode)) return 'unknown-update-mode'
  const floor = Number(fields.minSupportedBuild ?? 0)
  if (!Number.isSafeInteger(floor) || floor < 0) return 'floor-not-a-build'
  if (floor > build) return 'floor-above-this-build'
  const served = Number(publishedBuild)
  if (Number.isSafeInteger(served) && served > 0 && floor > served) return 'floor-above-published-build'
  return ''
}
