package pt.gov.dgt.point.rest.controller;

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
import pt.gov.dgt.point.rest.entity.CmsPage;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.CmsPageRepository;
import pt.gov.dgt.point.rest.service.ApiMetricService;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for {@link CmsPageController} — public CMS page registry endpoints.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = CmsPageController.class)
@DisplayName("CmsPageController Tests")
class CmsPageControllerTest {

    private static final String BASE_URL            = "/api/cms/pages";
    private static final String BY_PATH_URL         = BASE_URL + "/by-path";
    private static final String SLUG_QUEM_SOMOS     = "dgt/quem-somos";
    private static final String SLUG_UNKNOWN        = "dgt/unknown-page";
    private static final String SLOT_BIOGRAFIAS     = "dgt-quem-somos-biografias";
    private static final String PAGE_TITLE_QUEM     = "Quem Somos";
    private static final String NAV_LABEL_QUEM      = "Quem Somos";
    private static final String ITEM_ID_DRUPAL      = "abc12345-6789-def0-1234-567890abcdef";

    @Autowired
    private MockMvc mockMvc;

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

    private CmsPage quemSomosPage;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        quemSomosPage = CmsPage.builder()
                .id(UUID.fromString("c0000000-0000-0000-0000-000000000001"))
                .slug(SLUG_QUEM_SOMOS)
                .pageTitle(PAGE_TITLE_QUEM)
                .slotId(SLOT_BIOGRAFIAS)
                .navLabel(NAV_LABEL_QUEM)
                .navOrder(10)
                .navEnabled(true)
                .enabled(true)
                .build();
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages returns nav-enabled pages ordered by navOrder")
    void shouldReturnNavPages() throws Exception {
        when(cmsPageRepository.findByNavEnabledTrueAndEnabledTrueOrderByNavOrderAsc())
                .thenReturn(List.of(quemSomosPage));

        mockMvc.perform(get(BASE_URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].slug").value(SLUG_QUEM_SOMOS))
                .andExpect(jsonPath("$[0].pageTitle").value(PAGE_TITLE_QUEM))
                .andExpect(jsonPath("$[0].slotId").value(SLOT_BIOGRAFIAS))
                .andExpect(jsonPath("$[0].navEnabled").value(true))
                .andExpect(jsonPath("$[0].navOrder").value(10));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages returns empty list when no nav pages exist")
    void shouldReturnEmptyListWhenNoNavPages() throws Exception {
        when(cmsPageRepository.findByNavEnabledTrueAndEnabledTrueOrderByNavOrderAsc())
                .thenReturn(List.of());

        mockMvc.perform(get(BASE_URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages/by-path returns page for known slug")
    void shouldReturnPageByKnownSlug() throws Exception {
        when(cmsPageRepository.findBySlugAndEnabledTrue(SLUG_QUEM_SOMOS))
                .thenReturn(Optional.of(quemSomosPage));

        mockMvc.perform(get(BY_PATH_URL).param("slug", SLUG_QUEM_SOMOS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value(SLUG_QUEM_SOMOS))
                .andExpect(jsonPath("$.pageTitle").value(PAGE_TITLE_QUEM))
                .andExpect(jsonPath("$.slotId").value(SLOT_BIOGRAFIAS));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages/by-path returns 404 for unknown slug")
    void shouldReturn404ForUnknownSlug() throws Exception {
        when(cmsPageRepository.findBySlugAndEnabledTrue(SLUG_UNKNOWN))
                .thenReturn(Optional.empty());

        mockMvc.perform(get(BY_PATH_URL).param("slug", SLUG_UNKNOWN))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages/by-path returns itemId when set on page")
    void shouldReturnItemIdWhenSet() throws Exception {
        CmsPage pageWithItem = CmsPage.builder()
                .id(UUID.fromString("c0000000-0000-0000-0000-000000000002"))
                .slug("dgt/some-page")
                .pageTitle("Some Page")
                .slotId("some-slot")
                .itemId(ITEM_ID_DRUPAL)
                .navOrder(20)
                .navEnabled(false)
                .enabled(true)
                .build();

        when(cmsPageRepository.findBySlugAndEnabledTrue("dgt/some-page"))
                .thenReturn(Optional.of(pageWithItem));

        mockMvc.perform(get(BY_PATH_URL).param("slug", "dgt/some-page"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemId").value(ITEM_ID_DRUPAL));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/pages/by-path returns null itemId when not set")
    void shouldReturnNullItemIdWhenNotSet() throws Exception {
        when(cmsPageRepository.findBySlugAndEnabledTrue(SLUG_QUEM_SOMOS))
                .thenReturn(Optional.of(quemSomosPage));

        mockMvc.perform(get(BY_PATH_URL).param("slug", SLUG_QUEM_SOMOS))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemId").isEmpty());
    }

    // Helper to avoid static import ambiguity with Mockito any()
    private static <T> T any() {
        return org.mockito.ArgumentMatchers.any();
    }
}
