-- 0003_dashboard_fns.sql — Account balance, dashboard metrics, net worth
BEGIN;
CREATE OR REPLACE FUNCTION app.account_balance(p_tenant_id uuid, p_account_id uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
    SELECT COALESCE(SUM(jl.debit - jl.credit),0) FROM journal_lines jl
    WHERE jl.tenant_id=p_tenant_id AND jl.account_id=p_account_id;
$$;

CREATE OR REPLACE FUNCTION app.dashboard_metrics(p_tenant_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_cash numeric:=0; v_bank numeric:=0; v_mobile numeric:=0; v_inv numeric:=0;
    v_inv_kg numeric:=0; v_recv numeric:=0; v_pay numeric:=0; v_overdue_r int:=0; v_due_p int:=0;
    v_income_today numeric:=0; v_expense_today numeric:=0; v_month_income numeric:=0;
    v_month_expense numeric:=0; v_mstart date := date_trunc('month',CURRENT_DATE)::date;
BEGIN
    SELECT COALESCE(SUM(app.account_balance(p_tenant_id,id)),0) INTO v_cash FROM accounts WHERE tenant_id=p_tenant_id AND subtype='CASH';
    SELECT COALESCE(SUM(app.account_balance(p_tenant_id,id)),0) INTO v_bank FROM accounts WHERE tenant_id=p_tenant_id AND subtype='BANK';
    SELECT COALESCE(SUM(app.account_balance(p_tenant_id,id)),0) INTO v_mobile FROM accounts WHERE tenant_id=p_tenant_id AND subtype='MOBILE';
    SELECT COALESCE(SUM(remaining_qty_kg*unit_cost),0),COALESCE(SUM(remaining_qty_kg),0) INTO v_inv,v_inv_kg FROM stock_lots WHERE tenant_id=p_tenant_id AND remaining_qty_kg>0;
    SELECT COALESCE(SUM(balance),0),COUNT(*) FILTER (WHERE is_overdue) INTO v_recv,v_overdue_r FROM receivables WHERE tenant_id=p_tenant_id AND balance>0;
    SELECT COALESCE(SUM(balance),0),COUNT(*) FILTER (WHERE due_date<=CURRENT_DATE+3) INTO v_pay,v_due_p FROM payables WHERE tenant_id=p_tenant_id AND balance>0;
    SELECT COALESCE(SUM(amount),0) INTO v_income_today FROM income_records WHERE tenant_id=p_tenant_id AND received_on=CURRENT_DATE AND deleted_at IS NULL;
    SELECT COALESCE(SUM(amount),0) INTO v_expense_today FROM expense_records WHERE tenant_id=p_tenant_id AND spent_on=CURRENT_DATE AND deleted_at IS NULL;
    SELECT COALESCE(SUM(jl.credit-jl.debit),0) INTO v_month_income FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.type='INCOME' AND je.entry_date>=v_mstart;
    SELECT COALESCE(SUM(jl.debit-jl.credit),0) INTO v_month_expense FROM journal_lines jl JOIN journal_entries je ON je.id=jl.entry_id JOIN accounts a ON a.id=jl.account_id WHERE jl.tenant_id=p_tenant_id AND a.type='EXPENSE' AND je.entry_date>=v_mstart;
    RETURN jsonb_build_object('cash',v_cash,'bank',v_bank,'mobile',v_mobile,'liquidCash',v_cash+v_bank+v_mobile,'inventoryValue',v_inv,'inventoryKg',v_inv_kg,'receivable',v_recv,'overdueReceivables',v_overdue_r,'payable',v_pay,'dueSoonPayables',v_due_p,'todayIncome',v_income_today,'todayExpense',v_expense_today,'monthlyProfit',v_month_income-v_month_expense,'profitMargin',CASE WHEN v_month_income>0 THEN round(((v_month_income-v_month_expense)/v_month_income)*100,1) ELSE 0 END);
END; $$;

CREATE OR REPLACE FUNCTION app.net_worth(p_tenant_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_assets numeric:=0; v_liab numeric:=0; v_inv numeric:=0; v_recv numeric:=0; v_pay numeric:=0;
BEGIN
    SELECT COALESCE(SUM(app.account_balance(p_tenant_id,id)),0) INTO v_assets FROM accounts WHERE tenant_id=p_tenant_id AND type='ASSET' AND subtype NOT IN ('INVENTORY','AR');
    SELECT COALESCE(SUM(remaining_qty_kg*unit_cost),0) INTO v_inv FROM stock_lots WHERE tenant_id=p_tenant_id AND remaining_qty_kg>0;
    SELECT COALESCE(SUM(balance),0) INTO v_recv FROM receivables WHERE tenant_id=p_tenant_id AND balance>0;
    SELECT COALESCE(SUM(balance),0) INTO v_pay FROM payables WHERE tenant_id=p_tenant_id AND balance>0;
    SELECT COALESCE(SUM(-app.account_balance(p_tenant_id,id)),0) INTO v_liab FROM accounts WHERE tenant_id=p_tenant_id AND type='LIABILITY' AND subtype<>'AP';
    v_assets := v_assets + v_inv + v_recv; v_liab := v_liab + v_pay;
    RETURN jsonb_build_object('totalAssets',v_assets,'totalLiabilities',v_liab,'netWorth',v_assets-v_liab,'inventoryValue',v_inv,'receivables',v_recv,'payables',v_pay);
END; $$;
REVOKE EXECUTE ON FUNCTION app.dashboard_metrics, app.net_worth, app.account_balance FROM public;
GRANT EXECUTE ON FUNCTION app.dashboard_metrics, app.net_worth, app.account_balance TO authenticated;
COMMIT;
