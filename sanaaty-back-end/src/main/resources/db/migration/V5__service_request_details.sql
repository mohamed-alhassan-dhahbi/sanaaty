ALTER TABLE service_requests
    ADD COLUMN location_city VARCHAR(100),
    ADD COLUMN location_area VARCHAR(150),
    ADD COLUMN location_directions VARCHAR(500),
    ADD COLUMN preferred_start_date DATE,
    ADD COLUMN preferred_end_date DATE,
    ADD CONSTRAINT chk_service_request_date_range
        CHECK (
            preferred_start_date IS NULL
            OR preferred_end_date IS NULL
            OR preferred_end_date >= preferred_start_date
        );

CREATE INDEX idx_service_requests_customer_history
    ON service_requests (customer_id, created_at DESC, id DESC);
