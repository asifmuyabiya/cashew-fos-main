-- 0007_reports.sql — P&L, aging, inventory valuation, cash flow
BEGIN;
CREATE OR REPLACE FUNCTION app.report_pnl(p_tenant_id uuid,p_from date,p_to date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_income numeric:=0; v_expense numeric:=0; v_lines jsonb;
BEGIN
    SELECT COALESCE(SUM(jl.credit-jl.debit),0) INTO v_income FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.type='INCOME' AND je.entry_date BETWEEN p_from AND p_to;
    SELECT COALESCE(SUM(jl.debit-jl.credit),0) INTO v_expense FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.type='EXPENSE' AND je.entry_date BETWEEN p_from AND p_to;
    SELECT jsonb_agg(jsonb_build_object('account',a.name,'type',a.type,'amount',t.amt) ORDER BY a.type,a.code) INTO v_lines FROM (SELECT jl.account_id, SUM(CASE WHEN a.type='INCOME' THEN jl.credit-jl.debit ELSE jl.debit-jl.credit END) amt FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.type IN ('INCOME','EXPENSE') AND je.entry_date BETWEEN p_from AND p_to GROUP BY jl.account_id) t JOIN accounts a ON a.id=t.account_id;
    RETURN jsonb_build_object('from',p_from,'to',p_to,'totalIncome',v_income,'totalExpense',v_expense,'netProfit',v_income-v_expense,'lines',COALESCE(v_lines,'[]'::jsonb));
END; $$;

CREATE OR REPLACE FUNCTION app.report_aging(p_tenant_id uuid,p_kind text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_result jsonb;
BEGIN
    IF p_kind='AR' THEN
        SELECT jsonb_build_object('current',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='CURRENT'),0),'d1_30',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='1-30'),0),'d31_60',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='31-60'),0),'d61_90',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='61-90'),0),'d90_plus',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='90+'),0),'total',COALESCE(SUM(balance),0)) INTO v_result FROM receivables WHERE tenant_id=p_tenant_id AND balance>0;
    ELSE
        SELECT jsonb_build_object('current',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='CURRENT'),0),'d1_30',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='1-30'),0),'d31_60',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='31-60'),0),'d61_90',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='61-90'),0),'d90_plus',COALESCE(SUM(balance) FILTER (WHERE aging_bucket='90+'),0),'total',COALESCE(SUM(balance),0)) INTO v_result FROM payables WHERE tenant_id=p_tenant_id AND balance>0;
    END IF;
    RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION app.report_inventory_valuation(p_tenant_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
    SELECT COALESCE(jsonb_agg(jsonb_build_object('product',p.name,'grade',p.grade,'quantityKg',t.qty,'avgCost',CASE WHEN t.qty>0 THEN round(t.val/t.qty,2) ELSE 0 END,'totalValue',t.val) ORDER BY p.name),'[]'::jsonb)
    FROM (SELECT product_id,SUM(remaining_qty_kg) qty,SUM(remaining_qty_kg*unit_cost) val FROM stock_lots WHERE tenant_id=p_tenant_id AND remaining_qty_kg>0 GROUP BY product_id) t JOIN products p ON p.id=t.product_id;
$$;

CREATE OR REPLACE FUNCTION app.report_cash_flow(p_tenant_id uuid,p_from date,p_to date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_in numeric:=0; v_out numeric:=0;
BEGIN
    SELECT COALESCE(SUM(jl.debit),0),COALESCE(SUM(jl.credit),0) INTO v_in,v_out FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.subtype IN ('CASH','BANK','MOBILE') AND je.entry_date BETWEEN p_from AND p_to;
    RETURN jsonb_build_object('from',p_from,'to',p_to,'inflow',v_in,'outflow',v_out,'net',v_in-v_out);
END; $$;
REVOKE EXECUTE ON FUNCTION app.report_pnl,app.report_aging,app.report_inventory_valuation,app.report_cash_flow FROM public;
GRANT EXECUTE ON FUNCTION app.report_pnl,app.report_aging,app.report_inventory_valuation,app.report_cash_flow TO authenticated;
COMMIT;
