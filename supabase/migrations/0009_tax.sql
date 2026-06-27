-- 0009_tax.sql — GST accounts backfill + GST summary report
BEGIN;
INSERT INTO public.accounts (tenant_id,code,name,type,subtype)
SELECT t.id,'2100','GST Payable','LIABILITY','TAX_PAYABLE' FROM public.tenants t
WHERE NOT EXISTS (SELECT 1 FROM public.accounts a WHERE a.tenant_id=t.id AND a.subtype='TAX_PAYABLE');
INSERT INTO public.accounts (tenant_id,code,name,type,subtype)
SELECT t.id,'1300','GST Receivable (Input)','ASSET','TAX_RECEIVABLE' FROM public.tenants t
WHERE NOT EXISTS (SELECT 1 FROM public.accounts a WHERE a.tenant_id=t.id AND a.subtype='TAX_RECEIVABLE');

CREATE OR REPLACE FUNCTION app.report_gst(p_tenant_id uuid,p_from date,p_to date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_output numeric:=0; v_input numeric:=0;
BEGIN
    SELECT COALESCE(SUM(tax_amount),0) INTO v_output FROM invoices WHERE tenant_id=p_tenant_id AND status<>'CANCELLED' AND invoice_date BETWEEN p_from AND p_to;
    SELECT COALESCE(SUM(tax_amount),0) INTO v_input FROM bills WHERE tenant_id=p_tenant_id AND status<>'CANCELLED' AND bill_date BETWEEN p_from AND p_to;
    RETURN jsonb_build_object('from',p_from,'to',p_to,'outputTax',v_output,'inputTax',v_input,'netPayable',v_output-v_input);
END; $$;
REVOKE EXECUTE ON FUNCTION app.report_gst FROM public;
GRANT EXECUTE ON FUNCTION app.report_gst TO authenticated;
COMMIT;
