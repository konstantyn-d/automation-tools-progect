import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEMO_MEMBER } from '../data/member.js'
import { COURSES } from '../data/courses.js'
import { fetchMember } from './member.js'
import { LIVE, supabase } from './supabase.js'

// Who is signed in, and what this person may watch.
//  - with Supabase: real accounts (LiveSession)
//  - without: the demo member, kept in the browser (DemoSession)
// Both give the pages the same object: { member, loading, signIn, signOut, markWatched, … }.

const SessionContext = createContext(null)

const addWatched = (member, slug, nr) => {
  const watched = member.progress[slug] || []
  if (watched.includes(nr)) return member
  return { ...member, progress: { ...member.progress, [slug]: [...watched, nr] } }
}

// ---------------------------------------------------------------- real accounts

function LiveSession({ children }) {
  const [user, setUser] = useState(undefined) // undefined = still finding out, null = signed out
  const [member, setMember] = useState(null)
  const [error, setError] = useState('')
  const [round, setRound] = useState(0)
  const refresh = useCallback(() => setRound((n) => n + 1), [])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // the same person (a refreshed token, another tab): keep the object, so nothing reloads
      setUser((current) => (current?.id === session?.user.id && current !== undefined ? current : session?.user ?? null))
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let stale = false
    setMember((m) => (m && m.id === user?.id ? m : null))
    setError('')
    if (user) {
      fetchMember(user).then(
        (m) => !stale && setMember(m),
        (e) => !stale && setError(e.message),
      )
    }
    return () => {
      stale = true
    }
  }, [user, round])

  // Back on this tab, for example after paying: look again, access may have been given by now.
  useEffect(() => {
    const look = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [refresh])

  const value = useMemo(
    () => ({
      member,
      error,
      loading: user === undefined || Boolean(user && member?.id !== user.id && !error),
      refresh,
      signOut: () => supabase.auth.signOut({ scope: 'local' }),
      markWatched: (slug, nr) => {
        const course = COURSES.find((c) => c.slug === slug)
        if (!member || !course?.id || member.progress[slug]?.includes(nr)) return
        setMember((m) => m && addWatched(m, slug, nr))
        supabase
          .from('lesson_progress')
          .upsert({ course_id: course.id, lesson_nr: nr }, { ignoreDuplicates: true })
          .then(({ error: e }) => e && console.warn('Progress was not saved:', e.message))
      },
    }),
    [member, error, user, refresh],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// ---------------------------------------------------------------- demo mode

const KEY = 'loopcasts.member'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null
  } catch {
    return null // private window or blocked storage: start signed out
  }
}

function save(member) {
  try {
    if (member) localStorage.setItem(KEY, JSON.stringify(member))
    else localStorage.removeItem(KEY)
  } catch {
    // the session then only lasts until the page is closed, which is fine
  }
}

function DemoSession({ children }) {
  const [member, setMember] = useState(load)

  const update = useCallback((next) => {
    setMember((current) => {
      const value = typeof next === 'function' ? next(current) : next
      save(value)
      return value
    })
  }, [])

  const value = useMemo(
    () => ({
      member,
      error: '',
      loading: false,
      refresh: () => {},
      // Sign in as the demo member, optionally with another name, e-mail or plan.
      signIn: (overrides = {}) => update({ ...DEMO_MEMBER, ...overrides }),
      signOut: () => update(null),
      markWatched: (slug, nr) => update((m) => m && addWatched(m, slug, nr)),
    }),
    [member, update],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export const SessionProvider = LIVE ? LiveSession : DemoSession

export function useSession() {
  return useContext(SessionContext)
}

// ---------------------------------------------------------------- who may watch what

// The rule that decides whether a lesson plays or shows the lock.
//  - the first lesson of every course is free
//  - a course bought on its own stays open for good
//  - a subscription or team licence opens everything until its end date
export function hasSubscription(member) {
  if (!member?.plan) return false
  if (!member.endDate) return true // a plan without an end date runs on
  return new Date(member.endDate) >= new Date(new Date().toDateString())
}

export function canWatch(member, course, lesson) {
  if (lesson.free) return true
  if (!member) return false
  if (member.courses?.includes(course.slug)) return true
  return hasSubscription(member)
}

export function hasCourse(member, course) {
  return canWatch(member, course, { free: false })
}
