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
                    + ".artisan_opening_hours')")) {
                tables.next();
                assertNotNull(tables.getString(1));
                assertNotNull(tables.getString(2));
                assertNotNull(tables.getString(3));
                assertNotNull(tables.getString(4));
                assertNotNull(tables.getString(5));
                assertNotNull(tables.getString(6));
                assertNotNull(tables.getString(7));
                assertNotNull(tables.getString(8));
            }
            try (ResultSet history = statement.executeQuery(
                    "SELECT MAX(version::integer) FROM " + SCHEMA
                            + ".flyway_schema_history WHERE type = 'SQL' AND success")) {
                history.next();
                assertEquals(5, history.getInt(1));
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
            try (ResultSet passwordHash = statement.executeQuery(
                    "SELECT password_hash FROM " + SCHEMA + ".customers WHERE id = '" + customerId + "'")) {
                assertTrue(passwordHash.next());
                assertEquals("hashed-password", passwordHash.getString(1));
            }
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
