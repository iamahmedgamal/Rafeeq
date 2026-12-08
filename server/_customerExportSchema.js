// Explicit projections keep credentials and newly added fields out of an export by default.
const data = (collection, fields, related = '', date = 'createdAt ts updatedAt', options = {}) => ({
  collection, fields: fields.split(' '), related: related ? related.split(' ') : [],
  date: date ? date.split(' ') : [], ...options
})

export const EXPORT_SOURCES = {
  accounts: [
    { collection: 'authAccounts', auth: true, date: ['createdAt', 'lastLoginAt'] },
    data('users', 'uid name email provider platform device appVersion appBuild firstSeen lastSeen push native standalone', '@id', 'firstSeen lastSeen'),
    data('communityProfiles', 'uid email displayName username bio gender avatarId frameId nameColor isVerified isPro points referralsCount postsCount commentsCount likesReceived badges manualBadges referredBy createdAt updatedAt banned mutedUntil', '@id uid')
  ],
  payments: [
    data('subscriptions', 'uid email tier status packageName startsAt expiresAt updatedAt method revokedAt revokedBy renewedAt', '@id uid', 'startsAt updatedAt expiresAt'),
    data('paymentRequests', 'requestId uid email displayName username plan planLabel days method currency amount payerAccount txRef status delivered isTest createdAt updatedAt reviewedAt reviewedBy updatedBy lastReason deliveredAt accountDeletedAt', 'uid'),
    data('promoRedemptions', 'uid email packageName days durationDays redeemedAt expiresAt', 'uid', 'redeemedAt'),
    data('proAuditLogs', 'action uid requestId by days at ts prevStatus nextStatus prevIsTest nextIsTest', 'uid @payment', 'at ts')
  ],
  support: [
    data('tickets', 'uid name email serviceId serviceName kind text reply lastReply status lastBy escalated appType appVersion deviceModel country city ts updatedAt', 'uid', 'ts updatedAt'),
    data('thread', 'by text staff ts', '@ticket', 'ts', { group: 'tickets' })
  ],
  community: [
    data('communityPosts', 'uid title body authorName authorUsername authorAvatar authorFrame authorGender authorNameColor authorIsPro authorPoints authorVerified acceptedCommentId room tag type status likesCount dislikesCount commentsCount reportCount pinned locked isOfficialRafeeq createdAt updatedAt', 'uid'),
    data('comments', 'uid postId parentId parentCommentId replyToUsername body authorName authorUsername authorAvatar authorFrame authorNameColor authorIsPro authorPoints authorVerified isOfficialRafeeq isAccepted status likesCount dislikesCount reportCount createdAt updatedAt', 'uid', 'createdAt ts updatedAt', { group: 'communityPosts' }),
    data('communityReports', 'reporterUid uid targetUid targetType postId commentId reason status createdAt resolvedAt resolvedBy', 'reporterUid uid targetUid', 'createdAt resolvedAt'),
    data('userReports', 'reporterUid postId commentId reason status createdAt', 'reporterUid'),
    data('communityBookmarks', 'uid postId createdAt ts', 'uid'),
    data('communityVotes', 'uid targetId postId commentId value vote type createdAt ts updatedAt', 'uid'),
    data('communityModeration', 'uid mode banReason moderatedBy updatedAt', '@id uid', 'updatedAt'),
    data('communityModerationLogs', 'action uid targetUid postId commentId status reason by type preview matchedWord ts createdAt', 'uid targetUid', 'ts createdAt')
  ],
  rewards: [
    data('referrals', 'inviteeUid inviterUid status inviterBonus inviteeBonus ts', 'inviteeUid inviterUid', 'ts'),
    data('pointsLedger', 'uid action delta points reason refId source category actor ts createdAt', 'uid', 'ts createdAt')
  ],
  activity: [
    data('events', 'u p ts', 'u', 'ts'),
    data('presence', 'tab ts', '@id', 'ts'),
    data('aiUsageLogs', 'uid model status ok fallbackUsed cacheHit latencyMs ts', 'uid', 'ts'),
    data('transitRoutes', 'createdBy uid name origin destination description stops fare schedule mode provider serviceClass lineNo status confirmCount reportCount rewardedPts createdAt updatedAt', 'createdBy uid'),
    data('transitVotes', 'uid routeId createdAt ts', 'uid'),
    data('transitReports', 'uid reporterUid routeId routeName reason note ts', 'uid reporterUid', 'ts')
  ],
  notifications: [
    data('messages', 'to toUids title body kind category targetTab postId commentId from ts scheduledFor scheduledForMs', 'toUids @email', 'ts'),
    data('automationRuns', 'jobId triggeredBy executedAt status processedCount durationMs', '@actor', 'executedAt')
  ]
}

export const EXPORT_EXCLUSIONS = [
  { data: 'authentication_secrets', reason: 'Passwords, hashes, access/session tokens, device push tokens and credential material are never included.' },
  { data: 'private_family_and_health', reason: 'The privacy policy restricts cloud family and medication records to family members. Local health records and vault files are unavailable on the server.' },
  { data: 'payment_attachments_and_codes', reason: 'Payment receipt images, redeemable promo/referral/invitation codes and IP addresses are excluded. Transaction metadata and references are included.' },
  { data: 'assistant_conversation_bodies', reason: 'Private assistant chat text is reserved for the documented support and quality review workflow. Permitted usage metadata is included.' },
  { data: 'deleted_records', reason: 'Records marked deleted or anonymized are skipped. The export does not recover deleted accounts or records.' },
  { data: 'date_filters', reason: 'A period uses the first available date field for each source; undated records are omitted when filtering by date. Dates are UTC.' },
  { data: 'snapshot', reason: 'Firestore pages use the same read timestamp. Firebase Authentication is listed live and may change during an export.' }
]
