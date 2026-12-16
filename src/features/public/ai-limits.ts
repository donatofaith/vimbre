export const AI_LIMITS = {
  free: { monthly: 15, daily: 3 },
  starter: { monthly: 500, daily: 40 },
  growth: { monthly: 3000, daily: 200 },
  business: { monthly: 15000, daily: 1000 },
  trial: { monthly: 100, daily: 15 },
} as const

export function aiLimitCopy(plan: keyof typeof AI_LIMITS) {
  const limit = AI_LIMITS[plan]
  return `${limit.daily.toLocaleString('en-GB')} AI requests per day`
}

export function aiMonthlyLimitCopy(plan: keyof typeof AI_LIMITS) {
  const limit = AI_LIMITS[plan]
  return `${limit.monthly.toLocaleString('en-GB')} AI requests per month`
}
