export const DECEMBER_OFFER = {
 id:'late-december-2026',
 startsAt:'2026-12-07T00:00:00.000Z',
 endsAt:'2027-01-01T00:00:00.000Z',
 eligiblePlans:['starter','growth','business'] as const,
} as const

export function decemberOfferActive(now=Date.now()){
 return now>=Date.parse(DECEMBER_OFFER.startsAt)&&now<Date.parse(DECEMBER_OFFER.endsAt)
}
