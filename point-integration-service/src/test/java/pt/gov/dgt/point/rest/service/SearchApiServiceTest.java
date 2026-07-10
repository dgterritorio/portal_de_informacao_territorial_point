package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for SearchApiService (SNIG backend)
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SearchApiService Tests")
class SearchApiServiceTest {

    @Mock
    private RestTemplate restTemplate;

    private SearchApiService searchApiService;

    private static final String BASE_URL = "https://snig.dgterritorio.gov.pt";

    @BeforeEach
    void setUp() {
        searchApiService = new SearchApiService(restTemplate);
        ReflectionTestUtils.setField(searchApiService, "snigApiBaseUrl", BASE_URL);
    }

    // --- suggestSnig ---

    @Test
    @DisplayName("Should suggest SNIG results successfully")
    void shouldSuggestSnigSuccessfully() {
        // Given
        String query = "Lisboa";
        Map<String, Object> expectedResponse = Map.of("@count", "5");

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(expectedResponse, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.suggestSnig(query, "type", "dataset+or+series", 10, 0);

        // Then
        assertThat(result).isNotNull();
        verify(restTemplate, times(1)).exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        );
    }

    @Test
    @DisplayName("Should build correct SNIG suggest URL")
    void shouldBuildCorrectSnigSuggestUrl() {
        // Given
        String query = "Porto";
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.suggestSnig(query, "type", "dataset+or+series", 5, 10);

        // Then
        String capturedUrl = urlCaptor.getValue();
        assertThat(capturedUrl).contains(BASE_URL);
        assertThat(capturedUrl).contains("/rndg/srv/por/suggestsnig");
        assertThat(capturedUrl).contains("q=Porto");
        assertThat(capturedUrl).contains("field=anylightsnig");
        assertThat(capturedUrl).contains("sortBy=STARTSWITHFIRST");
        assertThat(capturedUrl).contains("rows=5");
        assertThat(capturedUrl).contains("start=10");
    }

    @Test
    @DisplayName("Should omit q param when query is null")
    void shouldOmitQueryParamWhenNull() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.suggestSnig(null, "type", "dataset+or+series", 10, 0);

        // Then
        assertThat(urlCaptor.getValue()).doesNotContain("q=");
    }

    @Test
    @DisplayName("Should omit q param when query is blank")
    void shouldOmitQueryParamWhenBlank() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.suggestSnig("   ", "type", "dataset+or+series", 10, 0);

        // Then
        assertThat(urlCaptor.getValue()).doesNotContain("q=");
    }

    @Test
    @DisplayName("Should return empty map when SNIG suggest call fails with RestClientException")
    void shouldReturnEmptyMapWhenSnigSuggestFailsWithRestClientException() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new RestClientException("Connection timeout"));

        // When
        Object result = searchApiService.suggestSnig("Lisboa", "type", "dataset+or+series", 10, 0);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should return empty map when SNIG suggest call fails with HttpServerErrorException")
    void shouldReturnEmptyMapWhenSnigSuggestFailsWithHttpServerErrorException() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new HttpServerErrorException(HttpStatus.INTERNAL_SERVER_ERROR, "500 Internal Server Error"));

        // When
        Object result = searchApiService.suggestSnig("Lisboa", "type", "dataset+or+series", 10, 0);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    // --- searchVocabularies ---

    @Test
    @DisplayName("Should search vocabularies successfully")
    void shouldSearchVocabulariesSuccessfully() {
        // Given
        Map<String, Object> expectedResponse = Map.of("@count", "3");

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(expectedResponse, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.searchVocabularies("Lisboa", "external.place.regions", "CONTAINS", 200, "por");

        // Then
        assertThat(result).isNotNull();
        verify(restTemplate, times(1)).exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        );
    }

    @Test
    @DisplayName("Should build correct SNIG vocabularies URL")
    void shouldBuildCorrectSnigVocabulariesUrl() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.searchVocabularies("V", "external.place.regions", "CONTAINS", 200, "por");

        // Then
        String capturedUrl = urlCaptor.getValue();
        assertThat(capturedUrl).contains(BASE_URL);
        assertThat(capturedUrl).contains("/rndg/srv/api/registries/vocabularies/search");
        assertThat(capturedUrl).contains("q=V");
        assertThat(capturedUrl).contains("uri=*QUERY*");
        assertThat(capturedUrl).contains("thesaurus=external.place.regions");
        assertThat(capturedUrl).contains("type=CONTAINS");
        assertThat(capturedUrl).contains("rows=200");
        assertThat(capturedUrl).contains("lang=por");
    }

    @Test
    @DisplayName("Should return empty map when SNIG vocabularies call fails")
    void shouldReturnEmptyMapWhenSnigVocabulariesFails() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new RestClientException("Service unavailable"));

        // When
        Object result = searchApiService.searchVocabularies("test", "external.place.regions", "CONTAINS", 200, "por");

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    // --- searchSnig ---

    @Test
    @DisplayName("Should search SNIG catalog successfully")
    void shouldSearchSnigSuccessfully() {
        // Given
        Map<String, Object> expectedResponse = Map.of("metadata", java.util.List.of(), "@total", 0);
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(expectedResponse, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.searchSnig("Lisboa", null, null, 1, 20, "referenceDateOrd");

        // Then
        assertThat(result).isNotNull();
        verify(restTemplate, times(1)).exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        );
    }

    @Test
    @DisplayName("Should return empty metadata response when SNIG search call fails with 500")
    void shouldReturnEmptyMetadataWhenSnigSearchFailsWith500() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new HttpServerErrorException(HttpStatus.INTERNAL_SERVER_ERROR,
                "500 Internal Server Error"));

        // When
        Object result = searchApiService.searchSnig("Lisboa", null, null, 1, 20, "referenceDateOrd");

        // Then — graceful degradation: empty metadata response, no exception thrown
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).containsEntry("metadata", Collections.emptyList());
        assertThat(resultMap).containsEntry("@type", "metadata");
        assertThat(resultMap).containsEntry("@total", 0);
    }

    @Test
    @DisplayName("Should return empty metadata response when SNIG search call fails with RestClientException")
    void shouldReturnEmptyMetadataWhenSnigSearchFailsWithRestClientException() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new RestClientException("Connection refused"));

        // When
        Object result = searchApiService.searchSnig("Porto", null, null, 1, 20, "referenceDateOrd");

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).containsEntry("metadata", Collections.emptyList());
        assertThat(resultMap).containsEntry("@total", 0);
    }

    // --- proxyRequest ---

    @Test
    @DisplayName("Should proxy request successfully")
    void shouldProxyRequestSuccessfully() {
        // Given
        String url = "https://example.com/wms?request=GetCapabilities";
        String expectedResponse = "<WMS_Capabilities>...</WMS_Capabilities>";
        byte[] responseBytes = expectedResponse.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        ResponseEntity<byte[]> responseEntity = new ResponseEntity<>(responseBytes, HttpStatus.OK);

        when(restTemplate.exchange(
                eq(url),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(byte[].class)
        )).thenReturn(responseEntity);

        // When
        String result = searchApiService.proxyRequest(url);

        // Then
        assertThat(result).isNotNull();
        assertThat(result).isEqualTo(expectedResponse);
    }

    @Test
    @DisplayName("Should return empty string when proxy request fails")
    void shouldReturnEmptyStringWhenProxyRequestFails() {
        // Given
        String url = "https://example.com/wms";

        when(restTemplate.exchange(
                eq(url),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(byte[].class)
        )).thenThrow(new RestClientException("Connection refused"));

        // When
        String result = searchApiService.proxyRequest(url);

        // Then — graceful degradation: empty string, no exception thrown
        assertThat(result).isEmpty();
    }

    // --- Headers ---

    @Test
    @DisplayName("Should set correct headers for suggest request")
    void shouldSetCorrectHeadersForSuggestRequest() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<HttpEntity> entityCaptor = ArgumentCaptor.forClass(HttpEntity.class);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                entityCaptor.capture(),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.suggestSnig("test", "type", "dataset+or+series", 10, 0);

        // Then
        HttpEntity<?> capturedEntity = entityCaptor.getValue();
        assertThat(capturedEntity.getHeaders().get("Accept")).contains("application/json");
        assertThat(capturedEntity.getHeaders().get("User-Agent")).contains("PoInT-Integration-Service/1.0");
    }

    @Test
    @DisplayName("Should set correct headers for proxy request")
    void shouldSetCorrectHeadersForProxyRequest() {
        // Given
        String url = "https://example.com/wms";
        byte[] responseBytes = "response".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        ResponseEntity<byte[]> responseEntity = new ResponseEntity<>(responseBytes, HttpStatus.OK);

        ArgumentCaptor<HttpEntity> entityCaptor = ArgumentCaptor.forClass(HttpEntity.class);

        when(restTemplate.exchange(
                eq(url),
                eq(HttpMethod.GET),
                entityCaptor.capture(),
                eq(byte[].class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.proxyRequest(url);

        // Then
        HttpEntity<?> capturedEntity = entityCaptor.getValue();
        assertThat(capturedEntity.getHeaders().get("Accept")).containsExactly("application/xml, text/xml, */*");
        assertThat(capturedEntity.getHeaders().get("User-Agent")).containsExactly("PoInT-Integration-Service/1.0");
    }

    // --- fetchCategories ---

    @Test
    @DisplayName("Should fetch category facets successfully from SNIG")
    void shouldFetchCategoryFacetsSuccessfully() {
        // Given — a SNIG response with topicCat and inspireThemeURI dimensions using "category" arrays
        Map<String, Object> topicCatEntry1 = Map.of(
                "@value", "environment",
                "@label", "Environment",
                "@count", "42"
        );
        Map<String, Object> topicCatEntry2 = Map.of(
                "@value", "planningCadastre",
                "@label", "Planeamento e Cadastro",
                "@count", "18"
        );
        Map<String, Object> inspireEntry1 = Map.of(
                "@value", "http://inspire.ec.europa.eu/theme/ac",
                "@label", "Condi\u00e7\u00f5es atmosf\u00e9ricas",
                "@count", "7"
        );

        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(topicCatEntry1, topicCatEntry2));

        Map<String, Object> inspireDim = new java.util.LinkedHashMap<>();
        inspireDim.put("@name", "inspireThemeURI");
        inspireDim.put("category", java.util.List.of(inspireEntry1));

        Map<String, Object> summary = new java.util.LinkedHashMap<>();
        summary.put("@count", "4548");
        summary.put("dimension", java.util.List.of(topicCatDim, inspireDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).containsKey("@count");
        assertThat(resultMap).containsEntry("@count", 4548);
        assertThat(resultMap).containsKey("topicCat");
        assertThat(resultMap).containsKey("inspireThemeURI");

        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> topicCatList = (java.util.List<Map<String, Object>>) resultMap.get("topicCat");
        assertThat(topicCatList).hasSize(2);
        assertThat(topicCatList.get(0)).containsEntry("value", "environment");
        assertThat(topicCatList.get(0)).containsEntry("label", "Environment");
        assertThat(topicCatList.get(0)).containsEntry("count", 42);
        assertThat(topicCatList.get(1)).containsEntry("value", "planningCadastre");
        assertThat(topicCatList.get(1)).containsEntry("label", "Planeamento e Cadastro");
        assertThat(topicCatList.get(1)).containsEntry("count", 18);

        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> inspireList = (java.util.List<Map<String, Object>>) resultMap.get("inspireThemeURI");
        assertThat(inspireList).hasSize(1);
        assertThat(inspireList.get(0)).containsEntry("value", "http://inspire.ec.europa.eu/theme/ac");
        assertThat(inspireList.get(0)).containsEntry("label", "Condi\u00e7\u00f5es atmosf\u00e9ricas");
        assertThat(inspireList.get(0)).containsEntry("count", 7);
    }

    @Test
    @DisplayName("Should include @count from SNIG summary in categories response")
    void shouldIncludeTotalCountInCategoriesResponse() {
        // Given — a SNIG response with @count in the summary
        Map<String, Object> topicCatEntry = Map.of("@value", "environment", "@label", "Environment", "@count", "100");
        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(topicCatEntry));

        Map<String, Object> summary = new java.util.LinkedHashMap<>();
        summary.put("@count", "9999");
        summary.put("dimension", java.util.List.of(topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);
        when(restTemplate.exchange(anyString(), eq(HttpMethod.GET), any(HttpEntity.class), eq(Object.class)))
                .thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).containsEntry("@count", 9999);
        assertThat(resultMap).containsKey("topicCat");
    }

    @Test
    @DisplayName("Should not fail when @count is absent from SNIG summary")
    void shouldNotFailWhenTotalCountAbsentFromSummary() {
        // Given — a SNIG response without @count in the summary
        Map<String, Object> topicCatEntry = Map.of("@value", "environment", "@count", "5");
        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(topicCatEntry));

        Map<String, Object> summary = Map.of("dimension", java.util.List.of(topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);
        when(restTemplate.exchange(anyString(), eq(HttpMethod.GET), any(HttpEntity.class), eq(Object.class)))
                .thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).doesNotContainKey("@count");
        assertThat(resultMap).containsKey("topicCat");
    }

    @Test
    @DisplayName("Should build correct URL for categories request with all required params")
    void shouldBuildCorrectCategoriesUrl() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.fetchCategories(null);

        // Then
        String capturedUrl = urlCaptor.getValue();
        assertThat(capturedUrl).contains(BASE_URL);
        assertThat(capturedUrl).contains("/rndg/srv/por/q");
        assertThat(capturedUrl).contains("_content_type=json");
        assertThat(capturedUrl).contains("fast=index");
        assertThat(capturedUrl).contains("from=1");
        assertThat(capturedUrl).contains("to=20");
        assertThat(capturedUrl).contains("bucket=s101");
        assertThat(capturedUrl).contains("facet.q=");
        assertThat(capturedUrl).contains("resultType=details");
        assertThat(capturedUrl).contains("sortBy=referenceDateOrd");
        assertThat(capturedUrl).contains("sortOrder=");
        assertThat(capturedUrl).contains("type=dataset+or+series");
    }

    @Test
    @DisplayName("Should return empty map when SNIG categories call fails with RestClientException")
    void shouldReturnEmptyMapWhenCategoriesCallFailsWithRestClientException() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new RestClientException("Connection refused"));

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then — graceful degradation: empty map, no exception thrown
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should return empty map when SNIG categories call fails with HttpServerErrorException")
    void shouldReturnEmptyMapWhenCategoriesCallFailsWithHttpServerErrorException() {
        // Given
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenThrow(new HttpServerErrorException(HttpStatus.INTERNAL_SERVER_ERROR, "500"));

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should return empty map when response body is not a map")
    void shouldReturnEmptyMapWhenResponseBodyIsNotAMap() {
        // Given — response body is a string instead of a map
        ResponseEntity<Object> responseEntity = new ResponseEntity<>("not a map", HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should return empty map when response has no summary object")
    void shouldReturnEmptyMapWhenResponseHasNoSummary() {
        // Given — response without summary
        Map<String, Object> responseBody = Map.of("metadata", java.util.List.of());
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should return empty map when summary has no dimension array")
    void shouldReturnEmptyMapWhenSummaryHasNoDimension() {
        // Given — summary without dimension
        Map<String, Object> responseBody = Map.of("summary", Map.of("@total", 100));
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        assertThat((Map<?, ?>) result).isEmpty();
    }

    @Test
    @DisplayName("Should skip dimensions that are not topicCat or inspireThemeURI")
    void shouldSkipIrrelevantDimensions() {
        // Given — response with an irrelevant dimension using "category" array
        Map<String, Object> otherDim = new java.util.LinkedHashMap<>();
        otherDim.put("@name", "someOtherDimension");
        otherDim.put("category", java.util.List.of(Map.of("@value", "something", "@count", "5")));

        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(Map.of("@value", "environment", "@label", "Environment", "@count", "10")));

        Map<String, Object> summary = Map.of("dimension", java.util.List.of(otherDim, topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then — only dimensions with entries are included in the result
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).containsKey("topicCat");
        assertThat(resultMap).containsKey("someOtherDimension");
        assertThat(resultMap).doesNotContainKey("inspireThemeURI");

        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> topicCatList = (java.util.List<Map<String, Object>>) resultMap.get("topicCat");
        assertThat(topicCatList).hasSize(1);
        assertThat(topicCatList.get(0)).containsEntry("value", "environment");

        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> otherList = (java.util.List<Map<String, Object>>) resultMap.get("someOtherDimension");
        assertThat(otherList).hasSize(1);
        assertThat(otherList.get(0)).containsEntry("value", "something");
    }

    @Test
    @DisplayName("Should handle facet entries with missing count gracefully")
    void shouldHandleFacetEntriesWithMissingCount() {
        // Given — facet entry without @count, using "category" array structure
        Map<String, Object> topicCatEntry = Map.of("@value", "oceans", "@label", "Oceans");

        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(topicCatEntry));

        Map<String, Object> summary = Map.of("dimension", java.util.List.of(topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> topicCatList = (java.util.List<Map<String, Object>>) resultMap.get("topicCat");
        assertThat(topicCatList).hasSize(1);
        assertThat(topicCatList.get(0)).containsEntry("value", "oceans");
        assertThat(topicCatList.get(0)).containsEntry("label", "Oceans");
        assertThat(topicCatList.get(0)).doesNotContainKey("count");
    }

    @Test
    @DisplayName("Should handle facet entries with missing label gracefully")
    void shouldHandleFacetEntriesWithMissingLabel() {
        // Given — facet entry without @label, using "category" array structure
        Map<String, Object> topicCatEntry = Map.of("@value", "oceans", "@count", "5");

        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        topicCatDim.put("category", java.util.List.of(topicCatEntry));

        Map<String, Object> summary = Map.of("dimension", java.util.List.of(topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        @SuppressWarnings("unchecked")
        java.util.List<Map<String, Object>> topicCatList = (java.util.List<Map<String, Object>>) resultMap.get("topicCat");
        assertThat(topicCatList).hasSize(1);
        assertThat(topicCatList.get(0)).containsEntry("value", "oceans");
        assertThat(topicCatList.get(0)).containsEntry("count", 5);
        assertThat(topicCatList.get(0)).doesNotContainKey("label");
    }

    @Test
    @DisplayName("Should return empty list when dimension has no category array")
    void shouldReturnEmptyListWhenDimensionHasNoCategoryArray() {
        // Given — dimension without "category" key
        Map<String, Object> topicCatDim = new java.util.LinkedHashMap<>();
        topicCatDim.put("@name", "topicCat");
        // No "category" key at all

        Map<String, Object> summary = Map.of("dimension", java.util.List.of(topicCatDim));
        Map<String, Object> responseBody = Map.of("summary", summary);

        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        Object result = searchApiService.fetchCategories(null);

        // Then — dimension without "category" array is skipped, so topicCat key is not present
        assertThat(result).isInstanceOf(Map.class);
        @SuppressWarnings("unchecked")
        Map<String, Object> resultMap = (Map<String, Object>) result;
        assertThat(resultMap).doesNotContainKey("topicCat");
        assertThat(resultMap).isEmpty();
    }

    @Test
    @DisplayName("Should set correct headers for categories request")
    void shouldSetCorrectHeadersForCategoriesRequest() {
        // Given
        Map<String, Object> responseBody = Map.of("summary", Map.of("dimension", java.util.List.of()));
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(responseBody, HttpStatus.OK);
        ArgumentCaptor<HttpEntity> entityCaptor = ArgumentCaptor.forClass(HttpEntity.class);

        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.GET),
                entityCaptor.capture(),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.fetchCategories(null);

        // Then
        HttpEntity<?> capturedEntity = entityCaptor.getValue();
        assertThat(capturedEntity.getHeaders().get("Accept")).contains("application/json");
        assertThat(capturedEntity.getHeaders().get("User-Agent")).contains("PoInT-Integration-Service/1.0");
    }

    @Test
    @DisplayName("Should include facetQ in URL when provided to fetchCategories")
    void shouldIncludeFacetQInUrlWhenProvided() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.fetchCategories("topicCat/environment");

        // Then
        String capturedUrl = urlCaptor.getValue();
        assertThat(capturedUrl).contains("facet.q=topicCat/environment");
    }

    @Test
    @DisplayName("Should use empty facet.q when null facetQ provided to fetchCategories")
    void shouldUseEmptyFacetQWhenNullProvided() {
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // When
        searchApiService.fetchCategories(null);

        // Then
        String capturedUrl = urlCaptor.getValue();
        assertThat(capturedUrl).contains("facet.q=");
    }

    @Test
    @DisplayName("Should split multi-filter facetQ into separate facet.q parameters for SNIG")
    void shouldSplitMultiFilterFacetQIntoSeparateParams() {
        // The frontend joins multiple filters with '&'. The backend must split them
        // into separate facet.q parameters so SNIG treats each as an independent filter.
        // Given
        ResponseEntity<Object> responseEntity = new ResponseEntity<>(new java.util.HashMap<>(), HttpStatus.OK);
        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);

        when(restTemplate.exchange(
                urlCaptor.capture(),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Object.class)
        )).thenReturn(responseEntity);

        // Raw facetQ as produced by the frontend buildFacetQuery (joined by '&')
        String rawFacetQ = "topicCat/environment&cartografia/Cartografia Oficial";

        // When
        searchApiService.searchSnig(null, null, rawFacetQ, 1, 20, "referenceDateOrd");

        // Then
        String capturedUrl = urlCaptor.getValue();
        // Each filter must appear as a separate facet.q parameter
        assertThat(capturedUrl).contains("facet.q=topicCat/environment");
        assertThat(capturedUrl).contains("facet.q=cartografia/Cartografia%20Oficial");
        // Must NOT contain the old combined format with encoded ampersand
        assertThat(capturedUrl).doesNotContain("%26");
    }

}