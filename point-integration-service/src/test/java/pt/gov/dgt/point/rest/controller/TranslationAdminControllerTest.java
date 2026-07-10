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
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.entity.TranslationOverrideVersion;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.TranslationOverrideVersionRepository;
import pt.gov.dgt.point.rest.service.ApiMetricService;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for {@link TranslationAdminController} — admin translation override CRUD.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = TranslationAdminController.class)
@DisplayName("TranslationAdminController Tests")
class TranslationAdminControllerTest {

    private static final String BASE_URL = "/api/admin/cms/translations";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /translations — lists namespaces with their latest override summary")
    void shouldListNamespaceSummaries() throws Exception {
        TranslationOverrideVersion headerV2 = TranslationOverrideVersion.builder()
                .id(2L).namespace("header")
                .contentJson(Map.of(
                        "pt", Map.of("title", "Novo título", "subtitle", "Sub"),
                        "en", Map.of("title", "New title")))
                .createdBy("editor1")
                .build();
        TranslationOverrideVersion headerV1 = TranslationOverrideVersion.builder()
                .id(1L).namespace("header")
                .contentJson(Map.of("pt", Map.of("title", "Antigo")))
                .createdBy("editor1")
                .build();

        when(repository.findAllByOrderByNamespaceAscIdDesc()).thenReturn(List.of(headerV2, headerV1));

        mockMvc.perform(get(BASE_URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].namespace").value("header"))
                // union of pt {title, subtitle} and en {title} => 2 distinct keys
                .andExpect(jsonPath("$[0].keyCount").value(2))
                .andExpect(jsonPath("$[0].updatedBy").value("editor1"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /translations/{namespace} — returns the current override")
    void shouldReturnCurrentOverride() throws Exception {
        TranslationOverrideVersion version = TranslationOverrideVersion.builder()
                .id(5L).namespace("footer")
                .contentJson(Map.of("pt", Map.of("about", "Sobre"), "en", Map.of("about", "About")))
                .createdBy("editor2")
                .build();
        when(repository.findByNamespaceOrderByIdDesc("footer")).thenReturn(List.of(version));

        mockMvc.perform(get(BASE_URL + "/footer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.namespace").value("footer"))
                .andExpect(jsonPath("$.content.pt.about").value("Sobre"))
                .andExpect(jsonPath("$.updatedBy").value("editor2"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /translations/{namespace} — returns 404 when namespace has no override")
    void shouldReturn404WhenNamespaceHasNoOverride() throws Exception {
        when(repository.findByNamespaceOrderByIdDesc("unknown")).thenReturn(List.of());

        mockMvc.perform(get(BASE_URL + "/unknown"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(username = "alice", roles = "EDITOR")
    @DisplayName("PUT /translations/{namespace} — saves a new version recorded under the authenticated user")
    void shouldSaveNewVersion() throws Exception {
        Map<String, Object> content = Map.of("pt", Map.of("title", "Atualizado"), "en", Map.of("title", "Updated"));

        when(repository.save(any(TranslationOverrideVersion.class))).thenAnswer(invocation -> {
            TranslationOverrideVersion toSave = invocation.getArgument(0);
            toSave.setId(7L);
            return toSave;
        });

        mockMvc.perform(put(BASE_URL + "/header")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(content)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.namespace").value("header"))
                .andExpect(jsonPath("$.content.pt.title").value("Atualizado"));

        verify(repository).save(argThat(saved ->
                saved.getNamespace().equals("header")
                        && saved.getCreatedBy().equals("alice")
                        && saved.getRestoredFromId() == null
                        && saved.getContentJson().equals(content)
        ));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /translations — rejects anonymous users")
    void shouldRejectAnonymous() throws Exception {
        mockMvc.perform(get(BASE_URL))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("GET /translations/{namespace}/versions — lists version history newest-first")
    void shouldListVersionHistory() throws Exception {
        TranslationOverrideVersion v2 = TranslationOverrideVersion.builder()
                .id(2L).namespace("header").createdBy("editor1")
                .contentJson(Map.of("pt", Map.of("title", "B")))
                .build();
        TranslationOverrideVersion v1 = TranslationOverrideVersion.builder()
                .id(1L).namespace("header").createdBy("editor1")
                .contentJson(Map.of("pt", Map.of("title", "A")))
                .build();
        when(repository.findByNamespaceOrderByIdDesc("header")).thenReturn(List.of(v2, v1));

        mockMvc.perform(get(BASE_URL + "/header/versions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(2))
                .andExpect(jsonPath("$[0].restoredFromId").doesNotExist())
                .andExpect(jsonPath("$[1].id").value(1));
    }

    @Test
    @WithMockUser(username = "bob", roles = "ADMIN")
    @DisplayName("POST /translations/{namespace}/versions/{id}/restore — copies an old version into a new one")
    void shouldRestoreOldVersion() throws Exception {
        TranslationOverrideVersion original = TranslationOverrideVersion.builder()
                .id(1L).namespace("header").createdBy("editor1")
                .contentJson(Map.of("pt", Map.of("title", "Versão original")))
                .build();
        when(repository.findById(1L)).thenReturn(Optional.of(original));
        when(repository.save(any(TranslationOverrideVersion.class))).thenAnswer(invocation -> {
            TranslationOverrideVersion toSave = invocation.getArgument(0);
            toSave.setId(9L);
            return toSave;
        });

        mockMvc.perform(post(BASE_URL + "/header/versions/1/restore").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.namespace").value("header"))
                .andExpect(jsonPath("$.content.pt.title").value("Versão original"));

        verify(repository).save(argThat(saved ->
                saved.getNamespace().equals("header")
                        && saved.getCreatedBy().equals("bob")
                        && Objects.equals(saved.getRestoredFromId(), 1L)
                        && saved.getContentJson().equals(original.getContentJson())
        ));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("POST /translations/{namespace}/versions/{id}/restore — 404 when version belongs to a different namespace")
    void shouldRejectRestoreFromMismatchedNamespace() throws Exception {
        TranslationOverrideVersion original = TranslationOverrideVersion.builder()
                .id(1L).namespace("footer").createdBy("editor1")
                .contentJson(Map.of("pt", Map.of("about", "X")))
                .build();
        when(repository.findById(1L)).thenReturn(Optional.of(original));

        mockMvc.perform(post(BASE_URL + "/header/versions/1/restore").with(csrf()))
                .andExpect(status().isNotFound());

        verify(repository, never()).save(any());
    }
}
