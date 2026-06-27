-- 0004_post_bill.sql — Atomic purchase posting (bill + stock IN + payable + journal)
BEGIN;
CREATE OR REPLACE FUNCTION app.post_bill(
    p_tenant_id uuid, p_user_id uuid, p_supplier_id uuid, p_bill_no text,
    p_bill_date date, p_due_date date, p_currency char(3), p_lines jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE
    v_bill_id uuid := gen_random_uuid(); v_entry_id uuid := gen_random_uuid();
    v_line jsonb; v_line_id uuid; v_lot_id uuid; v_subtotal numeric(18,2):=0;
    v_tax_total numeric(18,2):=0; v_total numeric(18,2); v_line_total numeric(18,2);
    v_line_tax numeric(18,2); v_qty numeric(18,3); v_rate numeric(18,2); v_lot_no text;
    v_acc_ap uuid; v_acc_inv uuid; v_acc_tax uuid;
BEGIN
    SELECT id INTO v_acc_ap FROM accounts WHERE tenant_id=p_tenant_id AND subtype='AP' LIMIT 1;
    SELECT id INTO v_acc_inv FROM accounts WHERE tenant_id=p_tenant_id AND subtype='INVENTORY' LIMIT 1;
    SELECT id INTO v_acc_tax FROM accounts WHERE tenant_id=p_tenant_id AND subtype='TAX_RECEIVABLE' LIMIT 1;
    IF v_acc_ap IS NULL OR v_acc_inv IS NULL THEN RAISE EXCEPTION 'Chart of accounts not configured (AP/Inventory)'; END IF;
    INSERT INTO bills(id,tenant_id,supplier_id,bill_no,bill_date,due_date,subtotal,tax_amount,total,currency,status,created_by)
    VALUES (v_bill_id,p_tenant_id,p_supplier_id,p_bill_no,p_bill_date,p_due_date,0,0,0,p_currency,'OPEN',p_user_id);
    FOR v_line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
        v_qty := (v_line->>'quantity_kg')::numeric; v_rate := (v_line->>'rate')::numeric;
        IF v_qty<=0 THEN RAISE EXCEPTION 'Quantity must be positive'; END IF;
        v_line_total := v_qty*v_rate; v_line_tax := v_line_total*COALESCE((v_line->>'tax_rate')::numeric,0)/100;
        v_subtotal := v_subtotal+v_line_total; v_tax_total := v_tax_total+v_line_tax; v_line_id := gen_random_uuid();
        INSERT INTO bill_lines(id,tenant_id,bill_id,product_id,warehouse_id,quantity_kg,rate,tax_rate,line_total)
        VALUES (v_line_id,p_tenant_id,v_bill_id,(v_line->>'product_id')::uuid,(v_line->>'warehouse_id')::uuid,v_qty,v_rate,COALESCE((v_line->>'tax_rate')::numeric,0),v_line_total);
        v_lot_no := COALESCE(NULLIF(v_line->>'lot_no',''),p_bill_no||'-'||left(v_line_id::text,8)); v_lot_id := gen_random_uuid();
        INSERT INTO stock_lots(id,tenant_id,product_id,warehouse_id,bill_line_id,supplier_id,lot_no,received_qty_kg,remaining_qty_kg,unit_cost,moisture_pct,received_on)
        VALUES (v_lot_id,p_tenant_id,(v_line->>'product_id')::uuid,(v_line->>'warehouse_id')::uuid,v_line_id,p_supplier_id,v_lot_no,v_qty,0,v_rate,NULLIF(v_line->>'moisture_pct','')::numeric,p_bill_date);
        INSERT INTO stock_movements(tenant_id,product_id,warehouse_id,lot_id,movement_type,quantity_kg,unit_cost,reference_type,reference_id,moved_on,created_by)
        VALUES (p_tenant_id,(v_line->>'product_id')::uuid,(v_line->>'warehouse_id')::uuid,v_lot_id,'IN',v_qty,v_rate,'BILL',v_bill_id,p_bill_date,p_user_id);
    END LOOP;
    v_total := v_subtotal+v_tax_total;
    UPDATE bills SET subtotal=v_subtotal,tax_amount=v_tax_total,total=v_total WHERE id=v_bill_id;
    INSERT INTO journal_entries(id,tenant_id,entry_date,description,source_type,source_id,created_by)
    VALUES (v_entry_id,p_tenant_id,p_bill_date,'Purchase Bill '||p_bill_no,'BILL',v_bill_id,p_user_id);
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_inv,v_subtotal,0,p_currency);
    IF v_tax_total>0 AND v_acc_tax IS NOT NULL THEN
        INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_tax,v_tax_total,0,p_currency);
    ELSIF v_tax_total>0 THEN
        UPDATE journal_lines SET debit=debit+v_tax_total WHERE entry_id=v_entry_id AND account_id=v_acc_inv;
    END IF;
    INSERT INTO journal_lines(tenant_id,entry_id,account_id,debit,credit,currency) VALUES (p_tenant_id,v_entry_id,v_acc_ap,0,v_total,p_currency);
    UPDATE bills SET journal_entry_id=v_entry_id WHERE id=v_bill_id;
    RETURN v_bill_id;
END; $$;
REVOKE EXECUTE ON FUNCTION app.post_bill FROM public;
GRANT EXECUTE ON FUNCTION app.post_bill TO authenticated;
COMMIT;
