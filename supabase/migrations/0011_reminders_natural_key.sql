-- 0011_reminders_natural_key.sql
ALTER TABLE public.reminders ADD COLUMN IF NOT EXISTS natural_key text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_reminders_natural ON public.reminders(tenant_id,natural_key) WHERE natural_key IS NOT NULL;
