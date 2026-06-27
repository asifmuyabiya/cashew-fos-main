-- 0006_reversals.sql — Audit-safe reversal/void of journal, invoice, bill
BEGIN;
CREATE OR REPLACE FUNCTION app.reverse_journal_entry(p_tenant_id uuid,p_user_id uuid,p_entry_id uuid,p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_src journal_entries%ROWTYPE; v_new uuid:=gen_random_uuid(); v_line journal_lines%ROWTYPE;
BEGIN
    SELECT * INTO v_src FROM journal_entries WHERE id=p_entry_id AND tenant_id=p_tenant_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Journal entry % not found',p_entry_id; END IF;
    IF v_src.is_reversal THEN RAISE EXCEPTION 'Cannot reverse a reversal entry'; END IF;
    IF EXISTS (SELECT 1 FROM journal_entries WHERE reverses_id=p_entry_id) THEN RAISE EXCEPTION 'Entry already reversed'; END IF;
    INSERT INTO journal_entries(id,tenant_id,entry_date,description,source_type,source_id,is_reversal,reverses_id,created_by)
    VALUES (v_new,p_tenant_id,CURRENT_DATE,'REVERSAL: '||COALESCE(v_src.description,'')||' ('||p_reason||')',v_src.source_type,v_src.source_id,true,p_entry_id,p_user_id);
    FOR v_line IN SELECT * FROM journal_lines WHERE entry_id=p_entry_id LOOP
        INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency,memo)
        VALUES (p_tenant_id,v_new,v_line.account_id,v_line.credit,v_line.debit,v_line.currency,'Reversal');
    END LOOP;
    RETURN v_new;
END; $$;

CREATE OR REPLACE FUNCTION app.void_invoice(p_tenant_id uuid,p_user_id uuid,p_invoice_id uuid,p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_inv invoices%ROWTYPE; v_mv record; v_paid numeric(18,2);
BEGIN
    SELECT * INTO v_inv FROM invoices WHERE id=p_invoice_id AND tenant_id=p_tenant_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found'; END IF;
    IF v_inv.status='CANCELLED' THEN RAISE EXCEPTION 'Invoice already voided'; END IF;
    SELECT COALESCE(SUM(amount),0) INTO v_paid FROM receipts WHERE invoice_id=p_invoice_id;
    IF v_paid>0 THEN RAISE EXCEPTION 'Reverse the receipt first'; END IF;
    FOR v_mv IN SELECT * FROM stock_movements WHERE reference_type='INVOICE' AND reference_id=p_invoice_id AND movement_type='OUT' LOOP
        INSERT INTO stock_movements(tenant_id,product_id,warehouse_id,lot_id,movement_type,quantity_kg,unit_cost,reference_type,reference_id,reason,moved_on,created_by)
        VALUES (p_tenant_id,v_mv.product_id,v_mv.warehouse_id,v_mv.lot_id,'IN',v_mv.quantity_kg,v_mv.unit_cost,'VOID_INVOICE',p_invoice_id,'Stock return on void',CURRENT_DATE,p_user_id);
    END LOOP;
    IF v_inv.journal_entry_id IS NOT NULL THEN PERFORM app.reverse_journal_entry(p_tenant_id,p_user_id,v_inv.journal_entry_id,p_reason); END IF;
    UPDATE invoices SET status='CANCELLED',updated_at=now() WHERE id=p_invoice_id;
    UPDATE receivables SET balance=0,paid_amount=original_amount,aging_bucket='PAID',is_overdue=false,updated_at=now() WHERE invoice_id=p_invoice_id;
END; $$;

CREATE OR REPLACE FUNCTION app.void_bill(p_tenant_id uuid,p_user_id uuid,p_bill_id uuid,p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_bill bills%ROWTYPE; v_mv record; v_remaining numeric(18,3); v_paid numeric(18,2);
BEGIN
    SELECT * INTO v_bill FROM bills WHERE id=p_bill_id AND tenant_id=p_tenant_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Bill not found'; END IF;
    IF v_bill.status='CANCELLED' THEN RAISE EXCEPTION 'Bill already voided'; END IF;
    SELECT COALESCE(SUM(amount),0) INTO v_paid FROM payments WHERE bill_id=p_bill_id;
    IF v_paid>0 THEN RAISE EXCEPTION 'Reverse the payment first'; END IF;
    FOR v_mv IN SELECT * FROM stock_movements WHERE reference_type='BILL' AND reference_id=p_bill_id AND movement_type='IN' LOOP
        SELECT remaining_qty_kg INTO v_remaining FROM stock_lots WHERE id=v_mv.lot_id FOR UPDATE;
        IF v_remaining<v_mv.quantity_kg THEN RAISE EXCEPTION 'Stock from this bill already sold/moved'; END IF;
        INSERT INTO stock_movements(tenant_id,product_id,warehouse_id,lot_id,movement_type,quantity_kg,unit_cost,reference_type,reference_id,reason,moved_on,created_by)
        VALUES (p_tenant_id,v_mv.product_id,v_mv.warehouse_id,v_mv.lot_id,'OUT',v_mv.quantity_kg,v_mv.unit_cost,'VOID_BILL',p_bill_id,'Stock removal on void',CURRENT_DATE,p_user_id);
    END LOOP;
    IF v_bill.journal_entry_id IS NOT NULL THEN PERFORM app.reverse_journal_entry(p_tenant_id,p_user_id,v_bill.journal_entry_id,p_reason); END IF;
    UPDATE bills SET status='CANCELLED',updated_at=now() WHERE id=p_bill_id;
    UPDATE payables SET balance=0,paid_amount=original_amount,aging_bucket='PAID',is_overdue=false,updated_at=now() WHERE bill_id=p_bill_id;
END; $$;
REVOKE EXECUTE ON FUNCTION app.reverse_journal_entry,app.void_invoice,app.void_bill FROM public;
GRANT EXECUTE ON FUNCTION app.reverse_journal_entry,app.void_invoice,app.void_bill TO authenticated;
COMMIT;
