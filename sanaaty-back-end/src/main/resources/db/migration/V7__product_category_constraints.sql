CREATE UNIQUE INDEX uq_product_categories_root_name
    ON product_categories (lower(btrim(name)))
    WHERE parent_id IS NULL;

CREATE INDEX idx_product_categories_parent
    ON product_categories (parent_id);

CREATE INDEX idx_product_categories_active
    ON product_categories (is_active);
