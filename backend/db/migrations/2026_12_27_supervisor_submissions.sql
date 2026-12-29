-- Run in one transaction. NULL supervisor_id preserves existing volunteer messages.
ALTER TABLE public.notification
    ADD COLUMN IF NOT EXISTS supervisor_id integer REFERENCES public.cohv_supervisor(supervisor_id),
    ADD COLUMN IF NOT EXISTS supervisor_cleared_at timestamptz;

CREATE INDEX IF NOT EXISTS ix_notification_supervisor_pending
    ON public.notification(supervisor_id, created_at DESC)
    WHERE supervisor_id IS NOT NULL AND supervisor_cleared_at IS NULL;

CREATE OR REPLACE FUNCTION public.notify_assigned_supervisor()
RETURNS trigger LANGUAGE plpgsql AS $fn$
DECLARE
    submitted jsonb := to_jsonb(NEW);
BEGIN
    -- The event service attaches the supervisor to the existing alert receipt.
    IF TG_TABLE_NAME = 'event_report' AND (submitted ->> 'alert_generated')::boolean THEN
        RETURN NEW;
    END IF;
    INSERT INTO public.notification (supervisor_id, volunteer_id, title, detail)
    SELECT v.supervisor_id, v.volunteer_id,
           initcap(replace(TG_TABLE_NAME, '_', ' ')) || ' submitted',
           (submitted ->> TG_ARGV[0]) ||
           CASE WHEN TG_TABLE_NAME = 'event_report' THEN ' submitted without an alert.'
                ELSE ' submitted for review.' END
    FROM public.volunteer_registration v
    WHERE v.volunteer_id = NEW.volunteer_id AND v.supervisor_id IS NOT NULL;
    RETURN NEW;
END
$fn$;

DO $install$
DECLARE
    form record;
BEGIN
    FOR form IN SELECT * FROM (VALUES
        ('event_report','event_report_id','event_report_code'),
        ('referral','referral_id','referral_code'),
        ('awareness_activity','awareness_id','awareness_code'),
        ('sample_support','sample_id','sample_code'),
        ('training_imparted','training_imparted_id','training_imparted_code'),
        ('training_attended','training_attended_id','training_attended_code'),
        ('meeting_attended','meeting_id','meeting_code'),
        ('area_coverage','coverage_id','coverage_code'),
        ('success_story','story_id','story_code'),
        ('annual_submission','annual_submission_id','reporting_year')
    ) AS forms(tbl, pk, code)
    LOOP
        IF to_regclass('public.' || form.tbl) IS NOT NULL THEN
            EXECUTE format('CREATE OR REPLACE TRIGGER supervisor_submission_insert
                AFTER INSERT ON public.%I FOR EACH ROW
                EXECUTE FUNCTION public.notify_assigned_supervisor(%L)',
                form.tbl, form.code);
        END IF;
    END LOOP;
END
$install$;

-- Upgrade the earlier local implementation without losing pending or cleared items.
DO $upgrade$
BEGIN
    IF to_regclass('public.supervisor_submission') IS NOT NULL THEN
        LOCK TABLE public.supervisor_submission IN ACCESS EXCLUSIVE MODE;
        UPDATE public.notification n
        SET supervisor_id = s.supervisor_id, supervisor_cleared_at = s.cleared_at
        FROM public.supervisor_submission s
        WHERE n.notification_id = s.volunteer_notification_id AND n.volunteer_id = s.volunteer_id;

        INSERT INTO public.notification
            (volunteer_id, supervisor_id, title, detail, created_at, supervisor_cleared_at)
        SELECT s.volunteer_id, s.supervisor_id, initcap(replace(s.form_type, '_', ' ')) || ' submitted',
               s.record_code || CASE WHEN s.alert_code IS NOT NULL THEN ' generated alert ' || s.alert_code
                   WHEN s.form_type = 'event_report' THEN ' submitted without an alert.'
                   ELSE ' submitted for review.' END, s.created_at, s.cleared_at
        FROM public.supervisor_submission s
        WHERE NOT EXISTS (SELECT 1 FROM public.notification n
                          WHERE n.notification_id = s.volunteer_notification_id AND n.volunteer_id = s.volunteer_id);
        DROP TABLE public.supervisor_submission;
    END IF;
END
$upgrade$;
