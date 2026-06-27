-- 0008_multicurrency.sql — FX rates + base conversion
BEGIN;
CREATE TABLE IF NOT EXISTS public.fx_rates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    from_currency char(3) NOT NULL, to_currency char(3) NOT NULL,
    rate numeric(18,6) NOT NULL CHECK (rate>0), as_of_date date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uq_fx UNIQUE (tenant_id,from_currency,to_currency,as_of_date)
);
ALTER TABLE public.fx_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fx_rates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS p_fx_select ON public.fx_rates;
CREATE POLICY p_fx_select ON public.fx_rates FOR SELECT USING (app.is_tenant_member(tenant_id));
DROP POLICY IF EXISTS p_fx_write ON public.fx_rates;
CREATE POLICY p_fx_write ON public.fx_rates FOR ALL USING (app.is_tenant_member(tenant_id)) WITH CHECK (app.is_tenant_member(tenant_id));
CREATE INDEX IF NOT EXISTS idx_fx_lookup ON public.fx_rates(tenant_id,from_currency,to_currency,as_of_date);

CREATE OR REPLACE FUNCTION app.fx_to_base(p_tenant_id uuid,p_currency char(3),p_date date)
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE v_base char(3); v_rate numeric;
BEGIN
    SELECT base_currency INTO v_base FROM tenants WHERE id=p_tenant_id;
    IF p_currency=v_base THEN RETURN 1.0; END IF;
    SELECT rate INTO v_rate FROM fx_rates WHERE tenant_id=p_tenant_id AND from_currency=p_currency AND to_currency=v_base AND as_of_date<=p_date ORDER BY as_of_date DESC LIMIT 1;
    RETURN COALESCE(v_rate,1.0);
END; $$;
REVOKE EXECUTE ON FUNCTION app.fx_to_base FROM public;
GRANT EXECUTE ON FUNCTION app.fx_to_base TO authenticated;

-- Base-currency amounts on journal lines
ALTER TABLE public.journal_lines ADD COLUMN IF NOT EXISTS base_debit numeric(18,2);
ALTER TABLE public.journal_lines ADD COLUMN IF NOT EXISTS base_credit numeric(18,2);
CREATE OR REPLACE FUNCTION app.trg_jline_base_amount()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,app,pg_temp AS $$
DECLARE v_rate numeric; v_date date;
BEGIN
    SELECT entry_date INTO v_date FROM journal_entries WHERE id=NEW.entry_id;
    v_rate := app.fx_to_base(NEW.tenant_id,NEW.currency,COALESCE(v_date,CURRENT_DATE));
    NEW.base_debit := round(NEW.debit*v_rate,2); NEW.base_credit := round(NEW.credit*v_rate,2);
    RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS t_jline_base ON public.journal_lines;
CREATE TRIGGER t_jline_base BEFORE INSERT OR UPDATE OF debit,credit,currency ON public.journal_lines FOR EACH ROW EXECUTE FUNCTION app.trg_jline_base_amount();
COMMIT;
