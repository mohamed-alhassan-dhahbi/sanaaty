CREATE TABLE ad_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('PRODUCT', 'SHOP')),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    budget_dt NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (budget_dt >= 0),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'SUSPENDED', 'ENDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ,
    CONSTRAINT chk_ad_campaigns_period CHECK (ends_at > starts_at),
    CONSTRAINT chk_ad_campaigns_target CHECK (
        (target_type = 'PRODUCT' AND product_id IS NOT NULL)
        OR (target_type = 'SHOP' AND product_id IS NULL)
    )
);

CREATE TABLE ad_campaign_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES ad_campaigns(id) ON DELETE CASCADE,
    event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('IMPRESSION', 'CLICK')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ad_campaigns_shop_created
    ON ad_campaigns (shop_id, created_at DESC);

CREATE INDEX idx_ad_campaigns_status_period
    ON ad_campaigns (status, starts_at, ends_at);

CREATE INDEX idx_ad_campaigns_active_product
    ON ad_campaigns (product_id)
    WHERE target_type = 'PRODUCT' AND status = 'ACTIVE';

CREATE INDEX idx_ad_campaign_events_campaign_type
    ON ad_campaign_events (campaign_id, event_type);
