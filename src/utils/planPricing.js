export const PLAN_PRICES = {
  monthlyEgp: 34.99, quarterlyEgp: 89.99, yearlyEgp: 299.99,
  monthlyUsd: 2, quarterlyUsd: 5, yearlyUsd: 10
}

// Google Play (Egypt) prices, set in Play Console; shown in the dashboard for reference.
// The Play app itself always displays the price Play returns at purchase time.
export const PLAY_PLAN_PRICES = {
  monthlyEgp: 39.99, quarterlyEgp: 99.99, yearlyEgp: 339.99
}

const plans = [
  ['monthly', 'شهري', 30],
  ['quarterly', '3 شهور', 90],
  ['yearly', 'سنوي', 365]
]

export function getProPlans(pricing = {}) {
  const price = key => {
    const value = Number(pricing[key])
    return Number.isFinite(value) && value > 0 ? value : PLAN_PRICES[key]
  }
  return plans.map(([id, label, days]) => ({
    id, label, days, egp: price(id + 'Egp'), usd: price(id + 'Usd')
  }))
}
