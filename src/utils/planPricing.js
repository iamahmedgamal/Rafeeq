export const PLAN_PRICES = {
  monthlyEgp: 34.99, quarterlyEgp: 129, yearlyEgp: 299.99,
  monthlyUsd: 1.5, quarterlyUsd: 3.5, yearlyUsd: 9.9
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
