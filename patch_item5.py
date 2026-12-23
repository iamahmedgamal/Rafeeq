import io

p = 'api/promo.js'
s = io.open(p, encoding='utf-8').read()

old1 = """        { currentDocument: subDoc ? { updateTime: subDoc.updateTime } : { exists: false }, update: { name: `${docBase}/subscriptions/${user.uid}`, fields: { uid: toFsValue(user.uid), email: toFsValue(user.email), tier: toFsValue('pro'), packageName: toFsValue('Pro'), status: toFsValue('active'), startsAt: toFsValue(startsAt), expiresAt: toFsValue(expiresAt), source: toFsValue('google_play'), playProductId: toFsValue(ent.productId), playTest: toFsValue(Boolean(ent.test)), playTokenId: toFsValue(tokId), playExpiresAt: toFsValue(ent.expiresAt), carriedOverExpiresAt: toFsValue(carried?.expiresAt || ''), carriedOverSource: toFsValue(carried?.source || ''), ackPending: toFsValue(Boolean(ent.needsAck)), updatedAt: toFsValue(nowIso) } } },
        partialUpdateWrite(`${docBase}/communityProfiles/${user.uid}`, { isPro: true, proAppearanceUntil: expiresAt })
      ]"""
new1 = """        { currentDocument: subDoc ? { updateTime: subDoc.updateTime } : { exists: false }, update: { name: `${docBase}/subscriptions/${user.uid}`, fields: { uid: toFsValue(user.uid), email: toFsValue(user.email), tier: toFsValue('pro'), packageName: toFsValue('Pro'), status: toFsValue('active'), startsAt: toFsValue(startsAt), expiresAt: toFsValue(expiresAt), source: toFsValue('google_play'), playProductId: toFsValue(ent.productId), playTest: toFsValue(Boolean(ent.test)), playTokenId: toFsValue(tokId), playExpiresAt: toFsValue(ent.expiresAt), carriedOverExpiresAt: toFsValue(carried?.expiresAt || ''), carriedOverSource: toFsValue(carried?.source || ''), ackPending: toFsValue(Boolean(ent.needsAck)), updatedAt: toFsValue(nowIso) } } }
        // No communityProfiles write here. A partial update on a document that does not exist CREATES it with those two
        // fields only, and api/community.js then takes its "profile exists" branch forever - so a paying subscriber who
        // had not opened the community yet ended up with a public profile with no name, no counts and no createdAt. The
        // community already reads Pro from the subscription on every request, so it does not need this write at all
        // (money path review, 23 Dec 2026).
      ]"""
assert s.count(old1) == 1
s = s.replace(old1, new1, 1)

old2 = """          partialUpdateWrite(`projects/${sa.project_id}/databases/(default)/documents/communityProfiles/${user.uid}`,{isPro:true,proAppearanceUntil:expiresAt})
        ]"""
new2 = """          // Same reason as the Play path above: a two-field profile created here is a public profile without a name,
          // and api/community.js computes Pro from the subscription anyway (money path review, 23 Dec 2026).
        ]"""
assert s.count(old2) == 1
s = s.replace(old2, new2, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('item 5 patched')
