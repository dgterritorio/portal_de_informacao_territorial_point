package pt.gov.dgt.point.rest.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.entity.RndgPollState;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.RndgPollStateRepository;
import pt.gov.dgt.point.rest.service.RndgAlertTriggerService;
import pt.gov.dgt.point.rest.service.RndgCatalogPollerService;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for RndgCatalogController.
 * Tests the RNDG catalog entry retrieval with query filtering.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = RndgCatalogController.class)
@DisplayName("RndgCatalogController Tests")
class RndgCatalogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RndgCatalogPollerService rndgCatalogPollerService;

    @MockitoBean
    private RndgCatalogEntryRepository rndgCatalogEntryRepository;

    @MockitoBean
    private RndgPollStateRepository rndgPollStateRepository;

    @MockitoBean
    private RndgAlertTriggerService rndgAlertTriggerService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private RndgCatalogEntry testEntry1;
    private RndgCatalogEntry testEntry2;

    @BeforeEach
    void setUp() throws Exception {
        // Configure interceptor mocks to allow requests to proceed
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        testEntry1 = RndgCatalogEntry.builder()
                .uuid("uuid-1")
                .title("Carta de Risco de Incêndio Rural")
                .defaultAbstract("Abstract about fire risk maps")
                .orgName("ICNF")
                .topicCats("environment")
                .build();

        testEntry2 = RndgCatalogEntry.builder()
                .uuid("uuid-2")
                .title("Carta de Uso do Solo")
                .defaultAbstract("Land use map abstract")
                .orgName("DGT")
                .topicCats("planning")
                .build();
    }

    @Test
    @DisplayName("getEntries should return all entries when no filters provided")
    void getEntries_shouldReturnAllEntries_whenNoFiltersProvided() throws Exception {
        // Given
        Page<RndgCatalogEntry> page = new PageImpl<>(List.of(testEntry1, testEntry2));
        when(rndgCatalogEntryRepository.findByFilters(any(), any(), any(), any())).thenReturn(page);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/entries")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].uuid").value("uuid-1"))
                .andExpect(jsonPath("$.content[1].uuid").value("uuid-2"));

        verify(rndgCatalogEntryRepository).findByFilters(any(), any(), any(), any());
    }

    @Test
    @DisplayName("getEntries should filter by topicCat when provided")
    void getEntries_shouldFilterByTopicCat_whenTopicCatProvided() throws Exception {
        // Given
        Page<RndgCatalogEntry> page = new PageImpl<>(List.of(testEntry1));
        when(rndgCatalogEntryRepository.findByFilters(eq("environment"), any(), any(), any())).thenReturn(page);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/entries")
                        .param("topicCat", "environment")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].uuid").value("uuid-1"));

        verify(rndgCatalogEntryRepository).findByFilters(eq("environment"), any(), any(), any());
    }

    @Test
    @DisplayName("getEntries should filter by query when provided")
    void getEntries_shouldFilterByQuery_whenQueryProvided() throws Exception {
        // Given
        Page<RndgCatalogEntry> page = new PageImpl<>(List.of(testEntry1));
        when(rndgCatalogEntryRepository.findByFilters(any(), any(), eq("incêndio"), any())).thenReturn(page);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/entries")
                        .param("query", "incêndio")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].uuid").value("uuid-1"));

        verify(rndgCatalogEntryRepository).findByFilters(any(), any(), eq("incêndio"), any());
    }

    @Test
    @DisplayName("getEntries should filter by both topicCat and query when both provided")
    void getEntries_shouldFilterByBothTopicCatAndQuery_whenBothProvided() throws Exception {
        // Given
        Page<RndgCatalogEntry> page = new PageImpl<>(List.of(testEntry1));
        when(rndgCatalogEntryRepository.findByFilters(eq("environment"), any(), eq("risco"), any())).thenReturn(page);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/entries")
                        .param("topicCat", "environment")
                        .param("query", "risco")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].uuid").value("uuid-1"));

        verify(rndgCatalogEntryRepository).findByFilters(eq("environment"), any(), eq("risco"), any());
    }

    @Test
    @DisplayName("getEntries should return empty page when no matches found")
    void getEntries_shouldReturnEmptyPage_whenNoMatchesFound() throws Exception {
        // Given
        Page<RndgCatalogEntry> emptyPage = new PageImpl<>(List.of());
        when(rndgCatalogEntryRepository.findByFilters(any(), any(), any(), any())).thenReturn(emptyPage);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/entries")
                        .param("query", "nonexistent")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0));

        verify(rndgCatalogEntryRepository).findByFilters(any(), any(), eq("nonexistent"), any());
    }

    @Test
    @DisplayName("getFacets should return facet summary")
    void getFacets_shouldReturnFacetSummary() throws Exception {
        // Given
        Map<String, Object> facets = Map.of(
                "topicCats", List.of(Map.of("name", "environment", "count", 10)),
                "recentlyUpdatedCategories", List.of("environment")
        );
        when(rndgCatalogPollerService.fetchFacetSummary()).thenReturn(facets);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/facets")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topicCats").isArray())
                .andExpect(jsonPath("$.recentlyUpdatedCategories").isArray());

        verify(rndgCatalogPollerService).fetchFacetSummary();
    }

    @Test
    @DisplayName("getPollState should return poll state when exists")
    void getPollState_shouldReturnPollState_whenExists() throws Exception {
        // Given
        RndgPollState state = RndgPollState.builder()
                .lastPollAt(java.time.LocalDateTime.now())
                .lastChangeDate(java.time.LocalDate.now())
                .entriesFetched(100)
                .build();
        when(rndgPollStateRepository.getState()).thenReturn(state);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/poll-state")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entriesFetched").value(100));

        verify(rndgPollStateRepository).getState();
    }

    @Test
    @DisplayName("getPollState should return no content when state does not exist")
    void getPollState_shouldReturnNoContent_whenStateDoesNotExist() throws Exception {
        // Given
        when(rndgPollStateRepository.getState()).thenReturn(null);

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/poll-state")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isNoContent());

        verify(rndgPollStateRepository).getState();
    }

    @Test
    @DisplayName("getInspireThemesForTopic should return themes for topic category")
    void getInspireThemesForTopic_shouldReturnThemesForTopicCategory() throws Exception {
        // Given
        when(rndgCatalogEntryRepository.findInspireThemeUrisByTopicCat("environment"))
                .thenReturn(List.of("http://inspire.ec.europa.eu/theme/1,http://inspire.ec.europa.eu/theme/2"));

        // When/Then
        mockMvc.perform(get("/api/v1/rndg/inspire-themes")
                        .param("topicCat", "environment")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isMap());

        verify(rndgCatalogEntryRepository).findInspireThemeUrisByTopicCat("environment");
    }

    @Test
    @DisplayName("getInspireThemesForTopic should return empty map when no topicCat provided")
    void getInspireThemesForTopic_shouldReturnEmptyMap_whenNoTopicCatProvided() throws Exception {
        // When/Then
        mockMvc.perform(get("/api/v1/rndg/inspire-themes")
                        .accept(MediaType.APPLICATION_JSON))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        verify(rndgCatalogEntryRepository, never()).findInspireThemeUrisByTopicCat(any());
    }
}