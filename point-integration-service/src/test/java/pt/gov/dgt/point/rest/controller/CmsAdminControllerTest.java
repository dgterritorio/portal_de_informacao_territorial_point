package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.entity.CmsSlot;
import pt.gov.dgt.point.rest.entity.CmsSource;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.CmsPageRepository;
import pt.gov.dgt.point.rest.repository.CmsSettingRepository;
import pt.gov.dgt.point.rest.repository.CmsSlotRepository;
import pt.gov.dgt.point.rest.repository.CmsSourceRepository;
import pt.gov.dgt.point.rest.repository.HelpPageRepository;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.GenericCmsService;

import java.util.*;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for CmsAdminController — admin CMS source and slot management.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = CmsAdminController.class)
@DisplayName("CmsAdminController Tests")
class CmsAdminControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private CmsSourceRepository sourceRepository;

    @MockitoBean
    private CmsSlotRepository slotRepository;

    @MockitoBean
    private GenericCmsService cmsService;

    @MockitoBean
    private RestTemplate restTemplate;

    @MockitoBean
    private CmsPageRepository cmsPageRepository;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    @MockitoBean
    private CmsSettingRepository settingRepository;

    @MockitoBean
    private HelpPageRepository helpPageRepository;

    private CmsSource testSource;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        testSource = CmsSource.builder()
                .id(UUID.fromString("a0000000-0000-0000-0000-000000000001"))
                .name("Test Drupal")
                .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                .baseUrl("http://drupal.test/jsonapi")
                .authType(CmsSource.AuthType.NONE)
                .enabled(true)
                .build();
    }

    // ── Sources ─────────────────────────────────────────────────────────────

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /api/admin/cms/sources — should list sources for admin")
    void shouldListSources() throws Exception {
        when(sourceRepository.findAllByOrderByNameAsc()).thenReturn(List.of(testSource));

        mockMvc.perform(get("/api/admin/cms/sources"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Test Drupal"));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/admin/cms/sources — should reject anonymous user")
    void shouldRejectAnonymousSources() throws Exception {
        mockMvc.perform(get("/api/admin/cms/sources"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("POST /api/admin/cms/sources — should create source")
    void shouldCreateSource() throws Exception {
        CmsSource input = CmsSource.builder()
                .name("New Source")
                .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                .baseUrl("http://new.test/jsonapi")
                .authType(CmsSource.AuthType.NONE)
                .enabled(true)
                .build();

        when(sourceRepository.save(any(CmsSource.class))).thenReturn(
                CmsSource.builder().id(UUID.randomUUID()).name("New Source")
                        .type(CmsSource.CmsSourceType.DRUPAL_JSONAPI)
                        .baseUrl("http://new.test/jsonapi")
                        .authType(CmsSource.AuthType.NONE).enabled(true).build()
        );

        mockMvc.perform(post("/api/admin/cms/sources")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(input)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("New Source"));
    }

    // ── Slots ───────────────────────────────────────────────────────────────

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /api/admin/cms/slots — should list slots for admin")
    void shouldListSlots() throws Exception {
        CmsSlot slot = CmsSlot.builder()
                .id(UUID.randomUUID())
                .slotId("faq").label("FAQ").source(testSource)
                .contentType("node/faq")
                .fieldMapping(Map.of())
                .filterPublished(true).cacheTtlSeconds(300)
                .rendererHint("accordion").enabled(true).build();
        when(slotRepository.findAllByOrderBySlotIdAsc()).thenReturn(List.of(slot));

        mockMvc.perform(get("/api/admin/cms/slots"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slotId").value("faq"));
    }

    // ── Browse Content ──────────────────────────────────────────────────────

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /api/admin/cms/sources/{id}/content — should return paginated items")
    void shouldBrowseSourceContent() throws Exception {
        UUID sourceId = testSource.getId();
        when(sourceRepository.findById(sourceId)).thenReturn(Optional.of(testSource));

        Map<String, Object> drupalResponse = new LinkedHashMap<>();
        List<Map<String, Object>> items = List.of(
                Map.of("type", "node--biografia", "id", "item-1",
                        "attributes", Map.of("title", "John Doe")),
                Map.of("type", "node--biografia", "id", "item-2",
                        "attributes", Map.of("title", "Jane Doe"))
        );
        drupalResponse.put("data", items);
        drupalResponse.put("meta", Map.of("count", 25));

        when(restTemplate.getForObject(anyString(), eq(Map.class))).thenReturn(drupalResponse);

        mockMvc.perform(get("/api/admin/cms/sources/{id}/content", sourceId)
                        .param("contentType", "node/biografia")
                        .param("page", "0")
                        .param("limit", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.total").value(25))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.limit").value(20));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /api/admin/cms/sources/{id}/content — should return 404 for unknown source")
    void shouldReturn404ForUnknownSourceOnBrowse() throws Exception {
        UUID unknownId = UUID.randomUUID();
        when(sourceRepository.findById(unknownId)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/admin/cms/sources/{id}/content", unknownId)
                        .param("contentType", "node/biografia"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /api/admin/cms/sources/{id}/content — should return empty list on external error")
    void shouldReturnEmptyListOnExternalError() throws Exception {
        UUID sourceId = testSource.getId();
        when(sourceRepository.findById(sourceId)).thenReturn(Optional.of(testSource));
        when(restTemplate.getForObject(anyString(), eq(Map.class)))
                .thenThrow(new RuntimeException("Connection refused"));

        mockMvc.perform(get("/api/admin/cms/sources/{id}/content", sourceId)
                        .param("contentType", "node/biografia"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items.length()").value(0))
                .andExpect(jsonPath("$.error").value("Connection refused"));
    }

    // ── Delete Slot ──────────────────────────────────────────────────────────

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("DELETE /api/admin/cms/slots/{id} — should delete slot and invalidate cache")
    void shouldDeleteSlot() throws Exception {
        UUID slotId = UUID.randomUUID();
        CmsSlot slot = CmsSlot.builder()
                .id(slotId)
                .slotId("faq").label("FAQ").source(testSource)
                .contentType("node/faq")
                .fieldMapping(Map.of())
                .filterPublished(true).cacheTtlSeconds(300)
                .rendererHint("accordion").enabled(true).build();

        when(slotRepository.findById(slotId)).thenReturn(Optional.of(slot));
        doNothing().when(slotRepository).delete(slot);

        mockMvc.perform(delete("/api/admin/cms/slots/{id}", slotId).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Slot deleted: faq"))
                .andExpect(jsonPath("$.id").value(slotId.toString()));

        verify(slotRepository).delete(slot);
        verify(cmsService).invalidateCache("faq");
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("DELETE /api/admin/cms/slots/{id} — should return 404 for unknown slot")
    void shouldReturn404WhenDeletingUnknownSlot() throws Exception {
        UUID unknownId = UUID.randomUUID();
        when(slotRepository.findById(unknownId)).thenReturn(Optional.empty());

        mockMvc.perform(delete("/api/admin/cms/slots/{id}", unknownId).with(csrf()))
                .andExpect(status().isNotFound());

        verify(slotRepository, never()).delete(any());
    }

    @Test
    @WithAnonymousUser
    @DisplayName("DELETE /api/admin/cms/slots/{id} — should reject anonymous user")
    void shouldRejectAnonymousDeleteSlot() throws Exception {
        mockMvc.perform(delete("/api/admin/cms/slots/{id}", UUID.randomUUID()).with(csrf()))
                .andExpect(status().isForbidden());
    }
}

