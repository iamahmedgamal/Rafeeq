// A badge is a claim. A number is printed only when the caller counted the thing itself; a caller that knows only
// that work exists (one page of a collection, not the collection) gets a dot, never a smaller number that reads as
// the total. Everything else prints nothing.
export const navBadgeText = badge => typeof badge === 'number' ? (Number.isFinite(badge) && badge > 0 ? String(badge) : '') : badge === true ? '•' : ''
