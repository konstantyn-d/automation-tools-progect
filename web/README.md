# LoopCasts web

Website for LoopCasts BV, the fictional video-course company from the *Automation Tools* case:
the public shop, the member area and the admin panel. The main README explains how it works
together with n8n and Supabase.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173. The site has two modes:

| Mode | When | What you see |
| --- | --- | --- |
| **Connected** | `.env.local` exists (copy `.env.example`) | Prices, logins, account and admin panel from Supabase. Orders go to n8n |
| **Demo** | no `.env.local` | Sample data in the browser, any password works, a switch to look as visitor, member or staff |

`npm run build` makes the production version in `dist/`.

## What is in here

The site is a shop for video courses. Visitors browse courses, watch the first lesson of each one
for free, order, and then watch everything in their account. The automation stays behind the
scenes: customers never see it, the team sees it in the admin panel.

| Page | What it does |
| --- | --- |
| `/` | Landing page: courses, how learning works, prices, FAQ |
| `/courses` | Catalogue of all 60 courses: search (press `/`), topic, level, sort. Filters live in the URL |
| `/courses/:slug` | One course: summary, what you learn, all lessons, buy this course on its own |
| `/courses/:slug/:nr` | One lesson: player, chapters, transcript. Locked lessons show the offer instead |
| `/order` | Order form with validation and VAT |
| `/login` | Sign in, set the first password (`?new=1`, linked in the welcome e-mail), "forgot password" |
| `/new-password` | Choose a new password, from the e-mail link or from the account |
| `/account` | Member area: progress per course, subscription, invoices, profile |
| `/admin` | Admin panel overview: numbers, what needs a person, revenue, test run of the order chain |
| `/admin/orders` | Every order with its five steps. Approve an order that stopped, retry a failed step |
| `/admin/invoices` | Invoices with a gap and double check, invoice preview, reminders |
| `/admin/payments` | Import a bank export (CSV), run payment matching, match the rest by hand |
| `/admin/members` | Who has access until when, renew, close or open access |
| `/admin/support` | Support inbox: category, language, facts found, draft answer to approve |

```
src/
  main.jsx            entry point: fonts, global styles, router, session
  App.jsx             routes and the navigation bar
  pages/              one file per page
  sections/           the blocks of the landing page, top to bottom
  components/         shared pieces: navigation, course tile, course finder, lesson list, player, pipeline
  pages/admin/        the six admin screens and their frame
  components/admin/   shared admin pieces: tabs, search, drawer, status labels
  components/DemoSwitch.jsx   demo mode: view the site as visitor, member or staff
  data/courses.js     the 60 courses with their lessons
  data/site.js        plans, FAQ
  data/member.js      demo mode: the sample member and the sample staff person
  data/admin.js       demo mode: a sample month of customers, orders, invoices, bank, members, mails
  lib/supabase.js     the connection to Supabase; LIVE says which mode runs
  lib/catalogue.js    prices, titles and which courses are for sale, from the database
  lib/auth.js         sign in, first password, reset
  lib/member.js       reads the account of the person who is signed in
  lib/adminData.js    reads the tables for the admin panel
  lib/adminLive.jsx   the buttons of the admin panel, connected mode
  lib/adminStore.jsx  the buttons of the admin panel, demo mode
  lib/matching.js     payment matching rules and the bank CSV reader
  lib/invoice.js      invoice numbers and Belgian structured references (mod 97)
  lib/search.jsx      catalogue search
  lib/session.jsx     who is signed in, and the rule that decides if a lesson plays
  lib/vat.js          VAT rules from the finance handbook
  lib/pipeline.js     the order chain as data (see below)
  styles/             CSS per section or page, global.css holds the design tokens
```

## What is still pretend

- **Video.** The player keeps time, chapters and "watched", but shows an animation instead of a
  video file. `components/Player.jsx` says where the real embed goes.
- **The bank.** There is no real bank. n8n makes an export file for the open invoices, and that
  file is uploaded like a real one.
- **Support inbox.** Only demo mode shows it. It comes with the support assistant.
- **Hiding a lesson.** The site decides whether the lock shows. Real videos need a check at the
  video host as well, because code in a browser can be changed by whoever sits in front of it.

The lessons, topics and teachers are part of the site (`data/courses.js`); price, title, summary and
"for sale or not" come from the table `courses`. A course needs both to show up.

Who may watch what is decided in one place, `canWatch()` in `lib/session.jsx`: lesson 1 of every
course is free, a subscription or team licence opens everything until its end date, a single
course opens that one course for good.

Plain React with plain CSS. No UI kit and no animation library: the animations are CSS keyframes
and the moving backgrounds are plain text characters drawn on a canvas
(`components/GlyphField.jsx`, `components/HeroLoop.jsx`). They stand still for people who ask for less motion.

**The look:** a light grey sheet with thin ruled lines, square cells that share their borders, Inter for
text, Geist Mono for small labels and one bright colour, orange. All tokens are at the top of
`styles/global.css`. Courses have no cover pictures for now.

## How the site connects to the automation

The goal of the project is to automate the chain **order → invoice → payment → access**.
Two places in this code are the connection points.

**1. The order form (`src/pages/Order.jsx`) is the trigger.**
It collects exactly what an invoice needs, so no order arrives incomplete. On submit it builds one
JSON object and sends it with `POST` to the n8n webhook in `VITE_ORDER_WEBHOOK_URL`. n8n checks it
again, makes the invoice and answers with the number and the payment reference.
If the webhook does not answer, the customer sees a clear message and keeps what was typed.

**2. The admin panel (`/admin`) handles the exceptions.**
It reads the database every 20 seconds. A person can tick off an order that needed a look, match a
bank line by hand, set a line aside and mark a failed n8n run as solved. Everything else happens in n8n.

In demo mode the browser plays the part of n8n. Payment matching (`lib/matching.js`) decides in this order:

1. The structured reference belongs to an open invoice and the amount is equal: matched.
   Too little, too much or paid twice: a person checks.
2. The message holds an invoice number and the amount is equal: matched.
3. No reference, but one open invoice has the same amount and the name fits: a suggestion
   for a person to confirm.
4. Nothing fits: a person looks. Nothing is matched by guessing.

The bank import reads CSV with `;` or `,` and finds the columns by name
(`date;amount;name;iban;message`, also Dutch headers such as `datum;bedrag;mededeling`).
The Payments screen can download a sample file.

**3. In demo mode the overview shows a test run, using `src/lib/pipeline.js`.**
`playRun()` plays the five steps with timers. Each step sends small events:

```js
{ type: 'step', id: 'invoice', status: 'running' } // or 'done', 'error', 'retry'
{ type: 'log', text: 'invoice 2026-0143 created', level: 'info' }
```

The visual part only listens to these events. Later n8n can send the same events for real orders,
without changing the component (`components/Pipeline.jsx`).

The switch "Mail server is down" plays the failure path: the step fails, the error workflow
reports it, the step is retried and the run still ends well.

## VAT rules (`src/lib/vat.js`)

| Customer | Rate |
| --- | --- |
| Belgium, private or company | 21% |
| Other EU country, private | 21% |
| Other EU country, company with VAT number | 0%, "VAT reverse charged" |
| Outside the EU | 0% |

The form only checks that a VAT number has the right shape. The real check against VIES belongs
in the n8n workflow.

## Not real

LoopCasts, its customers and its numbers are invented for the course. Payments are simulated,
no bank or payment provider is connected.

## Credits

Fonts: Inter and Geist Mono, both under the SIL Open Font License.
