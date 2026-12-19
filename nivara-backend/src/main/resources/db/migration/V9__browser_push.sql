CREATE TABLE browser_push (
    id BIGSERIAL PRIMARY KEY,
    account_id BIGINT NOT NULL REFERENCES app_users(id),
    device_uuid UUID REFERENCES patient_devices(uuid),
    endpoint VARCHAR(2048) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE push_receipts (
    subscription BIGINT NOT NULL REFERENCES browser_push(id) ON DELETE CASCADE,
    event_key TEXT NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY(subscription, event_key)
);
CREATE VIEW pending_push AS
WITH events AS (
    SELECT b.id, b.endpoint, 'n:' || o.id || ':' || o.nudge_count AS event_key
    FROM browser_push b
    JOIN app_users u ON u.id=b.account_id AND u.is_enabled
    JOIN patient_devices d ON d.uuid=b.device_uuid AND d.revoked_at IS NULL AND d.paired_at IS NOT NULL
    JOIN patients p ON p.id=d.patient_id AND p.user_account_id=u.id AND p.deleted_at IS NULL
    JOIN reminder_occurrences o ON o.patient_id=p.id
    JOIN reminders r ON r.id=o.reminder_id AND r.is_active AND r.deleted_at IS NULL
    WHERE o.response_status IN ('SENT','SEEN') AND o.nudge_count > 0
      AND o.notified_at > greatest(b.created_at, now() - interval '5 minutes')
      AND (o.responded_at IS NULL OR o.notified_at > o.responded_at)
    UNION ALL
    SELECT b.id,b.endpoint,'a:' || a.id
    FROM browser_push b
    JOIN app_users u ON u.id=b.account_id AND u.is_enabled
    JOIN patient_caregivers c ON c.caregiver_user_id=u.id AND c.receives_alerts
    JOIN alerts a ON a.patient_id=c.patient_id AND a.status='OPEN'
    WHERE b.device_uuid IS NULL AND a.created_at > greatest(b.created_at, now() - interval '5 minutes')
)
SELECT * FROM events e WHERE NOT EXISTS (
    SELECT FROM push_receipts s WHERE s.subscription=e.id AND s.event_key=e.event_key
);
