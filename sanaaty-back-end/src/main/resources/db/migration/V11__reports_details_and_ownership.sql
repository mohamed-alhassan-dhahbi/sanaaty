ALTER TABLE reports
    ALTER COLUMN reporter_customer_id DROP NOT NULL,
    ADD COLUMN reporter_artisan_id UUID REFERENCES artisans(id),
    ADD COLUMN details VARCHAR(1000);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM reports
        WHERE num_nonnulls(reporter_customer_id, reporter_artisan_id) <> 1
    ) THEN
        RAISE EXCEPTION
            'Reports migration requires exactly one reporter per existing row.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM reports
        WHERE reason NOT IN (
            'SCAM_OR_FRAUD',
            'FAKE_PROFILE_OR_LISTING',
            'INAPPROPRIATE_CONTENT',
            'PROHIBITED_ITEM',
            'WRONG_INFORMATION',
            'SPAM',
            'HARASSMENT',
            'OTHER'
        )
    ) THEN
        RAISE EXCEPTION
            'Reports migration found an unsupported reason in existing rows.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM reports
        WHERE reason = 'OTHER'
            AND length(btrim(coalesce(details, ''))) = 0
    ) THEN
        RAISE EXCEPTION
            'Reports migration requires details when reason is OTHER.';
    END IF;
END $$;

ALTER TABLE reports
    ADD CONSTRAINT chk_reports_single_reporter
        CHECK (num_nonnulls(reporter_customer_id, reporter_artisan_id) = 1),
    ADD CONSTRAINT chk_reports_reason
        CHECK (reason IN (
            'SCAM_OR_FRAUD',
            'FAKE_PROFILE_OR_LISTING',
            'INAPPROPRIATE_CONTENT',
            'PROHIBITED_ITEM',
            'WRONG_INFORMATION',
            'SPAM',
            'HARASSMENT',
            'OTHER'
        )),
    ADD CONSTRAINT chk_reports_other_requires_details
        CHECK (reason <> 'OTHER' OR length(btrim(coalesce(details, ''))) > 0);

CREATE UNIQUE INDEX uq_reports_active_customer_target
    ON reports (reporter_customer_id, target_type, target_id)
    WHERE reporter_customer_id IS NOT NULL AND status IN ('OPEN', 'IN_REVIEW');

CREATE UNIQUE INDEX uq_reports_active_artisan_target
    ON reports (reporter_artisan_id, target_type, target_id)
    WHERE reporter_artisan_id IS NOT NULL AND status IN ('OPEN', 'IN_REVIEW');

CREATE INDEX idx_reports_status_created
    ON reports (status, created_at DESC);

CREATE INDEX idx_reports_target
    ON reports (target_type, target_id);

CREATE INDEX idx_reports_reporter_customer_created
    ON reports (reporter_customer_id, created_at DESC)
    WHERE reporter_customer_id IS NOT NULL;

CREATE INDEX idx_reports_reporter_artisan_created
    ON reports (reporter_artisan_id, created_at DESC)
    WHERE reporter_artisan_id IS NOT NULL;
