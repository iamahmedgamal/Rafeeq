// A purchase made from a Play test licence is real to Google and not money to us. It grants Pro on the account it
// was made from, so it stays in the subscription record, and it is kept out of every figure that counts revenue.
export const isTestPlayPurchase = row => row?.playTest === true || row?.test === true

export function splitPlayPurchases(rows) {
  const all = Array.isArray(rows) ? rows : []
  return { all, test: all.filter(isTestPlayPurchase), live: all.filter(row => !isTestPlayPurchase(row)) }
}
