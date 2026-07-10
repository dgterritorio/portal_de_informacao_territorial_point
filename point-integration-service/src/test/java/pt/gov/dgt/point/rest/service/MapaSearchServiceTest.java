package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.dto.MapaPointItem;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("MapaSearchService Tests")
class MapaSearchServiceTest {

    @Mock private RestTemplate restTemplate;
    @Mock private CacheManager cacheManager;
    @Mock private Cache cache;

    private MapaSearchService service;

    @BeforeEach
    void setUp() {
        service = new MapaSearchService(restTemplate, cacheManager);
        ReflectionTestUtils.setField(service, "snigApiBaseUrl", "https://snig.test");
    }

    // --- searchPool ---

    @Test
    @DisplayName("searchPool returns empty list when cache is cold")
    void searchPool_coldCache_returnsEmpty() {
        when(cacheManager.getCache("mapaPointPool")).thenReturn(cache);
        when(cache.get("all", List.class)).thenReturn(null);

        assertThat(service.searchPool("point", 20)).isEmpty();
    }

    @Test
    @DisplayName("searchPool returns empty list when query is blank")
    void searchPool_blankQuery_returnsEmpty() {
        assertThat(service.searchPool("  ", 20)).isEmpty();
    }

    @Test
    @DisplayName("searchPool returns items matching query sorted by score desc")
    void searchPool_returnsMatchesSortedByScore() {
        MapaPointItem exactMatch = item("1", "point data", null);
        MapaPointItem startsWithMatch = item("2", "point portal", null);
        MapaPointItem containsMatch = item("3", "national point layer", null);
        MapaPointItem noMatch = item("4", "altitude raster", null);

        when(cacheManager.getCache("mapaPointPool")).thenReturn(cache);
        when(cache.get("all", List.class)).thenReturn(List.of(containsMatch, noMatch, exactMatch, startsWithMatch));

        List<MapaPointItem> result = service.searchPool("point data", 10);

        assertThat(result).hasSize(3);
        assertThat(result.get(0).id()).isEqualTo("1"); // exact match first
        assertThat(result).extracting(MapaPointItem::id).doesNotContain("4");
    }

    @Test
    @DisplayName("searchPool respects limit")
    void searchPool_respectsLimit() {
        List<MapaPointItem> pool = List.of(
            item("1", "point a", null), item("2", "point b", null),
            item("3", "point c", null), item("4", "point d", null)
        );
        when(cacheManager.getCache("mapaPointPool")).thenReturn(cache);
        when(cache.get("all", List.class)).thenReturn(pool);

        assertThat(service.searchPool("point", 2)).hasSize(2);
    }

    // --- score ---

    @Test
    @DisplayName("score returns 100 for exact title match")
    void score_exactTitle_returns100() {
        assertThat(service.score(item("id", "carta administrativa", null), "carta administrativa")).isEqualTo(100);
    }

    @Test
    @DisplayName("score returns 80 when title starts with query")
    void score_titleStartsWith_returns80() {
        assertThat(service.score(item("id", "carta administrativa de portugal", null), "carta administrativa")).isEqualTo(80);
    }

    @Test
    @DisplayName("score returns 60 when title contains query")
    void score_titleContains_returns60() {
        assertThat(service.score(item("id", "mapa da carta administrativa", null), "carta administrativa")).isEqualTo(60);
    }

    @Test
    @DisplayName("score returns 20 when description contains query")
    void score_descriptionContains_returns20() {
        assertThat(service.score(item("id", "altimetria", "carta administrativa de portugal"), "carta administrativa")).isEqualTo(20);
    }

    @Test
    @DisplayName("score returns 0 when no match")
    void score_noMatch_returns0() {
        assertThat(service.score(item("id", "altimetria raster", "dados de elevação"), "carta")).isEqualTo(0);
    }

    @Test
    @DisplayName("score is accent-insensitive: serviço matches servico")
    void score_accentInsensitive() {
        assertThat(service.score(item("id", "serviço de mapas", null), "servico")).isGreaterThan(0);
    }

    @Test
    @DisplayName("score is accent-insensitive: Direção matches Direcao")
    void score_accentInsensitive_direction() {
        assertThat(service.score(item("id", "Direção-Geral do Território", null), "direcao geral")).isGreaterThan(0);
    }

    @Test
    @DisplayName("score returns 40 for fuzzy title match with one typo")
    void score_fuzzyTitleMatch_returns40() {
        // "pointo" vs "point" — edit distance 1
        assertThat(service.score(item("id", "mapa pointo data", null), "point")).isEqualTo(40);
    }

    @Test
    @DisplayName("score returns 40 (fuzzy) not 60 (contains) when query is a prefix of a word")
    void score_queryPrefixOfWordNotContains_returns40() {
        // "point" appears as a word-prefix inside "pointo" — wordContains must NOT match,
        // so the result falls through to fuzzy (edit distance 1), scoring 40 not 60.
        assertThat(service.score(item("id", "pointo layer", null), "point")).isEqualTo(40);
    }

    // --- extractWmsUrl ---

    @Test
    @DisplayName("extractWmsUrl extracts URL from real GeoNetwork link format (empty name/desc fields before the URL)")
    void extractWmsUrl_realGeoNetworkFormat_extractsUrl() {
        // Actual format observed from https://snig.dgterritorio.gov.pt: name and description
        // segments are empty, so the URL sits at index 2, not index 0.
        List<String> links = List.of(
            "||https://servicos.dgterritorio.pt/SDISNITWFSCRUS_1401_1/WFService.aspx?service=WFS&request=getcapabilities||text/plain|1",
            "||https://servicos.dgterritorio.pt/SDISNITWMSCRUS_1401_1/WMService.aspx?service=WMS&request=getcapabilities|OGC:WMS|application/vnd.ogc.wms_xml|1"
        );

        assertThat(service.extractWmsUrl(links))
            .isEqualTo("https://servicos.dgterritorio.pt/SDISNITWMSCRUS_1401_1/WMService.aspx?service=WMS&request=getcapabilities");
    }

    @Test
    @DisplayName("extractWmsUrl returns null when no WMS link is present")
    void extractWmsUrl_noWmsLink_returnsNull() {
        List<String> links = List.of(
            "||https://servicos.dgterritorio.pt/SDISNITWFSCRUS_1401_1/WFService.aspx?service=WFS&request=getcapabilities||text/plain|1"
        );

        assertThat(service.extractWmsUrl(links)).isNull();
    }

    @Test
    @DisplayName("extractWmsUrl returns null for null field")
    void extractWmsUrl_nullField_returnsNull() {
        assertThat(service.extractWmsUrl(null)).isNull();
    }

    @Test
    @DisplayName("extractWmsUrl matches via service=wms in the URL when protocol field is absent")
    void extractWmsUrl_serviceParamOnly_extractsUrl() {
        assertThat(service.extractWmsUrl("https://example.com/wms?service=WMS&request=GetCapabilities"))
            .isEqualTo("https://example.com/wms?service=WMS&request=GetCapabilities");
    }

    // --- refreshPoolAsync ---

    @Test
    @DisplayName("refreshPoolAsync writes the refreshed pool to the cache")
    void refreshPoolAsync_writesPoolToCache() {
        Map<String, Object> body = Map.of(
            "summary", Map.of("@count", "0"),
            "metadata", List.of()
        );
        when(restTemplate.exchange(anyString(), eq(HttpMethod.GET), any(), eq(Object.class)))
            .thenReturn(ResponseEntity.ok(body));
        when(cacheManager.getCache("mapaPointPool")).thenReturn(cache);

        service.refreshPoolAsync();

        verify(cache).put(eq("all"), eq(List.of()));
    }

    @Test
    @DisplayName("refreshPoolAsync does not throw when the upstream call fails")
    void refreshPoolAsync_upstreamFailure_doesNotThrow() {
        when(restTemplate.exchange(anyString(), eq(HttpMethod.GET), any(), eq(Object.class)))
            .thenThrow(new RestClientException("boom"));
        when(cacheManager.getCache("mapaPointPool")).thenReturn(cache);

        assertThatCode(() -> service.refreshPoolAsync()).doesNotThrowAnyException();
        verify(cache).put(eq("all"), eq(List.of()));
    }

    // --- helper ---

    private static MapaPointItem item(String id, String title, String description) {
        return new MapaPointItem(id, title, description, null, null, List.of(), null);
    }
}
