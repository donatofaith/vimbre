import { describe, expect, it } from 'vitest'
import { isWorkspaceAdmin } from './access'

describe('Marketplace workspace access', () => {
  it('allows active workspace admins', () => {
    expect(isWorkspaceAdmin({ role: 'hr_admin' })).toBe(true)
  })

  it('does not grant Marketplace access to employees, managers or missing profiles', () => {
    expect(isWorkspaceAdmin({ role: 'employee' })).toBe(false)
    expect(isWorkspaceAdmin({ role: 'manager' })).toBe(false)
    expect(isWorkspaceAdmin(null)).toBe(false)
  })
})
