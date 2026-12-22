ALTER TABLE favorites
    ALTER COLUMN customer_id DROP NOT NULL,
    ADD COLUMN artisan_owner_id UUID REFERENCES artisans(id) ON DELETE CASCADE;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM favorites
        WHERE num_nonnulls(customer_id, artisan_owner_id) <> 1
            OR num_nonnulls(product_id, shop_id, artisan_id) <> 1
    ) THEN
        RAISE EXCEPTION
            'Favorites migration requires exactly one owner and one target per existing row.';
    END IF;

    IF EXISTS (
        SELECT customer_id, product_id
        FROM favorites
        WHERE customer_id IS NOT NULL AND product_id IS NOT NULL
        GROUP BY customer_id, product_id
        HAVING COUNT(*) > 1
    ) OR EXISTS (
        SELECT customer_id, shop_id
        FROM favorites
        WHERE customer_id IS NOT NULL AND shop_id IS NOT NULL
        GROUP BY customer_id, shop_id
        HAVING COUNT(*) > 1
    ) OR EXISTS (
        SELECT customer_id, artisan_id
        FROM favorites
        WHERE customer_id IS NOT NULL AND artisan_id IS NOT NULL
        GROUP BY customer_id, artisan_id
        HAVING COUNT(*) > 1
    ) OR EXISTS (
        SELECT artisan_owner_id, product_id
        FROM favorites
        WHERE artisan_owner_id IS NOT NULL AND product_id IS NOT NULL
        GROUP BY artisan_owner_id, product_id
        HAVING COUNT(*) > 1
    ) OR EXISTS (
        SELECT artisan_owner_id, shop_id
        FROM favorites
        WHERE artisan_owner_id IS NOT NULL AND shop_id IS NOT NULL
        GROUP BY artisan_owner_id, shop_id
        HAVING COUNT(*) > 1
    ) OR EXISTS (
        SELECT artisan_owner_id, artisan_id
        FROM favorites
        WHERE artisan_owner_id IS NOT NULL AND artisan_id IS NOT NULL
        GROUP BY artisan_owner_id, artisan_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Favorites migration requires duplicate favorites to be resolved before uniqueness can be enforced.';
    END IF;
END $$;

ALTER TABLE favorites
    ADD CONSTRAINT chk_favorites_single_owner
        CHECK (num_nonnulls(customer_id, artisan_owner_id) = 1),
    ADD CONSTRAINT chk_favorites_single_target
        CHECK (num_nonnulls(product_id, shop_id, artisan_id) = 1);

CREATE UNIQUE INDEX uq_favorites_customer_product
    ON favorites (customer_id, product_id)
    WHERE customer_id IS NOT NULL AND product_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorites_customer_shop
    ON favorites (customer_id, shop_id)
    WHERE customer_id IS NOT NULL AND shop_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorites_customer_artisan
    ON favorites (customer_id, artisan_id)
    WHERE customer_id IS NOT NULL AND artisan_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorites_artisan_owner_product
    ON favorites (artisan_owner_id, product_id)
    WHERE artisan_owner_id IS NOT NULL AND product_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorites_artisan_owner_shop
    ON favorites (artisan_owner_id, shop_id)
    WHERE artisan_owner_id IS NOT NULL AND shop_id IS NOT NULL;

CREATE UNIQUE INDEX uq_favorites_artisan_owner_target_artisan
    ON favorites (artisan_owner_id, artisan_id)
    WHERE artisan_owner_id IS NOT NULL AND artisan_id IS NOT NULL;

CREATE INDEX idx_favorites_customer_created
    ON favorites (customer_id, created_at DESC)
    WHERE customer_id IS NOT NULL;

CREATE INDEX idx_favorites_artisan_owner_created
    ON favorites (artisan_owner_id, created_at DESC)
    WHERE artisan_owner_id IS NOT NULL;
