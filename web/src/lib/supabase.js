import { createClient } from '@supabase/supabase-js'

// The connection to the database and the logins. Both values are public by design: the browser
// needs them, and the rules in db/migrations decide what each person may see.
// Without them the site runs in demo mode: sample data, kept in the browser.
const url = import.meta.env.VITE_SUPABASE_URL || ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

export const LIVE = Boolean(url && key)
export const supabase = LIVE ? createClient(url, key) : null

// Supabase answers with { data, error }. This turns an error into a real one, so it cannot be missed.
export async function ask(request) {
  const { data, error } = await request
  if (error) throw new Error(error.message)
  return data
}
