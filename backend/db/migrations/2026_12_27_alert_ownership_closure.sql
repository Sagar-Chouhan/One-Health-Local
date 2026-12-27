-- Migration: Single-owner chain-of-custody ownership and closure tracking on public.alert.
BEGIN;

ALTER TABLE public.alert
    ADD COLUMN IF NOT EXISTS current_owner_supervisor_id INTEGER REFERENCES public.cohv_supervisor (supervisor_id),
    ADD COLUMN IF NOT EXISTS current_owner_admin_id INTEGER REFERENCES public.master_admin_account (admin_id),
    ADD COLUMN IF NOT EXISTS closed_by_supervisor_id INTEGER REFERENCES public.cohv_supervisor (supervisor_id),
    ADD COLUMN IF NOT EXISTS closed_by_admin_id INTEGER REFERENCES public.master_admin_account (admin_id),
    ADD COLUMN IF NOT EXISTS closure_remarks TEXT;

-- Backfill current owner from the latest escalation entry with a concrete target.
WITH latest_esc AS (
    SELECT DISTINCT ON (l.alert_id)
           l.alert_id,
           l.supervisor_id,
           l.target_admin_id
    FROM public.alert_escalation_log l
    WHERE l.escalation_type IS NOT NULL
      AND (l.supervisor_id IS NOT NULL OR l.target_admin_id IS NOT NULL)
    ORDER BY l.alert_id, l.action_at DESC, l.escalation_id DESC
)
UPDATE public.alert a
   SET current_owner_supervisor_id = le.supervisor_id,
       current_owner_admin_id = le.target_admin_id
  FROM latest_esc le
 WHERE a.alert_id = le.alert_id
   AND a.current_owner_supervisor_id IS NULL
   AND a.current_owner_admin_id IS NULL;

-- Backfill remaining alerts to the volunteer's assigned supervisor.
UPDATE public.alert a
   SET current_owner_supervisor_id = v.supervisor_id
  FROM public.volunteer_registration v
 WHERE v.volunteer_id = a.volunteer_id
   AND a.current_owner_supervisor_id IS NULL
   AND a.current_owner_admin_id IS NULL;

-- Backfill closure metadata for any already-closed alerts.
WITH latest_close AS (
    SELECT DISTINCT ON (l.alert_id)
           l.alert_id,
           l.from_supervisor_id,
           l.remarks
    FROM public.alert_escalation_log l
    WHERE l.stage = 'CLOSURE'
    ORDER BY l.alert_id, l.action_at DESC, l.escalation_id DESC
)
UPDATE public.alert a
   SET closed_by_supervisor_id = COALESCE(a.closed_by_supervisor_id, lc.from_supervisor_id),
       closure_remarks = COALESCE(a.closure_remarks, lc.remarks)
  FROM latest_close lc
 WHERE a.alert_id = lc.alert_id
   AND a.closure_status = 'CLOSED';

CREATE INDEX IF NOT EXISTS ix_alert_owner_sup_open
    ON public.alert (current_owner_supervisor_id)
    WHERE closure_status = 'OPEN' AND current_owner_supervisor_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_alert_owner_admin_open
    ON public.alert (current_owner_admin_id)
    WHERE closure_status = 'OPEN' AND current_owner_admin_id IS NOT NULL;

COMMIT;
