-- 0005_allocation.sql — Receipt & payment allocation across invoices/bills
BEGIN;
CREATE OR REPLACE FUNCTION app.post_receipt(
    p_tenant_id uuid,p_user_id uuid,p_customer_id uuid,p_account_id uuid,p_receipt_no text,
    p_received_on date,p_method text,p_currency char(3),p_allocations jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_alloc jsonb; v_total numeric(18,2):=0; v_amt numeric(18,2);
    v_entry_id uuid:=gen_random_uuid(); v_first_receipt uuid; v_acc_ar uuid; v_bal numeric(18,2);
BEGIN
    SELECT id INTO v_acc_ar FROM accounts WHERE tenant_id=p_tenant_id AND subtype='AR' LIMIT 1;
    IF v_acc_ar IS NULL THEN RAISE EXCEPTION 'AR account not configured'; END IF;
    FOR v_alloc IN SELECT * FROM jsonb_array_elements(p_allocations) LOOP
        v_amt := (v_alloc->>'amount')::numeric;
        IF v_amt<=0 THEN RAISE EXCEPTION 'Allocation amount must be positive'; END IF;
        SELECT balance INTO v_bal FROM receivables WHERE tenant_id=p_tenant_id AND invoice_id=(v_alloc->>'invoice_id')::uuid FOR UPDATE;
        IF v_bal IS NULL THEN RAISE EXCEPTION 'Invoice % has no receivable',(v_alloc->>'invoice_id'); END IF;
        IF v_amt>v_bal THEN RAISE EXCEPTION 'Allocation % exceeds balance %',v_amt,v_bal; END IF;
        v_total := v_total+v_amt;
        INSERT INTO receipts(tenant_id,customer_id,invoice_id,account_id,receipt_no,amount,method,received_on,journal_entry_id,created_by)
        VALUES (p_tenant_id,p_customer_id,(v_alloc->>'invoice_id')::uuid,p_account_id,p_receipt_no||'-'||left((v_alloc->>'invoice_id'),8),v_amt,p_method,p_received_on,v_entry_id,p_user_id)
        RETURNING id INTO v_first_receipt;
    END LOOP;
    IF v_total<=0 THEN RAISE EXCEPTION 'No valid allocations'; END IF;
    INSERT INTO journal_entries(id,tenant_id,entry_date,description,source_type,source_id,created_by)
    VALUES (v_entry_id,p_tenant_id,p_received_on,'Receipt '||p_receipt_no,'RECEIPT',v_first_receipt,p_user_id);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,p_account_id,v_total,0,p_currency);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_ar,0,v_total,p_currency);
    RETURN v_entry_id;
END; $$;

CREATE OR REPLACE FUNCTION app.post_payment(
    p_tenant_id uuid,p_user_id uuid,p_supplier_id uuid,p_account_id uuid,p_payment_no text,
    p_paid_on date,p_method text,p_currency char(3),p_allocations jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_alloc jsonb; v_total numeric(18,2):=0; v_amt numeric(18,2);
    v_entry_id uuid:=gen_random_uuid(); v_first_payment uuid; v_acc_ap uuid; v_bal numeric(18,2);
BEGIN
    SELECT id INTO v_acc_ap FROM accounts WHERE tenant_id=p_tenant_id AND subtype='AP' LIMIT 1;
    IF v_acc_ap IS NULL THEN RAISE EXCEPTION 'AP account not configured'; END IF;
    FOR v_alloc IN SELECT * FROM jsonb_array_elements(p_allocations) LOOP
        v_amt := (v_alloc->>'amount')::numeric;
        IF v_amt<=0 THEN RAISE EXCEPTION 'Allocation amount must be positive'; END IF;
        SELECT balance INTO v_bal FROM payables WHERE tenant_id=p_tenant_id AND bill_id=(v_alloc->>'bill_id')::uuid FOR UPDATE;
        IF v_bal IS NULL THEN RAISE EXCEPTION 'Bill % has no payable',(v_alloc->>'bill_id'); END IF;
        IF v_amt>v_bal THEN RAISE EXCEPTION 'Allocation % exceeds balance %',v_amt,v_bal; END IF;
        v_total := v_total+v_amt;
        INSERT INTO payments(tenant_id,supplier_id,bill_id,account_id,payment_no,amount,method,paid_on,journal_entry_id,created_by)
        VALUES (p_tenant_id,p_supplier_id,(v_alloc->>'bill_id')::uuid,p_account_id,p_payment_no||'-'||left((v_alloc->>'bill_id'),8),v_amt,p_method,p_paid_on,v_entry_id,p_user_id)
        RETURNING id INTO v_first_payment;
    END LOOP;
    IF v_total<=0 THEN RAISE EXCEPTION 'No valid allocations'; END IF;
    INSERT INTO journal_entries(id,tenant_id,entry_date,description,source_type,source_id,created_by)
    VALUES (v_entry_id,p_tenant_id,p_paid_on,'Payment '||p_payment_no,'PAYMENT',v_first_payment,p_user_id);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_ap,v_total,0,p_currency);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,p_account_id,0,v_total,p_currency);
    RETURN v_entry_id;
END; $$;
REVOKE EXECUTE ON FUNCTION app.post_receipt, app.post_payment FROM public;
GRANT EXECUTE ON FUNCTION app.post_receipt, app.post_payment TO authenticated;
COMMIT;
