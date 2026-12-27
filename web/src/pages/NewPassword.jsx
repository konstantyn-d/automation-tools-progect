import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Wordmark } from '../components/Nav.jsx'
import { MIN_PASSWORD, changePassword } from '../lib/auth.js'
import { useSession } from '../lib/session.jsx'
import { LIVE } from '../lib/supabase.js'
import '../styles/order.css'
import '../styles/account.css'

// Choose a new password: from the link in the e-mail (which signs you in), or from the account page.
export default function NewPassword() {
  const { member, loading } = useSession()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [state, setState] = useState('idle') // idle | busy | saved

  if (!LIVE) return <Navigate to="/login" replace />

  async function submit(event) {
    event.preventDefault()
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters`)
    setError('')
    setState('busy')
    try {
      await changePassword(password)
      setState('saved')
    } catch (e) {
      setError(e.message)
      setState('idle')
    }
  }

  return (
    <main className="login">
      <form className="login__card" onSubmit={submit} noValidate>
        <Wordmark />
        {loading ? (
          <p>One moment…</p>
        ) : !member ? (
          <>
            <h1>This link does not work any more</h1>
            <p>A link works once and for one hour. Ask for a new one, it only takes a moment.</p>
            <Link className="key key--heat" to="/login">Go to sign in</Link>
          </>
        ) : state === 'saved' ? (
          <>
            <h1>Your new password is saved</h1>
            <p>Use it the next time you sign in with {member.email}.</p>
            <Link className="key key--heat" to={member.role === 'staff' ? '/admin' : '/account'}>
              Continue <span className="arrow">→</span>
            </Link>
          </>
        ) : (
          <>
            <h1>Choose a new password</h1>
            <p>For {member.email}. At least {MIN_PASSWORD} characters.</p>
            <input type="email" autoComplete="username" value={member.email} readOnly hidden />
            <label className={`field ${error ? 'field--error' : ''}`}>
              <span className="field__label">New password</span>
              <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <span className="field__error" role="alert">{error}</span>}
            <button className="key key--heat" disabled={state === 'busy'}>
              {state === 'busy' ? 'One moment…' : 'Save'} <span className="arrow">→</span>
            </button>
          </>
        )}
      </form>
    </main>
  )
}
