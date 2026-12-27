-- Checks the access rules of 004: what a visitor, a member and staff can and cannot do.
\set ON_ERROR_STOP on
BEGIN;
CREATE FUNCTION pg_temp.check(label text, ok boolean) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAILED: %', label; END IF;
  RETURN 'ok   ' || label;
END $$;
-- true when the statement is refused for lack of rights
CREATE FUNCTION pg_temp.refused(stmt text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION WHEN insufficient_privilege THEN RETURN true;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO anon, authenticated;

-- Two customers order and pay, like the n8n workflows do it.
INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
  ('00000000-0000-0000-0000-00000000000a', 'Anna@example.com', NULL),
  ('00000000-0000-0000-0000-00000000000c', 'staff@example.com', now());
INSERT INTO staff (user_id, name) VALUES ('00000000-0000-0000-0000-00000000000c', 'Lotte');
INSERT INTO customers (id, email, name) VALUES (9001, 'anna@example.com', 'Anna'), (9002, 'bob@example.com', 'Bob');
INSERT INTO orders (id, customer_id, product_code, price_excl) VALUES (9001, 9001, 'yearly', 149), (9002, 9002, 'monthly', 15);
SELECT count(create_invoice(id, 'BE_21', 0.21)) AS invoices_made FROM orders WHERE id IN (9001, 9002);
INSERT INTO bank_transactions (id, booked_on, amount, message)
SELECT 9000 + row_number() OVER (ORDER BY id), current_date, total, ogm FROM invoices WHERE order_id IN (9001, 9002);
SELECT count(*) AS payments_registered
  FROM bank_transactions b JOIN invoices i ON i.ogm = b.message
  CROSS JOIN LATERAL register_payment(b.id, i.id, 'ogm', 1) r WHERE b.id > 9000;

SELECT pg_temp.check('an unconfirmed login is not linked', (SELECT user_id IS NULL FROM accounts WHERE email = 'anna@example.com'));
UPDATE auth.users SET email_confirmed_at = now() WHERE email = 'Anna@example.com';
SELECT pg_temp.check('a confirmed login is linked', (SELECT user_id IS NOT NULL FROM accounts WHERE email = 'anna@example.com'));

SET LOCAL ROLE anon;
SELECT pg_temp.check('visitor sees products', (SELECT count(*) = 4 FROM products));
SELECT pg_temp.check('visitor sees 60 courses', (SELECT count(*) = 60 FROM courses));
SELECT pg_temp.check('visitor cannot read ' || t, pg_temp.refused('SELECT 1 FROM ' || t))
  FROM unnest(ARRAY['customers','orders','invoices','invoice_counters','accounts','entitlements','bank_transactions',
                    'videos','staff','automation_errors','account_access']) t;
SELECT pg_temp.check('visitor cannot change prices', pg_temp.refused('UPDATE products SET price_excl = 0'));
SELECT pg_temp.check('visitor cannot make invoices', pg_temp.refused($$SELECT create_invoice(9001, 'BE_21', 0)$$));
SELECT pg_temp.check('visitor cannot register payments', pg_temp.refused($$SELECT register_payment(9001, 1, 'x', 1)$$));
SELECT pg_temp.check('visitor cannot ask for invoices', pg_temp.refused('SELECT my_invoices()'));
SELECT pg_temp.check('visitor cannot save progress', pg_temp.refused('INSERT INTO lesson_progress (course_id, lesson_nr) VALUES (1, 1)'));
SELECT pg_temp.check('visitor cannot press staff buttons', pg_temp.refused('SELECT staff_match_payment(9001, 1)'));
RESET ROLE;

SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
SET LOCAL ROLE authenticated;
SELECT pg_temp.check('member sees one customer: herself', (SELECT count(*) = 1 AND min(id) = 9001 FROM customers));
SELECT pg_temp.check('member sees one account', (SELECT count(*) = 1 FROM accounts));
SELECT pg_temp.check('member sees own access', (SELECT count(*) = 1 AND bool_and(has_access) FROM account_access));
SELECT pg_temp.check('member sees own invoice', (SELECT count(*) = 1 AND min(total) = 180.29 FROM my_invoices()));
SELECT pg_temp.check('member sees no rows in ' || t, (xpath('/row/n/text()', query_to_xml('SELECT count(*) AS n FROM ' || t, false, true, '')))[1]::text = '0')
  FROM unnest(ARRAY['invoices','orders','bank_transactions','staff','automation_errors','videos']) t;
SELECT pg_temp.check('member cannot give herself access', pg_temp.refused($$INSERT INTO entitlements (account_id, product_code) SELECT id, 'yearly' FROM accounts$$));
SELECT pg_temp.check('member cannot become staff', pg_temp.refused($$INSERT INTO staff VALUES ('00000000-0000-0000-0000-00000000000a', 'x')$$));
SELECT pg_temp.check('member cannot register payments', pg_temp.refused($$SELECT register_payment(9001, 1, 'x', 1)$$));
SELECT pg_temp.check('member sees what the invoice is for', (SELECT min(product) = 'Yearly subscription' FROM my_invoices()));
INSERT INTO lesson_progress (course_id, lesson_nr) SELECT id, 1 FROM courses WHERE slug = 'n8n-basics';
SELECT pg_temp.check('member saves her own progress', (SELECT count(*) = 1 AND bool_and(user_id = auth.uid()) FROM lesson_progress));
SELECT pg_temp.check('member cannot save progress for somebody else',
  pg_temp.refused($$INSERT INTO lesson_progress (user_id, course_id, lesson_nr) VALUES ('00000000-0000-0000-0000-00000000000c', 1, 1)$$));
SELECT pg_temp.check('member cannot press staff button ' || f, pg_temp.refused('SELECT ' || f))
  FROM unnest(ARRAY['staff_order_checked(9001)', 'staff_match_payment(9001, 1)', 'staff_close_bank_line(9001, NULL)',
                    'staff_resolve_error(1)', 'staff_name()']) f;
RESET ROLE;

SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
SET LOCAL ROLE authenticated;
SELECT pg_temp.check('staff sees both orders', (SELECT count(*) = 2 FROM orders WHERE id > 9000));
SELECT pg_temp.check('staff sees both invoices', (SELECT count(*) = 2 FROM invoices WHERE order_id > 9000));
SELECT pg_temp.check('staff cannot write through the API', pg_temp.refused('DELETE FROM invoices'));
RESET ROLE;

-- The buttons of the admin panel: Bob orders a second time and pays in two parts, without a reference.
UPDATE orders SET needs_review = true, review_reason = 'VIES did not answer' WHERE id = 9002;
INSERT INTO orders (id, customer_id, product_code, price_excl) VALUES (9003, 9002, 'yearly', 149);
SELECT count(create_invoice(9003, 'BE_21', 0.21)) AS invoices_made;
INSERT INTO bank_transactions (id, booked_on, amount, needs_review) VALUES
  (9103, current_date, 100, true), (9104, current_date, 80.29, true), (9105, current_date, 12.40, true), (9106, current_date, -50, false);
CREATE FUNCTION pg_temp.invoice_of(o int) RETURNS int LANGUAGE sql SECURITY DEFINER AS 'SELECT id FROM public.invoices WHERE order_id = o';
CREATE FUNCTION pg_temp.fails(stmt text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE stmt;
  RETURN false;
EXCEPTION WHEN raise_exception THEN RETURN true;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;
SET LOCAL ROLE authenticated;
SELECT staff_order_checked(9002);
SELECT pg_temp.check('a checked order is off the list, with a name', (SELECT NOT needs_review AND reviewed_by = 'Lotte' FROM orders WHERE id = 9002));
SELECT pg_temp.check('an order is checked once', pg_temp.fails('SELECT staff_order_checked(9002)'));
SELECT pg_temp.check('first part: partly paid', staff_match_payment(9103, pg_temp.invoice_of(9003)) = 'partly_paid');
SELECT pg_temp.check('the invoice stays open', (SELECT status = 'open' AND paid_amount = 100 FROM invoices WHERE order_id = 9003));
SELECT staff_close_bank_line(9103, 'Customer pays the rest tomorrow');
SELECT pg_temp.check('a partly paid line can be closed', (SELECT NOT needs_review AND invoice_id IS NOT NULL FROM bank_transactions WHERE id = 9103));
SELECT pg_temp.check('second part: paid', staff_match_payment(9104, pg_temp.invoice_of(9003)) = 'paid');
SELECT pg_temp.check('paid by hand gives access', (SELECT count(*) = 1 FROM entitlements WHERE invoice_id = pg_temp.invoice_of(9003)));
SELECT pg_temp.check('a line is matched once', pg_temp.fails('SELECT staff_match_payment(9104, pg_temp.invoice_of(9001))'));
SELECT pg_temp.check('a paid invoice is not paid again', pg_temp.fails('SELECT staff_match_payment(9105, pg_temp.invoice_of(9003))'));
SELECT pg_temp.check('money going out is not a payment', pg_temp.fails('SELECT staff_match_payment(9106, pg_temp.invoice_of(9003))'));
SELECT staff_close_bank_line(9105, NULL);
SELECT pg_temp.check('a line set aside has a name', (SELECT handled_by = 'Lotte' AND NOT needs_review FROM bank_transactions WHERE id = 9105));
RESET ROLE;

CREATE TABLE added_later (id int);
SET LOCAL ROLE anon;
SELECT pg_temp.check('a table added later is closed', pg_temp.refused('SELECT 1 FROM added_later'));
RESET ROLE;
ROLLBACK;
