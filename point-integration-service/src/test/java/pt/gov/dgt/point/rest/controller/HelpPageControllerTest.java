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
import pt.gov.dgt.point.rest.entity.HelpPage;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.HelpPageRepository;
import pt.gov.dgt.point.rest.service.ApiMetricService;

import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for {@link HelpPageController} — public help page endpoint.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = HelpPageController.class)
@DisplayName("HelpPageController Tests")
class HelpPageControllerTest {

    private static final String BASE_URL = "/api/help-page";
    private static final String SLUG_AJUDA = "ajuda";
    private static final String SLUG_UNKNOWN = "nonexistent";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HelpPageRepository helpPageRepository;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private HelpPage ajudaPage;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        Map<String, Object> contentJson = Map.of(
                "heroTitle", Map.of("pt", "Como podemos ajudar?", "en", "How can we help you?"),
                "sections", java.util.List.of()
        );

        ajudaPage = HelpPage.builder()
                .slug(SLUG_AJUDA)
                .contentJson(contentJson)
                .build();
    }

    @Test
    @DisplayName("GET /api/help-page/{slug} returns content for known slug")
    @WithAnonymousUser
    void shouldReturnContentForKnownSlug() throws Exception {
        when(helpPageRepository.findById(SLUG_AJUDA)).thenReturn(Optional.of(ajudaPage));

        mockMvc.perform(get(BASE_URL + "/" + SLUG_AJUDA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroTitle.pt").value("Como podemos ajudar?"))
                .andExpect(jsonPath("$.heroTitle.en").value("How can we help you?"))
                .andExpect(jsonPath("$.sections").isArray());
    }

    @Test
    @DisplayName("GET /api/help-page/{slug} returns 404 for unknown slug")
    @WithAnonymousUser
    void shouldReturn404ForUnknownSlug() throws Exception {
        when(helpPageRepository.findById(SLUG_UNKNOWN)).thenReturn(Optional.empty());

        mockMvc.perform(get(BASE_URL + "/" + SLUG_UNKNOWN))
                .andExpect(status().isNotFound());
    }
}
