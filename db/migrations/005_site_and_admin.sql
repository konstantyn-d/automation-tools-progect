-- What the site needs now that it reads the database itself.
-- Tables stay closed for writing. The two exceptions are small and spelled out here:
--   member: "I watched this lesson", only for themselves
--   staff:  a few functions, one per button in the admin panel. Each one first checks who is asking
--           and writes down the name of the person who pressed it.

-- ---------------------------------------------------------------- progress
CREATE TABLE lesson_progress (
  user_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  course_id  int  NOT NULL REFERENCES courses (id),
  lesson_nr  int  NOT NULL CHECK (lesson_nr BETWEEN 1 AND 200),
  watched_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id, lesson_nr)
);
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON lesson_progress FROM anon, authenticated;
GRANT SELECT ON lesson_progress TO authenticated;
GRANT INSERT (course_id, lesson_nr) ON lesson_progress TO authenticated;   -- not user_id: that is always the caller
CREATE POLICY "people see their own progress" ON lesson_progress
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "people save their own progress" ON lesson_progress
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------- invoices for the member
-- The same function as in 004, plus the name of what was bought.
DROP FUNCTION my_invoices();
CREATE FUNCTION my_invoices()
RETURNS TABLE (number text, kind text, issued_on date, due_on date, product text, amount_excl numeric,
               vat_amount numeric, total numeric, reference text, status text, paid_on date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.number, i.kind, i.issued_on, i.due_on,
         CASE WHEN o.product_code = 'single' AND c.title IS NOT NULL THEN 'Single course: ' || c.title ELSE p.name END,
         i.amount_excl, i.vat_amount, i.total, i.ogm,
         CASE WHEN i.status = 'paid_wrong_amount' THEN 'paid' ELSE i.status END, i.paid_on
  FROM invoices i
  LEFT JOIN orders o   ON o.id = i.order_id
  LEFT JOIN products p ON p.code = o.product_code
  LEFT JOIN courses c  ON c.id = o.course_id
  WHERE i.customer_id = my_customer_id()
  ORDER BY i.issued_on DESC, i.id DESC
$$;

-- ---------------------------------------------------------------- buttons of the admin panel
ALTER TABLE orders            ADD COLUMN reviewed_by text, ADD COLUMN reviewed_at timestamptz;
ALTER TABLE bank_transactions ADD COLUMN handled_by  text, ADD COLUMN handled_at  timestamptz;
ALTER TABLE automation_errors ADD COLUMN resolved_by text;

-- The name of the caller, or an error when the caller is not staff. Only the functions below use it.
CREATE FUNCTION staff_name() RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  who text;
BEGIN
  SELECT name INTO who FROM staff WHERE user_id = auth.uid();
  IF who IS NULL THEN
    RAISE EXCEPTION 'Only staff can do this' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN who;
END
$$;

-- Orders: "I looked at it". The invoice was already sent, so this only takes it off the list.
CREATE FUNCTION staff_order_checked(p_order int) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  who text := staff_name();
BEGIN
  UPDATE orders SET needs_review = false, reviewed_by = who, reviewed_at = now()
   WHERE id = p_order AND needs_review;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This order was already checked';
  END IF;
END
$$;

-- Payments: match a bank line by hand. The same register_payment() that n8n uses does the work,
-- so a payment matched by hand gives access in exactly the same way.
CREATE FUNCTION staff_match_payment(p_tx int, p_invoice int) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  who     text := staff_name();
  outcome text;
BEGIN
  PERFORM 1 FROM invoices WHERE id = p_invoice AND status = 'open' AND kind = 'invoice' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This invoice is not open any more';
  END IF;
  PERFORM 1 FROM bank_transactions WHERE id = p_tx AND amount > 0 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This is not an incoming payment';
  END IF;
  SELECT r.result INTO outcome FROM register_payment(p_tx, p_invoice, 'manual', 1) r;
  IF outcome IS NULL THEN
    RAISE EXCEPTION 'This bank line was already matched';
  END IF;
  UPDATE bank_transactions SET handled_by = who, handled_at = now() WHERE id = p_tx;
  RETURN outcome;                                       -- paid | paid_too_much | partly_paid | paid_no_customer
END
$$;

-- Payments: nothing (more) to do for this bank line, for example a refund from a supplier.
CREATE FUNCTION staff_close_bank_line(p_tx int, p_note text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  who text := staff_name();
BEGIN
  UPDATE bank_transactions
     SET needs_review = false, suggested_invoice_id = NULL,
         review_reason = coalesce(nullif(left(trim(p_note), 200), ''), 'Set aside'),
         handled_by = who, handled_at = now()
   WHERE id = p_tx AND (needs_review OR (invoice_id IS NULL AND handled_by IS NULL));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This bank line was already handled';
  END IF;
END
$$;

-- Overview: a failed n8n run that somebody followed up.
CREATE FUNCTION staff_resolve_error(p_error int) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  who text := staff_name();
BEGIN
  UPDATE automation_errors SET resolved_at = now(), resolved_by = who WHERE id = p_error AND resolved_at IS NULL;
END
$$;

REVOKE ALL ON FUNCTION my_invoices(), staff_name(), staff_order_checked(int), staff_match_payment(int, int),
                       staff_close_bank_line(int, text), staff_resolve_error(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION my_invoices(), staff_order_checked(int), staff_match_payment(int, int),
                          staff_close_bank_line(int, text), staff_resolve_error(int) TO authenticated;
