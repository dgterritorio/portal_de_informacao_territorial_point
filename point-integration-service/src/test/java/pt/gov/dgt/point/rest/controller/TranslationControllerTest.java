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
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.TranslationOverrideVersionRepository;
import pt.gov.dgt.point.rest.service.ApiMetricService;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for {@link TranslationController} — public translation overrides endpoint.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = TranslationController.class)
@DisplayName("TranslationController Tests")
class TranslationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TranslationOverrideVersionRepository repository;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/translations returns the latest override per namespace, keyed by namespace")
    void shouldReturnLatestOverridePerNamespace() throws Exception {
        TranslationOverrideVersion headerV2 = TranslationOverrideVersion.builder()
                .id(2L).namespace("header")
                .contentJson(Map.of("pt", Map.of("title", "Novo título"), "en", Map.of("title", "New title")))
                .createdBy("editor1")
                .build();
        TranslationOverrideVersion headerV1 = TranslationOverrideVersion.builder()
                .id(1L).namespace("header")
                .contentJson(Map.of("pt", Map.of("title", "Título antigo"), "en", Map.of("title", "Old title")))
                .createdBy("editor1")
                .build();
        TranslationOverrideVersion footerV1 = TranslationOverrideVersion.builder()
                .id(3L).namespace("footer")
                .contentJson(Map.of("pt", Map.of("about", "Sobre nós"), "en", Map.of("about", "About us")))
                .createdBy("editor2")
                .build();

        // Repository returns rows ordered by namespace asc, id desc — newest first within each namespace group
        when(repository.findAllByOrderByNamespaceAscIdDesc())
                .thenReturn(List.of(footerV1, headerV2, headerV1));

        mockMvc.perform(get("/api/translations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.header.pt.title").value("Novo título"))
                .andExpect(jsonPath("$.header.en.title").value("New title"))
                .andExpect(jsonPath("$.footer.pt.about").value("Sobre nós"));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/translations returns an empty object when there are no overrides")
    void shouldReturnEmptyObjectWhenNoOverrides() throws Exception {
        when(repository.findAllByOrderByNamespaceAscIdDesc()).thenReturn(List.of());

        mockMvc.perform(get("/api/translations"))
                .andExpect(status().isOk())
                .andExpect(content().json("{}"));
    }
}
