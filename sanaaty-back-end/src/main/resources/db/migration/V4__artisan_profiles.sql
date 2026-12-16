ALTER TABLE artisans
    ADD COLUMN trade_id UUID REFERENCES trades(id) ON DELETE RESTRICT;

CREATE INDEX idx_artisans_trade_id ON artisans(trade_id) WHERE trade_id IS NOT NULL;

CREATE TABLE artisan_specialties (
    artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
    specialty_id UUID NOT NULL REFERENCES specialties(id) ON DELETE RESTRICT,
    PRIMARY KEY (artisan_id, specialty_id)
);

CREATE INDEX idx_artisan_specialties_specialty_id ON artisan_specialties(specialty_id);

CREATE TABLE artisan_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    CONSTRAINT uq_artisan_service_name UNIQUE (artisan_id, name)
);

CREATE TABLE artisan_service_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
    city VARCHAR(100) NOT NULL,
    area VARCHAR(150) NOT NULL,
    CONSTRAINT uq_artisan_service_area UNIQUE (artisan_id, city, area)
);

CREATE TABLE artisan_opening_hours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artisan_id UUID NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
    day_of_week VARCHAR(9) NOT NULL
        CHECK (day_of_week IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')),
    opens_at TIME NOT NULL,
    closes_at TIME NOT NULL,
    CONSTRAINT uq_artisan_opening_day UNIQUE (artisan_id, day_of_week),
    CONSTRAINT ck_artisan_opening_interval CHECK (opens_at < closes_at)
);
