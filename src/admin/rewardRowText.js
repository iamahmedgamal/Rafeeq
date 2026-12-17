import { arDateTime } from '../utils/dateFormat.js'

// A redemption row used to print the reward's raw id, an unguarded cost and the stored timestamp as it sits in the
// database. On a screen whose whole job is «what did people redeem», that is three values a person cannot read.
export const rewardTitleFor = (rewardId, catalog = [], lang = 'ar') => {
  const found = (Array.isArray(catalog) ? catalog : []).find(row => row?.id === rewardId)
  return found?.title ? String(found.title) : lang === 'en' ? 'Reward not in the loaded list' : 'مكافأة مش في القائمة المحمّلة'
}

export const redemptionCost = (cost, lang = 'ar') => {
  const value = Number(cost)
  return Number.isFinite(value) && value >= 0 ? lang === 'en' ? `${value} points` : `${value} نقطة` : lang === 'en' ? 'Cost not recorded' : 'التكلفة مش مسجّلة'
}

// Same rule as the payments screen: one formatter for dates, and a value we do not have says so.
export const redemptionAt = (value, lang = 'ar') => {
  const date = typeof value?.toDate === 'function' ? value.toDate() : value ? new Date(value) : null
  return date && Number.isFinite(date.getTime()) ? arDateTime(date, { time: true, timeZone: 'Africa/Cairo', lang }) : lang === 'en' ? 'Time not recorded' : 'الوقت مش مسجّل'
}
