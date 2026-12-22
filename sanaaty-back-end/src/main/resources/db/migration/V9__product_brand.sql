ALTER TABLE products
    ADD COLUMN brand VARCHAR(100);

CREATE INDEX idx_products_catalog_category_price
    ON products (category_id, price_dt);

CREATE INDEX idx_products_catalog_shop
    ON products (shop_id);
