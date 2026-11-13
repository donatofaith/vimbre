// Check whether a new password is in known breaches without sending the
// password or its full hash to the password-checking service.
// This is an additional UI safeguard, not a substitute for Supabase Auth's
// server-side password policies (which also apply to direct API requests).
export type PasswordExposure = 'compromised' | 'clear' | 'unavailable'

export async function checkPasswordExposure(
  password: string,
  fetcher: typeof fetch = fetch,
): Promise<PasswordExposure> {
  try {
    const hashed = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password))
    const hex = Array.from(new Uint8Array(hashed), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
    const prefix = hex.slice(0, 5)
    const suffix = hex.slice(5)
    const response = await fetcher(`https://api.pwnedpasswords.com/range/${prefix}`, {
      method: 'GET',
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    if (!response.ok) return 'unavailable'
    const ranges = await response.text()
    const exposed = ranges.split(/\r?\n/).some(line => {
      const colon = line.indexOf(':')
      return colon === 35 && line.slice(0, colon).toUpperCase() === suffix && Number(line.slice(colon + 1)) > 0
    })
    return exposed ? 'compromised' : 'clear'
  } catch {
    // Fail open on temporary third-party outages so sign-up and password
    // recovery cannot be blocked by the breach-checking service.
    return 'unavailable'
  }
}
