import { describe, expect, it } from 'vitest'
import { getTool, marketplaceCategories, marketplaceTools, publicToolPath, workspaceToolPath } from './registry'

describe('Marketplace registry', () => {
  it('contains Security Sentinel as the first tool', () => {
    expect(marketplaceTools.map(tool => tool.slug)).toEqual(['security-sentinel'])
    expect(marketplaceTools[0].status).toBe('in_development')
  })

  it('keeps the catalogue and detail paths consistent', () => {
    expect(publicToolPath('security-sentinel')).toBe('/marketplace/security-sentinel')
    expect(workspaceToolPath('security-sentinel')).toBe('/app/marketplace/security-sentinel')
  })

  it('returns tool data from one source and handles unknown slugs', () => {
    expect(getTool('security-sentinel')?.name).toBe('Security Sentinel')
    expect(getTool('not-a-tool')).toBeUndefined()
    expect(marketplaceCategories).toEqual(['Security'])
  })

  it('keeps Sentinel alert-only and human-reviewed', () => {
    const sentinel = getTool('security-sentinel')
    expect(sentinel?.howItWorks.join(' ')).toContain('never sends messages, blocks people, moves money or deletes anything')
    expect(sentinel?.requirements.join(' ')).toContain('Vimbre staff cannot see alerts or message content')
  })
})
