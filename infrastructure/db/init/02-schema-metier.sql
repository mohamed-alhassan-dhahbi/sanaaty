-- Legacy schema snapshot retained for reference.
-- New databases are managed by sanaaty-back-end/src/main/resources/db/migration.
-- This file is intentionally not mounted by docker-compose.
-- ============================================================
-- 02-schema-metier.sql
-- Schéma métier Sana3ty (MVP)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Métiers et spécialités
CREATE TABLE IF NOT EXISTS trades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS specialties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id),
    name VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_specialty_trade_name UNIQUE (trade_id, name)
);

-- 2. Profils boutiques (liés à un client)
CREATE TABLE IF NOT EXISTS shops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_customer_id UUID NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    seller_type VARCHAR(20) NOT NULL DEFAULT 'BOUTIQUE' CHECK (seller_type IN ('ARTISAN', 'BOUTIQUE')),
    trade_name VARCHAR(200) NOT NULL,
    description TEXT,
    address VARCHAR(255),
    city VARCHAR(100),
    phone VARCHAR(20),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('UNVERIFIED','PENDING','VERIFIED','REJECTED','SUSPENDED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Catégories produits
CREATE TABLE IF NOT EXISTS product_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID REFERENCES product_categories(id),
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_category_parent_name UNIQUE (parent_id, name)
);

-- 4. Produits
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    seller_artisan_id UUID REFERENCES artisans(id) ON DELETE SET NULL,
    shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
    category_id UUID NOT NULL REFERENCES product_categories(id),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price_dt NUMERIC(12,2) NOT NULL CHECK (price_dt >= 0),
    condition VARCHAR(20) NOT NULL CHECK (condition IN ('NEUF', 'OCCASION')),
    publication_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (publication_status IN ('ACTIVE','PAUSED','SOLD','HIDDEN','DELETED')),
    availability_status VARCHAR(20) NOT NULL DEFAULT 'IN_STOCK' CHECK (availability_status IN ('IN_STOCK','LOW_STOCK','ON_ORDER','RUPTURE')),
    moderation_status VARCHAR(20) NOT NULL DEFAULT 'NORMAL' CHECK (moderation_status IN ('NORMAL','REPORTED','UNDER_REVIEW','REJECTED')),
    is_sponsored BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Demandes de service
CREATE TABLE IF NOT EXISTS service_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id),
    artisan_id UUID NOT NULL REFERENCES artisans(id),
    title VARCHAR(200),
    description TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','CONSULTED','ACCEPTED','REFUSED','CLOSED','CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Favoris
CREATE TABLE IF NOT EXISTS favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
    artisan_id UUID REFERENCES artisans(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Signalements
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_customer_id UUID NOT NULL REFERENCES customers(id),
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('PRODUCT','SHOP','ARTISAN')),
    target_id UUID NOT NULL,
    reason VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_REVIEW','RESOLVED','REJECTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
