import { ask, supabase } from './supabase.js'

const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD in local time

// "Hanne Willems" -> ["Hanne", "Willems"]. Without a name we use the start of the e-mail address.
function splitName(name, email) {
  const [first, ...rest] = (name || email.split('@')[0]).trim().split(/\s+/)
  return [first.charAt(0).toUpperCase() + first.slice(1), rest.join(' ')]
}

// Everything the pages need to know about the person who is signed in, in the same shape as the
// demo member (data/member.js). The database only answers with rows that belong to this person.
export async function fetchMember(user) {
  const staff = await ask(supabase.rpc('is_staff'))
  if (staff) {
    const { name } = await ask(supabase.from('staff').select('name').eq('user_id', user.id).single())
    const [firstName, lastName] = splitName(name, user.email)
    return {
      id: user.id, role: 'staff', firstName, lastName, email: user.email,
      plan: null, endDate: null, courses: [], progress: {}, invoices: [],
    }
  }

  const [customers, entitlements, invoices, watched] = await Promise.all([
    ask(supabase.from('customers').select('name, created_at')),
    ask(supabase.from('entitlements').select('product_code, starts_on, ends_on, courses (slug)')),
    ask(supabase.rpc('my_invoices')),
    ask(supabase.from('lesson_progress').select('lesson_nr, courses (slug)').order('watched_at')),
  ])

  const customer = customers[0]
  const [firstName, lastName] = splitName(customer?.name, user.email)
  const started = entitlements.filter((e) => !e.starts_on || e.starts_on <= today())
  // The subscription that runs longest. A renewal that starts later simply moves the end date.
  const running = started.some((e) => e.product_code !== 'single' && (!e.ends_on || e.ends_on >= today()))
  const subscription = entitlements
    .filter((e) => e.product_code !== 'single')
    .sort((a, b) => (a.ends_on || '9999').localeCompare(b.ends_on || '9999')) // no end date = runs on
    .at(-1)

  const progress = {}
  for (const w of watched) if (w.courses) (progress[w.courses.slug] ||= []).push(w.lesson_nr)

  return {
    id: user.id,
    role: 'member',
    firstName,
    lastName,
    email: user.email,
    since: customer?.created_at?.slice(0, 10) ?? null,
    plan: running ? subscription.product_code : null,
    endDate: running ? subscription.ends_on : null,
    courses: started.filter((e) => e.product_code === 'single' && e.courses).map((e) => e.courses.slug),
    progress,
    invoices: invoices.map((i) => ({
      number: i.number,
      date: i.issued_on,
      product: i.product || 'LoopCasts',
      excl: Number(i.amount_excl),
      vat: Number(i.vat_amount),
      total: Number(i.total),
      reference: i.reference,
      status: i.status,
    })),
  }
}
