import { ask, supabase } from './supabase.js'

// Reads what the admin panel shows and turns the database rows into the shapes the screens use
// (the same shapes as the sample data in data/admin.js).

const PAGE = 1000 // Supabase gives at most 1000 rows per request

async function everything(table, columns, order = 'id') {
  const rows = []
  for (;;) {
    const page = await ask(supabase.from(table).select(columns).order(order).range(rows.length, rows.length + PAGE - 1))
    rows.push(...page)
    if (page.length < PAGE) return rows
  }
}

const VAT_NOTE = {
  BE_21: 'Belgian VAT 21%',
  EU_PRIVATE_21: 'VAT 21%',
  EU_COMPANY_21: 'VAT 21%, VAT number not confirmed',
  EU_REVERSE_CHARGE: 'VAT reverse charged',
  NON_EU_0: 'Outside the EU: no Belgian VAT',
}
const HOW = {
  ogm: [1, 'Structured reference matches.'],
  invoice_number: [2, 'Invoice number in the message matches.'],
  amount_name: [3, 'Amount and name fit this invoice.'],
  manual: [null, 'Matched by hand.'],
}
const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD in local time
const isLegacy = (row) => row.source !== 'web' // from the old Excel files

function toCustomer(c) {
  return {
    id: c.id,
    name: c.name || c.company || c.email,
    email: c.email,
    company: c.company,
    vatNumber: c.vat_number,
    country: c.country,
  }
}

function toOrder(o, invoice) {
  const excl = Number(o.price_excl) - Number(o.discount)
  const order = {
    id: `O-${o.id}`,
    dbId: o.id,
    at: isLegacy(o) ? o.ordered_on || o.created_at : o.created_at,
    customerId: o.customer_id,
    product: o.product_code,
    course: o.course_slug || o.courses?.slug || null,
    excl,
    vat: invoice ? Number(invoice.vat_amount) : null,
    total: invoice ? Number(invoice.total) : excl,
    vatNote: VAT_NOTE[o.vat_rule] || 'VAT not worked out',
    invoice: invoice?.number || o.legacy_invoice_nr || null,
    paidBefore: o.status === 'paid',
    approvedBy: o.reviewed_by,
    source: isLegacy(o) ? 'Old system' : 'Website',
    issue: null,
    status: { new: 'failed', invoiced: 'waiting', paid: 'access', cancelled: 'cancelled', legacy: 'legacy' }[o.status],
  }
  if (order.status === 'failed') order.issue = 'The order was saved, but no invoice was made. Look at the failed run in n8n.'
  if (o.needs_review) {
    order.status = 'review'
    order.issue = o.review_reason
  }
  return order
}

function toInvoice(i, order) {
  const [year, seq] = /^\d{4}-\d+$/.test(i.number) ? i.number.split('-').map(Number) : [null, null]
  return {
    dbId: i.id,
    number: i.number,
    seq,
    year,
    legacy: i.legacy,
    date: i.issued_on,
    due: i.due_on,
    customerId: i.customer_id,
    customerName: i.customer_name,
    orderId: order?.id || null,
    order,
    excl: Number(i.amount_excl),
    vat: Number(i.vat_amount),
    total: Number(i.total),
    paidAmount: Number(i.paid_amount || 0),
    vatNote: VAT_NOTE[i.vat_rule] || 'VAT',
    reference: i.ogm,
    status: { open: 'open', paid: 'paid', paid_wrong_amount: 'paid' }[i.status] || 'credited',
    paidAt: i.paid_on,
    remark: i.remark,
    reminders: 0,
  }
}

function toBankLine(b, numbers) {
  const [rule, note] = HOW[b.match_method] || [null, '']
  let status = 'new'
  if (b.needs_review) status = b.invoice_id || b.suggested_invoice_id ? 'check' : 'unmatched'
  else if (b.invoice_id) status = 'matched'
  else if (b.handled_by || Number(b.amount) <= 0) status = 'ignored'
  return {
    id: `B-${b.id}`,
    dbId: b.id,
    date: b.booked_on,
    amount: Number(b.amount),
    name: b.counterparty_name || 'Unknown',
    iban: b.counterparty_iban || '',
    message: b.message,
    status,
    invoice: numbers.get(b.invoice_id ?? b.suggested_invoice_id) || null,
    booked: Boolean(b.invoice_id), // the money is already on this invoice, there is nothing left to match
    rule: status === 'matched' ? rule : null,
    note: b.review_reason || (status === 'ignored' ? 'Money going out, not a customer payment.' : note),
    by: b.handled_by || 'auto',
  }
}

function toMember(account, entitlements, customer) {
  const end = (e) => e.ends_on || '9999-12-31' // no end date = runs on
  const plans = entitlements.filter((e) => e.product_code !== 'single').sort((a, b) => end(a).localeCompare(end(b)))
  const courses = entitlements.filter((e) => e.product_code === 'single' && e.courses).map((e) => e.courses.slug)
  const last = plans.at(-1)
  const running = Boolean(last && end(last) >= today())
  // Somebody whose subscription ended but who bought courses is a member with single courses.
  const plan = running || !courses.length ? last : undefined
  const start = entitlements.map((e) => e.starts_on).filter(Boolean).sort()[0]
  return {
    id: `M-${account.id}`,
    customerId: account.customer_id,
    name: customer?.name || account.email,
    email: account.email,
    plan: plan?.product_code || null,
    start: start || account.created_at.slice(0, 10),
    end: plan?.ends_on || null,
    courses: [...new Set(courses)],
    seats: plan?.products?.seats || 1,
    // Nobody switches access on or off: it follows from the dates.
    access: courses.length || running ? 'open' : 'closed',
    hasLogin: Boolean(account.user_id),
  }
}

// "What happened": there is no separate log, the rows themselves say when things happened.
function toActivity({ orders, invoices, bank, failures, customers }) {
  const events = []
  for (const o of orders) if (o.source === 'Website') events.push({ at: o.at, kind: 'order', text: `New order ${o.id} from ${customers.get(o.customerId)?.name}` })
  for (const i of invoices) if (!i.legacy) events.push({ at: i.createdAt, kind: 'info', text: `Invoice ${i.number} made` })
  for (const b of bank) {
    if (b.status === 'matched') events.push({ at: b.at, kind: 'ok', text: `Payment matched to ${b.invoice}${b.by === 'auto' ? '' : ` by ${b.by}`}` })
    if (['check', 'unmatched'].includes(b.status)) events.push({ at: b.at, kind: 'warn', text: `Payment from ${b.name} needs a person` })
  }
  for (const f of failures) events.push({ at: f.at, kind: 'error', text: `${f.workflow} failed: ${f.message}` })
  return events.sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 18)
}

export async function fetchAdminData() {
  const [customerRows, orderRows, invoiceRows, bankRows, accountRows, entitlementRows, failureRows] = await Promise.all([
    everything('customers', 'id, email, name, company, vat_number, country'),
    everything('orders', '*, courses (slug)'),
    everything('invoices', '*'),
    everything('bank_transactions', '*'),
    everything('accounts', '*'),
    everything('entitlements', 'account_id, product_code, starts_on, ends_on, courses (slug), products (seats)'),
    everything('automation_errors', '*'),
  ])

  const customers = new Map(customerRows.map((c) => [c.id, toCustomer(c)]))
  const invoiceOfOrder = new Map(invoiceRows.filter((i) => i.order_id && i.kind === 'invoice').map((i) => [i.order_id, i]))
  const orders = orderRows.map((o) => toOrder(o, invoiceOfOrder.get(o.id)))
  const orderById = new Map(orders.map((o) => [o.dbId, o]))
  const invoices = invoiceRows.map((i) => ({ ...toInvoice(i, orderById.get(i.order_id)), createdAt: i.created_at }))
  const numbers = new Map(invoiceRows.map((i) => [i.id, i.number]))
  const bank = bankRows
    .map((b) => ({ ...toBankLine(b, numbers), at: b.handled_at || b.imported_at }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.dbId - a.dbId)
  const failures = failureRows.map((f) => ({
    dbId: f.id, workflow: f.workflow, message: f.message || 'no message', url: f.execution_url, at: f.created_at, resolved: Boolean(f.resolved_at),
  }))
  const byAccount = Map.groupBy(entitlementRows, (e) => e.account_id)
  const members = accountRows.map((a) => toMember(a, byAccount.get(a.id) || [], customers.get(a.customer_id)))

  return {
    customers: [...customers.values()],
    orders,
    invoices,
    bank,
    members,
    failures,
    tickets: [], // the support inbox comes with the support assistant
    activity: toActivity({ orders, invoices, bank, failures, customers }),
  }
}
