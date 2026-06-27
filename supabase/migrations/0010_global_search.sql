-- 0010_global_search.sql
BEGIN;
CREATE OR REPLACE FUNCTION app.global_search(p_tenant_id uuid,p_q text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
    SELECT jsonb_build_object(
      'customers',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'name',name)),'[]') FROM customers WHERE tenant_id=p_tenant_id AND deleted_at IS NULL AND name ILIKE '%'||p_q||'%' LIMIT 5),
      'suppliers',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'name',name)),'[]') FROM suppliers WHERE tenant_id=p_tenant_id AND deleted_at IS NULL AND name ILIKE '%'||p_q||'%' LIMIT 5),
      'products',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'name',name)),'[]') FROM products WHERE tenant_id=p_tenant_id AND deleted_at IS NULL AND name ILIKE '%'||p_q||'%' LIMIT 5),
      'invoices',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'no',invoice_no)),'[]') FROM invoices WHERE tenant_id=p_tenant_id AND invoice_no ILIKE '%'||p_q||'%' LIMIT 5));
$$;
REVOKE EXECUTE ON FUNCTION app.global_search FROM public;
GRANT EXECUTE ON FUNCTION app.global_search TO authenticated;
COMMIT;
