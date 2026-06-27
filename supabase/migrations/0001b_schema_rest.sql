-- 0001b_schema_rest.sql — Full remaining schema: masters, AR, AP, inventory,
-- productivity, reports, system tables + indexes + functions + triggers + RLS.
-- Apply AFTER 0001_schema.sql.
BEGIN;

-- ============================ INVENTORY MASTERS ============================
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  sku text NOT NULL, name text NOT NULL, grade text,
  category text NOT NULL DEFAULT 'KERNEL' CHECK (category IN ('RCN','KERNEL','BYPRODUCT','PACKAGING')),
  base_unit text NOT NULL DEFAULT 'KG',
  reorder_level numeric(18,3) NOT NULL DEFAULT 0,
  valuation_method text NOT NULL DEFAULT 'WAC' CHECK (valuation_method IN ('WAC','FIFO')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz,
  CONSTRAINT uq_product_sku UNIQUE (tenant_id, sku)
);
CREATE TABLE IF NOT EXISTS public.warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL, location text, is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_warehouse_name UNIQUE (tenant_id, name)
);

-- ============================ PERSONAL FINANCE ============================
CREATE TABLE IF NOT EXISTS public.income_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  account_id uuid NOT NULL REFERENCES public.accounts(id),
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  source text NOT NULL, amount numeric(18,2) NOT NULL CHECK (amount>0),
  currency char(3) NOT NULL DEFAULT 'INR', received_on date NOT NULL,
  is_recurring boolean NOT NULL DEFAULT false, recurrence jsonb, notes text,
  created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.expense_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  account_id uuid NOT NULL REFERENCES public.accounts(id),
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  payee text, amount numeric(18,2) NOT NULL CHECK (amount>0),
  currency char(3) NOT NULL DEFAULT 'INR', spent_on date NOT NULL,
  is_recurring boolean NOT NULL DEFAULT false, recurrence jsonb, tags text[], notes text,
  created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);

-- ============================ BUDGETING ============================
CREATE TABLE IF NOT EXISTS public.budget_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  period_start date NOT NULL, period_end date NOT NULL, label text,
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','CLOSED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_period_range CHECK (period_end>=period_start),
  CONSTRAINT uq_budget_period UNIQUE (tenant_id, period_start, period_end)
);
CREATE TABLE IF NOT EXISTS public.budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  period_id uuid NOT NULL REFERENCES public.budget_periods(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  limit_amount numeric(18,2) NOT NULL CHECK (limit_amount>=0),
  rollover boolean NOT NULL DEFAULT false, rollover_from numeric(18,2) NOT NULL DEFAULT 0,
  alert_threshold numeric(5,2) NOT NULL DEFAULT 80.0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_budget_line UNIQUE (period_id, category_id)
);

-- ============================ CUSTOMERS / AR ============================
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL, contact_name text, phone text, email citext, address text, tax_id text,
  credit_limit numeric(18,2) NOT NULL DEFAULT 0, payment_terms_days smallint NOT NULL DEFAULT 0,
  opening_balance numeric(18,2) NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz,
  CONSTRAINT uq_customer_name UNIQUE (tenant_id, name)
);
CREATE TABLE IF NOT EXISTS public.sales_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  order_no text NOT NULL, order_date date NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','INVOICED','CANCELLED')),
  notes text, created_by uuid REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_so_no UNIQUE (tenant_id, order_no)
);
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  sales_order_id uuid REFERENCES public.sales_orders(id) ON DELETE SET NULL,
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  invoice_no text NOT NULL, invoice_date date NOT NULL, due_date date NOT NULL,
  subtotal numeric(18,2) NOT NULL DEFAULT 0, tax_amount numeric(18,2) NOT NULL DEFAULT 0,
  total numeric(18,2) NOT NULL CHECK (total>=0), currency char(3) NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','PARTIAL','PAID','OVERDUE','CANCELLED')),
  created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_invoice_no UNIQUE (tenant_id, invoice_no),
  CONSTRAINT chk_due_after CHECK (due_date>=invoice_date)
);
CREATE TABLE IF NOT EXISTS public.invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  description text, quantity_kg numeric(18,3) NOT NULL CHECK (quantity_kg>0),
  rate numeric(18,2) NOT NULL CHECK (rate>=0), tax_rate numeric(5,2) NOT NULL DEFAULT 0,
  line_total numeric(18,2) NOT NULL CHECK (line_total>=0)
);
CREATE TABLE IF NOT EXISTS public.receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  account_id uuid NOT NULL REFERENCES public.accounts(id),
  receipt_no text NOT NULL, amount numeric(18,2) NOT NULL CHECK (amount>0),
  method text NOT NULL DEFAULT 'CASH' CHECK (method IN ('CASH','BANK','UPI','CHEQUE','OTHER')),
  received_on date NOT NULL, notes text, created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_receipt_no UNIQUE (tenant_id, receipt_no)
);
CREATE TABLE IF NOT EXISTS public.receivables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL UNIQUE REFERENCES public.invoices(id) ON DELETE CASCADE,
  original_amount numeric(18,2) NOT NULL, paid_amount numeric(18,2) NOT NULL DEFAULT 0,
  balance numeric(18,2) NOT NULL, due_date date NOT NULL, aging_bucket text,
  is_overdue boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================ SUPPLIERS / AP ============================
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL, contact_name text, phone text, email citext, address text, tax_id text,
  payment_terms_days smallint NOT NULL DEFAULT 0, advance_balance numeric(18,2) NOT NULL DEFAULT 0,
  opening_balance numeric(18,2) NOT NULL DEFAULT 0, is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz,
  CONSTRAINT uq_supplier_name UNIQUE (tenant_id, name)
);
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  po_no text NOT NULL, order_date date NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','BILLED','CANCELLED')),
  notes text, created_by uuid REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_po_no UNIQUE (tenant_id, po_no)
);
CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  purchase_order_id uuid REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  bill_no text NOT NULL, bill_date date NOT NULL, due_date date NOT NULL,
  subtotal numeric(18,2) NOT NULL DEFAULT 0, tax_amount numeric(18,2) NOT NULL DEFAULT 0,
  total numeric(18,2) NOT NULL CHECK (total>=0), currency char(3) NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','PARTIAL','PAID','OVERDUE','CANCELLED')),
  created_by uuid REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_bill_no UNIQUE (tenant_id, bill_no),
  CONSTRAINT chk_bill_due_after CHECK (due_date>=bill_date)
);
CREATE TABLE IF NOT EXISTS public.bill_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  description text, quantity_kg numeric(18,3) NOT NULL CHECK (quantity_kg>0),
  rate numeric(18,2) NOT NULL CHECK (rate>=0), tax_rate numeric(5,2) NOT NULL DEFAULT 0,
  line_total numeric(18,2) NOT NULL CHECK (line_total>=0)
);
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  bill_id uuid REFERENCES public.bills(id) ON DELETE SET NULL,
  journal_entry_id uuid REFERENCES public.journal_entries(id),
  account_id uuid NOT NULL REFERENCES public.accounts(id),
  payment_no text NOT NULL, amount numeric(18,2) NOT NULL CHECK (amount>0),
  method text NOT NULL DEFAULT 'CASH' CHECK (method IN ('CASH','BANK','UPI','CHEQUE','OTHER')),
  paid_on date NOT NULL, notes text, created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_payment_no UNIQUE (tenant_id, payment_no)
);
CREATE TABLE IF NOT EXISTS public.payables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  bill_id uuid NOT NULL UNIQUE REFERENCES public.bills(id) ON DELETE CASCADE,
  original_amount numeric(18,2) NOT NULL, paid_amount numeric(18,2) NOT NULL DEFAULT 0,
  balance numeric(18,2) NOT NULL, due_date date NOT NULL, aging_bucket text,
  is_overdue boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================ INVENTORY LOTS / MOVEMENTS ============================
CREATE TABLE IF NOT EXISTS public.stock_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  bill_line_id uuid REFERENCES public.bill_lines(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  lot_no text NOT NULL, received_qty_kg numeric(18,3) NOT NULL CHECK (received_qty_kg>0),
  remaining_qty_kg numeric(18,3) NOT NULL CHECK (remaining_qty_kg>=0),
  unit_cost numeric(18,2) NOT NULL CHECK (unit_cost>=0), moisture_pct numeric(5,2),
  quality_notes text, received_on date NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_lot_no UNIQUE (tenant_id, product_id, lot_no),
  CONSTRAINT chk_remaining_le_received CHECK (remaining_qty_kg<=received_qty_kg)
);
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  lot_id uuid REFERENCES public.stock_lots(id) ON DELETE SET NULL,
  movement_type text NOT NULL CHECK (movement_type IN ('IN','OUT','TRANSFER','ADJUSTMENT')),
  quantity_kg numeric(18,3) NOT NULL CHECK (quantity_kg<>0), unit_cost numeric(18,2) NOT NULL DEFAULT 0,
  reference_type text, reference_id uuid, to_warehouse_id uuid REFERENCES public.warehouses(id),
  reason text, moved_on date NOT NULL, created_by uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.valuations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  as_of_date date NOT NULL, quantity_kg numeric(18,3) NOT NULL,
  avg_unit_cost numeric(18,2) NOT NULL, total_value numeric(18,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_valuation UNIQUE (tenant_id, product_id, as_of_date)
);

-- ============================ PRODUCTIVITY ============================
CREATE TABLE IF NOT EXISTS public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  title text NOT NULL, message text,
  reminder_type text NOT NULL CHECK (reminder_type IN ('INVOICE_DUE','BILL_DUE','LOW_STOCK','BUDGET_BREACH','RECURRING_INCOME','RECURRING_EXPENSE','CUSTOM')),
  target_type text, target_id uuid, remind_at timestamptz NOT NULL, recurrence jsonb,
  channels text[] NOT NULL DEFAULT '{PUSH}',
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','SENT','SNOOZED','DISMISSED','DONE')),
  snoozed_until timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.reminder_dispatch_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  reminder_id uuid NOT NULL REFERENCES public.reminders(id) ON DELETE CASCADE,
  channel text NOT NULL, status text NOT NULL CHECK (status IN ('SENT','FAILED')),
  error text, dispatched_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.diary_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  entry_date date NOT NULL, cash_position numeric(18,2), summary text, body text, mood text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_diary_per_day UNIQUE (tenant_id, user_id, entry_date)
);
CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title text, body text NOT NULL, tags text[], linked_type text, linked_id uuid,
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  owner_type text NOT NULL, owner_id uuid NOT NULL, file_name text NOT NULL,
  storage_key text NOT NULL, mime_type text, size_bytes bigint,
  uploaded_by uuid REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================ REPORTS / NET WORTH ============================
CREATE TABLE IF NOT EXISTS public.report_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  report_type text NOT NULL, period_start date, period_end date,
  parameters jsonb, data jsonb, storage_key text,
  generated_by uuid REFERENCES public.users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.net_worth_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  as_of_date date NOT NULL,
  cash_bank numeric(18,2) NOT NULL DEFAULT 0, receivables numeric(18,2) NOT NULL DEFAULT 0,
  inventory_value numeric(18,2) NOT NULL DEFAULT 0, fixed_assets numeric(18,2) NOT NULL DEFAULT 0,
  other_assets numeric(18,2) NOT NULL DEFAULT 0, total_assets numeric(18,2) NOT NULL DEFAULT 0,
  payables numeric(18,2) NOT NULL DEFAULT 0, loans numeric(18,2) NOT NULL DEFAULT 0,
  other_liabilities numeric(18,2) NOT NULL DEFAULT 0, total_liabilities numeric(18,2) NOT NULL DEFAULT 0,
  net_worth numeric(18,2) NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_networth_per_day UNIQUE (tenant_id, as_of_date)
);

-- ============================ SYSTEM / PWA ============================
CREATE TABLE IF NOT EXISTS public.sync_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  device_id text NOT NULL, idempotency_key text NOT NULL, entity_type text NOT NULL, entity_id uuid,
  operation text NOT NULL CHECK (operation IN ('CREATE','UPDATE','DELETE')),
  status text NOT NULL DEFAULT 'APPLIED' CHECK (status IN ('APPLIED','CONFLICT','REJECTED')),
  client_ts timestamptz, server_ts timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_idempotency UNIQUE (tenant_id, idempotency_key)
);
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id), action text NOT NULL, entity_type text NOT NULL, entity_id uuid,
  before_data jsonb, after_data jsonb, ip_address inet, user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  event_type text NOT NULL, payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSED','FAILED')),
  attempts smallint NOT NULL DEFAULT 0, processed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL, p256dh_key text NOT NULL, auth_key text NOT NULL, device_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_push_endpoint UNIQUE (user_id, endpoint)
);

-- ============================ INDEXES ============================
CREATE INDEX IF NOT EXISTS idx_users_tenant ON public.users(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tenant_members_auth ON public.tenant_members(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_journal_tenant_date ON public.journal_entries(tenant_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_jlines_entry ON public.journal_lines(entry_id);
CREATE INDEX IF NOT EXISTS idx_jlines_account ON public.journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_income_tenant_date ON public.income_records(tenant_id, received_on) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_expense_tenant_date ON public.expense_records(tenant_id, spent_on) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_budget_lines_period ON public.budget_lines(period_id);
CREATE INDEX IF NOT EXISTS idx_customers_tenant ON public.customers(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customers_name_trgm ON public.customers USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(tenant_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_invoice_lines_inv ON public.invoice_lines(invoice_id);
CREATE INDEX IF NOT EXISTS idx_receipts_invoice ON public.receipts(invoice_id);
CREATE INDEX IF NOT EXISTS idx_receivables_due ON public.receivables(tenant_id, due_date) WHERE balance>0;
CREATE INDEX IF NOT EXISTS idx_suppliers_tenant ON public.suppliers(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_suppliers_name_trgm ON public.suppliers USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills(tenant_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_bill_lines_bill ON public.bill_lines(bill_id);
CREATE INDEX IF NOT EXISTS idx_payments_bill ON public.payments(bill_id);
CREATE INDEX IF NOT EXISTS idx_payables_due ON public.payables(tenant_id, due_date) WHERE balance>0;
CREATE INDEX IF NOT EXISTS idx_products_tenant ON public.products(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_lots_product_wh ON public.stock_lots(product_id, warehouse_id) WHERE remaining_qty_kg>0;
CREATE INDEX IF NOT EXISTS idx_movements_product ON public.stock_movements(tenant_id, product_id, moved_on);
CREATE INDEX IF NOT EXISTS idx_reminders_due ON public.reminders(tenant_id, remind_at) WHERE status='PENDING';
CREATE INDEX IF NOT EXISTS idx_notes_tenant ON public.notes(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON public.audit_logs(tenant_id, created_at);

-- ============================ FUNCTIONS ============================
CREATE OR REPLACE FUNCTION app.current_tenant_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT tm.tenant_id FROM public.tenant_members tm WHERE tm.auth_user_id=auth.uid();
$$;
CREATE OR REPLACE FUNCTION app.is_tenant_member(p_tenant_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.tenant_members tm WHERE tm.auth_user_id=auth.uid() AND tm.tenant_id=p_tenant_id);
$$;
CREATE OR REPLACE FUNCTION app.touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at:=now(); RETURN NEW; END; $$;

CREATE OR REPLACE FUNCTION app.assert_journal_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_entry uuid; v_debit numeric(18,2); v_credit numeric(18,2);
BEGIN
  v_entry := COALESCE(NEW.entry_id, OLD.entry_id);
  SELECT COALESCE(SUM(debit),0),COALESCE(SUM(credit),0) INTO v_debit,v_credit FROM public.journal_lines WHERE entry_id=v_entry;
  IF v_debit<>v_credit THEN RAISE EXCEPTION 'Journal entry % is unbalanced: debit=% credit=%',v_entry,v_debit,v_credit; END IF;
  RETURN NULL;
END; $$;

CREATE OR REPLACE FUNCTION app.recompute_receivable(p_invoice_id uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_inv public.invoices%ROWTYPE; v_paid numeric(18,2); v_balance numeric(18,2); v_days integer; v_bucket text; v_overdue boolean;
BEGIN
  SELECT * INTO v_inv FROM public.invoices WHERE id=p_invoice_id; IF NOT FOUND THEN RETURN; END IF;
  SELECT COALESCE(SUM(amount),0) INTO v_paid FROM public.receipts WHERE invoice_id=p_invoice_id;
  v_balance := v_inv.total - v_paid; v_days := (CURRENT_DATE - v_inv.due_date); v_overdue := (v_balance>0 AND v_days>0);
  v_bucket := CASE WHEN v_balance<=0 THEN 'PAID' WHEN v_days<=0 THEN 'CURRENT' WHEN v_days<=30 THEN '1-30' WHEN v_days<=60 THEN '31-60' WHEN v_days<=90 THEN '61-90' ELSE '90+' END;
  INSERT INTO public.receivables AS r (tenant_id,customer_id,invoice_id,original_amount,paid_amount,balance,due_date,aging_bucket,is_overdue,updated_at)
  VALUES (v_inv.tenant_id,v_inv.customer_id,v_inv.id,v_inv.total,v_paid,v_balance,v_inv.due_date,v_bucket,v_overdue,now())
  ON CONFLICT (invoice_id) DO UPDATE SET paid_amount=EXCLUDED.paid_amount,original_amount=EXCLUDED.original_amount,balance=EXCLUDED.balance,due_date=EXCLUDED.due_date,aging_bucket=EXCLUDED.aging_bucket,is_overdue=EXCLUDED.is_overdue,updated_at=now();
  UPDATE public.invoices SET status=CASE WHEN status='CANCELLED' THEN 'CANCELLED' WHEN v_balance<=0 THEN 'PAID' WHEN v_paid>0 AND v_balance>0 THEN 'PARTIAL' WHEN v_overdue THEN 'OVERDUE' ELSE 'OPEN' END, updated_at=now() WHERE id=p_invoice_id;
END; $$;

CREATE OR REPLACE FUNCTION app.recompute_payable(p_bill_id uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_bill public.bills%ROWTYPE; v_paid numeric(18,2); v_balance numeric(18,2); v_days integer; v_bucket text; v_overdue boolean;
BEGIN
  SELECT * INTO v_bill FROM public.bills WHERE id=p_bill_id; IF NOT FOUND THEN RETURN; END IF;
  SELECT COALESCE(SUM(amount),0) INTO v_paid FROM public.payments WHERE bill_id=p_bill_id;
  v_balance := v_bill.total - v_paid; v_days := (CURRENT_DATE - v_bill.due_date); v_overdue := (v_balance>0 AND v_days>0);
  v_bucket := CASE WHEN v_balance<=0 THEN 'PAID' WHEN v_days<=0 THEN 'CURRENT' WHEN v_days<=30 THEN '1-30' WHEN v_days<=60 THEN '31-60' WHEN v_days<=90 THEN '61-90' ELSE '90+' END;
  INSERT INTO public.payables AS p (tenant_id,supplier_id,bill_id,original_amount,paid_amount,balance,due_date,aging_bucket,is_overdue,updated_at)
  VALUES (v_bill.tenant_id,v_bill.supplier_id,v_bill.id,v_bill.total,v_paid,v_balance,v_bill.due_date,v_bucket,v_overdue,now())
  ON CONFLICT (bill_id) DO UPDATE SET paid_amount=EXCLUDED.paid_amount,original_amount=EXCLUDED.original_amount,balance=EXCLUDED.balance,due_date=EXCLUDED.due_date,aging_bucket=EXCLUDED.aging_bucket,is_overdue=EXCLUDED.is_overdue,updated_at=now();
  UPDATE public.bills SET status=CASE WHEN status='CANCELLED' THEN 'CANCELLED' WHEN v_balance<=0 THEN 'PAID' WHEN v_paid>0 AND v_balance>0 THEN 'PARTIAL' WHEN v_overdue THEN 'OVERDUE' ELSE 'OPEN' END, updated_at=now() WHERE id=p_bill_id;
END; $$;

CREATE OR REPLACE FUNCTION app.trg_receipt_recompute() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN IF OLD.invoice_id IS NOT NULL THEN PERFORM app.recompute_receivable(OLD.invoice_id); END IF; RETURN OLD; END IF;
  IF NEW.invoice_id IS NOT NULL THEN PERFORM app.recompute_receivable(NEW.invoice_id); END IF;
  RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION app.trg_payment_recompute() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN IF OLD.bill_id IS NOT NULL THEN PERFORM app.recompute_payable(OLD.bill_id); END IF; RETURN OLD; END IF;
  IF NEW.bill_id IS NOT NULL THEN PERFORM app.recompute_payable(NEW.bill_id); END IF;
  RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION app.trg_invoice_recompute() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM app.recompute_receivable(NEW.id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION app.trg_bill_recompute() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN PERFORM app.recompute_payable(NEW.id); RETURN NEW; END; $$;

CREATE OR REPLACE FUNCTION app.trg_stock_movement_apply() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_remaining numeric(18,3);
BEGIN
  IF NEW.lot_id IS NULL THEN RETURN NEW; END IF;
  SELECT remaining_qty_kg INTO v_remaining FROM public.stock_lots WHERE id=NEW.lot_id FOR UPDATE;
  IF NEW.movement_type='IN' THEN UPDATE public.stock_lots SET remaining_qty_kg=remaining_qty_kg+NEW.quantity_kg WHERE id=NEW.lot_id;
  ELSIF NEW.movement_type IN ('OUT','TRANSFER') THEN
    IF v_remaining<NEW.quantity_kg THEN RAISE EXCEPTION 'Insufficient stock in lot %: have %, need %',NEW.lot_id,v_remaining,NEW.quantity_kg; END IF;
    UPDATE public.stock_lots SET remaining_qty_kg=remaining_qty_kg-NEW.quantity_kg WHERE id=NEW.lot_id;
  ELSIF NEW.movement_type='ADJUSTMENT' THEN
    IF (v_remaining+NEW.quantity_kg)<0 THEN RAISE EXCEPTION 'Adjustment would make lot % negative',NEW.lot_id; END IF;
    UPDATE public.stock_lots SET remaining_qty_kg=remaining_qty_kg+NEW.quantity_kg WHERE id=NEW.lot_id;
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION app.trg_audit() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_tenant uuid; v_user uuid;
BEGIN
  v_tenant := (CASE WHEN TG_OP='DELETE' THEN OLD.tenant_id ELSE NEW.tenant_id END);
  SELECT id INTO v_user FROM public.users WHERE auth_user_id=auth.uid() LIMIT 1;
  INSERT INTO public.audit_logs(tenant_id,user_id,action,entity_type,entity_id,before_data,after_data)
  VALUES (v_tenant,v_user,TG_OP,TG_TABLE_NAME,COALESCE(NEW.id,OLD.id),
          CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) END);
  RETURN COALESCE(NEW,OLD);
END; $$;

-- ============================ TRIGGERS ============================
DROP TRIGGER IF EXISTS t_touch_invoices ON public.invoices;
CREATE TRIGGER t_touch_invoices BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_customers ON public.customers;
CREATE TRIGGER t_touch_customers BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_suppliers ON public.suppliers;
CREATE TRIGGER t_touch_suppliers BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_income ON public.income_records;
CREATE TRIGGER t_touch_income BEFORE UPDATE ON public.income_records FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_expense ON public.expense_records;
CREATE TRIGGER t_touch_expense BEFORE UPDATE ON public.expense_records FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_notes ON public.notes;
CREATE TRIGGER t_touch_notes BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_diary ON public.diary_entries;
CREATE TRIGGER t_touch_diary BEFORE UPDATE ON public.diary_entries FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
DROP TRIGGER IF EXISTS t_touch_reminders ON public.reminders;
CREATE TRIGGER t_touch_reminders BEFORE UPDATE ON public.reminders FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();

DROP TRIGGER IF EXISTS t_journal_balanced ON public.journal_lines;
CREATE CONSTRAINT TRIGGER t_journal_balanced AFTER INSERT OR UPDATE OR DELETE ON public.journal_lines DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app.assert_journal_balanced();

DROP TRIGGER IF EXISTS t_invoice_recompute ON public.invoices;
CREATE TRIGGER t_invoice_recompute AFTER INSERT OR UPDATE OF total,due_date,status ON public.invoices FOR EACH ROW EXECUTE FUNCTION app.trg_invoice_recompute();
DROP TRIGGER IF EXISTS t_receipt_recompute ON public.receipts;
CREATE TRIGGER t_receipt_recompute AFTER INSERT OR UPDATE OR DELETE ON public.receipts FOR EACH ROW EXECUTE FUNCTION app.trg_receipt_recompute();
DROP TRIGGER IF EXISTS t_bill_recompute ON public.bills;
CREATE TRIGGER t_bill_recompute AFTER INSERT OR UPDATE OF total,due_date,status ON public.bills FOR EACH ROW EXECUTE FUNCTION app.trg_bill_recompute();
DROP TRIGGER IF EXISTS t_payment_recompute ON public.payments;
CREATE TRIGGER t_payment_recompute AFTER INSERT OR UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION app.trg_payment_recompute();
DROP TRIGGER IF EXISTS t_stock_movement ON public.stock_movements;
CREATE TRIGGER t_stock_movement BEFORE INSERT ON public.stock_movements FOR EACH ROW EXECUTE FUNCTION app.trg_stock_movement_apply();

DROP TRIGGER IF EXISTS t_audit_invoices ON public.invoices;
CREATE TRIGGER t_audit_invoices AFTER INSERT OR UPDATE OR DELETE ON public.invoices FOR EACH ROW EXECUTE FUNCTION app.trg_audit();
DROP TRIGGER IF EXISTS t_audit_bills ON public.bills;
CREATE TRIGGER t_audit_bills AFTER INSERT OR UPDATE OR DELETE ON public.bills FOR EACH ROW EXECUTE FUNCTION app.trg_audit();
DROP TRIGGER IF EXISTS t_audit_receipts ON public.receipts;
CREATE TRIGGER t_audit_receipts AFTER INSERT OR UPDATE OR DELETE ON public.receipts FOR EACH ROW EXECUTE FUNCTION app.trg_audit();
DROP TRIGGER IF EXISTS t_audit_payments ON public.payments;
CREATE TRIGGER t_audit_payments AFTER INSERT OR UPDATE OR DELETE ON public.payments FOR EACH ROW EXECUTE FUNCTION app.trg_audit();
DROP TRIGGER IF EXISTS t_audit_journal ON public.journal_entries;
CREATE TRIGGER t_audit_journal AFTER INSERT OR UPDATE OR DELETE ON public.journal_entries FOR EACH ROW EXECUTE FUNCTION app.trg_audit();
DROP TRIGGER IF EXISTS t_audit_stock ON public.stock_movements;
CREATE TRIGGER t_audit_stock AFTER INSERT OR UPDATE OR DELETE ON public.stock_movements FOR EACH ROW EXECUTE FUNCTION app.trg_audit();

-- ============================ ROW LEVEL SECURITY ============================
DO $$
DECLARE t text; tbls text[] := ARRAY['tenants','users','tenant_members','roles','user_roles','accounts','categories','journal_entries','journal_lines','income_records','expense_records','budget_periods','budget_lines','customers','sales_orders','invoices','invoice_lines','receipts','receivables','suppliers','purchase_orders','bills','bill_lines','payments','payables','products','warehouses','stock_lots','stock_movements','valuations','reminders','reminder_dispatch_log','diary_entries','notes','attachments','report_snapshots','net_worth_snapshots','sync_log','audit_logs','outbox_events','push_subscriptions'];
BEGIN
  FOREACH t IN ARRAY tbls LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS p_tenants_select ON public.tenants;
CREATE POLICY p_tenants_select ON public.tenants FOR SELECT USING (app.is_tenant_member(id));
DROP POLICY IF EXISTS p_tenants_update ON public.tenants;
CREATE POLICY p_tenants_update ON public.tenants FOR UPDATE USING (app.is_tenant_member(id)) WITH CHECK (app.is_tenant_member(id));
DROP POLICY IF EXISTS p_members_all ON public.tenant_members;
CREATE POLICY p_members_all ON public.tenant_members FOR ALL USING (app.is_tenant_member(tenant_id)) WITH CHECK (app.is_tenant_member(tenant_id));

DO $$
DECLARE t text; scoped text[] := ARRAY['users','roles','accounts','categories','journal_entries','journal_lines','income_records','expense_records','budget_periods','budget_lines','customers','sales_orders','invoices','invoice_lines','receipts','receivables','suppliers','purchase_orders','bills','bill_lines','payments','payables','products','warehouses','stock_lots','stock_movements','valuations','reminders','reminder_dispatch_log','diary_entries','notes','attachments','report_snapshots','net_worth_snapshots','sync_log','audit_logs','outbox_events','push_subscriptions'];
BEGIN
  FOREACH t IN ARRAY scoped LOOP
    EXECUTE format('DROP POLICY IF EXISTS p_%1$s_select ON public.%1$s;', t);
    EXECUTE format('CREATE POLICY p_%1$s_select ON public.%1$s FOR SELECT USING (app.is_tenant_member(tenant_id));', t);
    EXECUTE format('DROP POLICY IF EXISTS p_%1$s_insert ON public.%1$s;', t);
    EXECUTE format('CREATE POLICY p_%1$s_insert ON public.%1$s FOR INSERT WITH CHECK (app.is_tenant_member(tenant_id));', t);
    EXECUTE format('DROP POLICY IF EXISTS p_%1$s_update ON public.%1$s;', t);
    EXECUTE format('CREATE POLICY p_%1$s_update ON public.%1$s FOR UPDATE USING (app.is_tenant_member(tenant_id)) WITH CHECK (app.is_tenant_member(tenant_id));', t);
    EXECUTE format('DROP POLICY IF EXISTS p_%1$s_delete ON public.%1$s;', t);
    EXECUTE format('CREATE POLICY p_%1$s_delete ON public.%1$s FOR DELETE USING (app.is_tenant_member(tenant_id));', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS p_user_roles_all ON public.user_roles;
CREATE POLICY p_user_roles_all ON public.user_roles FOR ALL USING (EXISTS (SELECT 1 FROM public.roles r WHERE r.id=role_id AND app.is_tenant_member(r.tenant_id))) WITH CHECK (EXISTS (SELECT 1 FROM public.roles r WHERE r.id=role_id AND app.is_tenant_member(r.tenant_id)));

REVOKE EXECUTE ON FUNCTION app.current_tenant_ids() FROM public;
REVOKE EXECUTE ON FUNCTION app.is_tenant_member(uuid) FROM public;
GRANT EXECUTE ON FUNCTION app.current_tenant_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION app.is_tenant_member(uuid) TO authenticated;

COMMIT;
