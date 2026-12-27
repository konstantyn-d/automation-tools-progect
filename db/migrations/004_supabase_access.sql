-- Who may see what, now that the database lives in Supabase.
--
-- Supabase puts an API in front of the "public" schema, and the site calls it straight from the
-- browser. So the rules have to be in the database itself:
--   visitor (anon)          the course catalogue and the prices, nothing else
--   member (authenticated)  the same, plus their own customer record, access and invoices
--   staff (row in "staff")  may read everything the admin panel shows
--   n8n (postgres)          owns the tables, so these rules do not hold it back
-- Nobody can write through the API. Orders come in through the n8n webhook, which checks them first.

-- ---------------------------------------------------------------- logins
-- Passwords live in Supabase Auth, never in our own tables.
ALTER TABLE accounts DROP COLUMN password_hash;
ALTER TABLE accounts ADD COLUMN user_id uuid UNIQUE REFERENCES auth.users (id) ON DELETE SET NULL;

CREATE TABLE staff (
  user_id  uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  name     text NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now()
);

-- A login and an account belong together when the e-mail address is the same. The address must be
-- confirmed first: otherwise anybody could sign up with a customer's address and see their invoices.
-- Either side can come first, so both tables have a trigger.
CREATE FUNCTION link_login_to_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL THEN
    UPDATE accounts SET user_id = NEW.id WHERE email = NEW.email::citext AND user_id IS NULL;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER link_login_to_account
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION link_login_to_account();

CREATE FUNCTION link_account_to_login() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NEW.user_id IS NULL THEN
    SELECT id INTO NEW.user_id FROM auth.users
     WHERE email::citext = NEW.email AND email_confirmed_at IS NOT NULL
     LIMIT 1;
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER link_account_to_login
  BEFORE INSERT ON accounts
  FOR EACH ROW EXECUTE FUNCTION link_account_to_login();

-- ---------------------------------------------------------------- who is asking?
-- SECURITY DEFINER: these two look past the row rules, but only ever answer about the caller.
CREATE FUNCTION is_staff() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid())
$$;

CREATE FUNCTION my_customer_id() RETURNS int
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT customer_id FROM accounts WHERE user_id = auth.uid()
$$;

-- Members get their invoices through this function and not from the table, because the table also
-- holds internal remarks.
CREATE FUNCTION my_invoices()
RETURNS TABLE (number text, kind text, issued_on date, due_on date, amount_excl numeric,
               vat_amount numeric, total numeric, reference text, status text, paid_on date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT number, kind, issued_on, due_on, amount_excl, vat_amount, total, ogm,
         CASE WHEN status = 'paid_wrong_amount' THEN 'paid' ELSE status END, paid_on
  FROM invoices
  WHERE customer_id = my_customer_id()
  ORDER BY issued_on DESC, id DESC
$$;

-- ---------------------------------------------------------------- close everything, then open what is needed
REVOKE ALL ON ALL TABLES    IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
-- The same for tables and functions somebody adds later.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES    FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER TABLE products          ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders            ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_counters  ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices          ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE entitlements      ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff             ENABLE ROW LEVEL SECURITY;
-- The view follows the rules of whoever reads it.
ALTER VIEW account_access SET (security_invoker = true);

GRANT SELECT ON products, courses TO anon, authenticated;
GRANT SELECT ON videos, customers, orders, invoices, bank_transactions, accounts, entitlements,
                automation_errors, staff, account_access TO authenticated;
GRANT EXECUTE ON FUNCTION is_staff(), my_customer_id(), my_invoices() TO authenticated;

-- ---------------------------------------------------------------- the row rules
CREATE POLICY "everybody sees active products" ON products
  FOR SELECT TO anon, authenticated USING (active);
CREATE POLICY "everybody sees live courses" ON courses
  FOR SELECT TO anon, authenticated USING (status = 'live');

CREATE POLICY "members see their own record" ON customers
  FOR SELECT TO authenticated USING (id = (SELECT my_customer_id()));
CREATE POLICY "members see their own account" ON accounts
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "members see their own access" ON entitlements
  FOR SELECT TO authenticated
  USING (account_id IN (SELECT a.id FROM accounts a WHERE a.user_id = (SELECT auth.uid())));

CREATE POLICY "staff sees all products"  ON products          FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees all courses"   ON courses           FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees videos"        ON videos            FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees customers"     ON customers         FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees orders"        ON orders            FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees invoices"      ON invoices          FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees bank lines"    ON bank_transactions FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees accounts"      ON accounts          FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees access"        ON entitlements      FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees failed runs"   ON automation_errors FOR SELECT TO authenticated USING ((SELECT is_staff()));
CREATE POLICY "staff sees staff"         ON staff             FOR SELECT TO authenticated USING ((SELECT is_staff()));

-- Fixed search paths, so nobody can slip in a table with the same name.
ALTER FUNCTION ogm(bigint)                               SET search_path = public;
ALTER FUNCTION create_invoice(int, text, numeric)        SET search_path = public, extensions;
ALTER FUNCTION register_payment(int, int, text, numeric) SET search_path = public, extensions;
