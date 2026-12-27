// All editable content of the landing page lives in src/data, not inside the components.
// The prices here are the built-in copy: with Supabase connected, lib/catalogue.js replaces them.

// Every course: what it is, what you can do afterwards, and its lessons.
// The first lesson of every course is free to watch.
export { COURSES, TOPICS, LEVELS, findCourse } from './courses.js'

export const PLANS = [
  {
    id: 'yearly',
    name: 'Yearly subscription',
    price: 149,
    unit: 'per year',
    featured: true,
    cta: 'Get the full year',
    blurb: 'Everything we make, for a full year. The one most people pick.',
    includes: [
      'Every course and every new lesson',
      'Two new videos every week',
      'Chapters, transcripts and search',
      'Invoice with your VAT and PO number',
    ],
  },
  {
    id: 'monthly',
    name: 'Monthly subscription',
    price: 15,
    unit: 'per month',
    cta: 'Start this month',
    blurb: 'Access to everything. Stop whenever you like.',
    includes: ['Every course and every new lesson', 'Two new videos every week', 'Chapters, transcripts and search', 'Stops by itself, nothing to cancel'],
  },
  {
    id: 'team',
    name: 'Team licence',
    price: 599,
    unit: 'per year',
    cta: 'Order for a team',
    blurb: 'Five seats. Swap colleagues in and out yourself.',
    includes: ['Everything in the yearly subscription', 'Five seats on one licence', 'Replace a seat when somebody leaves', 'One invoice for the whole team'],
  },
  {
    id: 'single',
    name: 'Single course',
    price: 39,
    unit: 'once',
    cta: 'Order one course',
    blurb: 'Lifetime access to the one course you need.',
    includes: ['Every lesson of that course', 'The files from the videos', 'Chapters, transcripts and search', 'Stays in your account for good'],
  },
]

// What things cost right now, for the buttons and tiles: price('monthly') -> "€15".
export const price = (planId) => showPrice(PLANS.find((p) => p.id === planId).price)
// One course can have its own price in the database; most cost the same.
export const coursePrice = (course) => course.price ?? PLANS.find((p) => p.id === 'single').price
export const showPrice = (amount) => `€${Number.isInteger(amount) ? amount : amount.toFixed(2)}`

export const FAQ_GROUPS = [
  { id: 'start', label: 'Choosing' },
  { id: 'pay', label: 'Paying' },
  { id: 'access', label: 'Access' },
]

export const FAQ = [
  {
    group: 'start',
    q: 'Can I try before I pay?',
    a: 'Yes. The first lesson of every course is free to watch, without an account. That is usually enough to know whether the teacher and the pace suit you.',
  },
  {
    group: 'start',
    q: 'Do I need to know how to program?',
    a: 'Not for the beginner courses. They start from zero and you build along in the browser. Intermediate and advanced courses say at the top what you should already know.',
  },
  {
    group: 'start',
    q: 'Subscription or a single course?',
    a: 'A subscription opens everything, including the two new lessons that appear every week. A single course is a one-time payment and stays yours.',
  },
  {
    group: 'pay',
    q: 'How do I pay, and when do I get access?',
    a: 'You order, receive an invoice by e-mail and pay by bank transfer. As soon as your payment is in, your login arrives by e-mail.',
  },
  {
    group: 'pay',
    q: 'Can I get an invoice with our VAT or PO number?',
    a: 'Yes. Fill them in when you order and they are on the invoice from the start. Every invoice stays available in your account.',
  },
  {
    group: 'access',
    q: 'Does my subscription renew by itself?',
    a: 'No. We remind you 30 and 7 days before the end date. If you do not renew, access simply stops on the end date.',
  },
  {
    group: 'access',
    q: 'How do team seats work?',
    a: 'A team licence has five seats. The person who ordered can invite colleagues and replace a seat when somebody leaves.',
  },
]

