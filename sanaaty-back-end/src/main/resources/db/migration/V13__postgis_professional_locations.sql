CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE artisans
    ADD COLUMN latitude DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION,
    ADD COLUMN location GEOGRAPHY(Point, 4326);

ALTER TABLE artisans
    ADD CONSTRAINT chk_artisans_coordinates_pair
        CHECK ((latitude IS NULL) = (longitude IS NULL)),
    ADD CONSTRAINT chk_artisans_latitude_range
        CHECK (latitude IS NULL OR (latitude >= -90.0 AND latitude <= 90.0)),
    ADD CONSTRAINT chk_artisans_longitude_range
        CHECK (longitude IS NULL OR (longitude >= -180.0 AND longitude <= 180.0));

ALTER TABLE shops
    ADD COLUMN public_address VARCHAR(255),
    ADD COLUMN latitude DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION,
    ADD COLUMN location GEOGRAPHY(Point, 4326);

ALTER TABLE shops
    ADD CONSTRAINT chk_shops_coordinates_pair
        CHECK ((latitude IS NULL) = (longitude IS NULL)),
    ADD CONSTRAINT chk_shops_latitude_range
        CHECK (latitude IS NULL OR (latitude >= -90.0 AND latitude <= 90.0)),
    ADD CONSTRAINT chk_shops_longitude_range
        CHECK (longitude IS NULL OR (longitude >= -180.0 AND longitude <= 180.0));

CREATE OR REPLACE FUNCTION sync_geography_point()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.latitude IS NULL OR NEW.longitude IS NULL THEN
        NEW.location := NULL;
    ELSE
        NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_artisans_sync_location
    BEFORE INSERT OR UPDATE OF latitude, longitude ON artisans
    FOR EACH ROW
    EXECUTE FUNCTION sync_geography_point();

CREATE TRIGGER trg_shops_sync_location
    BEFORE INSERT OR UPDATE OF latitude, longitude ON shops
    FOR EACH ROW
    EXECUTE FUNCTION sync_geography_point();

CREATE INDEX idx_artisans_location_gist
    ON artisans USING GIST (location)
    WHERE location IS NOT NULL;

CREATE INDEX idx_shops_location_gist
    ON shops USING GIST (location)
    WHERE location IS NOT NULL;
