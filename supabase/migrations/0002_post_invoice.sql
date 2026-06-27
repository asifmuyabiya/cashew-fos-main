-- 0002_post_invoice.sql — Atomic sale posting
BEGIN;
CREATE OR REPLACE FUNCTION app.post_invoice(
    p_tenant_id uuid, p_user_id uuid, p_customer_id uuid, p_invoice_no text,
    p_invoice_date date, p_due_date date, p_currency char(3), p_lines jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE
    v_invoice_id uuid := gen_random_uuid();
    v_entry_id uuid := gen_random_uuid();
    v_line jsonb; v_subtotal numeric(18,2):=0; v_tax_total numeric(18,2):=0;
    v_total numeric(18,2); v_cogs numeric(18,2):=0; v_line_total numeric(18,2);
    v_line_tax numeric(18,2); v_need numeric(18,3); v_lot record; v_take numeric(18,3);
    v_acc_ar uuid; v_acc_sales uuid; v_acc_tax uuid; v_acc_inv uuid; v_acc_cogs uuid;
BEGIN
    SELECT id INTO v_acc_ar FROM accounts WHERE tenant_id=p_tenant_id AND subtype='AR' LIMIT 1;
    SELECT id INTO v_acc_sales FROM accounts WHERE tenant_id=p_tenant_id AND type='INCOME' AND code='4000' LIMIT 1;
    SELECT id INTO v_acc_inv FROM accounts WHERE tenant_id=p_tenant_id AND subtype='INVENTORY' LIMIT 1;
    SELECT id INTO v_acc_cogs FROM accounts WHERE tenant_id=p_tenant_id AND code='5000' LIMIT 1;
    SELECT id INTO v_acc_tax FROM accounts WHERE tenant_id=p_tenant_id AND subtype='TAX_PAYABLE' LIMIT 1;
    IF v_acc_ar IS NULL OR v_acc_sales IS NULL OR v_acc_inv IS NULL OR v_acc_cogs IS NULL THEN
        RAISE EXCEPTION 'Chart of accounts not fully configured for tenant %', p_tenant_id; END IF;
    INSERT INTO invoices(id,tenant_id,customer_id,invoice_no,invoice_date,due_date,subtotal,tax_amount,total,currency,status,created_by)
    VALUES (v_invoice_id,p_tenant_id,p_customer_id,p_invoice_no,p_invoice_date,p_due_date,0,0,0,p_currency,'OPEN',p_user_id);
    FOR v_line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
        v_line_total := (v_line->>'quantity_kg')::numeric * (v_line->>'rate')::numeric;
        v_line_tax := v_line_total * COALESCE((v_line->>'tax_rate')::numeric,0)/100;
        v_subtotal := v_subtotal + v_line_total; v_tax_total := v_tax_total + v_line_tax;
        INSERT INTO invoice_lines(tenant_id,invoice_id,product_id,quantity_kg,rate,tax_rate,line_total)
        VALUES (p_tenant_id,v_invoice_id,(v_line->>'product_id')::uuid,(v_line->>'quantity_kg')::numeric,(v_line->>'rate')::numeric,COALESCE((v_line->>'tax_rate')::numeric,0),v_line_total);
        v_need := (v_line->>'quantity_kg')::numeric;
        FOR v_lot IN SELECT id,remaining_qty_kg,unit_cost FROM stock_lots
            WHERE tenant_id=p_tenant_id AND product_id=(v_line->>'product_id')::uuid
              AND warehouse_id=(v_line->>'warehouse_id')::uuid AND remaining_qty_kg>0
            ORDER BY received_on,created_at FOR UPDATE LOOP
            EXIT WHEN v_need<=0; v_take := LEAST(v_need,v_lot.remaining_qty_kg);
            v_cogs := v_cogs + (v_take*v_lot.unit_cost); v_need := v_need - v_take;
            INSERT INTO stock_movements(tenant_id,product_id,warehouse_id,lot_id,movement_type,quantity_kg,unit_cost,reference_type,reference_id,moved_on,created_by)
            VALUES (p_tenant_id,(v_line->>'product_id')::uuid,(v_line->>'warehouse_id')::uuid,v_lot.id,'OUT',v_take,v_lot.unit_cost,'INVOICE',v_invoice_id,p_invoice_date,p_user_id);
        END LOOP;
        IF v_need>0 THEN RAISE EXCEPTION 'Insufficient stock for product %: short by % kg',(v_line->>'product_id'),v_need; END IF;
    END LOOP;
    v_total := v_subtotal + v_tax_total;
    UPDATE invoices SET subtotal=v_subtotal,tax_amount=v_tax_total,total=v_total WHERE id=v_invoice_id;
    INSERT INTO journal_entries(id,tenant_id,entry_date,description,source_type,source_id,created_by)
    VALUES (v_entry_id,p_tenant_id,p_invoice_date,'Sales Invoice '||p_invoice_no,'INVOICE',v_invoice_id,p_user_id);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_ar,v_total,0,p_currency);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_sales,0,v_subtotal,p_currency);
    IF v_tax_total>0 AND v_acc_tax IS NOT NULL THEN
        INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_tax,0,v_tax_total,p_currency);
    ELSIF v_tax_total>0 THEN
        UPDATE journal_lines SET credit=credit+v_tax_total WHERE entry_id=v_entry_id AND account_id=v_acc_sales;
    END IF;
    IF v_cogs>0 THEN
        INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_cogs,v_cogs,0,p_currency);
        INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_inv,0,v_cogs,p_currency);
    END IF;
    UPDATE invoices SET journal_entry_id=v_entry_id WHERE id=v_invoice_id;
    RETURN v_invoice_id;
END; $$;
REVOKE EXECUTE ON FUNCTION app.post_invoice FROM public;
GRANT EXECUTE ON FUNCTION app.post_invoice TO authenticated;
COMMIT;
