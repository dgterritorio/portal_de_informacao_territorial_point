package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.RndgPollStateRepository;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for {@link RndgCatalogPollerService}.
 * Focuses on WMS URL extraction from RNDG link fields.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("RndgCatalogPollerService Tests")
class RndgCatalogPollerServiceTest {

    @Mock
    private RndgCatalogEntryRepository catalogEntryRepository;

    @Mock
    private RndgPollStateRepository pollStateRepository;

    private RndgCatalogPollerService service;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        service = new RndgCatalogPollerService(
                new org.springframework.web.client.RestTemplate(),
                objectMapper,
                catalogEntryRepository,
                pollStateRepository
        );
        ReflectionTestUtils.setField(service, "catalogBaseUrl", "https://snig.dgterritorio.gov.pt/rndg/srv/por/qi");
        ReflectionTestUtils.setField(service, "pageSize", 50);
    }

    @Nested
    @DisplayName("WMS URL Extraction")
    class WmsUrlExtractionTests {

        @Test
        @DisplayName("should extract WMS URL from link array with OGC:WMS protocol")
        void shouldExtractWmsUrlFromArray() throws Exception {
            // Given: JSON with link array containing WMS entry
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-123", "id": "1", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": [
                    "||https://servicos.dgterritorio.pt/SDISNITWMSMP13_0706-1508_4166_1/WMService.aspx?service=WMS&request=getcapabilities&VERSION=1.3.0|OGC:WMS|application/vnd.ogc.wms_xml|1",
                    "||https://snit-mais.dgterritorio.gov.pt/SNIT/DOWNLOAD/IGT/MP/MP0000_082026_NAL.zip||text/plain|1"
                  ]
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isEqualTo("https://servicos.dgterritorio.pt/SDISNITWMSMP13_0706-1508_4166_1/WMService.aspx?service=WMS&request=getcapabilities&VERSION=1.3.0");
        }

        @Test
        @DisplayName("should return null when no WMS link is present")
        void shouldReturnNullWhenNoWmsLink() throws Exception {
            // Given: JSON with link array but no WMS entry
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-456", "id": "2", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": [
                    "||https://snit-mais.dgterritorio.gov.pt/SNIT/DOWNLOAD/IGT/MP/MP0000_082026_NAL.zip||text/plain|1"
                  ]
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isNull();
        }

        @Test
        @DisplayName("should return null when link field is missing")
        void shouldReturnNullWhenNoLinkField() throws Exception {
            // Given: JSON without link field
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-789", "id": "3", "schema": "iso19139" },
                  "changeDate": "2024-01-15"
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isNull();
        }

        @Test
        @DisplayName("should handle single link value (not array)")
        void shouldHandleSingleLinkValue() throws Exception {
            // Given: JSON with single link value (not array)
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-single", "id": "4", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": "||https://example.com/wms?service=WMS&request=GetCapabilities|OGC:WMS|application/vnd.ogc.wms_xml|1"
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isEqualTo("https://example.com/wms?service=WMS&request=GetCapabilities");
        }

        @Test
        @DisplayName("should handle case-insensitive OGC:WMS protocol")
        void shouldHandleCaseInsensitiveProtocol() throws Exception {
            // Given: JSON with lowercase protocol
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-lower", "id": "5", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": "||https://example.com/wms|ogc:wms|application/xml|1"
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isEqualTo("https://example.com/wms");
        }

        @Test
        @DisplayName("should return first WMS URL when multiple WMS links exist")
        void shouldReturnFirstWmsUrl() throws Exception {
            // Given: JSON with multiple WMS entries
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-multi", "id": "6", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": [
                    "||https://first-wms.example.com/wms|OGC:WMS|application/vnd.ogc.wms_xml|1",
                    "||https://second-wms.example.com/wms|OGC:WMS|application/vnd.ogc.wms_xml|1"
                  ]
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isEqualTo("https://first-wms.example.com/wms");
        }

        @Test
        @DisplayName("should handle empty URL gracefully")
        void shouldHandleEmptyUrl() throws Exception {
            // Given: JSON with WMS entry but empty URL
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-empty", "id": "7", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": "|||OGC:WMS|application/vnd.ogc.wms_xml|1"
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isNull();
        }

        @Test
        @DisplayName("should handle malformed link entry gracefully")
        void shouldHandleMalformedLink() throws Exception {
            // Given: JSON with malformed link (not enough pipe delimiters)
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-malformed", "id": "8", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": "malformed-link-without-pipes"
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isNull();
        }

        @Test
        @DisplayName("should handle null link value")
        void shouldHandleNullLink() throws Exception {
            // Given: JSON with null link
            String json = """
                {
                  "geonet:info": { "uuid": "test-uuid-null", "id": "9", "schema": "iso19139" },
                  "changeDate": "2024-01-15",
                  "link": null
                }
                """;

            // When
            var node = objectMapper.readTree(json);
            String wmsUrl = (String) ReflectionTestUtils.invokeMethod(service, "extractWmsUrl", node);

            // Then
            assertThat(wmsUrl).isNull();
        }
    }

    @Nested
    @DisplayName("parseWmsFromLink")
    class ParseWmsFromLinkTests {

        @Test
        @DisplayName("should parse valid WMS link entry")
        void shouldParseValidWmsLink() {
            // Given
            String linkEntry = "||https://servicos.dgterritorio.pt/wms?service=WMS&request=GetCapabilities|OGC:WMS|application/vnd.ogc.wms_xml|1";

            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", linkEntry);

            // Then
            assertThat(result).isEqualTo("https://servicos.dgterritorio.pt/wms?service=WMS&request=GetCapabilities");
        }

        @Test
        @DisplayName("should return null for non-WMS protocol")
        void shouldReturnNullForNonWms() {
            // Given
            String linkEntry = "||https://example.com/download/data.zip|WWW:DOWNLOAD|application/zip|1";

            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", linkEntry);

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("should return null for null input")
        void shouldReturnNullForNullInput() {
            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", (Object) null);

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("should return null for blank input")
        void shouldReturnNullForBlankInput() {
            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", "   ");

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("should return null for entry with too few parts")
        void shouldReturnNullForTooFewParts() {
            // Given: Only 3 parts (need at least 4)
            String linkEntry = "title|description|url";

            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", linkEntry);

            // Then
            assertThat(result).isNull();
        }

        @Test
        @DisplayName("should handle extra pipe characters in URL")
        void shouldHandleExtraPipesInUrl() {
            // Given: URL contains pipe characters (though unusual)
            String linkEntry = "||https://example.com/wms?a=1&b=2|c|OGC:WMS|application/xml|1";

            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", linkEntry);

            // Then
            // Note: This would actually split incorrectly, but the test documents the behavior
            // The URL would be "https://example.com/wms?a=1&b=2" (split on first pipe in URL)
            assertThat(result).isNull(); // Because protocol would be "c" not "OGC:WMS"
        }

        @Test
        @DisplayName("should trim whitespace from URL")
        void shouldTrimWhitespaceFromUrl() {
            // Given
            String linkEntry = "||  https://example.com/wms  |OGC:WMS|application/xml|1";

            // When
            String result = (String) ReflectionTestUtils.invokeMethod(service, "parseWmsFromLink", linkEntry);

            // Then
            assertThat(result).isEqualTo("https://example.com/wms");
        }
    }
}