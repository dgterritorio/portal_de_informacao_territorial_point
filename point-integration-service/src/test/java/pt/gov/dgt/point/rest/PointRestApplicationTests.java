package pt.gov.dgt.point.rest;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Integration test for the Spring Boot application context.
 * This test is disabled by default because it requires external services
 * (PostgreSQL, Redis, Keycloak) to be running.
 *
 * To run this test, ensure all required services are available and
 * remove the @Disabled annotation or run with the 'integration' profile.
 */
@Disabled("Requires external services (PostgreSQL, Redis, Keycloak)")
@SpringBootTest
@ActiveProfiles("test")
class PointRestApplicationTests {

    @Test
    void contextLoads() {
        // Test that the Spring context loads successfully
        // This test is disabled because it requires external services
    }
}

