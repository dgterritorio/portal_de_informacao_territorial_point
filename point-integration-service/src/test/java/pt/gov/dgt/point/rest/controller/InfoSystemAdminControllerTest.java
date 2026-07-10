package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.dto.InfoSystemNavItemDto;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.InfoSystemService;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests for InfoSystemAdminController — admin CRUD for info systems.
 * Tests authentication/authorization, system CRUD, nav item CRUD, and reorder operations.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = InfoSystemAdminController.class)
@DisplayName("InfoSystemAdminController Tests")
class InfoSystemAdminControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private InfoSystemService infoSystemService;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private UUID systemId;
    private UUID navItemId;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        systemId = UUID.randomUUID();
        navItemId = UUID.randomUUID();
    }

    // ── Authentication & Authorization ───────────────────────────────────────

    @Nested
    @DisplayName("Authentication & Authorization")
    class AuthTests {

        @Test
        @WithAnonymousUser
        @DisplayName("GET /api/admin/info-systems — should return 403 for anonymous user")
        void shouldReturn403ForAnonymousOnList() throws Exception {
            mockMvc.perform(get("/api/admin/info-systems"))
                    .andExpect(status().isForbidden());
        }

        @Test
        @WithMockUser(roles = "ADMIN")
        @DisplayName("GET /api/admin/info-systems — should return 200 for ADMIN user")
        void shouldReturn200ForAdminOnList() throws Exception {
            when(infoSystemService.getAllSystems()).thenReturn(List.of());

            mockMvc.perform(get("/api/admin/info-systems"))
                    .andExpect(status().isOk());
        }

        @Test
        @WithMockUser(roles = "EDITOR")
        @DisplayName("GET /api/admin/info-systems — should return 200 for EDITOR user")
        void shouldReturn200ForEditorOnList() throws Exception {
            when(infoSystemService.getAllSystems()).thenReturn(List.of());

            mockMvc.perform(get("/api/admin/info-systems"))
                    .andExpect(status().isOk());
        }
    }

    // ── System CRUD ───────────────────────────────────────────────────────────

    @Nested
    @DisplayName("System CRUD")
    @WithMockUser(roles = "ADMIN")
    class SystemCrudTests {

        @Test
        @DisplayName("GET /api/admin/info-systems — should return list of all systems")
        void shouldReturnAllSystems() throws Exception {
            List<InfoSystemDto> systems = List.of(
                    InfoSystemDto.builder().id(systemId).slug("snig").acronym("SNIG")
                            .fullName("SNIG").menuOrder(0).menuEnabled(true).pageEnabled(true).build()
            );
            when(infoSystemService.getAllSystems()).thenReturn(systems);

            mockMvc.perform(get("/api/admin/info-systems"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].slug").value("snig"))
                    .andExpect(jsonPath("$[0].acronym").value("SNIG"));
        }

        @Test
        @DisplayName("GET /api/admin/info-systems/{id} — should return system detail")
        void shouldReturnSystemDetail() throws Exception {
            InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                    .id(systemId).slug("snig").acronym("SNIG").fullName("SNIG")
                    .navItems(List.of()).build();
            when(infoSystemService.getSystemById(systemId)).thenReturn(detail);

            mockMvc.perform(get("/api/admin/info-systems/{id}", systemId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.slug").value("snig"));
        }

        @Test
        @DisplayName("GET /api/admin/info-systems/{id} — should return 404 for unknown ID")
        void shouldReturn404ForUnknownId() throws Exception {
            UUID unknownId = UUID.randomUUID();
            when(infoSystemService.getSystemById(unknownId)).thenThrow(new NoSuchElementException("Not found"));

            mockMvc.perform(get("/api/admin/info-systems/{id}", unknownId))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("POST /api/admin/info-systems — should create a new system")
        void shouldCreateSystem() throws Exception {
            InfoSystemDetailDto request = InfoSystemDetailDto.builder()
                    .slug("new-sys").acronym("NEW").fullName("New System").build();
            InfoSystemDetailDto response = InfoSystemDetailDto.builder()
                    .id(systemId).slug("new-sys").acronym("NEW").fullName("New System")
                    .navItems(List.of()).build();

            when(infoSystemService.createSystem(any(InfoSystemDetailDto.class))).thenReturn(response);

            mockMvc.perform(post("/api/admin/info-systems")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.slug").value("new-sys"));
        }

        @Test
        @DisplayName("POST /api/admin/info-systems — should return 409 for duplicate slug")
        void shouldReturn409ForDuplicateSlug() throws Exception {
            InfoSystemDetailDto request = InfoSystemDetailDto.builder()
                    .slug("existing-slug").acronym("EX").fullName("Existing").build();

            when(infoSystemService.createSystem(any(InfoSystemDetailDto.class)))
                    .thenThrow(new IllegalArgumentException("Slug already exists: existing-slug"));

            mockMvc.perform(post("/api/admin/info-systems")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isConflict());
        }

        @Test
        @DisplayName("PUT /api/admin/info-systems/{id} — should update a system")
        void shouldUpdateSystem() throws Exception {
            InfoSystemDetailDto request = InfoSystemDetailDto.builder()
                    .acronym("UPD").fullName("Updated System").build();
            InfoSystemDetailDto response = InfoSystemDetailDto.builder()
                    .id(systemId).slug("snig").acronym("UPD").fullName("Updated System")
                    .navItems(List.of()).build();

            when(infoSystemService.updateSystem(eq(systemId), any(InfoSystemDetailDto.class))).thenReturn(response);

            mockMvc.perform(put("/api/admin/info-systems/{id}", systemId)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.acronym").value("UPD"));
        }

        @Test
        @DisplayName("PUT /api/admin/info-systems/{id} — should return 404 for unknown ID")
        void shouldReturn404ForUpdateUnknownId() throws Exception {
            UUID unknownId = UUID.randomUUID();
            InfoSystemDetailDto request = InfoSystemDetailDto.builder().acronym("UPD").build();

            when(infoSystemService.updateSystem(eq(unknownId), any(InfoSystemDetailDto.class)))
                    .thenThrow(new NoSuchElementException("Not found"));

            mockMvc.perform(put("/api/admin/info-systems/{id}", unknownId)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("DELETE /api/admin/info-systems/{id} — should delete a system")
        void shouldDeleteSystem() throws Exception {
            doNothing().when(infoSystemService).deleteSystem(systemId);

            mockMvc.perform(delete("/api/admin/info-systems/{id}", systemId)
                            .with(csrf()))
                    .andExpect(status().isNoContent());
        }

        @Test
        @DisplayName("DELETE /api/admin/info-systems/{id} — should return 404 for unknown ID")
        void shouldReturn404ForDeleteUnknownId() throws Exception {
            UUID unknownId = UUID.randomUUID();
            doThrow(new NoSuchElementException("Not found")).when(infoSystemService).deleteSystem(unknownId);

            mockMvc.perform(delete("/api/admin/info-systems/{id}", unknownId)
                            .with(csrf()))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("POST /api/admin/info-systems/reorder — should reorder systems")
        void shouldReorderSystems() throws Exception {
            List<UUID> orderedIds = List.of(systemId, UUID.randomUUID());
            doNothing().when(infoSystemService).reorderSystems(anyList());

            mockMvc.perform(post("/api/admin/info-systems/reorder")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(orderedIds)))
                    .andExpect(status().isOk());
        }
    }

    // ── Nav Item CRUD ──────────────────────────────────────────────────────────

    @Nested
    @DisplayName("Nav Item CRUD")
    @WithMockUser(roles = "ADMIN")
    class NavItemCrudTests {

        @Test
        @DisplayName("GET /api/admin/info-systems/{systemId}/nav-items — should return nav items")
        void shouldReturnNavItems() throws Exception {
            List<InfoSystemNavItemDto> items = List.of(
                    InfoSystemNavItemDto.builder()
                            .id(navItemId).title("Cartografia").href("https://cartografia.pt")
                            .isExternal(true).iconKey("map").displayOrder(0).enabled(true)
                            .source("database").build()
            );
            when(infoSystemService.getNavItems(systemId)).thenReturn(items);

            mockMvc.perform(get("/api/admin/info-systems/{systemId}/nav-items", systemId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].title").value("Cartografia"))
                    .andExpect(jsonPath("$[0].source").value("database"));
        }

        @Test
        @DisplayName("GET /api/admin/info-systems/{systemId}/nav-items — should return 404 for unknown system")
        void shouldReturn404ForNavItemsUnknownSystem() throws Exception {
            UUID unknownId = UUID.randomUUID();
            when(infoSystemService.getNavItems(unknownId)).thenThrow(new NoSuchElementException("Not found"));

            mockMvc.perform(get("/api/admin/info-systems/{systemId}/nav-items", unknownId))
                    .andExpect(status().isNotFound());
        }

        @Test
        @DisplayName("POST /api/admin/info-systems/{systemId}/nav-items — should create nav item")
        void shouldCreateNavItem() throws Exception {
            InfoSystemNavItemDto request = InfoSystemNavItemDto.builder()
                    .title("New Link").href("https://new.pt").iconKey("link")
                    .isExternal(true).displayOrder(1).enabled(true).build();
            InfoSystemNavItemDto response = InfoSystemNavItemDto.builder()
                    .id(navItemId).title("New Link").href("https://new.pt").iconKey("link")
                    .isExternal(true).displayOrder(1).enabled(true).source("database").build();

            when(infoSystemService.createNavItem(eq(systemId), any(InfoSystemNavItemDto.class))).thenReturn(response);

            mockMvc.perform(post("/api/admin/info-systems/{systemId}/nav-items", systemId)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.title").value("New Link"));
        }

        @Test
        @DisplayName("PUT /api/admin/info-systems/{systemId}/nav-items/{navItemId} — should update nav item")
        void shouldUpdateNavItem() throws Exception {
            InfoSystemNavItemDto request = InfoSystemNavItemDto.builder()
                    .title("Updated Title").build();
            InfoSystemNavItemDto response = InfoSystemNavItemDto.builder()
                    .id(navItemId).title("Updated Title").href("https://cartografia.pt")
                    .isExternal(true).iconKey("map").displayOrder(0).enabled(true).source("database").build();

            when(infoSystemService.updateNavItem(eq(systemId), eq(navItemId), any(InfoSystemNavItemDto.class)))
                    .thenReturn(response);

            mockMvc.perform(put("/api/admin/info-systems/{systemId}/nav-items/{navItemId}", systemId, navItemId)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.title").value("Updated Title"));
        }

        @Test
        @DisplayName("DELETE /api/admin/info-systems/{systemId}/nav-items/{navItemId} — should delete nav item")
        void shouldDeleteNavItem() throws Exception {
            doNothing().when(infoSystemService).deleteNavItem(systemId, navItemId);

            mockMvc.perform(delete("/api/admin/info-systems/{systemId}/nav-items/{navItemId}", systemId, navItemId)
                            .with(csrf()))
                    .andExpect(status().isNoContent());
        }

        @Test
        @DisplayName("POST /api/admin/info-systems/{systemId}/nav-items/reorder — should reorder nav items")
        void shouldReorderNavItems() throws Exception {
            List<UUID> orderedIds = List.of(navItemId);
            doNothing().when(infoSystemService).reorderNavItems(eq(systemId), anyList());

            mockMvc.perform(post("/api/admin/info-systems/{systemId}/nav-items/reorder", systemId)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(orderedIds)))
                    .andExpect(status().isOk());
        }
    }
}