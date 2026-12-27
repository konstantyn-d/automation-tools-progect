import { COURSES } from '../data/courses.js'
import { PLANS } from '../data/site.js'
import { LIVE, ask, supabase } from './supabase.js'

// Prices, titles and which courses are for sale come from the database. The lessons, topics and
// teachers are still part of the site (data/courses.js), so a course needs both to show up.
//
// This runs once, before the first page is drawn, and updates the two lists in place. If the
// database is slow or away, the shop opens anyway with what is in the code. The invoice always
// takes its price from the database, so a stale price on screen never ends up on an invoice.
const PATIENCE = 2500

async function fetchCatalogue(signal) {
  const [products, rows] = await Promise.all([
    ask(supabase.from('products').select('code, price_excl').abortSignal(signal)),
    ask(supabase.from('courses').select('id, slug, title, summary, single_price').eq('status', 'live').abortSignal(signal)),
  ])
  if (!products.length || !rows.length) throw new Error('The catalogue in the database is empty')

  for (const product of products) {
    const plan = PLANS.find((p) => p.id === product.code)
    if (plan) plan.price = Number(product.price_excl)
  }
  const bySlug = new Map(rows.map((r) => [r.slug, r]))
  const forSale = COURSES.filter((c) => bySlug.has(c.slug)).map((c) => {
    const row = bySlug.get(c.slug)
    return {
      ...c,
      id: row.id,
      title: row.title,
      summary: row.summary || c.summary,
      price: row.single_price === null ? undefined : Number(row.single_price),
    }
  })
  COURSES.splice(0, COURSES.length, ...forSale)
}

export async function loadCatalogue() {
  if (!LIVE) return
  try {
    await fetchCatalogue(AbortSignal.timeout(PATIENCE))
  } catch (error) {
    console.warn('Catalogue: showing the built-in copy.', error.message)
  }
}
