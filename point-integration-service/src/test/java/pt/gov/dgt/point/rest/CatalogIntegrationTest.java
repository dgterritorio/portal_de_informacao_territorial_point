package pt.gov.dgt.point.rest;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests for the Catalog functionality.
 * 
 * These tests require external services (PostgreSQL, Redis, Keycloak) to be running.
 * They are disabled by default and should be run manually when the full environment is available.
 * 
 * To run these tests:
 * 1. Start all required services (PostgreSQL, Redis, Keycloak)
 * 2. Remove the @Disabled annotation or run with: mvn test -Dtest=CatalogIntegrationTest
 */
@Disabled("Requires external services (PostgreSQL, Redis, Keycloak)")
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("Catalog Integration Tests")
class CatalogIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    // ============================================
    // PUBLIC CATALOG ENDPOINT TESTS
    // ============================================

    @Test
    @DisplayName("Should search catalog entries - end-to-end")
    void shouldSearchCatalogEntriesEndToEnd() throws Exception {
        mockMvc.perform(get("/api/catalog/search")
                        .param("query", "certidão")
                        .param("persona", "PUBLIC")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON));
    }

    @Test
    @DisplayName("Should get all labels - end-to-end")
    void shouldGetAllLabelsEndToEnd() throws Exception {
        mockMvc.perform(get("/api/catalog/labels")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON));
    }

    @Test
    @DisplayName("Should get catalog entries by label - end-to-end")
    void shouldGetEntriesByLabelEndToEnd() throws Exception {
        mockMvc.perform(get("/api/catalog/by-label/Certidões")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON));
    }

    // ============================================
    // ADMIN CATALOG ENDPOINT TESTS
    // ============================================

    @Test
    @DisplayName("Should get all catalog entries as admin - end-to-end")
    void shouldGetAllEntriesAsAdminEndToEnd() throws Exception {
        mockMvc.perform(get("/api/admin/catalog")
                        .with(jwt().jwt(jwt -> jwt
                                .claim("preferred_username", "admin")
                                .claim("sub", "admin-uuid")
                                .claim("realm_access", "{\"roles\":[\"ADMIN\"]}")))
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Should create catalog entry as admin - end-to-end")
    void shouldCreateCatalogEntryAsAdminEndToEnd() throws Exception {
        String requestBody = """
                {
                    "searchTerm": "integration-test-entry",
                    "label": "Test Label",
                    "persona": "PUBLIC",
                    "link": "https://example.com/test",
                    "description": "Integration test entry",
                    "displayOrder": 999,
                    "isActive": true,
                    "language": "pt",
                    "tags": ["test", "integration"]
                }
                """;

        mockMvc.perform(post("/api/admin/catalog")
                        .with(jwt().jwt(jwt -> jwt
                                .claim("preferred_username", "admin")
                                .claim("sub", "admin-uuid")
                                .claim("realm_access", "{\"roles\":[\"ADMIN\"]}")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andDo(print())
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("Should deny access to admin endpoints without authentication - end-to-end")
    void shouldDenyAccessWithoutAuthEndToEnd() throws Exception {
        mockMvc.perform(get("/api/admin/catalog")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Should filter catalog entries by persona - end-to-end")
    void shouldFilterByPersonaEndToEnd() throws Exception {
        mockMvc.perform(get("/api/catalog/search")
                        .param("query", "")
                        .param("persona", "RESEARCHER")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON));
    }

    @Test
    @DisplayName("Should filter catalog entries by language - end-to-end")
    void shouldFilterByLanguageEndToEnd() throws Exception {
        mockMvc.perform(get("/api/catalog/search")
                        .param("query", "dados")
                        .param("language", "pt")
                        .contentType(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON));
    }
}

