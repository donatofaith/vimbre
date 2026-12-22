import { describe, expect, it } from 'vitest'
import { assertClientModule, assertPreviewSupabaseEnvironment, assertPublicEnvironment } from './public-env'

describe('frontend credential boundary', () => {
  it('accepts public configuration and ignores unprefixed server secrets', () => {
    for (const env of [{}, { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' }, { VITE_SUPABASE_URL: 'https://project.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_configuration_test', ANTHROPIC_API_KEY: 'server-only' }]) {
      expect(() => assertPublicEnvironment(env)).not.toThrow()
    }
  })
  it('rejects private and invalid keys before bundling without echoing them', () => {
    const service = `header.${btoa(JSON.stringify({ role: 'service_role' }))}.signature`
    for (const key of ['sb_' + 'secret_' + 'private_fixture', service, 'invalid-key']) {
      expect(() => assertPublicEnvironment({ VITE_SUPABASE_PUBLISHABLE_KEY: key })).toThrow('cannot be bundled')
      try { assertPublicEnvironment({ VITE_SUPABASE_PUBLISHABLE_KEY: key }) }
      catch (error) { expect((error as Error).message).not.toContain(key) }
    }
  })
  it('allows a public Turnstile site key and rejects secret or malformed configuration', () => {
    expect(() => assertPublicEnvironment({ VITE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA' })).not.toThrow()
    expect(() => assertPublicEnvironment({ VITE_TURNSTILE_SITE_KEY: '1x0000000000000000000000000000000AA' })).toThrow('Invalid public Turnstile site key')
    expect(() => assertPublicEnvironment({ VITE_TURNSTILE_SECRET_KEY: 'server-only' })).toThrow('Unapproved VITE_')
  })
  it('rejects unapproved public variables including innocuous names', () => {
    for (const name of ['VITE_ANTHROPIC_API_KEY', 'VITE_ELEVENLABS_API_KEY', 'VITE_STRIPE_SECRET_KEY', 'VITE_OTHER']) {
      expect(() => assertPublicEnvironment({ [name]: 'private_fixture' })).toThrow('Unapproved VITE_')
    }
  })
  it('only permits a boolean value for the recording switch', () => {
    expect(() => assertPublicEnvironment({ VITE_CAPTURE_RECORDING_ENABLED: 'true' })).not.toThrow()
    expect(() => assertPublicEnvironment({ VITE_CAPTURE_RECORDING_ENABLED: 'private_fixture' })).toThrow('Invalid public Capture recording switch')
  })
  it('rejects credential-bearing public URLs', () => {
    for (const url of ['https://user:password@project.supabase.co', 'https://project.supabase.co?token=private', 'https://project.supabase.co#private']) {
      expect(() => assertPublicEnvironment({ VITE_SUPABASE_URL: url })).toThrow('Invalid public Supabase URL')
    }
  })
  it('requires a dedicated Supabase project for preview builds', () => {
    expect(() => assertPreviewSupabaseEnvironment({}, 'production')).not.toThrow()
    expect(() => assertPreviewSupabaseEnvironment({}, 'preview')).toThrow('require a dedicated Supabase URL')
    expect(() => assertPreviewSupabaseEnvironment({ VITE_SUPABASE_URL: 'https://project.supabase.co' }, 'preview')).toThrow('require a dedicated Supabase URL')
    expect(() => assertPreviewSupabaseEnvironment({ VITE_SUPABASE_URL: 'https://ijyjrooarwoafkykvzjp.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_configuration_test' }, 'preview')).toThrow('cannot use the production Supabase project')
    expect(() => assertPreviewSupabaseEnvironment({ VITE_SUPABASE_URL: 'https://preview-project.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_configuration_test' }, 'preview')).not.toThrow()
  })
  it('blocks backend imports while permitting public SDK modules', () => {
    for (const path of ['supabase/functions/ai-run/runtime.ts', 'api/calendar.mjs?import', 'email-worker/src/index.ts', 'scripts/worker.ts', 'src/credentials.server.ts']) {
      expect(() => assertClientModule('/project/' + path, '/project')).toThrow('Server code')
    }
    for (const path of ['src/lib/ai-gateway.ts', 'node_modules/provider/api/index.js']) {
      expect(() => assertClientModule('/project/' + path, '/project')).not.toThrow()
    }
  })
})
