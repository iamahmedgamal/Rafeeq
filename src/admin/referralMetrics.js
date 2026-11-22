// Historical referral metrics never use today's reward rate to fill a missing award.
const amount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
export function referralMetrics(profiles, ledger) {
  const loaded = Array.isArray(ledger)
  const rows = loaded ? ledger.filter(row => row?.status === 'registered' && typeof row.inviterUid === 'string' && row.inviterUid && typeof row.inviteeUid === 'string' && row.inviteeUid && row.inviterUid !== row.inviteeUid) : []
  const byInviter = new Map()
  let knownPoints = 0, missingBonuses = 0
  for (const row of rows) {
    const stat = byInviter.get(row.inviterUid) || { count: 0, knownPoints: 0, missingBonuses: 0 }
    stat.count++
    const bonus = amount(row.inviterBonus), welcome = amount(row.inviteeBonus)
    if (bonus === null) stat.missingBonuses++
    else stat.knownPoints += bonus
    for (const value of [bonus, welcome]) {
      if (value === null) missingBonuses++
      else knownPoints += value
    }
    byInviter.set(row.inviterUid, stat)
  }
  const availableProfiles = new Map((profiles || []).map(profile => [profile.uid, profile]))
  for (const uid of byInviter.keys()) if (!availableProfiles.has(uid)) availableProfiles.set(uid, { uid })
  const holders = [...availableProfiles.values()].filter(profile => profile.referralCode || Number(profile.referralsCount) > 0 || byInviter.has(profile.uid)).map(profile => {
    const stat = byInviter.get(profile.uid)
    return {
      id: profile.uid, uid: profile.uid,
      name: profile.displayName || (profile.username ? '@' + profile.username : profile.uid),
      username: profile.username ? '@' + profile.username : '—', code: profile.referralCode || '—',
      count: loaded ? stat?.count || 0 : null,
      profileCount: Number.isSafeInteger(Number(profile.referralsCount)) && Number(profile.referralsCount) >= 0 ? Number(profile.referralsCount) : null,
      referralPoints: loaded && !stat?.missingBonuses ? stat?.knownPoints || 0 : null,
      knownPoints: stat?.knownPoints ?? null, missingBonuses: stat?.missingBonuses || 0,
      totalPoints: typeof profile.points === 'number' && Number.isFinite(profile.points) ? profile.points : null
    }
  }).sort((a, b) => (b.count || 0) - (a.count || 0) || (b.totalPoints || 0) - (a.totalPoints || 0))
  return { holders, rows, total: loaded ? rows.length : null, knownPoints: loaded ? knownPoints : null, missingBonuses: loaded ? missingBonuses : null,
    points: loaded && !missingBonuses ? knownPoints : null, excludedRows: loaded ? ledger.length - rows.length : null }
}
