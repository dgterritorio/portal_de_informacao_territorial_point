package pt.gov.dgt.point.rest.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.SearchApiService;

/**
 * Unit tests for OgcApiController (SNIG backend)
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = SearchApiController.class)
@DisplayName("OgcApiController Tests")
class SearchApiControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SearchApiService searchApiService;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private Map<String, Object> mockSuggestResponse;
    private Map<String, Object> mockVocabulariesResponse;

    @BeforeEach
    void setUp() throws Exception {
        mockSuggestResponse = new HashMap<>();
        mockSuggestResponse.put("@count", "5");
        mockSuggestResponse.put("metadata", new Object[]{});

        mockVocabulariesResponse = new HashMap<>();
        mockVocabulariesResponse.put("@count", "3");
        mockVocabulariesResponse.put("entry", new Object[]{});

        // Configure interceptor mocks to allow requests to proceed
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
    }

    @Test
    @DisplayName("Should suggest SNIG results successfully")
    void shouldSuggestSnigSuccessfully() throws Exception {
        // Given
        String query = "Lisboa";

        when(searchApiService.suggestSnig(eq(query), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", query)
                        .param("rows", "10")
                        .param("start", "0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.@count").value("5"));

        verify(searchApiService, times(1)).suggestSnig(eq(query), anyString(), anyString(), eq(10), eq(0));
    }

    @Test
    @DisplayName("Should search with default parameters")
    void shouldSearchWithDefaultParameters() throws Exception {
        // Given
        when(searchApiService.suggestSnig(isNull(), anyString(), anyString(), eq(10), eq(0)))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search"))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(isNull(), anyString(), anyString(), eq(10), eq(0));
    }

    @Test
    @DisplayName("Should search with custom rows and start")
    void shouldSearchWithCustomRowsAndStart() throws Exception {
        // Given
        when(searchApiService.suggestSnig(isNull(), anyString(), anyString(), eq(20), eq(10)))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search")
                        .param("rows", "20")
                        .param("start", "10"))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(isNull(), anyString(), anyString(), eq(20), eq(10));
    }

    @Test
    @DisplayName("Should return empty results when SNIG suggest service degrades gracefully")
    void shouldReturnEmptyResultsWhenSuggestServiceDegradesGracefully() throws Exception {
        // Given — service returns empty map instead of throwing (graceful degradation)
        when(searchApiService.suggestSnig(anyString(), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(java.util.Collections.emptyMap());

        // When & Then — controller returns 200 with empty body, no internal details exposed
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", "test"))
                .andExpect(status().isOk())
                .andExpect(content().string("{}"));
    }

    @Test
    @DisplayName("Should search with custom filter field and value")
    void shouldSearchWithCustomFilterFieldAndValue() throws Exception {
        // Given
        String query = "Lisboa";
        String filterField = "type";
        String filterValue = "dataset";

        when(searchApiService.suggestSnig(eq(query), eq(filterField), eq(filterValue), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", query)
                        .param("filterField", filterField)
                        .param("filterValue", filterValue))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(eq(query), eq(filterField), eq(filterValue), anyInt(), anyInt());
    }

    @Test
    @DisplayName("Should get vocabularies successfully")
    void shouldGetVocabulariesSuccessfully() throws Exception {
        // Given
        when(searchApiService.searchVocabularies(anyString(), anyString(), anyString(), anyInt(), anyString()))
                .thenReturn(mockVocabulariesResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/vocabularies")
                        .param("query", "Lisboa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.@count").value("3"));

        verify(searchApiService, times(1)).searchVocabularies(eq("Lisboa"), anyString(), anyString(), anyInt(), anyString());
    }

    @Test
    @DisplayName("Should get queryables (alias for vocabularies) successfully")
    void shouldGetQueryablesSuccessfully() throws Exception {
        // Given
        when(searchApiService.searchVocabularies(isNull(), anyString(), anyString(), anyInt(), anyString()))
                .thenReturn(mockVocabulariesResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/queryables"))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).searchVocabularies(isNull(), anyString(), anyString(), anyInt(), anyString());
    }

    @Test
    @DisplayName("Should return empty results when queryables service degrades gracefully")
    void shouldReturnEmptyResultsWhenQueryablesServiceDegradesGracefully() throws Exception {
        // Given — service returns empty map instead of throwing (graceful degradation)
        when(searchApiService.searchVocabularies(any(), anyString(), anyString(), anyInt(), anyString()))
                .thenReturn(java.util.Collections.emptyMap());

        // When & Then — controller returns 200 with empty body, no internal details exposed
        mockMvc.perform(get("/api/ogc/queryables"))
                .andExpect(status().isOk())
                .andExpect(content().string("{}"));
    }

    @Test
    @DisplayName("Should return health status")
    void shouldReturnHealthStatus() throws Exception {
        // When & Then
        mockMvc.perform(get("/api/ogc/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("OGC API Integration"))
                .andExpect(jsonPath("$.timestamp").exists());

        verifyNoInteractions(searchApiService);
    }

    @Test
    @DisplayName("Should proxy request successfully")
    void shouldProxyRequestSuccessfully() throws Exception {
        // Given
        String url = "https://example.com/wms?request=GetCapabilities";
        String xmlResponse = "<WMS_Capabilities>...</WMS_Capabilities>";

        when(searchApiService.proxyRequest(url))
                .thenReturn(xmlResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/proxy")
                        .param("url", url))
                .andExpect(status().isOk())
                .andExpect(content().string(xmlResponse));

        verify(searchApiService, times(1)).proxyRequest(url);
    }

    @Test
    @DisplayName("Should return empty body when proxy service degrades gracefully")
    void shouldReturnEmptyBodyWhenProxyServiceDegradesGracefully() throws Exception {
        // Given — service returns empty string instead of throwing (graceful degradation)
        String url = "https://example.com/wms";

        when(searchApiService.proxyRequest(url))
                .thenReturn("");

        // When & Then — controller returns 200 with empty body, no internal details exposed
        mockMvc.perform(get("/api/ogc/proxy")
                        .param("url", url))
                .andExpect(status().isOk())
                .andExpect(content().string(""));
    }

    @Test
    @DisplayName("Should return empty metadata when SNIG search service degrades gracefully")
    void shouldReturnEmptyMetadataWhenSearchServiceDegradesGracefully() throws Exception {
        // Given — service returns empty metadata map instead of throwing (graceful degradation)
        when(searchApiService.searchSnig(anyString(), nullable(String.class), nullable(String.class), nullable(Integer.class), nullable(Integer.class), nullable(String.class)))
                .thenReturn(java.util.Map.of(
                        "metadata", java.util.Collections.emptyList(),
                        "@type", "metadata",
                        "@total", 0
                ));

        // When & Then — controller returns 200 with empty metadata, no internal details exposed
        mockMvc.perform(get("/api/ogc/results")
                        .param("anysnig", "Lisboa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.metadata").isArray())
                .andExpect(jsonPath("$.metadata").isEmpty())
                .andExpect(jsonPath("$.@total").value(0));
    }

    @Test
    @DisplayName("Should handle multiple search requests")
    void shouldHandleMultipleSearchRequests() throws Exception {
        // Given
        String[] queries = {"Lisboa", "Porto", "Faro"};

        when(searchApiService.suggestSnig(anyString(), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then
        for (String query : queries) {
            mockMvc.perform(get("/api/ogc/search")
                            .param("query", query))
                    .andExpect(status().isOk());
        }

        verify(searchApiService, times(queries.length))
                .suggestSnig(anyString(), anyString(), anyString(), anyInt(), anyInt());
    }

    @Test
    @DisplayName("Should handle pagination correctly")
    void shouldHandlePaginationCorrectly() throws Exception {
        // Given
        when(searchApiService.suggestSnig(anyString(), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then - Page 1
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", "test")
                        .param("rows", "10")
                        .param("start", "0"))
                .andExpect(status().isOk());

        // When & Then - Page 2
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", "test")
                        .param("rows", "10")
                        .param("start", "10"))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(eq("test"), anyString(), anyString(), eq(10), eq(0));
        verify(searchApiService, times(1)).suggestSnig(eq("test"), anyString(), anyString(), eq(10), eq(10));
    }

    @Test
    @DisplayName("Should handle empty query parameter")
    void shouldHandleEmptyQueryParameter() throws Exception {
        // Given
        when(searchApiService.suggestSnig(eq(""), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", ""))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(eq(""), anyString(), anyString(), eq(10), eq(0));
    }

    @Test
    @DisplayName("Should handle special characters in query")
    void shouldHandleSpecialCharactersInQuery() throws Exception {
        // Given
        String query = "São João & Maria";

        when(searchApiService.suggestSnig(eq(query), anyString(), anyString(), anyInt(), anyInt()))
                .thenReturn(mockSuggestResponse);

        // When & Then
        mockMvc.perform(get("/api/ogc/search")
                        .param("query", query))
                .andExpect(status().isOk());

        verify(searchApiService, times(1)).suggestSnig(eq(query), anyString(), anyString(), eq(10), eq(0));
    }

}

