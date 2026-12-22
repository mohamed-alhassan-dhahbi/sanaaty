ALTER TABLE products
    DROP CONSTRAINT IF EXISTS products_availability_status_check;

UPDATE products
SET availability_status = 'OUT_OF_STOCK'
WHERE availability_status = 'RUPTURE';

ALTER TABLE products
    ADD CONSTRAINT products_availability_status_check
        CHECK (availability_status IN ('IN_STOCK', 'LOW_STOCK', 'ON_ORDER', 'OUT_OF_STOCK'));

CREATE TABLE product_images (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    storage_path VARCHAR(500) NOT NULL,
    original_filename VARCHAR(255),
    content_type VARCHAR(100) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product
    ON product_images(product_id);
