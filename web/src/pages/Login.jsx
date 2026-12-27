import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Wordmark } from '../components/Nav.jsx'
import { DEMO_MEMBER, DEMO_STAFF } from '../data/member.js'
import { createLogin, sendResetLink, signInWithPassword, MIN_PASSWORD } from '../lib/auth.js'
import { useSession } from '../lib/session.jsx'
import { LIVE } from '../lib/supabase.js'
import '../styles/order.css'
import '../styles/account.css'

const TITLES = {
  signin: 'Sign in',
  create: 'Set your password',
  reset: 'Choose a new password',
  'reset-sent': 'Check your inbox',
  'create-sent': 'Check your inbox',
}
const BUTTONS = { signin: 'Sign in', create: 'Save my password', reset: 'Send me the link' }

// Sign in, set the first password (from the link in the welcome e-mail) or ask for a new one.
// The welcome e-mail links to /login?new=1&email=…
export default function Login() {
  const { member, loading, error: sessionError, signIn, signOut } = useSession()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(LIVE && params.has('new') ? 'create' : 'signin') // a key of TITLES
  const [email, setEmail] = useState(params.get('email') || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null) // { field, text }
  const [busy, setBusy] = useState(false)

  if (member) return <Navigate to={state?.next || (member.role === 'staff' ? '/admin' : '/account')} replace />

  const address = email.trim().toLowerCase()
  const sent = mode.endsWith('-sent')

  function go(next) {
    setError(null)
    setPassword('')
    setMode(next)
  }

  function demoSignIn() {
    if (address === DEMO_MEMBER.email) signIn()
    else {
      const first = address.split('@')[0].split(/[._-]/)[0]
      signIn({ email: address, firstName: first.charAt(0).toUpperCase() + first.slice(1), lastName: '' })
    }
    navigate(state?.next || '/account', { replace: true })
  }

  async function submit(event) {
    event.preventDefault()
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(address)) return setError({ field: 'email', text: 'This does not look like an e-mail address' })
    if (mode !== 'reset' && !password) return setError({ field: 'password', text: 'Fill in your password' })
    if (mode === 'create' && password.length < MIN_PASSWORD) {
      return setError({ field: 'password', text: `Use at least ${MIN_PASSWORD} characters` })
    }
    setError(null)
    if (!LIVE) return mode === 'reset' ? setMode('reset-sent') : demoSignIn()

    setBusy(true)
    try {
      if (mode === 'signin') await signInWithPassword(address, password) // the session does the rest
      if (mode === 'reset') {
        await sendResetLink(address)
        setMode('reset-sent')
      }
      if (mode === 'create' && (await createLogin(address, password)) === 'confirm') setMode('create-sent')
    } catch (e) {
      setError({ field: 'form', text: e.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form className="login__card" onSubmit={submit} noValidate>
        <Wordmark />
        <h1>{TITLES[mode]}</h1>

        {sessionError && (
          <p className="field__error" role="alert">
            You are signed in, but your account could not be loaded ({sessionError}).{' '}
            <button type="button" className="login__link" onClick={signOut}>Sign out</button>
          </p>
        )}

        {sent ? (
          <>
            <p>
              {mode === 'reset-sent'
                ? `If ${address} has an account, a link to choose a new password is on its way. It works for one hour.`
                : `We sent a link to ${address}. Click it to confirm that the address is yours. After that you are in.`}
            </p>
            <button type="button" className="key key--light" onClick={() => go('signin')}>
              Back to sign in
            </button>
          </>
        ) : (
          <>
            {mode === 'reset' && <p>Fill in your e-mail address and we send you a link. We never send passwords.</p>}
            {mode === 'create' && <p>Use the e-mail address you ordered with. Your courses and invoices are linked to it.</p>}
            <label className={`field ${error?.field === 'email' ? 'field--error' : ''}`}>
              <span className="field__label">E-mail</span>
              <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {mode !== 'reset' && (
              <label className={`field ${error?.field === 'password' ? 'field--error' : ''}`}>
                <span className="field__label">{mode === 'create' ? 'New password' : 'Password'}</span>
                <input
                  id="login-password"
                  type="password"
                  autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            {error && <span className="field__error" role="alert">{error.text}</span>}
            <button className="key key--heat" disabled={busy || loading}>
              {busy ? 'One moment…' : BUTTONS[mode]} <span className="arrow">→</span>
            </button>
            {mode === 'signin' ? (
              <>
                <button type="button" className="login__link" onClick={() => go('reset')}>Forgot your password?</button>
                {LIVE && <button type="button" className="login__link" onClick={() => go('create')}>First time here? Set your password</button>}
              </>
            ) : (
              <button type="button" className="login__link" onClick={() => go('signin')}>Back to sign in</button>
            )}
          </>
        )}

        {!LIVE && mode === 'signin' && (
          <div className="login__demo">
            <p>Accounts are not connected yet. Any e-mail and password open a sample member.</p>
            <button
              type="button"
              className="key key--light key--sm"
              onClick={() => { setEmail(DEMO_MEMBER.email); setPassword('demo-password'); setError(null) }}
            >
              Fill in the sample member
            </button>
            <button type="button" className="key key--light key--sm" onClick={() => signIn(DEMO_STAFF)}>
              Sign in as staff (demo)
            </button>
          </div>
        )}
      </form>
      <p className="login__below">
        No account yet? You get one with your first order. <Link to="/" state={{ scrollTo: 'pricing' }}>See the prices</Link>
      </p>
    </main>
  )
}
