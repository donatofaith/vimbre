export type HeroAssets = {
  body: string
  alt: string
  responsive?: boolean
  scale?: number
  extras?: string
  shadow?: string
}

export type IndustryPack = {
  id: string
  n: string
  tag: string
  accent: string
  assets?: HeroAssets
  m1: string
  m2: string
  why: string
  m3: string
  r1: string
  r2: string
  dec: string
  cv: string
  wct: string
}

export const industries: readonly IndustryPack[] = [
  {
    n: 'Agencies',
    id: 'agencies', tag: 'Scope approved', accent: '#215cbb',
    assets: { body: '/product/hero-agencies.webp', alt: 'An agency campaign board beside a client proposal and colour swatches.', responsive: true, scale: 1 },
    m1: 'Ben, please send the revised proposal to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the agreed retainer because',
    why: 'the client already approved the scope.',
    m3: 'I’ll update the project brief by Friday 20 November. Ada is away from Monday. I’ll cover the client.',
    r1: 'Send the revised proposal',
    r2: 'Update the project brief',
    dec: 'Keep the agreed retainer',
    cv: 'Ada is away from Monday. Maya will look after the client.',
    wct: 'Follow up on the revised proposal.',
  },
  {
    n: 'Consulting',
    id: 'consulting', tag: 'Signed off', accent: '#3d53a0',
    assets: { body: '/product/hero/consulting-body.webp', alt: 'A consulting engagement plan beside a scope-of-work document and approval stamp.', responsive: true, scale: 1 },

    m1: 'Ben, please send the revised scope to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the fixed fee because',
    why: 'the client signed off the deliverables.',
    m3: 'I’ll update the engagement plan by Friday 20 November. Ada is away from Monday. I’ll cover the client.',
    r1: 'Send the revised scope',
    r2: 'Update the engagement plan',
    dec: 'Keep the fixed fee',
    cv: 'Ada is away from Monday. Maya will look after the engagement.',
    wct: 'Follow up on the revised scope.',
  },
  {
    n: 'Tech',
    id: 'tech', tag: '2 customers', accent: '#166f70',
    assets: { body: '/product/hero/tech-body.webp', alt: 'An API release dashboard beside a keyboard and server stack.', responsive: true, scale: 1 },

    m1: 'Ben, please ship the fix to production by Thursday 19 November.',
    m2: 'On it. Let’s keep the old API version live because',
    why: 'two customers still depend on it.',
    m3: 'I’ll update the release notes by Friday 20 November. Ada is away from Monday. I’ll cover the rollout.',
    r1: 'Ship the fix to production',
    r2: 'Update the release notes',
    dec: 'Keep the old API version live',
    cv: 'Ada is away from Monday. Maya will run the rollout.',
    wct: 'Check the fix is live.',
  },
  {
    n: 'Recruitment',
    id: 'recruitment', tag: 'Budget approved', accent: '#654787',
    assets: { body: '/product/hero/recruitment-body.webp', alt: 'A candidate shortlist on a screen beside an interview schedule.', responsive: true, scale: 1 },

    m1: 'Ben, please send the shortlist to the client by Thursday 19 November.',
    m2: 'On it. Let’s keep the agreed salary range because',
    why: 'the client has already approved the budget.',
    m3: 'I’ll book the interviews by Friday 20 November. Ada is away from Monday. I’ll cover the candidates.',
    r1: 'Send the shortlist to the client',
    r2: 'Book the interviews',
    dec: 'Keep the agreed salary range',
    cv: 'Ada is away from Monday. Maya will look after the candidates.',
    wct: 'Follow up on the shortlist.',
  },
  {
    n: 'Real Estate',
    id: 'realestate', tag: 'Survey clear', accent: '#2a6849',
    assets: { body: '/product/hero/realestate-body.webp', alt: 'A model property beside a survey report and a key.', responsive: true, scale: 1 },

    m1: 'Ben, please send the revised offer to the seller by Thursday 19 November.',
    m2: 'On it. Let’s hold the offer price because',
    why: 'the survey came back clean.',
    m3: 'I’ll book the second viewing by Friday 20 November. Ada is away from Monday. I’ll cover the buyers.',
    r1: 'Send the revised offer',
    r2: 'Book the second viewing',
    dec: 'Hold the offer price',
    cv: 'Ada is away from Monday. Maya will look after the buyers.',
    wct: 'Follow up on the revised offer.',
  },
  {
    n: 'Non-profits',
    id: 'nonprofits', tag: 'Funder approved', accent: '#8a4b2b',
    assets: { body: '/product/hero/nonprofits-body.webp', alt: 'A grant report dashboard beside a volunteer rota and donation box.', responsive: true, scale: 1 },

    m1: 'Ben, please send the grant report to the funder by Thursday 19 November.',
    m2: 'On it. Let’s keep the same reporting format because',
    why: 'the funder already approved it.',
    m3: 'I’ll update the volunteer rota by Friday 20 November. Ada is away from Monday. I’ll cover the funder.',
    r1: 'Send the grant report',
    r2: 'Update the volunteer rota',
    dec: 'Keep the reporting format',
    cv: 'Ada is away from Monday. Maya will look after the funder.',
    wct: 'Follow up on the grant report.',
  },
  {
    n: 'Individuals',
    id: 'individuals', tag: 'Scope unchanged', accent: '#395679',
    assets: { body: '/product/hero/individuals-body.webp', alt: 'A laptop showing a client project beside a signed contract.', responsive: true, scale: 1 },

    m1: 'Ben, please send back the signed contract by Thursday 19 November.',
    m2: 'Done. Let’s keep the current rate because',
    why: 'the project scope hasn’t changed.',
    m3: 'I’ll update the invoice by Friday 20 November. Ada is away from Monday. I’ll cover her inbox.',
    r1: 'Return the signed contract',
    r2: 'Update the invoice',
    dec: 'Keep the current rate',
    cv: 'Ada is away from Monday. Maya will cover her inbox.',
    wct: 'Check the signed contract.',
  }
]
