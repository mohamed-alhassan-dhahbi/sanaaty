ALTER TABLE reports
    ADD COLUMN admin_note VARCHAR(1000),
    ADD COLUMN handled_by_admin_id UUID REFERENCES admins(id),
    ADD COLUMN updated_at TIMESTAMPTZ;

CREATE TABLE admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES admins(id),
    action VARCHAR(60) NOT NULL,
    target_type VARCHAR(30) NOT NULL
        CHECK (target_type IN ('PRODUCT', 'SHOP', 'ARTISAN', 'CUSTOMER', 'REPORT')),
    target_id UUID NOT NULL,
    note VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_audit_logs_created
    ON admin_audit_logs (created_at DESC);

CREATE INDEX idx_admin_audit_logs_target
    ON admin_audit_logs (target_type, target_id, created_at DESC);

CREATE INDEX idx_admin_audit_logs_admin_created
    ON admin_audit_logs (admin_id, created_at DESC);
