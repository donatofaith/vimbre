export function isWorkspaceAdmin(profile: { role?: string | null } | null | undefined) {
  return profile?.role === 'hr_admin'
}
