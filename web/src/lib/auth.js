import { supabase } from './supabase.js'

// Everything around passwords. Supabase stores them; this site never keeps or sees one again.

export const MIN_PASSWORD = 8

// Where the links in the e-mails bring people back to.
// These addresses must be allowed in Supabase: Authentication > URL configuration.
const back = (path) => `${window.location.origin}${path}`

const PLAIN = {
  invalid_credentials: 'This e-mail address and password do not belong together',
  email_not_confirmed: 'Confirm your e-mail address first: click the link we sent you',
  weak_password: 'Choose a stronger password',
  same_password: 'This is already your password. Choose another one',
  over_email_send_rate_limit: 'Too many e-mails in a short time. Please try again in an hour',
  over_request_rate_limit: 'Too many tries. Please wait a few minutes',
  email_address_not_authorized: 'We cannot send an e-mail to this address yet',
}

function check({ data, error }) {
  if (error) throw new Error(PLAIN[error.code] || error.message)
  return data
}

export async function signInWithPassword(email, password) {
  check(await supabase.auth.signInWithPassword({ email, password }))
}

// 'confirm' = a mail with a link is on its way, 'in' = signed in straight away.
// An address that already has a login gets the same answer, so nobody can find out who is a customer.
export async function createLogin(email, password) {
  const { session } = check(await supabase.auth.signUp({ email, password, options: { emailRedirectTo: back('/account') } }))
  return session ? 'in' : 'confirm'
}

export async function sendResetLink(email) {
  check(await supabase.auth.resetPasswordForEmail(email, { redirectTo: back('/new-password') }))
}

export async function changePassword(password) {
  check(await supabase.auth.updateUser({ password }))
}
