package com.sanaaty.sanaaty_back_end.db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;

class DatabaseMigrationTest {

    private static final String SCHEMA = "sanaaty_migration_test_" + UUID.randomUUID().toString().replace("-", "");
    private static PostgreSQLContainer<?> postgres;
    private static String jdbcUrl;
    private static String username;
    private static String password;

    @BeforeAll
    static void setUpDatabase() throws Exception {
        jdbcUrl = System.getenv("TEST_DATABASE_URL");
        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            postgres = new PostgreSQLContainer<>("postgres:16-alpine");
            postgres.start();
            jdbcUrl = postgres.getJdbcUrl();
            username = postgres.getUsername();
            password = postgres.getPassword();
        } else {
            username = System.getenv("TEST_DATABASE_USERNAME");
            password = System.getenv("TEST_DATABASE_PASSWORD");
            if (username == null) {
                throw new IllegalStateException("Set TEST_DATABASE_USERNAME with TEST_DATABASE_URL.");
            }
            password = password == null ? "" : password;
        }

        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("CREATE SCHEMA " + SCHEMA);
        }
    }

    @AfterAll
    static void tearDownDatabase() throws Exception {
        if (jdbcUrl != null) {
            try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
                statement.execute("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE");
            }
        }
        if (postgres != null) {
            postgres.stop();
        }
    }

    @BeforeEach
    void resetSchema() throws Exception {
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("DROP SCHEMA " + SCHEMA + " CASCADE");
            statement.execute("CREATE SCHEMA " + SCHEMA);
        }
    }

    @Test
    void appliesInitialMigrationToAnEmptyDatabase() throws Exception {
        flyway().migrate();

        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            try (ResultSet tables = statement.executeQuery(
                    "SELECT to_regclass('" + SCHEMA + ".customers'), to_regclass('" + SCHEMA
                            + ".artisans'), to_regclass('" + SCHEMA + ".trades'), "
                    + "to_regclass('" + SCHEMA + ".products'), to_regclass('" + SCHEMA
                    + ".artisan_specialties'), to_regclass('" + SCHEMA
                    + ".artisan_services'), to_regclass('" + SCHEMA
                    + ".artisan_service_areas'), to_regclass('" + SCHEMA
                    + ".artisan_opening_hours'), to_regclass('" + SCHEMA
                    + ".product_images')")) {
                tables.next();
                assertNotNull(tables.getString(1));
                assertNotNull(tables.getString(2));
                assertNotNull(tables.getString(3));
                assertNotNull(tables.getString(4));
                assertNotNull(tables.getString(5));
                assertNotNull(tables.getString(6));
                assertNotNull(tables.getString(7));
                assertNotNull(tables.getString(8));
                assertNotNull(tables.getString(9));
            }
            try (ResultSet history = statement.executeQuery(
                    "SELECT MAX(version::integer) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND success")) {
                history.next();
                assertEquals(14, history.getInt(1));
            }
            try (ResultSet passwordColumn = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'customers' AND column_name = 'password_hash'")) {
                passwordColumn.next();
                assertEquals(1, passwordColumn.getInt(1));
            }
            try (ResultSet verificationColumn = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'customers' AND column_name = 'email_verified'")) {
                verificationColumn.next();
                assertEquals(1, verificationColumn.getInt(1));
            }
            try (ResultSet requestColumns = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'service_requests' "
                            + "AND column_name IN ('location_city', 'location_area', "
                            + "'location_directions', 'preferred_start_date', 'preferred_end_date')")) {
                requestColumns.next();
                assertEquals(5, requestColumns.getInt(1));
            }
            try (ResultSet brandColumn = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'products' AND column_name = 'brand'")) {
                brandColumn.next();
                assertEquals(1, brandColumn.getInt(1));
            }
            try (ResultSet favoriteOwnerColumn = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'favorites' AND column_name = 'artisan_owner_id'")) {
                favoriteOwnerColumn.next();
                assertEquals(1, favoriteOwnerColumn.getInt(1));
            }
            try (ResultSet favoriteConstraints = statement.executeQuery(
                    "SELECT COUNT(*) FROM pg_constraint "
                            + "WHERE connamespace = '" + SCHEMA + "'::regnamespace "
                            + "AND conname IN ('chk_favorites_single_owner', 'chk_favorites_single_target')")) {
                favoriteConstraints.next();
                assertEquals(2, favoriteConstraints.getInt(1));
            }
        }
    }

    @Test
    void baselinesAnExistingDatabaseWithoutChangingItsData() throws Exception {
        flyway("1").migrate();

        UUID customerId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".customers (id, first_name, last_name, \"password-hash\", phone) "
                    + "VALUES ('" + customerId + "', 'Legacy', 'Customer', 'hashed-password', 'legacy-phone')");
            statement.execute("DROP TABLE " + SCHEMA + ".flyway_schema_history");
        }

        flyway().migrate();

        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            try (ResultSet customer = statement.executeQuery(
                    "SELECT phone FROM " + SCHEMA + ".customers WHERE id = '" + customerId + "'")) {
                assertTrue(customer.next());
                assertEquals("legacy-phone", customer.getString(1));
            }
            try (ResultSet products = statement.executeQuery(
                    "SELECT to_regclass('" + SCHEMA + ".products')")) {
                products.next();
                assertNotNull(products.getString(1));
            }
            try (ResultSet history = statement.executeQuery(
                    "SELECT version FROM " + SCHEMA + ".flyway_schema_history WHERE type = 'BASELINE'")) {
                assertTrue(history.next());
                assertEquals("1", history.getString(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '3'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '4'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '5'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '6'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '7'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '8'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '9'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet migration = statement.executeQuery(
                    "SELECT COUNT(*) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND version = '10'")) {
                migration.next();
                assertEquals(1, migration.getInt(1));
            }
            try (ResultSet passwordHash = statement.executeQuery(
                    "SELECT password_hash FROM " + SCHEMA + ".customers WHERE id = '" + customerId + "'")) {
                assertTrue(passwordHash.next());
                assertEquals("hashed-password", passwordHash.getString(1));
            }
        }
    }

    @Test
    void migratesLegacyRuptureProductsToOutOfStock() throws Exception {
        flyway("7").migrate();

        UUID categoryId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".product_categories (id, name) VALUES ('" + categoryId + "', 'Legacy category')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".products (id, category_id, name, price_dt, condition, availability_status) "
                    + "VALUES ('" + productId + "', '" + categoryId
                    + "', 'Legacy product', 10.00, 'NEUF', 'RUPTURE')");
        }

        flyway().migrate();

        try (Connection connection = openConnection(); Statement statement = connection.createStatement();
                ResultSet product = statement.executeQuery(
                        "SELECT availability_status FROM " + SCHEMA
                                + ".products WHERE id = '" + productId + "'")) {
            assertTrue(product.next());
            assertEquals("OUT_OF_STOCK", product.getString(1));
        }
    }

    @Test
    void productStatusesRemainIndependent() throws Exception {
        flyway().migrate();

        UUID categoryId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".product_categories (id, name) VALUES ('" + categoryId + "', 'Status category')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".products (id, category_id, name, price_dt, condition, publication_status, "
                    + "availability_status, moderation_status) VALUES ('" + productId + "', '"
                    + categoryId + "', 'Status product', 10.00, 'NEUF', 'PAUSED', "
                    + "'LOW_STOCK', 'UNDER_REVIEW')");
            statement.execute("UPDATE " + SCHEMA
                    + ".products SET publication_status = 'ACTIVE' WHERE id = '" + productId + "'");
        }

        try (Connection connection = openConnection(); Statement statement = connection.createStatement();
                ResultSet product = statement.executeQuery(
                        "SELECT publication_status, availability_status, moderation_status FROM "
                                + SCHEMA + ".products WHERE id = '" + productId + "'")) {
            assertTrue(product.next());
            assertEquals("ACTIVE", product.getString(1));
            assertEquals("LOW_STOCK", product.getString(2));
            assertEquals("UNDER_REVIEW", product.getString(3));
        }
    }

    @Test
    void enforcesReportConstraintsAndAllowsArtisanReporters() throws Exception {
        flyway().migrate();

        UUID artisanId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".artisans (id, first_name, last_name, password_hash, phone) "
                    + "VALUES ('" + artisanId + "', 'Sami', 'Reporter', 'hash', '+21620111222')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".reports (reporter_artisan_id, target_type, target_id, reason, details) "
                    + "VALUES ('" + artisanId + "', 'PRODUCT', '" + targetId
                    + "', 'OTHER', 'Suspicious listing')");

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".reports (reporter_artisan_id, target_type, target_id, reason, details) "
                            + "VALUES ('" + artisanId + "', 'PRODUCT', '" + targetId
                            + "', 'SPAM', NULL)"));

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".reports (reporter_artisan_id, target_type, target_id, reason, details) "
                            + "VALUES ('" + artisanId + "', 'SHOP', '" + UUID.randomUUID()
                            + "', 'OTHER', '   ')"));

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".reports (reporter_artisan_id, target_type, target_id, reason) "
                            + "VALUES ('" + artisanId + "', 'SHOP', '" + UUID.randomUUID()
                            + "', 'INVALID_REASON')"));

            statement.execute("UPDATE " + SCHEMA + ".reports SET status = 'RESOLVED' "
                    + "WHERE reporter_artisan_id = '" + artisanId + "' AND target_id = '" + targetId + "'");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".reports (reporter_artisan_id, target_type, target_id, reason) "
                    + "VALUES ('" + artisanId + "', 'PRODUCT', '" + targetId + "', 'SCAM_OR_FRAUD')");
        }
    }

    @Test
    void appliesModerationAndAuditLogMigration() throws Exception {
        flyway().migrate();

        UUID adminId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            try (ResultSet table = statement.executeQuery(
                    "SELECT to_regclass('" + SCHEMA + ".admin_audit_logs')")) {
                assertTrue(table.next());
                assertNotNull(table.getString(1));
            }
            try (ResultSet columns = statement.executeQuery(
                    "SELECT COUNT(*) FROM information_schema.columns "
                            + "WHERE table_schema = '" + SCHEMA
                            + "' AND table_name = 'reports' "
                            + "AND column_name IN ('admin_note', 'handled_by_admin_id', 'updated_at')")) {
                columns.next();
                assertEquals(3, columns.getInt(1));
            }

            statement.execute("INSERT INTO " + SCHEMA
                    + ".admins (id, first_name, last_name, password_hash, phone) "
                    + "VALUES ('" + adminId + "', 'Admin', 'One', 'hash', '+21699000111')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".admin_audit_logs (admin_id, action, target_type, target_id, note) "
                    + "VALUES ('" + adminId + "', 'PRODUCT_HIDDEN', 'PRODUCT', '" + targetId + "', 'Test')");

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".admin_audit_logs (admin_id, action, target_type, target_id) "
                            + "VALUES ('" + adminId + "', 'INVALID', 'UNKNOWN', '" + targetId + "')"));
        }
    }

    @Test
    void storesAndSyncsPostgisProfessionalLocations() throws Exception {
        flyway().migrate();

        UUID artisanId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();
        UUID shopId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".artisans (id, first_name, last_name, password_hash, phone, latitude, longitude) "
                    + "VALUES ('" + artisanId + "', 'Amira', 'Geo', 'hash', '+21620111333', 36.8065, 10.1815)");

            try (ResultSet point = statement.executeQuery(
                    "SELECT ST_Y(location::geometry), ST_X(location::geometry) FROM "
                            + SCHEMA + ".artisans WHERE id = '" + artisanId + "'")) {
                assertTrue(point.next());
                assertEquals(36.8065, point.getDouble(1), 0.00001);
                assertEquals(10.1815, point.getDouble(2), 0.00001);
            }

            statement.execute("INSERT INTO " + SCHEMA
                    + ".customers (id, first_name, last_name, password_hash, phone) "
                    + "VALUES ('" + customerId + "', 'Youssef', 'Shop', 'hash', '+21620111444')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".shops (id, owner_customer_id, trade_name, address, public_address, city, latitude, longitude) "
                    + "VALUES ('" + shopId + "', '" + customerId
                    + "', 'Atelier Geo', 'Private 12 Rue', 'Centre Ville', 'Tunis', 35.8256, 10.63699)");

            try (ResultSet shopPoint = statement.executeQuery(
                    "SELECT public_address, ST_Y(location::geometry), ST_X(location::geometry) FROM "
                            + SCHEMA + ".shops WHERE id = '" + shopId + "'")) {
                assertTrue(shopPoint.next());
                assertEquals("Centre Ville", shopPoint.getString(1));
                assertEquals(35.8256, shopPoint.getDouble(2), 0.00001);
                assertEquals(10.63699, shopPoint.getDouble(3), 0.00001);
            }

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".artisans (first_name, last_name, password_hash, phone, latitude, longitude) "
                            + "VALUES ('Bad', 'Pair', 'hash', '+21620111555', 36.8, NULL)"));

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".artisans (first_name, last_name, password_hash, phone, latitude, longitude) "
                            + "VALUES ('Bad', 'Lat', 'hash', '+21620111666', 95.0, 10.0)"));
        }
    }

    @Test
    void enforcesSponsoredCampaignConstraints() throws Exception {
        flyway().migrate();

        UUID customerId = UUID.randomUUID();
        UUID shopId = UUID.randomUUID();
        UUID campaignId = UUID.randomUUID();
        try (Connection connection = openConnection(); Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO " + SCHEMA
                    + ".customers (id, first_name, last_name, password_hash, phone) "
                    + "VALUES ('" + customerId + "', 'Pub', 'Owner', 'hash', '+21624111222')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".shops (id, owner_customer_id, trade_name, city) "
                    + "VALUES ('" + shopId + "', '" + customerId + "', 'Shop Pub', 'Tunis')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".ad_campaigns (id, shop_id, target_type, title, budget_dt, starts_at, ends_at) "
                    + "VALUES ('" + campaignId + "', '" + shopId
                    + "', 'SHOP', 'Pilot', 0.00, now(), now() + interval '7 days')");
            statement.execute("INSERT INTO " + SCHEMA
                    + ".ad_campaign_events (campaign_id, event_type) VALUES ('" + campaignId + "', 'IMPRESSION')");

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".ad_campaigns (shop_id, target_type, product_id, title, budget_dt, starts_at, ends_at) "
                            + "VALUES ('" + shopId + "', 'PRODUCT', NULL, 'Bad Target', 0.00, now(), now() + interval '1 day')"));

            org.junit.jupiter.api.Assertions.assertThrows(
                    java.sql.SQLException.class,
                    () -> statement.execute("INSERT INTO " + SCHEMA
                            + ".ad_campaigns (shop_id, target_type, title, budget_dt, starts_at, ends_at) "
                            + "VALUES ('" + shopId + "', 'SHOP', 'Bad Dates', 0.00, now(), now() - interval '1 day')"));
        }
    }

    private static Flyway flyway() {
        return flyway(null);
    }

    private static Flyway flyway(String targetVersion) {
        var configuration = Flyway.configure()
                .dataSource(jdbcUrl, username, password)
                .schemas(SCHEMA)
                .defaultSchema(SCHEMA)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("1");
        if (targetVersion != null) {
            configuration.target(targetVersion);
        }
        return configuration.load();
    }

    private static Connection openConnection() throws Exception {
        return DriverManager.getConnection(jdbcUrl, username, password);
    }
}
