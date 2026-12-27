# LoopCasts automation project

Course project for *Automation Tools*. LoopCasts BV is a small company in Ghent that sells video
courses on automation. Almost everything behind the shop is done by hand: orders arrive by e-mail,
invoices are typed in Excel, payments are checked on the bank website and logins are created one by
one. This project automates that chain and gives the team an admin panel for the exceptions.

| Folder | What it is |
| --- | --- |
| `web/` | The website: course catalogue, order form, member area and admin panel (React + Vite) |
| `n8n/workflows/` | The n8n workflows (imported into n8n automatically on the first start) |
| `db/` | The database in Supabase: schema and access rules (`migrations/`), data (`seed/`), checks (`tests/`) |
| `scripts/clean_data.py` | Turns the messy LoopCasts export (Excel, CSV, SQL) into clean CSV files |
| `docs/` | Back-end plan and the data quality report |
| `docker-compose.yml` | n8n and Mailpit in one command |

## The automations

| Workflow | Trigger | What it does |
| --- | --- | --- |
| **1. New order → invoice → e-mail** | Webhook (the order form on the site) | Checks the order again, checks the VAT number in **VIES**, applies the VAT rules, saves customer and order in the **Supabase** database, has the database hand out the invoice number (no gaps, no duplicates), e-mails the invoice with a structured reference (**SMTP**), answers the site. If VIES does not answer, the order still goes through and the team gets an e-mail |
| **2. Bank statement → payments → access** | n8n form: upload the KBC export (CSV) | Saves the bank lines (a file imported twice changes nothing), matches each payment: structured reference, invoice number in the message, amount and name. Paid invoices get an account and access with an end date, and the customer a welcome e-mail. Partial payments and unknown payments go to a person |
| **0. Error handler** | Any workflow that fails | Logs the failure in `automation_errors` and e-mails the team with a link to the failed run |
| 9. Demo: fake KBC bank export | `GET /webhook/demo-bank-export` | Only for the demo: there is no real bank connection, so this makes the CSV the bank would give for the newest open invoices |

Integrations: EU VIES (VAT check), Supabase (PostgreSQL), SMTP (Mailpit locally). No secrets are stored in
the workflows: the credentials are created from `.env` on the first start.

## Run it

Needs Docker Desktop, Node.js 20 or newer and a free [Supabase](https://supabase.com) project.

**1. The database (once).** In the Supabase dashboard open the SQL editor and run these files in
this order: `db/migrations/001` to `004`, then `db/seed/minimal.sql` and `db/seed/site-courses.sql`.

**2. n8n.**

```bash
cp .env.example .env              # fill in the Supabase connection, the file says where to find it
docker compose up -d              # n8n and Mailpit; the first start takes a minute
```

A free Supabase project falls asleep after a week without use. Open it in the dashboard before a demo.

| Open | For |
| --- | --- |
| http://localhost:5678 | n8n. On the first visit you create your own login. The workflows are already there and published |
| http://localhost:8025 | Mailpit: every e-mail the workflows send |
| http://localhost:5678/form/bank-statement | Upload a bank statement (workflow 2) |
| http://localhost:5678/webhook/demo-bank-export | Download a demo bank statement for the open invoices |

The website sends orders to n8n when `web/.env.local` contains the webhook address:

```bash
cd web
echo VITE_ORDER_WEBHOOK_URL=http://localhost:5678/webhook/order > .env.local
npm install
npm run dev                       # http://localhost:5173
```

Without `.env.local` the site runs in demo mode and keeps everything in the browser.

## Who may see what

The site can read the database directly, so the rules are in the database (`004_supabase_access.sql`):

| Who | Sees |
| --- | --- |
| Visitor | Live courses and prices |
| Member, signed in with a confirmed e-mail address | The same, plus their own record, access and invoices |
| Staff, a row in the table `staff` | Everything the admin panel shows |

Nobody can write through the API. Orders go through the n8n webhook, which checks them first.
To test the rules, run `fake-supabase.sql` (only on a plain, empty Postgres), the migrations, both
seed files and then `db/tests/access.sql`. It leaves nothing behind.

## The old LoopCasts data (optional)

Put the unzipped dataset in `data/raw/` (so that `data/raw/dropbox/` exists), run
`python scripts/clean_data.py` (needs pandas and openpyxl) and then `db/seed/load.sql` with psql
from this folder. It **empties all tables first**, so do it before the first order, and run
`site-courses.sql` again afterwards.

## Not real

LoopCasts, its customers and its numbers are invented for the course. Payments are simulated; no
bank or payment provider is connected.
