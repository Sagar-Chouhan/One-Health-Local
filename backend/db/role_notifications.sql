-- pgAdmin, read only. Select a role and its account ID below.
-- For STATE_ADMIN or DISTRICT_ADMIN use admin_id. For SUPERVISOR use supervisor_id.
-- NULL selects the first active matching account in the example area.
WITH inputs(role_code, account_id, state_code, district_code) AS (
    VALUES ('DISTRICT_ADMIN', NULL::bigint, 36, 694)
), recipient AS (
    SELECT a.admin_id AS id, CASE WHEN i.role_code = 'DISTRICT_ADMIN' THEN d.state_lgd_code ELSE a.state_lgd_code END AS state_lgd_code, a.district_lgd_code,
           CASE i.role_code WHEN 'STATE_ADMIN' THEN 'STATE_NODAL' ELSE 'DISTRICT_NODAL' END AS kind
    FROM inputs i
    JOIN public.role_master r ON r.role_code = i.role_code AND r.is_active
    JOIN public.master_admin_account a ON a.role_id = r.role_id AND a.is_active
    LEFT JOIN public.district_master d ON d.district_lgd_code = a.district_lgd_code
    WHERE i.role_code IN ('STATE_ADMIN','DISTRICT_ADMIN')
      AND (a.admin_id = i.account_id OR (i.account_id IS NULL AND CASE WHEN i.role_code = 'DISTRICT_ADMIN' THEN d.state_lgd_code ELSE a.state_lgd_code END = i.state_code
           AND (i.role_code = 'STATE_ADMIN' OR a.district_lgd_code = i.district_code)))
    UNION ALL
    SELECT s.supervisor_id, s.state_lgd_code, s.district_lgd_code, 'INTER_DEPARTMENT'
    FROM inputs i JOIN public.cohv_supervisor s ON s.is_active
    WHERE i.role_code = 'SUPERVISOR'
      AND (s.supervisor_id = i.account_id OR (i.account_id IS NULL
           AND s.state_lgd_code = i.state_code AND s.district_lgd_code = i.district_code))
    ORDER BY id LIMIT 1
), inbox AS (
    SELECT 'alert' AS source, l.escalation_id, a.alert_code AS record_code,
           a.event_category AS title, l.remarks, l.action_at, s.supervisor_name,
           NULL::bigint AS volunteer_id, NULL::text AS volunteer_name,
           NULL::text AS district_name, NULL::boolean AS volunteer_read
    FROM recipient p
    JOIN public.alert_escalation_log l ON l.escalation_type = p.kind
     AND CASE WHEN p.kind = 'INTER_DEPARTMENT' THEN l.supervisor_id ELSE l.target_admin_id END = p.id
    JOIN public.alert a ON a.alert_id = l.alert_id
    LEFT JOIN public.cohv_supervisor s ON s.supervisor_id = l.from_supervisor_id
    WHERE l.seen_at IS NULL
    UNION ALL
    SELECT 'report', l.verification_log_id, CASE l.entity_type
        WHEN 'EVENT_REPORT' THEN (SELECT event_report_code FROM public.event_report WHERE event_report_id = l.entity_id)
        WHEN 'REFERRAL' THEN (SELECT referral_code FROM public.referral WHERE referral_id = l.entity_id)
        WHEN 'SAMPLE_SUPPORT' THEN (SELECT sample_code FROM public.sample_support WHERE sample_id = l.entity_id)
        WHEN 'AWARENESS_ACTIVITY' THEN (SELECT awareness_code FROM public.awareness_activity WHERE awareness_id = l.entity_id)
        WHEN 'TRAINING_IMPARTED' THEN (SELECT training_imparted_code FROM public.training_imparted WHERE training_imparted_id = l.entity_id)
        WHEN 'TRAINING_ATTENDED' THEN (SELECT training_attended_code FROM public.training_attended WHERE training_attended_id = l.entity_id)
        WHEN 'MEETING_ATTENDED' THEN (SELECT meeting_code FROM public.meeting_attended WHERE meeting_id = l.entity_id)
        WHEN 'SUCCESS_STORY' THEN (SELECT story_code FROM public.success_story WHERE story_id = l.entity_id)
        WHEN 'AREA_COVERAGE' THEN (SELECT coverage_code FROM public.area_coverage WHERE coverage_id = l.entity_id)
    END, l.entity_type, l.remarks, l.changed_at, s.supervisor_name, NULL, NULL, NULL, NULL
    FROM recipient p
    JOIN public.record_verification_log l ON l.escalation_type = p.kind
     AND CASE WHEN p.kind = 'INTER_DEPARTMENT' THEN l.target_supervisor_id ELSE l.target_admin_id END = p.id
    LEFT JOIN public.cohv_supervisor s ON s.supervisor_id = l.supervisor_id
    WHERE l.to_status = 'ESCALATED' AND l.seen_at IS NULL
    UNION ALL
    SELECT 'volunteer', n.notification_id, v.volunteer_code, n.title, n.detail,
           n.created_at, NULL, v.volunteer_id, v.volunteer_name, d.district_name, n.is_read
    FROM recipient p
    JOIN public.volunteer_registration v ON CASE p.kind
        WHEN 'INTER_DEPARTMENT' THEN v.supervisor_id = p.id
        WHEN 'STATE_NODAL' THEN v.state_lgd_code = p.state_lgd_code
        WHEN 'DISTRICT_NODAL' THEN v.state_lgd_code = p.state_lgd_code AND v.district_lgd_code = p.district_lgd_code
    END
    JOIN public.notification n ON n.volunteer_id = v.volunteer_id
    LEFT JOIN public.district_master d ON d.district_lgd_code = v.district_lgd_code
    WHERE n.supervisor_id IS NULL OR (p.kind <> 'INTER_DEPARTMENT' AND n.title = 'Alert raised')
    UNION ALL
    SELECT 'submission', n.notification_id, v.volunteer_code,
           CASE WHEN n.title = 'Alert raised' THEN 'Event Report submitted with alert' ELSE n.title END,
           n.detail, n.created_at, NULL, v.volunteer_id, v.volunteer_name, d.district_name, NULL
    FROM recipient p
    JOIN public.notification n ON p.kind = 'INTER_DEPARTMENT' AND n.supervisor_id = p.id
    JOIN public.volunteer_registration v ON v.volunteer_id = n.volunteer_id
    LEFT JOIN public.district_master d ON d.district_lgd_code = v.district_lgd_code
    WHERE n.supervisor_cleared_at IS NULL
)
SELECT inbox.*, count(*) OVER () AS total_count, '/api/uploads/' || NULLIF(v.photo_path, '') AS photo_url
FROM inbox LEFT JOIN public.volunteer_registration v ON v.volunteer_id = inbox.volunteer_id
ORDER BY action_at DESC NULLS LAST, escalation_id DESC, source
LIMIT ALL; -- Change ALL to 5 for the bell preview.
