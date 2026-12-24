// Which authority decides a money outcome. One place, so an action cannot drift to a looser box by being edited in a
// handler: the money path review of 24 December 2026 found the review path accepting `settings` on its own (a settings
// member could reject a real transfer, and a rejection never reopens), a payments member able to settle a request as
// `completed` with no review, and `settings` able to cancel a promo code a paying customer already holds.
//
// The owner always passes: requireStaff returns role 'owner' before it reads any permission box, so "payments or the
// owner" here is the payments box plus the owner's standing authority, and never the content-settings box.
export const MONEY_PERMISSION_ACTIONS = new Set([
  'admin_review_payment',     // approving or rejecting a transfer
  'admin_update_payment',     // moving a request's status, which can settle it or take Pro away
  'admin_update_code_status', // pausing or revoking a code a paying customer already holds
])

export function permissionForAction(action) {
  return MONEY_PERMISSION_ACTIONS.has(action) ? 'payments' : 'settings'
}

// Actions the payments box is not enough for: the owner's own decision. Pausing or cancelling a code a paying customer
// already holds takes an entitlement away from someone who paid, and a live code is up to 365 days of Pro, so the
// review of 24 December 2026 put both back in the owner's hands (promo review, item 1). The box still answers first, so
// a member without payments gets the ordinary refusal instead of a role message.
export const OWNER_ONLY_ACTIONS = new Set(['admin_update_code_status'])
export function ownerOnlyAction(action) {
  return OWNER_ONLY_ACTIONS.has(action)
}

// Statuses that settle money or move an entitlement, so a member cannot reach them by editing a status field.
// 'completed' is the quiet one: it marks a request settled without the transfer reference the review path requires,
// and once it is settled the review refuses it ("تمت مراجعة هذا الطلب بالفعل"), so the payment never reopens.
export const OWNER_ONLY_PAY_STATUS = new Set(['completed', 'refunded', 'activated'])

export function ownerOnlyStatus(status) {
  return OWNER_ONLY_PAY_STATUS.has(String(status || ''))
}
