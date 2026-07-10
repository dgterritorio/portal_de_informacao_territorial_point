package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import pt.gov.dgt.point.rest.dto.*;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link OotuService}.
 *
 * <p>The {@link HttpClient} is injected via constructor so each
 * test controls the OOTU API response without any real network activity.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("OotuService")
class OotuServiceTest {

    private static final String CUBE = "new_observatorio";
    private static final int INDICATOR_ID = 753;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Mock private HttpClient httpClient;
    @SuppressWarnings("rawtypes") @Mock private HttpResponse httpResponse;

    private OotuService service;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() throws Exception {
        service = new OotuService(objectMapper, httpClient);
        ReflectionTestUtils.setField(service, "baseUrl", "https://ootu-test.example.com/ootu");
        ReflectionTestUtils.setField(service, "apiKey", "");

        lenient().when(httpResponse.statusCode()).thenReturn(200);
        lenient().when(httpClient.send(any(HttpRequest.class), any())).thenReturn(httpResponse);
    }

    // ── Cube validation ───────────────────────────────────────────────────────

    @Nested
    @DisplayName("validateCube")
    class ValidateCubeTests {

        @ParameterizedTest(name = "accepts cube: {0}")
        @ValueSource(strings = {"new_observatorio", "cos", "crus", "cos_derived", "crus_derived", "srup"})
        void shouldAcceptAllSupportedCubes(String cube) {
            // Should not throw
            service.validateCube(cube);
        }

        @ParameterizedTest(name = "rejects cube: {0}")
        @ValueSource(strings = {"unknown", "", "NEW_OBSERVATORIO", "observatorio"})
        void shouldThrowForUnknownCube(String cube) {
            assertThatThrownBy(() -> service.validateCube(cube))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("Unknown cube");
        }
    }

    // ── getIndicators ─────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getIndicators")
    class GetIndicatorsTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldParseIdAndNameAndPaginate() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"data\":[{\"indicator.id\":753,\"indicator.public_id\":100,\"indicator.name_pt\":\"Indicador A\"}," +
                    "{\"indicator.id\":42,\"indicator.public_id\":200,\"indicator.name_pt\":\"Indicador B\"}]}");

            OotuIndicatorsResponse result = service.getIndicators(CUBE, 0, 1);

            assertThat(result.total()).isEqualTo(2);
            assertThat(result.page()).isEqualTo(0);
            assertThat(result.pageSize()).isEqualTo(1);
            assertThat(result.indicators()).hasSize(1);
            assertThat(result.indicators().get(0).id()).isEqualTo(753);
            assertThat(result.indicators().get(0).publicId()).isEqualTo(100);
            assertThat(result.indicators().get(0).name()).isEqualTo("Indicador A");
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldHandlePaginationOffsets() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"data\":[{\"indicator.id\":1,\"indicator.public_id\":10,\"indicator.name_pt\":\"A\"}," +
                    "{\"indicator.id\":2,\"indicator.public_id\":20,\"indicator.name_pt\":\"B\"}," +
                    "{\"indicator.id\":3,\"indicator.public_id\":30,\"indicator.name_pt\":\"C\"}]}");

            OotuIndicatorsResponse result = service.getIndicators(CUBE, 1, 2);

            assertThat(result.total()).isEqualTo(3);
            assertThat(result.indicators()).hasSize(1);
            assertThat(result.indicators().get(0).id()).isEqualTo(3);
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnEmptyOnHttpError() throws Exception {
            when(httpResponse.statusCode()).thenReturn(500);

            OotuIndicatorsResponse result = service.getIndicators(CUBE, 0, 50);
            assertThat(result.indicators()).isEmpty();
            assertThat(result.total()).isEqualTo(0);
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnEmptyOnMalformedJson() throws Exception {
            when(httpResponse.body()).thenReturn("not-json{{");

            assertThat(service.getIndicators(CUBE, 0, 50).indicators()).isEmpty();
        }

        @Test
        void shouldThrowForInvalidCube() {
            assertThatThrownBy(() -> service.getIndicators("bad_cube", 0, 50))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    // ── getYears ──────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getYears")
    class GetYearsTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldSortDescending() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"data\":[{\"date.year\":\"2021\"},{\"date.year\":\"2023\"},{\"date.year\":\"2022\"}]}");

            OotuYearsResponse result = service.getYears(CUBE, INDICATOR_ID);

            assertThat(result.years()).containsExactly("2023", "2022", "2021");
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnEmptyOnHttpError() throws Exception {
            when(httpResponse.statusCode()).thenReturn(404);

            assertThat(service.getYears(CUBE, INDICATOR_ID).years()).isEmpty();
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldSkipBlankYearValues() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"data\":[{\"date.year\":\"2023\"},{\"date.year\":\"\"},{\"date.year\":null}]}");

            assertThat(service.getYears(CUBE, INDICATOR_ID).years()).containsExactly("2023");
        }
    }

    // ── getLocations ──────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getLocations")
    class GetLocationsTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldDeduplicateByGroup() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"data\":["
                    + "{\"location.geotable\":\"gg_concelhos\",\"location.category_name\":\"Concelhos\"},"
                    + "{\"location.geotable\":\"gg_concelhos\",\"location.category_name\":\"Concelhos\"},"
                    + "{\"location.geotable\":\"gg_nuts2\",\"location.category_name\":\"NUTS II\"}"
                    + "]}");

            OotuLocationsResponse result = service.getLocations(CUBE, INDICATOR_ID, "2023");

            assertThat(result.locations()).hasSize(2);
            assertThat(result.locations().get(0).group()).isEqualTo("gg_concelhos");
            assertThat(result.locations().get(0).label()).isEqualTo("Concelhos");
            assertThat(result.locations().get(1).group()).isEqualTo("gg_nuts2");
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldPassRelativeTimeExprVerbatim() throws Exception {
            when(httpResponse.body()).thenReturn("{\"data\":[]}");

            service.getLocations(CUBE, INDICATOR_ID, "lastyear");

            verify(httpClient).send(
                    argThat(req -> req.uri().toString().contains("lastyear")),
                    any());
        }
    }

    // ── getAggregate ──────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getAggregate")
    class GetAggregateTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldParseCellsWithAllFields() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"cells\":["
                    + "{\"location.code\":\"PT30\",\"location.name\":\"Madeira\",\"value_sum\":1234.5,\"date.year\":\"2023\"},"
                    + "{\"location.code\":\"PT20\",\"location.name\":\"Açores\",\"value_sum\":0.0,\"date.year\":\"2022\"}"
                    + "]}");

            OotuAggregateResponse result = service.getAggregate(CUBE, INDICATOR_ID, "gg_concelhos");

            assertThat(result.group()).isEqualTo("gg_concelhos");
            assertThat(result.cells()).hasSize(2);
            OotuCellDto first = result.cells().get(0);
            assertThat(first.code()).isEqualTo("PT30");
            assertThat(first.name()).isEqualTo("Madeira");
            assertThat(first.value()).isEqualTo(1234.5);
            assertThat(first.year()).isEqualTo("2023");
        }
    }

    // ── getIndicatorHistory ───────────────────────────────────────────────────

    @Nested
    @DisplayName("getIndicatorHistory")
    class GetIndicatorHistoryTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldParseGlobalHistory() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"cells\":["
                    + "{\"value_sum\":100.0,\"date.year\":\"2020\"},"
                    + "{\"value_sum\":110.0,\"date.year\":\"2021\"}"
                    + "]}");

            var result = service.getIndicatorHistory(CUBE, INDICATOR_ID);

            assertThat(result).hasSize(2);
            assertThat(result.get(0).year()).isEqualTo("2020");
            assertThat(result.get(0).value()).isEqualTo(100.0);
            assertThat(result.get(0).code()).isNull();
        }
    }

    // ── getIndicatorInfo ─────────────────────────────────────────────────────

    @Nested
    @DisplayName("getIndicatorInfo")
    class GetIndicatorInfoTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldParseMetadataAndFetchAi() throws Exception {
            // Mock main info call
            String infoJson = "{\"results\":[{"
                + "\"id\":753,"
                + "\"name\":\"Ind X\","
                + "\"symbol\":\"%\","
                + "\"type\":\"standard\","
                + "\"precision\":2,"
                + "\"legend\":{\"geo\":\"gg_nuts2\",\"year\":{\"date.year\":\"2021\"}}"
                + "}]}";
            
            // Mock AI call
            String aiJson = "{\"results\":[{\"analysis\":\"AI Insight\"}]}";

            HttpResponse<Object> infoResponse = mock(HttpResponse.class);
            lenient().when(infoResponse.statusCode()).thenReturn(200);
            lenient().when(infoResponse.body()).thenReturn(infoJson);

            HttpResponse<Object> aiResponse = mock(HttpResponse.class);
            lenient().when(aiResponse.statusCode()).thenReturn(200);
            lenient().when(aiResponse.body()).thenReturn(aiJson);

            doReturn(infoResponse, aiResponse).when(httpClient).send(any(HttpRequest.class), any());

            OotuIndicatorInfoDto result = service.getIndicatorInfo(INDICATOR_ID);

            assertThat(result).isNotNull();
            assertThat(result.id()).isEqualTo(753);
            assertThat(result.name()).isEqualTo("Ind X");
            assertThat(result.description()).isEqualTo("AI Insight");
            assertThat(result.exploreUrl()).contains("/explorar-indicadores/753");
        }
    }

    // ── getFacts ─────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getFacts")
    class GetFactsTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldParseRecordsCorrectly() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"total_count\":2,\"facts\":["
                    + "{\"location.code\":\"PT30\",\"location.name\":\"Madeira\",\"date.year\":\"2023\",\"value\":42.0},"
                    + "{\"location.code\":\"PT20\",\"location.name\":\"Açores\",\"date.year\":\"2022\",\"value\":18.5}"
                    + "]}");

            OotuFactsResponse result = service.getFacts(CUBE, INDICATOR_ID, "2023", "gg_concelhos", 0, 50);

            assertThat(result.total()).isEqualTo(2);
            assertThat(result.records()).hasSize(2);
            OotuFactDto first = result.records().get(0);
            assertThat(first.locationCode()).isEqualTo("PT30");
            assertThat(first.value()).isEqualTo(42.0);
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldHandleAlternativeTotalCountFields() throws Exception {
            when(httpResponse.body()).thenReturn("{\"totalCount\":99,\"facts\":[]}");
            OotuFactsResponse result = service.getFacts(CUBE, INDICATOR_ID, "2023", "gg_concelhos", 0, 50);
            assertThat(result.total()).isEqualTo(99);
        }
    }

    // ── streamFactsCsv ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("streamFactsCsv")
    class StreamFactsCsvTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnInputStreamOnSuccess() throws Exception {
            byte[] csvBytes = "year,location,value\n2023,PT30,42.0\n".getBytes();
            when(httpResponse.statusCode()).thenReturn(200);
            when(httpResponse.body()).thenReturn(new ByteArrayInputStream(csvBytes));

            try (InputStream in = service.streamFactsCsv(CUBE, INDICATOR_ID, "2023", "gg_concelhos", null, null)) {
                assertThat(in).isNotNull();
                assertThat(in.readAllBytes()).isEqualTo(csvBytes);
            }
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnNullInputStreamOnHttpError() throws Exception {
            when(httpResponse.statusCode()).thenReturn(500);

            try (InputStream in = service.streamFactsCsv(CUBE, INDICATOR_ID, "2023", "gg_concelhos", null, null)) {
                assertThat(in).isNotNull();
                assertThat(in.readAllBytes()).isEmpty();
            }
        }
    }

    // ── getCell ──────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getCell")
    class GetCellTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnCellDescription() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"cell\":{\"cuts\":{\"indicator\":753,\"date\":\"2023\"}}}");

            var result = service.getCell(CUBE, INDICATOR_ID, "2023", null);

            assertThat(result).isNotNull();
            assertThat(result.path("cell").path("cuts").path("indicator").asInt()).isEqualTo(753);
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnNullOnHttpError() throws Exception {
            when(httpResponse.statusCode()).thenReturn(500);

            var result = service.getCell(CUBE, INDICATOR_ID, "2023", null);

            assertThat(result).isNull();
        }

        @Test
        void shouldThrowForInvalidCube() {
            assertThatThrownBy(() -> service.getCell("invalid_cube", INDICATOR_ID, "2023", null))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    // ── getIndicatorAi ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("getIndicatorAi")
    class GetIndicatorAiTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnAiAnalysis() throws Exception {
            when(httpResponse.body()).thenReturn(
                    "{\"results\":[{\"indicator_id\":753,\"year\":2023,\"analysis\":\"Test analysis\"}]}");

            var result = service.getIndicatorAi(INDICATOR_ID, "2023", "gg_nuts2");

            assertThat(result).isNotNull();
            assertThat(result.indicatorId()).isEqualTo(753);
            assertThat(result.year()).isEqualTo(2023);
            assertThat(result.analysis()).isEqualTo("Test analysis");
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnNullOnEmptyResults() throws Exception {
            when(httpResponse.body()).thenReturn("{\"results\":[]}");

            var result = service.getIndicatorAi(INDICATOR_ID, "2023", "gg_nuts2");

            assertThat(result).isNull();
        }

        @Test
        @SuppressWarnings("unchecked")
        void shouldReturnNullOnHttpError() throws Exception {
            when(httpResponse.statusCode()).thenReturn(500);

            var result = service.getIndicatorAi(INDICATOR_ID, "2023", "gg_nuts2");

            assertThat(result).isNull();
        }
    }

    // ── Static utilities ───────────────────────────────────────────────────────

    @Nested
    @DisplayName("escapeOlapValue")
    class EscapeOlapValueTests {

        @Test
        void shouldEscapePipeCharacter() {
            assertThat(OotuService.escapeOlapValue("value|with|pipe")).isEqualTo("value\\|with\\|pipe");
        }

        @Test
        void shouldEscapeAtCharacter() {
            assertThat(OotuService.escapeOlapValue("date@default")).isEqualTo("date\\@default");
        }

        @Test
        void shouldEscapeColonCharacter() {
            assertThat(OotuService.escapeOlapValue("location:PT30")).isEqualTo("location\\:PT30");
        }

        @Test
        void shouldEscapeSemicolonCharacter() {
            assertThat(OotuService.escapeOlapValue("a;b;c")).isEqualTo("a\\;b\\;c");
        }

        @Test
        void shouldEscapeDashCharacter() {
            assertThat(OotuService.escapeOlapValue("10-24")).isEqualTo("10\\-24");
        }

        @Test
        void shouldNotEscapeRegularCharacters() {
            assertThat(OotuService.escapeOlapValue("simple_value")).isEqualTo("simple_value");
        }

        @Test
        void shouldReturnNullForNullInput() {
            assertThat(OotuService.escapeOlapValue(null)).isNull();
        }

        @Test
        void shouldReturnBlankForBlankInput() {
            assertThat(OotuService.escapeOlapValue("   ")).isEqualTo("   ");
        }
    }

    @Nested
    @DisplayName("isValidAggregate")
    class IsValidAggregateTests {

        @ParameterizedTest(name = "accepts: {0}")
        @ValueSource(strings = {"value_sum", "value_avg"})
        void shouldAcceptSupportedAggregates(String agg) {
            assertThat(OotuService.isValidAggregate(agg)).isTrue();
        }

        @Test
        void shouldAcceptNullAndBlank() {
            assertThat(OotuService.isValidAggregate(null)).isTrue();
            assertThat(OotuService.isValidAggregate("")).isTrue();
        }

        @ParameterizedTest(name = "rejects: {0}")
        @ValueSource(strings = {"value_count", "VALUE_SUM", "invalid"})
        void shouldRejectUnsupportedAggregates(String agg) {
            assertThat(OotuService.isValidAggregate(agg)).isFalse();
        }
    }

    // ── API key ────────────────────────────────────────────────────────────────

    @Nested
    @DisplayName("API key")
    class ApiKeyTests {

        @Test
        @SuppressWarnings("unchecked")
        void shouldAppendApiKeyWhenConfigured() throws Exception {
            ReflectionTestUtils.setField(service, "apiKey", "secret-token");
            when(httpResponse.body()).thenReturn("{\"data\":[]}");

            service.getIndicators(CUBE, 0, 50);

            verify(httpClient).send(
                    argThat(req -> req.uri().toString().contains("api_key=secret-token")),
                    any());
        }
    }
}
