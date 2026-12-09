import { arDateTime } from '../utils/dateFormat.js'

// A redemption row used to print the reward's raw id, an unguarded cost and the stored timestamp as it sits in the
// database. On a screen whose whole job is «what did people redeem», that is three values a person cannot read.
export const rewardTitleFor = (rewardId, catalog = []) => {
  const found = (Array.isArray(catalog) ? catalog : []).find(row => row?.id === rewardId)
  return found?.title ? String(found.title) : 'مكافأة مش في القائمة المحمّلة'
}

export const redemptionCost = cost => {
  const value = Number(cost)
  return Number.isFinite(value) && value >= 0 ? `${value} نقطة` : 'التكلفة مش مسجّلة'
}

// Same rule as the payments screen: one formatter for dates, and a value we do not have says so.
export const redemptionAt = value => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo' }) : 'الوقت مش مسجّل'
}
