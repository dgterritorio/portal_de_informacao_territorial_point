package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.dto.InfoSystemDetailDto;
import pt.gov.dgt.point.rest.dto.InfoSystemDto;
import pt.gov.dgt.point.rest.dto.InfoSystemNavItemDto;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.InfoSystemService;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration tests for InfoSystemController — the public info-systems endpoint.
 * Tests the public API contract: status codes, Cache-Control headers, lang parameter,
 * anonymous access, and 404 handling.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = InfoSystemController.class)
@DisplayName("InfoSystemController Tests")
class InfoSystemControllerTest {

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

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        systemId = UUID.randomUUID();
    }

    // ── GET /api/info-systems ─────────────────────────────────────────────────

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems — should return 200 with list of menu-enabled systems")
    void shouldReturnMenuSystems() throws Exception {
        List<InfoSystemDto> systems = List.of(
                InfoSystemDto.builder()
                        .id(systemId).slug("snig").acronym("SNIG")
                        .fullName("Sistema Nacional de Informação Geográfica")
                        .menuDescription("Informação geográfica")
                        .menuOrder(0).menuEnabled(true).pageEnabled(true).build()
        );

        when(infoSystemService.getMenuSystems()).thenReturn(systems);

        mockMvc.perform(get("/api/info-systems"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value("snig"))
                .andExpect(jsonPath("$[0].acronym").value("SNIG"))
                .andExpect(jsonPath("$[0].menuEnabled").value(true));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems — should include Cache-Control header")
    void shouldIncludeCacheControlHeader() throws Exception {
        when(infoSystemService.getMenuSystems()).thenReturn(List.of());

        mockMvc.perform(get("/api/info-systems"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=300")))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("must-revalidate")));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems — should return empty array when no systems")
    void shouldReturnEmptyArray() throws Exception {
        when(infoSystemService.getMenuSystems()).thenReturn(List.of());

        mockMvc.perform(get("/api/info-systems"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());
    }

    // ── GET /api/info-systems/{slug} ──────────────────────────────────────────

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should return system detail with nav items")
    void shouldReturnSystemDetail() throws Exception {
        InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                .id(systemId).slug("snig").acronym("SNIG")
                .fullName("Sistema Nacional de Informação Geográfica")
                .navItems(List.of(
                        InfoSystemNavItemDto.builder()
                                .id(UUID.randomUUID()).title("Cartografia")
                                .href("https://cartografia.pt").iconKey("map")
                                .isExternal(true).displayOrder(0).enabled(true)
                                .source("database").build()
                ))
                .build();

        when(infoSystemService.getSystemBySlug("snig", "pt")).thenReturn(detail);

        mockMvc.perform(get("/api/info-systems/snig"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("snig"))
                .andExpect(jsonPath("$.navItems").isArray())
                .andExpect(jsonPath("$.navItems[0].title").value("Cartografia"))
                .andExpect(jsonPath("$.navItems[0].source").value("database"));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should pass lang parameter to service")
    void shouldPassLangParameter() throws Exception {
        InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                .id(systemId).slug("snig").acronym("SNIG").fullName("SNIG")
                .navItems(List.of()).build();

        when(infoSystemService.getSystemBySlug("snig", "en")).thenReturn(detail);

        mockMvc.perform(get("/api/info-systems/snig").param("lang", "en"))
                .andExpect(status().isOk());

        verify(infoSystemService).getSystemBySlug("snig", "en");
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should default lang to 'pt'")
    void shouldDefaultLangToPt() throws Exception {
        InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                .id(systemId).slug("snig").acronym("SNIG").fullName("SNIG")
                .navItems(List.of()).build();

        when(infoSystemService.getSystemBySlug("snig", "pt")).thenReturn(detail);

        mockMvc.perform(get("/api/info-systems/snig"))
                .andExpect(status().isOk());

        verify(infoSystemService).getSystemBySlug("snig", "pt");
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should include Cache-Control header")
    void shouldIncludeCacheControlOnDetail() throws Exception {
        InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                .id(systemId).slug("snig").acronym("SNIG").fullName("SNIG")
                .navItems(List.of()).build();

        when(infoSystemService.getSystemBySlug("snig", "pt")).thenReturn(detail);

        mockMvc.perform(get("/api/info-systems/snig"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=300")));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should return 404 for unknown slug")
    void shouldReturn404ForUnknownSlug() throws Exception {
        when(infoSystemService.getSystemBySlug(eq("unknown"), anyString()))
                .thenThrow(new NoSuchElementException("Info system not found"));

        mockMvc.perform(get("/api/info-systems/unknown"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/info-systems/{slug} — should return merged CMS nav items")
    void shouldReturnMergedCmsNavItems() throws Exception {
        InfoSystemDetailDto detail = InfoSystemDetailDto.builder()
                .id(systemId).slug("snig").acronym("SNIG").fullName("SNIG")
                .navItems(List.of(
                        InfoSystemNavItemDto.builder()
                                .id(UUID.randomUUID()).title("DB Item").href("https://db.pt")
                                .isExternal(true).iconKey("globe").displayOrder(0).enabled(true)
                                .source("database").build(),
                        InfoSystemNavItemDto.builder()
                                .id(null).title("CMS Item").href("https://cms.pt")
                                .isExternal(true).iconKey("link").displayOrder(1).enabled(true)
                                .source("cms").build()
                ))
                .build();

        when(infoSystemService.getSystemBySlug("snig", "pt")).thenReturn(detail);

        mockMvc.perform(get("/api/info-systems/snig"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.navItems").isArray())
                .andExpect(jsonPath("$.navItems.length()").value(2))
                .andExpect(jsonPath("$.navItems[0].source").value("database"))
                .andExpect(jsonPath("$.navItems[1].source").value("cms"))
                .andExpect(jsonPath("$.navItems[1].id").isEmpty());
    }
}