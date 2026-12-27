import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSession } from '../lib/session.jsx'
import '../styles/nav.css'

const LINKS = [
  { id: 'courses', label: 'Courses', to: '/courses' },
  { id: 'learn', label: 'How it works' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' },
]

export function Wordmark() {
  return (
    <span className="wordmark">
      <svg width="28" height="16" viewBox="0 0 28 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M14 8c-2.2-3-4-5.5-7-5.5a5.5 5.5 0 0 0 0 11c3 0 4.8-2.5 7-5.5s4-5.5 7-5.5a5.5 5.5 0 0 1 5 7.8" />
      </svg>
      LoopCasts
    </span>
  )
}

export default function Nav({ onNav }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const { member } = useSession()

  useEffect(() => setOpen(false), [pathname])

  const go = (id) => {
    setOpen(false)
    onNav(id)
  }

  return (
    <nav className={`nav ${open ? 'nav--open' : ''}`} aria-label="Main">
      <div className="nav__inner">
        <Link to="/" className="nav__brand" onClick={() => go('top')}>
          <Wordmark />
        </Link>

        <div className="nav__links">
          {LINKS.map((l) =>
            l.to ? (
              <Link key={l.id} to={l.to} className={`nav__link ${pathname.startsWith(l.to) ? 'is-active' : ''}`}>
                {l.label}
              </Link>
            ) : (
              <button key={l.id} className="nav__link" onClick={() => go(l.id)}>
                {l.label}
              </button>
            ),
          )}
        </div>

        <div className="nav__actions">
          {member ? (
            <Link to={member.role === 'staff' ? '/admin' : '/account'} className="key key--heat">
              {member.role === 'staff' ? 'Admin' : 'My courses'}
            </Link>
          ) : (
            <>
              <Link to="/login" className="nav__link nav__signin">
                Sign in
              </Link>
              <button className="key key--heat" onClick={() => go('pricing')}>
                Get access
              </button>
            </>
          )}
          <button
            className="nav__burger"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className="nav__sheet">
        {LINKS.map((l) =>
          l.to ? (
            <Link key={l.id} to={l.to}>
              {l.label}
            </Link>
          ) : (
            <button key={l.id} onClick={() => go(l.id)}>
              {l.label}
            </button>
          ),
        )}
        {member ? <Link to={member.role === 'staff' ? '/admin' : '/account'}>{member.role === 'staff' ? 'Admin' : 'My account'}</Link> : <Link to="/login">Sign in</Link>}
      </div>
    </nav>
  )
}
