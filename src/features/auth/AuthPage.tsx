import {trackMarketing,type AccountType} from '../public/marketing-analytics'
import {trackNewSignup} from './signup-analytics'
import {trackLogin} from '../../lib/analytics'
import {CookieSettingsLink} from '../analytics/AnalyticsConsent'
import {billingReturnPath,billingSignupCallback,appendCampaignParams,signupSuccessPath} from '../billing/return-path'
import { myDayReturnPath } from './return-path'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from './AuthProvider'
import { authMessage, isSignupDuplicate, passwordProblem } from './validation'
import { checkPasswordExposure } from './password-exposure'
import { BrandLogo } from '../../components/ui/BrandLogo'
import { AuthChallenge } from './AuthChallenge'
import './account.css'

type Mode = 'login' | 'signup' | 'forgot' | 'reset'

const titles: Record<Mode, string> = {
  login: 'Welcome back',
  signup: 'Create account',
  forgot: 'Forgot your password?',
  reset: 'Choose a new password',
}

export function AccountLayout({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <main className="v-auth">
      <header className="v-auth-header">
        <Link
          className="v-auth-brand"
          to="/"
          aria-label="Vimbre home"
        >
          <BrandLogo />
        </Link>

        <Link className="button button-secondary return-button" to="/"><span aria-hidden="true">←</span>Back to website</Link>
      </header>

      <div className="v-auth-grid">
        <aside className="v-auth-story" aria-label="About Vimbre">
          <span className="v-auth-eyebrow">
            For individuals, founders and teams
          </span>

          <h2>
            Pick up work
            <br />
            <span>without starting over.</span>
          </h2>

          <p>
            Vimbre keeps tasks, decisions and handovers together, so you can see what happened and what needs attention next.
          </p>

          <div className="v-auth-record">
            <small>A VIMBRE WORKSPACE</small>
            <strong>Every next step has its context.</strong>

            {[
              ['TASK', 'Send the revised proposal'],
              ['DECISION', 'Use the new launch date'],
              ['HANDOVER', 'Waiting for client feedback'],
            ].map(([label, text]) => (
              <div key={label}>
                <span>{label}</span>
                <p>{text}</p>
              </div>
            ))}
          </div>

          <p className="v-auth-caption">
            Connects to the tools you already use.
          </p>
        </aside>

        <section
          className="v-auth-panel auth-card"
          aria-labelledby="v-auth-title"
        >

          <h1 id="v-auth-title" tabIndex={-1}>
            {title}
          </h1>

          {children}
        </section>
      </div>

      <footer className="v-auth-footer">© 2026 Vimbre. <Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms and conditions</Link> · <CookieSettingsLink /></footer>
    </main>
  )
}

export function AuthPage({ mode }: { mode: Mode }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupMode,setSignupMode]=useState<AccountType>(()=>{const type=new URLSearchParams(typeof window==='undefined'?'':window.location.search).get('account_type');return type==='company'||type==='sole_founder'?type:'individual'})
  const [resendAt, setResendAt] = useState(0)
  const [clock, setClock] = useState(Date.now)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaAttempt, setCaptchaAttempt] = useState(0)
  const pending = useRef(false)
  const socialPending = useRef(false)
  const siteKey = mode === 'reset' ? '' : import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
  const challenge = siteKey
    ? <AuthChallenge key={captchaAttempt} siteKey={siteKey} onToken={setCaptchaToken} />
    : null
  const captchaOptions = captchaToken ? { captchaToken } : {}
  const captchaPrompt = 'Complete the security check and try again.'

  function finishRequest() {
    pending.current = false
    socialPending.current = false
    setBusy(false)
    if (siteKey) {
      setCaptchaToken('')
      setCaptchaAttempt(value => value + 1)
    }
  }

  const account = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { if (mode === 'signup') trackMarketing('signup_page_view', {}) }, [mode])

  useEffect(() => {
    const restoreAfterCancelledSignIn = () => {
      if (!socialPending.current) return
      socialPending.current = false
      pending.current = false
      setBusy(false)
      setError('')
      setMessage('')
      try {
        sessionStorage.removeItem('vimbre:oauth-signup')
      } catch {
        // The sign-in form remains usable when storage is unavailable.
      }
      if (siteKey) {
        setCaptchaToken('')
        setCaptchaAttempt(value => value + 1)
      }
    }
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) restoreAfterCancelledSignIn()
    }

    window.addEventListener('pageshow', onPageShow)
    window.addEventListener('popstate', restoreAfterCancelledSignIn)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      window.removeEventListener('popstate', restoreAfterCancelledSignIn)
    }
  }, [siteKey])

  const resendSeconds = Math.max(
    0,
    Math.ceil((resendAt - clock) / 1000),
  )

  async function startSocial(provider: 'google' | 'custom:yahoo') {
    if (pending.current || busy) return
    setError('')
    setMessage('')
    try {
      if (mode !== 'signup') sessionStorage.removeItem('vimbre:oauth-signup')
      if (mode === 'signup') {
        const companyName = document.querySelector<HTMLInputElement>('.v-auth input[name="company"]')?.value.trim() ?? ''
        if (signupMode === 'company' && !companyName) {
          setError('Enter your company name before continuing.')
          document.querySelector<HTMLInputElement>('.v-auth input[name="company"]')?.focus()
          return
        }
        sessionStorage.setItem('vimbre:oauth-signup', JSON.stringify({
          provider,
          workspaceType: signupMode,
          companyName,
          startedAt: Date.now(),
        }))
      }
      if (mode === 'signup') trackMarketing('signup_started', {})
      pending.current = true
      socialPending.current = true
      setBusy(true)
      const callback = new URL('/auth/callback', window.location.origin)
      callback.searchParams.set('flow', mode === 'signup' ? 'oauth-signup' : 'oauth-login')
      appendCampaignParams(callback,location.search)
      const plan = new URLSearchParams(location.search).get('plan')
      if (plan && ['free', 'starter', 'growth', 'business'].includes(plan)) callback.searchParams.set('plan', plan)
      const { error: failure } = await supabase.auth.signInWithOAuth({
        provider: provider as never,
        options: { redirectTo: callback.href },
      })
      if (failure) throw failure
    } catch (reason) {
      sessionStorage.removeItem('vimbre:oauth-signup')
      setError(authMessage((reason as { code?: string }).code))
      finishRequest()
    }
  }


  useEffect(() => {
    if (!resendAt) return

    const tick = () => {
      const now = Date.now()
      setClock(now)

      if (now >= resendAt) {
        window.clearInterval(timer)
      }
    }

    const timer = window.setInterval(tick, 1000)

    document.addEventListener('visibilitychange', tick)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [resendAt])

  function startCooldown() {
    const now = Date.now()
    setClock(now)
    setResendAt(now + 60000)
  }

  async function resend() {
    if (pending.current || resendSeconds > 0) return
    if (siteKey && !captchaToken) { setError(captchaPrompt); return }
    pending.current = true

    setBusy(true)
    setError('')
    startCooldown()

    try {
      const { error: failure } = await supabase.auth.resend({
        type: 'signup',
        email: signupEmail,
        options: {
          ...captchaOptions,
          emailRedirectTo: billingSignupCallback(window.location.origin,location.search),
        },
      })

      if (failure && !isSignupDuplicate(failure.code) && failure.code !== 'user_not_found') throw failure

      setMessage(
        'If your email still needs confirmation, a new link has been requested. Check your inbox and spam folder. If you already opened a confirmation link, your email may be confirmed—try logging in.',
      )
    } catch (reason) {
      setError(authMessage((reason as { code?: string }).code))
    } finally {
      finishRequest()
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    setError('')
    setMessage('')

    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    if (mode === 'signup' || mode === 'reset') {
      const problem = passwordProblem(
        password,
        mode === 'reset' ? String(form.get('confirm')) : password,
      )

      if (problem) {
        setError(problem)
        return
      }
    }

    if (siteKey && !captchaToken) { setError(captchaPrompt); return }
    if (mode === 'signup') trackMarketing('signup_started', {})
    pending.current = true
    setBusy(true)

    try {
      if (mode === 'signup' || mode === 'reset') {
        const exposure = await checkPasswordExposure(password)
        if (exposure === 'compromised') {
          setError('This password was found in a data breach. Choose a different password.')
          return
        }
      }
      if (mode === 'signup') {
        const company = signupMode==='individual'?'Personal workspace':String(form.get('company')??'').trim() || (signupMode==='sole_founder'?'Founder workspace':'')
        const name = String(form.get('name')).trim()

        if (!company || !name) {
          setError('Enter your name and workspace name.')
          return
        }

        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            ...captchaOptions,
            data: {
              full_name: name,
              company_name: company,
              workspace_type: signupMode,
            },
            emailRedirectTo: billingSignupCallback(window.location.origin,location.search),
          },
        })

        if (result.error && !isSignupDuplicate(result.error.code)) throw result.error
        if (!result.error) void trackNewSignup(result.data.user)

        if ((result.data.user?.identities?.length ?? 1) === 0) {
          // Supabase returns an empty identities array for an address that may
          // already belong to an account. Ask Auth to resend only if it is still
          // awaiting confirmation; never show the blank generic result card.
          const { error: resendError } = await supabase.auth.resend({
            type: 'signup',
            email,
            options: {
              ...captchaOptions,
              emailRedirectTo: billingSignupCallback(window.location.origin, location.search),
            },
          })

          if (resendError) {
            if (resendError.code === 'user_not_found') {
              setError('This email may already have a Vimbre account. Try signing in instead.')
              return
            }
            throw resendError
          }

          // Show the approved confirmation screen immediately after signup.
          // Email verification still happens through the confirmation email.
          const pendingUrl = appendCampaignParams(new URL(signupSuccessPath(location.search), window.location.origin), location.search)
          pendingUrl.searchParams.set('email', email)
          pendingUrl.searchParams.set('flow', 'signup')
          navigate(pendingUrl.pathname + pendingUrl.search, { replace: true })
        } else if (result.data.user?.email_confirmed_at) {
          navigate(signupSuccessPath(location.search), { replace: true })
        } else {
          // Do not keep an unconfirmed signup session active on this device.
          if (result.data.session) {
            const { error: signOutError } = await supabase.auth.signOut()
            if (signOutError) throw signOutError
          }
          setSignupEmail(email)
          // Show the approved confirmation screen immediately after signup.
          // Email verification still happens through the confirmation email.
          const pendingUrl = appendCampaignParams(new URL(signupSuccessPath(location.search), window.location.origin), location.search)
          pendingUrl.searchParams.set('email', email)
          pendingUrl.searchParams.set('flow', 'signup')
          navigate(pendingUrl.pathname + pendingUrl.search, { replace: true })
        }
      } else if (mode === 'login') {
        const result = await supabase.auth.signInWithPassword({
          email,
          password,
          options: captchaOptions,
        })

        if (result.error) throw result.error

        trackLogin(result.data.session)
        navigate(billingReturnPath(location.search,myDayReturnPath(location.state?.myDayTask)), { replace: true })
      } else if (mode === 'forgot') {
        const result = await supabase.auth.resetPasswordForEmail(
          email,
          {
            ...captchaOptions,
            redirectTo: `${window.location.origin}/auth/callback?flow=recovery`,
          },
        )

        if (result.error) throw result.error

        setMessage(
          'If an account exists for this email, you will receive a password reset link. Check your inbox and spam folder, then open the link in this browser.',
        )
      } else {
        const { data, error: userError } =
          await supabase.auth.getUser()

        if (userError || !data.user) {
          setError('This reset link has expired. Request a new one.')
          return
        }

        const result = await supabase.auth.updateUser({ password })

        if (result.error) throw result.error

        account.finishRecovery()
        await supabase.auth.signOut()

        setMessage(
          'Password updated. Sign in with your new password.',
        )
      }
    } catch (reason) {
      setError(authMessage((reason as { code?: string }).code))
    } finally {
      finishRequest()
    }
  }

  const needsSession = mode === 'reset' && !account.session

  return (
    <AccountLayout title={titles[mode]}>
      {!message && mode !== 'signup' && (
        <p className="v-auth-description">
          {mode === 'login'
            ? 'Enter your email and password.'
            : mode === 'forgot'
              ? 'Enter your work email to request a password reset link.'
              : 'Choose a unique password for your account.'}
        </p>
      )}

      {mode === 'reset' && account.loading ? (
        <p role="status">Checking your reset link…</p>
      ) : needsSession && !message ? (
        <div className="v-auth-notice">
          <p>This link is missing or expired.</p>
          <Link to="/forgot">Request a new reset link</Link>
        </div>
      ) : message ? (
        <div className="v-auth-result">
          <span
            className="v-auth-result-icon"
            aria-hidden="true"
          >
            ✓
          </span>

          <h2>
            {mode === 'reset'
              ? 'Password updated'
              : 'Check your inbox'}
          </h2>

          <p role="status">{message}</p>

          {mode === 'signup' && (
            <>
              <p className="v-auth-recipient">
                Requested for <strong>{signupEmail}</strong>
              </p>

              {resendSeconds === 0 && challenge}
              <Button
                variant="secondary"
                disabled={busy || resendSeconds > 0}
                onClick={() => {
                  void resend()
                }}
              >
                {busy
                  ? 'Requesting confirmation…'
                  : resendSeconds > 0
                    ? `Resend in ${Math.floor(resendSeconds / 60)}:${String(
                        resendSeconds % 60,
                      ).padStart(2, '0')}`
                    : 'Resend confirmation'}
              </Button>
            </>
          )}

          <Link to="/login">Go to login →</Link>

          {error && (
            <p className="v-auth-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <>
        <form
          onSubmit={submit}
          className="v-auth-form"
          aria-busy={busy}
        >
          <fieldset disabled={busy} className="v-auth-fields">
            {mode === 'signup' && (
              <>
                <fieldset className="signup-mode"><legend>Sign up</legend>{([['individual','As an individual'],['sole_founder','As a sole founder'],['company','As a company']] as const).map(([value,label])=><label key={value} data-selected={signupMode===value}><input type="radio"name="signup_mode"value={value}checked={signupMode===value}onChange={()=>{setSignupMode(value);trackMarketing('account_type_selected',{account_type:value})}}/><span>{label}</span></label>)}</fieldset>
                <Input
                  label="Full name"
                  name="name"
                  autoComplete="name"
                  placeholder="e.g. Jordan Smith"
                  required
                  maxLength={100}
                />

                {signupMode!=='individual'&&<Input
                  label={signupMode==='company'?'Company name':'Business name (optional)'}
                  name="company"
                  autoComplete="organization"
                  placeholder="e.g. Acme Operations"
                  maxLength={120}
                  required={signupMode==='company'}
                />}
              </>
            )}



            {mode !== 'reset' && (
              <Input
                label="Email address"
                hint=""
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                maxLength={320}
              />
            )}

            {mode !== 'forgot' && (
              <Input
                label={
                  mode === 'reset' ? 'New password' : 'Password'
                }
                name="password"
                type="password"
                autoComplete={
                  mode === 'login'
                    ? 'current-password'
                    : 'new-password'
                }
                required
                minLength={mode === 'login' ? 1 : 12}
                maxLength={128}
              />
            )}

            {mode === 'reset' && (
              <>
                <p className="v-auth-help">
                  Use 12 to 128 characters. Choose a unique password.
                </p>

                <Input
                  label="Confirm password"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={128}
                />
              </>
            )}
            {(mode === 'login' || mode === 'signup') && (
              <div className="v-auth-social" aria-label="Continue with a social account">
                <Button type="button" variant="secondary" disabled={busy} onClick={() => void startSocial('google')}>
                  <span className="v-auth-provider-mark" aria-hidden="true">G</span>
                  Continue with Google
                </Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => void startSocial('custom:yahoo')}>
                  <span className="v-auth-provider-mark v-auth-provider-yahoo" aria-hidden="true">Y</span>
                  Continue with Yahoo
                </Button>
                <div className="v-auth-divider"><span>or continue with email</span></div>
              </div>
            )}
          </fieldset>

          {mode === 'login' && (
            <Link className="v-auth-forgot" to="/forgot">
              Forgot password?
            </Link>
          )}

          {mode === 'signup' && (
            <p className="v-auth-help">
              By creating an account, you agree to the <Link to="/terms">Terms and conditions</Link> and acknowledge the <Link to="/privacy">Privacy policy</Link>. Joining an existing team? Use your company’s invitation.
            </p>
          )}

          {error && (
            <p className="v-auth-error" role="alert">
              {error}
            </p>
          )}

          {challenge}
          <Button type="submit" disabled={busy} data-signup-conversion={mode === 'signup' ? '' : undefined}>
            {busy
              ? 'Please wait…'
              : mode === 'signup'
                ? 'Create account'
                : mode === 'login'
                  ? 'Log in'
                  : mode === 'forgot'
                    ? 'Send reset link'
                    : 'Update password'}
          </Button>
        </form>
        </>
      )}

      <nav className="v-auth-links" aria-label="Account help">
        {mode === 'login' ? (
          <>
            <span>New to Vimbre?</span>
            <Link to="/signup">Create an account</Link>
          </>
        ) : (
          <Link to="/login">Back to login</Link>
        )}
      </nav>
    </AccountLayout>
  )
}

export function AuthCallback() {
  const account = useAuth()
  const navigate = useNavigate()
  const [expired, setExpired] = useState(false)
  const [callbackError, setCallbackError] = useState('')
  const [retry, setRetry] = useState(0)
  const handling = useRef(false)

  const callbackParams = new URLSearchParams(window.location.search)
  const flow = callbackParams.get('flow')
  const signup = flow === 'signup'
  const oauthSignup = flow === 'oauth-signup'
  const oauthVerify = flow === 'oauth-verify'
  const isNewSocialSignup = oauthSignup || (
    flow === 'oauth-login' &&
    Boolean(account.session) &&
    Date.now() - Date.parse(account.session!.user.created_at) < 10 * 60_000
  )
  const plan = callbackParams.get('plan')
  const successPath = signupSuccessPath(window.location.search)
  const recovery = flow === 'recovery'
  const tokenHash = callbackParams.get('token_hash')
  const tokenHashType = callbackParams.get('type') === 'signup' ? 'signup' : 'email'
  const verifiedToken = useRef(false)
  const linkError =
    new URLSearchParams(window.location.hash.slice(1)).has('error') ||
    callbackParams.has('error')

  useEffect(() => {
    if (linkError) return

    // A token-hash link is independent of the browser that started signup.
    // Unlike PKCE code exchange, it can be opened on another device.
    if (tokenHash && !verifiedToken.current) {
      verifiedToken.current = true
      void (async () => {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: tokenHashType,
        })
        if (error) {
          setCallbackError(error.message || 'This confirmation link has expired. Request a new one.')
          return
        }
        const cleanUrl = new URL(window.location.href)
        cleanUrl.searchParams.delete('token_hash')
        cleanUrl.searchParams.delete('type')
        window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash)
      })()
      return
    }

    if (tokenHash && verifiedToken.current && !account.session) return
    if (!account.session) {
      const timer = window.setTimeout(() => setExpired(true), 12000)
      return () => window.clearTimeout(timer)
    }

    if (isNewSocialSignup) {
      if (handling.current) return
      handling.current = true
      setExpired(false)
      setCallbackError('')
      void (async () => {
        try {
          const user = account.session!.user
          const provider = String(user.app_metadata?.provider ?? '')
          if (provider !== 'google' && provider !== 'custom:yahoo') {
            throw new Error('This Google or Yahoo sign-in could not be verified.')
          }

          let details: { workspaceType?: string; fullName?: string; companyName?: string; startedAt?: number } = {}
          try {
            const saved = sessionStorage.getItem('vimbre:oauth-signup')
            if (saved) details = JSON.parse(saved)
          } catch { /* Use safe profile defaults if this browser cleared the signup draft. */ }

          const startedAt = Number(details.startedAt || 0)
          const createdAt = Date.parse(user.created_at)
          if (startedAt && Number.isFinite(createdAt) && createdAt < startedAt - 60_000) {
            sessionStorage.removeItem('vimbre:oauth-signup')
            navigate(billingReturnPath(window.location.search), { replace: true })
            return
          }

          const profileName = String(details.fullName || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Vimbre user').trim()
          const workspaceType = ['individual', 'sole_founder', 'company'].includes(String(details.workspaceType)) ? String(details.workspaceType) : 'individual'
          const companyName = String(details.companyName || '').trim()
          if (user.email_confirmed_at) {
            // Provider-verified accounts are provisioned by the auth trigger on insert.
            const { error: setupError } = await supabase.rpc('complete_social_signup', {
              p_workspace_type: workspaceType,
              p_full_name: profileName,
              p_company_name: companyName,
            })
            if (setupError) throw setupError
          } else {
            // For an unverified provider account, save the chosen workspace details
            // before requesting email confirmation. The DB trigger provisions it
            // only after Supabase sets email_confirmed_at.
            const workspaceName = workspaceType === 'company'
              ? companyName
              : companyName || profileName + '’s workspace'
            const { error: metadataError } = await supabase.auth.updateUser({
              data: {
                full_name: profileName,
                workspace_type: workspaceType,
                company_name: workspaceName,
              },
            })
            if (metadataError) throw metadataError
          }

          void trackNewSignup(user)
          const email = user.email
          if (!email) throw new Error('Your Google or Yahoo account did not provide an email address.')
          const emailCallback = new URL('/auth/callback', window.location.origin)
          emailCallback.searchParams.set('flow', 'oauth-verify')
          appendCampaignParams(emailCallback,window.location.search)
          if (plan && ['free', 'starter', 'growth', 'business'].includes(plan)) emailCallback.searchParams.set('plan', plan)
          const { error: otpError } = await supabase.auth.signInWithOtp({
            email,
            options: { shouldCreateUser: false, emailRedirectTo: emailCallback.href },
          })
          if (otpError) throw otpError

          const verifyUrl = appendCampaignParams(new URL('/verify-email', window.location.origin), window.location.search)
          verifyUrl.searchParams.set('email', email)
          verifyUrl.searchParams.set('flow', 'oauth')
          if (plan && ['free', 'starter', 'growth', 'business'].includes(plan)) verifyUrl.searchParams.set('plan', plan)
          sessionStorage.removeItem('vimbre:oauth-signup')
          const { error: signOutError } = await supabase.auth.signOut()
          if (signOutError) throw signOutError
          navigate(verifyUrl.pathname + verifyUrl.search, { replace: true })
        } catch (reason) {
          setCallbackError((reason as { message?: string }).message || authMessage((reason as { code?: string }).code))
          handling.current = false
        }
      })()
      return
    }

    if (oauthVerify && account.session.user.email_confirmed_at) {
      if (handling.current) return
      handling.current = true
      void (async () => {
        try {
          const user = account.session!.user
          const metadata = user.user_metadata || {}
          const { error } = await supabase.rpc('complete_social_signup', {
            p_workspace_type: String(metadata.workspace_type || 'individual'),
            p_full_name: String(metadata.full_name || metadata.name || user.email?.split('@')[0] || 'Vimbre user'),
            p_company_name: String(metadata.company_name || ''),
          })
          if (error) throw error
          navigate(successPath, { replace: true })
        } catch (reason) {
          setCallbackError((reason as { message?: string }).message || 'We could not finish setting up your workspace.')
          handling.current = false
        }
      })()
      return
    }

    navigate(
      recovery || account.recovery
        ? '/reset-password'
        : signup && account.session.user.email_confirmed_at
          ? successPath
          : billingReturnPath(window.location.search),
      { replace: true },
    )
  }, [account.session, account.recovery, navigate, recovery, signup, oauthSignup, isNewSocialSignup, oauthVerify, successPath, linkError, plan, retry, tokenHash, tokenHashType])

  return (
    <AccountLayout title={linkError || expired ? 'Link unavailable' : callbackError ? 'Vimbre account setup needs attention' : 'Setting up your Vimbre account…'}>
      {linkError || expired ? (
        <div className="v-auth-notice">
          <p>{signup || oauthVerify
            ? 'This confirmation link is no longer available. Return to sign in or request a new confirmation email.'
            : 'This sign-in expired or was already used. Start again from Vimbre.'}</p>
          {signup || oauthVerify ? (
            <>
              <Link to="/login">Sign in on this device</Link>
              <Link to={oauthVerify ? "/verify-email?flow=oauth" : "/verify-email?flow=signup"}>Enter a verification code</Link>
            </>
          ) : (
            <Link to={recovery ? '/forgot' : '/login'}>Try again</Link>
          )}
        </div>
      ) : callbackError ? (
        <div className="v-auth-notice">
          <p>{callbackError}</p>
          <Button variant="secondary" onClick={() => setRetry(value => value + 1)}>Try again</Button>
        </div>
      ) : (
        <p role="status">Confirming your email and preparing your workspace…</p>
      )}
    </AccountLayout>
  )
}


export function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const flow = params.get('flow') === 'oauth' ? 'oauth' : 'signup'
  const plan = params.get('plan')
  const [email, setEmail] = useState(params.get('email') || '')
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const pending = useRef(false)

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = window.setTimeout(() => setResendSeconds(value => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])

  async function verify(value: string[]) {
    const token = value.join('')
    if (token.length !== 6 || !/^\d{6}$/.test(token) || pending.current) return
    if (!email.trim()) {
      setError('Enter the email address where we sent your code.')
      return
    }
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { data, error: failure } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: flow === 'signup' ? 'signup' : 'email',
      })
      if (failure) throw failure

      if (flow === 'oauth') {
        const user = data.user
        if (!user?.email_confirmed_at) {
          throw new Error('Your email was verified, but your account session could not be established. Sign in and try again.')
        }
        const metadata = user.user_metadata || {}
        const { error: setupError } = await supabase.rpc('complete_social_signup', {
          p_workspace_type: String(metadata.workspace_type || 'individual'),
          p_full_name: String(metadata.full_name || metadata.name || user.email?.split('@')[0] || 'Vimbre user'),
          p_company_name: String(metadata.company_name || ''),
        })
        if (setupError) throw setupError
      }

      navigate(signupSuccessPath(location.search), { replace: true })
    } catch (reason) {
      setDigits(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
      setError(authMessage((reason as { code?: string }).code))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function changeDigit(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, '')
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('')
      const next = [...digits]
      pasted.forEach((digit, offset) => { if (index + offset < 6) next[index + offset] = digit })
      setDigits(next)
      inputRefs.current[Math.min(index + pasted.length, 5)]?.focus()
      if (next.every(Boolean)) void verify(next)
      return
    }
    const next = [...digits]
    next[index] = cleaned.slice(-1)
    setDigits(next)
    setError('')
    if (cleaned && index < 5) inputRefs.current[index + 1]?.focus()
    if (next.every(Boolean)) void verify(next)
  }

  async function resendCode() {
    if (busy || resendSeconds > 0 || !email.trim()) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (flow === 'signup') {
        const { error: failure } = await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
          options: { emailRedirectTo: billingSignupCallback(window.location.origin, location.search) },
        })
        if (failure && failure.code !== 'user_not_found') throw failure
      } else {
        const callback = new URL('/auth/callback', window.location.origin)
        callback.searchParams.set('flow', 'oauth-verify')
        appendCampaignParams(callback,location.search)
        if (plan && ['free', 'starter', 'growth', 'business'].includes(plan)) callback.searchParams.set('plan', plan)
        const { error: failure } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: false, emailRedirectTo: callback.href },
        })
        if (failure) throw failure
      }
      setDigits(['', '', '', '', '', ''])
      setNotice('We sent a new code and sign-in link to ' + email.trim() + '.')
      setResendSeconds(60)
      inputRefs.current[0]?.focus()
    } catch (reason) {
      setError(authMessage((reason as { code?: string }).code))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountLayout title="Confirm your Vimbre account">
      <p className="v-auth-description">
        {email ? (
          <>We sent a 6-digit code to <strong>{email}</strong>. Enter it to confirm your email and finish setting up Vimbre. You can also use the “Sign in to Vimbre” button in that email.</>
        ) : (
          <>Enter the 6-digit code from your Vimbre email to confirm your email and continue. You can also use the “Sign in to Vimbre” button in that email.</>
        )}
      </p>
      <form className="v-auth-form v-verify-form" onSubmit={event => { event.preventDefault(); void verify(digits) }} aria-busy={busy}>
        {!params.get('email') && (
          <Input
            label="Email address"
            name="verification-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            required
            maxLength={320}
          />
        )}
        <div className="v-otp-inputs" role="group" aria-label="6-digit Vimbre email code">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={element => { inputRefs.current[index] = element }}
              aria-label={'Code digit ' + (index + 1)}
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              disabled={busy}
              onChange={event => changeDigit(index, event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Backspace' && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus()
                if (event.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
                if (event.key === 'ArrowRight' && index < 5) inputRefs.current[index + 1]?.focus()
              }}
              onPaste={event => {
                const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                if (!pasted) return
                event.preventDefault()
                const next = [...digits]
                pasted.split('').forEach((value, offset) => { if (offset < 6) next[offset] = value })
                setDigits(next)
                inputRefs.current[Math.min(pasted.length, 5)]?.focus()
                if (next.every(Boolean)) void verify(next)
              }}
            />
          ))}
        </div>
        {error && <p className="v-auth-error" role="alert">{error}</p>}
        {notice && <p className="v-verify-notice" role="status">{notice}</p>}
        <Button type="submit" disabled={busy || digits.some(value => !value)}>
          {busy ? 'Confirming…' : 'Confirm and continue'}
        </Button>
      </form>
      <div className="v-verify-actions">
        <button type="button" className="v-verify-resend" onClick={() => void resendCode()} disabled={busy || resendSeconds > 0 || !email.trim()}>
          {resendSeconds > 0 ? 'Send another code in ' + resendSeconds + 's' : 'Resend code and link'}
        </button>
        <Link to="/login">Back to sign in</Link>
      </div>
    </AccountLayout>
  )
}


export function SignupSuccess() {
  const {session, loading} = useAuth()
  const {search} = useLocation()
  const params = new URLSearchParams(search)
  const user = session?.user
  const confirmed = Boolean(user?.email_confirmed_at)
  const [email, setEmail] = useState(params.get('email') || user?.email || '')
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const pending = useRef(false)

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = window.setTimeout(() => setResendSeconds(value => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendSeconds])

  useEffect(() => {
    if (!email && user?.email) setEmail(user.email)
  }, [email, user?.email])

  useEffect(() => {
    if (!user?.email_confirmed_at) return
    const key = 'vimbre:signup-conversion:' + user.id
    const track = () => {
      if (window.vimbreMeta?.consent !== 'accepted' || !window.gtag) return
      const verifiedAt = Date.parse(user.email_confirmed_at ?? '')
      if (!Number.isFinite(verifiedAt) || Date.now() - verifiedAt > 15 * 60_000) return
      try {
        if (localStorage.getItem(key)) return
        localStorage.setItem(key, 'sent')
        window.gtag('event', 'conversion', {send_to: 'AW-18551891096/QFQVCJOcubEdEJjJnY5F'})
      } catch { /* The workspace remains available with tracking blocked. */ }
    }
    track()
    window.addEventListener('vimbre:marketing-consent', track)
    return () => window.removeEventListener('vimbre:marketing-consent', track)
  }, [user])

  async function verifyCode(value: string[]) {
    const token = value.join('')
    if (!/^\\d{6}$/.test(token) || pending.current) return
    if (!email.trim()) {
      setError('Enter the email address where we sent your code.')
      return
    }
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const {error: failure} = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: 'signup',
      })
      if (failure) throw failure
      setNotice('Email confirmed. Preparing your Vimbre workspace…')
    } catch (reason) {
      setDigits(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
      setError(authMessage((reason as {code?: string}).code))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function changeCodeDigit(index: number, raw: string) {
    const cleaned = raw.replace(/\\D/g, '')
    const next = [...digits]
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split('')
      pasted.forEach((digit, offset) => { if (offset < 6) next[offset] = digit })
      setDigits(next)
      inputRefs.current[Math.min(pasted.length, 5)]?.focus()
      if (next.every(Boolean)) void verifyCode(next)
      return
    }
    next[index] = cleaned.slice(-1)
    setDigits(next)
    setError('')
    if (cleaned && index < 5) inputRefs.current[index + 1]?.focus()
    if (next.every(Boolean)) void verifyCode(next)
  }

  async function resendCode() {
    if (busy || resendSeconds > 0 || !email.trim()) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const {error: failure} = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {emailRedirectTo: billingSignupCallback(window.location.origin, search)},
      })
      if (failure && failure.code !== 'user_not_found') throw failure
      setDigits(['', '', '', '', '', ''])
      setNotice('A fresh verification code and confirmation link have been requested. Check your inbox and spam folder.')
      setResendSeconds(60)
      inputRefs.current[0]?.focus()
    } catch (reason) {
      setError(authMessage((reason as {code?: string}).code))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="standalone" role="status">Loading your account…</main>

  return (
    <main className="signup-success">
      <section className="signup-success-shell" aria-labelledby="signup-success-title">
        <header className="signup-success-header">
          <BrandLogo />
          <span className="signup-success-header-label">{confirmed ? 'ACCOUNT READY' : 'EMAIL VERIFICATION'}</span>
        </header>

        <div className="signup-success-content">
          <div className={confirmed ? 'signup-success-symbol is-confirmed' : 'signup-success-symbol'} aria-hidden="true">
            {confirmed ? '✓' : <span className="signup-success-mail">✉</span>}
          </div>
          <p className="signup-success-eyebrow">{confirmed ? 'EMAIL VERIFIED' : 'ONE STEP LEFT'}</p>
          <h1 id="signup-success-title">
            {confirmed ? "You're all set." : 'Check your email.'}
          </h1>
          <p className="signup-success-description">
            {confirmed
              ? 'Your email is confirmed and your Vimbre workspace is ready. You can now get started.'
              : 'We sent a six-digit code and a confirmation link to your inbox. Choose either option to verify your email and finish setting up Vimbre.'}
          </p>

          {confirmed ? (
            <>
              <div className="signup-success-next">
                <span className="signup-success-next-icon" aria-hidden="true">↗</span>
                <div>
                  <strong>Your workspace is ready</strong>
                  <span>Continue to your workspace to pick up where you left off.</span>
                </div>
              </div>
              <Link className="signup-success-action" to={billingReturnPath(search, '/app')}>
                Open my workspace <span aria-hidden="true">→</span>
              </Link>
              <p className="signup-success-footnote">You can manage your workspace and team from your Vimbre account.</p>
            </>
          ) : (
            <>
              {email ? (
                <div className="signup-success-recipient">
                  <span>CODE SENT TO</span>
                  <strong>{email}</strong>
                </div>
              ) : (
                <div className="signup-success-email-field">
                  <Input
                    label="Email address"
                    name="verification-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                    required
                    maxLength={320}
                  />
                </div>
              )}

              <form className="signup-success-verify" onSubmit={event => {event.preventDefault(); void verifyCode(digits)}} aria-busy={busy}>
                <label className="signup-success-code-label">Enter your 6-digit code</label>
                <div className="v-otp-inputs signup-success-otp" role="group" aria-label="Six-digit email verification code">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={element => {inputRefs.current[index] = element}}
                      aria-label={'Code digit ' + (index + 1)}
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      disabled={busy}
                      onChange={event => changeCodeDigit(index, event.target.value)}
                      onKeyDown={event => {
                        if (event.key === 'Backspace' && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus()
                        if (event.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
                        if (event.key === 'ArrowRight' && index < 5) inputRefs.current[index + 1]?.focus()
                      }}
                      onPaste={event => {
                        const pasted = event.clipboardData.getData('text').replace(/\\D/g, '').slice(0, 6)
                        if (!pasted) return
                        event.preventDefault()
                        const next = [...digits]
                        pasted.split('').forEach((value, offset) => {if (offset < 6) next[offset] = value})
                        setDigits(next)
                        inputRefs.current[Math.min(pasted.length, 5)]?.focus()
                        if (next.every(Boolean)) void verifyCode(next)
                      }}
                    />
                  ))}
                </div>
                {error && <p className="signup-success-error" role="alert">{error}</p>}
                {notice && <p className="signup-success-notice" role="status">{notice}</p>}
                <Button type="submit" disabled={busy || digits.some(value => !value) || !email.trim()}>
                  {busy ? 'Verifying…' : 'Verify email'}
                </Button>
              </form>

              <div className="signup-success-divider"><span>OR</span></div>
              <div className="signup-success-link-option">
                <strong>Verify with the email link</strong>
                <span>Prefer not to enter a code? Open the confirmation email and select “Confirm email address”. We’ll verify your account automatically.</span>
              </div>
              <div className="signup-success-verify-actions">
                <button type="button" onClick={() => void resendCode()} disabled={busy || resendSeconds > 0 || !email.trim()}>
                  {resendSeconds > 0 ? 'Resend available in ' + resendSeconds + 's' : 'Resend code and link'}
                </button>
                <Link to="/login">Back to sign in</Link>
              </div>
              <p className="signup-success-footnote">Didn’t receive the email? Check your spam folder, or request a new code above.</p>
            </>
          )}
        </div>
      </section>
      <p className="signup-success-footer">Vimbre · Work, brought together.</p>
    </main>
  )
}
