import {definition} from '../public/public-content'
import {trackMarketing,type AccountType} from '../public/marketing-analytics'
import {trackNewSignup} from './signup-analytics'
import {trackLogin} from '../../lib/analytics'
import {CookieSettingsLink} from '../analytics/AnalyticsConsent'
import {billingReturnPath,billingSignupCallback} from '../billing/return-path'
import { myDayReturnPath } from './return-path'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from './AuthProvider'
import { authMessage, isSignupDuplicate, passwordProblem } from './validation'
import { BrandLogo } from '../../components/ui/BrandLogo'
import { AuthChallenge } from './AuthChallenge'
import './account.css'

type Mode = 'login' | 'signup' | 'forgot' | 'reset'

const titles: Record<Mode, string> = {
  login: 'Welcome back',
  signup: 'Create your account',
  forgot: 'Forgot your password?',
  reset: 'Choose a new password',
}

function AccountLayout({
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
            Work continuity for teams
          </span>

          <h2>
            Declutter your
            <br />
            <span>work.</span>
          </h2>

          <p>
            {definition}
          </p>

          <div className="v-auth-record">
            <small>THE CONTEXT BEHIND THE WORK</small>
            <strong>A clear starting point.</strong>

            {[
              'What was decided',
              'Why it matters',
              'What comes next',
            ].map((text, index) => (
              <div key={text}>
                <span>0{index + 1}</span>
                <p>{text}</p>
                <span aria-hidden="true">↗</span>
              </div>
            ))}
          </div>

          <p className="v-auth-caption">
            Works next to the tools you already use.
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
  const siteKey = mode === 'reset' ? '' : import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
  const challenge = siteKey
    ? <AuthChallenge key={captchaAttempt} siteKey={siteKey} onToken={setCaptchaToken} />
    : null
  const captchaOptions = captchaToken ? { captchaToken } : {}
  const captchaPrompt = 'Complete the security check and try again.'

  function finishRequest() {
    pending.current = false
    setBusy(false)
    if (siteKey) {
      setCaptchaToken('')
      setCaptchaAttempt(value => value + 1)
    }
  }

  const account = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const resendSeconds = Math.max(
    0,
    Math.ceil((resendAt - clock) / 1000),
  )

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
        String(form.get('confirm')),
      )

      if (problem) {
        setError(problem)
        return
      }
    }

    if (siteKey && !captchaToken) { setError(captchaPrompt); return }
    pending.current = true
    setBusy(true)

    try {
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

        setSignupEmail(email)
        startCooldown()

        setMessage(
          'If this address can be used for signup, you’ll receive a confirmation link. If you already have an account, try signing in or resetting your password.',
        )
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
      {!message && (
        <p className="v-auth-description">
          {mode === 'signup'
            ? 'Choose how you’ll use Vimbre.'
            : mode === 'login'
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

            {(mode === 'signup' || mode === 'reset') && (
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

  const callbackParams = new URLSearchParams(window.location.search)
  const signup = callbackParams.get('flow') === 'signup'
  const plan = callbackParams.get('plan')
  const successPath = plan && ['free', 'starter', 'growth', 'business'].includes(plan)
    ? '/signup/success?plan=' + plan
    : '/signup/success'

  const recovery =
    new URLSearchParams(window.location.search).get('flow') ===
    'recovery'

  const linkError =
    new URLSearchParams(window.location.hash.slice(1)).has(
      'error',
    ) ||
    new URLSearchParams(window.location.search).has('error')

  useEffect(() => {
    if (linkError) return

    if (account.session) {
      navigate(
        recovery || account.recovery
          ? '/reset-password'
          : signup && account.session.user.email_confirmed_at
            ? successPath
            : billingReturnPath(window.location.search),
        { replace: true },
      )
    }

    const timer = window.setTimeout(
      () => setExpired(true),
      12000,
    )

    return () => window.clearTimeout(timer)
  }, [
    account.session,
    account.recovery,
    navigate,
    recovery,
    signup,
    successPath,
    linkError,
  ])

  return (
    <AccountLayout
      title={
        linkError || expired
          ? 'Link unavailable'
          : 'Confirming your account…'
      }
    >
      {linkError || expired ? (
        <div className="v-auth-notice">
          <p>
            The link may have expired, already been used or been
            opened in a different browser.
          </p>

          <Link to={recovery ? '/forgot' : '/login'}>
            Try again
          </Link>
        </div>
      ) : (
        <p role="status">
          Please wait while we verify your link.
        </p>
      )}
    </AccountLayout>
  )
}


export function SignupSuccess() {
  const {session, loading} = useAuth()
  const {search} = useLocation()
  const user = session?.user
  const confirmed = Boolean(user?.email_confirmed_at)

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
        window.gtag('event', 'conversion', {send_to: 'AW-18551891096/QFQVCJOcubEdEJjJnYF'})
      } catch { /* The workspace remains available with tracking blocked. */ }
    }
    track()
    window.addEventListener('vimbre:marketing-consent', track)
    return () => window.removeEventListener('vimbre:marketing-consent', track)
  }, [user])

  if (loading) return <main className="standalone" role="status">Loading your account…</main>
  return (
    <main className="signup-success">
      <section className="signup-success-card" aria-labelledby="signup-success-title">
      <BrandLogo />
      {confirmed && <span className="signup-success-check" aria-hidden="true">✓</span>}
      <h1 id="signup-success-title">{confirmed ? 'Thanks for joining Vimbre!' : 'Verify your Vimbre account'}</h1>
      <p>{confirmed ? 'Your account is ready.' : 'Open your confirmation email or sign in to continue.'}</p>
      <Link className="button button-primary signup-success-action" to={confirmed ? billingReturnPath(search, '/app') : '/login'}>
        {confirmed ? 'Go to workspace' : 'Sign in'}
      </Link>
      </section>
    </main>
  )
}
