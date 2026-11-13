import { describe, expect, it, vi } from 'vitest'
import { checkPasswordExposure } from './password-exposure'

describe('compromised password screen', () => {
  it('checks only the five-character SHA-1 prefix and rejects known leaked passwords', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:250000\r\n' +
        'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA:0', { status: 200 }),
    )
    expect(await checkPasswordExposure('password', fetcher as typeof fetch)).toBe('compromised')
    expect(fetcher).toHaveBeenCalledWith('https://api.pwnedpasswords.com/range/5BAA6',
      expect.objectContaining({ method: 'GET', headers: { 'Add-Padding': 'true' } }))
  })

  it('accepts a password absent from the returned hash suffixes', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA:3', { status: 200 }))
    expect(await checkPasswordExposure('password', fetcher as typeof fetch)).toBe('clear')
  })

  it('ignores zero-count padding entries', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('1E4C9B93F3F0682250B6CF8331B7EE68FD8:0', { status: 200 }))
    expect(await checkPasswordExposure('password', fetcher as typeof fetch)).toBe('clear')
  })

  it('does not block sign-up if the screening service fails', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('network unavailable'))
    expect(await checkPasswordExposure('password', fetcher as typeof fetch)).toBe('unavailable')
  })
})
