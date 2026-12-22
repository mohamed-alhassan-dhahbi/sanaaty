ALTER TABLE shops
    ALTER COLUMN owner_customer_id DROP NOT NULL;

ALTER TABLE shops
    ADD COLUMN owner_artisan_id UUID;

ALTER TABLE shops
    ADD CONSTRAINT fk_shops_owner_artisan
        FOREIGN KEY (owner_artisan_id) REFERENCES artisans(id) ON DELETE CASCADE;

ALTER TABLE shops
    ADD CONSTRAINT uq_shops_owner_artisan UNIQUE (owner_artisan_id);

ALTER TABLE shops
    ADD CONSTRAINT ck_shops_exactly_one_owner
        CHECK (
            (owner_customer_id IS NOT NULL AND owner_artisan_id IS NULL)
            OR (owner_customer_id IS NULL AND owner_artisan_id IS NOT NULL)
        );
