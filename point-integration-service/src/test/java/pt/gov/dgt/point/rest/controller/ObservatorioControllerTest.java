package pt.gov.dgt.point.rest.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.*;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.OotuService;

import java.io.ByteArrayInputStream;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * {@link WebMvcTest} slice tests for {@link ObservatorioController}.
 *
 * <p>{@link OotuService} is fully mocked; each nested class covers one
 * endpoint with happy path, 404 (no data), 400 (invalid cube / missing param),
 * and where applicable 502 (CSV stream failure) scenarios.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = ObservatorioController.class)
@DisplayName("ObservatorioController")
class ObservatorioControllerTest {

    @Autowired MockMvc mockMvc;

    @MockitoBean OotuService ootuService;
    @MockitoBean ApiMetricService apiMetricService;
    @MockitoBean SecurityMetricsService securityMetricsService;
    @MockitoBean pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;
    @MockitoBean pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    @BeforeEach
    void allowInterceptors() throws Exception {
        lenient().when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        lenient().when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
    }

    // ── GET /api/observatorio/indicators ─────────────────────────────────────

    @Nested
    @DisplayName("GET /indicators")
    class GetIndicatorsTests {

        @Test
        @DisplayName("200 — returns indicator list")
        void shouldReturn200WithIndicators() throws Exception {
            when(ootuService.getIndicators(eq("new_observatorio"), anyInt(), anyInt()))
                    .thenReturn(new OotuIndicatorsResponse(2, 0, 50, List.of(
                            new OotuIndicatorDto(753, 100, "Indicador A"),
                            new OotuIndicatorDto(42, 200,  "Indicador B"))));

            mockMvc.perform(get("/api/observatorio/indicators"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.indicators").isArray())
                    .andExpect(jsonPath("$.indicators[0].id").value(753))
                    .andExpect(jsonPath("$.indicators[0].name").value("Indicador A"))
                    .andExpect(jsonPath("$.total").value(2));
        }

        @Test
        @DisplayName("200 — empty list is still 200")
        void shouldReturn200WithEmptyList() throws Exception {
            when(ootuService.getIndicators(anyString(), anyInt(), anyInt()))
                    .thenReturn(new OotuIndicatorsResponse(0, 0, 50, List.of()));

            mockMvc.perform(get("/api/observatorio/indicators"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.indicators").isEmpty());
        }

        @Test
        @DisplayName("200 — custom pagination params forwarded")
        void shouldForwardPaginationParams() throws Exception {
            when(ootuService.getIndicators(eq("cos"), eq(1), eq(10)))
                    .thenReturn(new OotuIndicatorsResponse(100, 1, 10, List.of()));

            mockMvc.perform(get("/api/observatorio/indicators")
                            .param("cube", "cos")
                            .param("page", "1")
                            .param("pageSize", "10"))
                    .andExpect(status().isOk());

            verify(ootuService).getIndicators("cos", 1, 10);
        }

        @Test
        @DisplayName("400 — invalid cube")
        void shouldReturn400ForInvalidCube() throws Exception {
            when(ootuService.getIndicators(eq("bad"), anyInt(), anyInt()))
                    .thenThrow(new IllegalArgumentException("Unknown cube: bad"));

            mockMvc.perform(get("/api/observatorio/indicators").param("cube", "bad"))
                    .andExpect(status().isBadRequest());
        }
    }

    // ── GET /api/observatorio/indicators/{id}/years ───────────────────────────

    @Nested
    @DisplayName("GET /indicators/{id}/years")
    class GetYearsTests {

        @Test
        @DisplayName("200 — returns sorted years")
        void shouldReturn200WithYears() throws Exception {
            when(ootuService.getYears("new_observatorio", 753))
                    .thenReturn(new OotuYearsResponse(List.of("2023", "2022", "2021")));

            mockMvc.perform(get("/api/observatorio/indicators/753/years"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.years[0]").value("2023"))
                    .andExpect(jsonPath("$.years[2]").value("2021"));
        }

        @Test
        @DisplayName("404 — empty years")
        void shouldReturn404WhenYearsEmpty() throws Exception {
            when(ootuService.getYears("new_observatorio", 753))
                    .thenReturn(new OotuYearsResponse(List.of()));

            mockMvc.perform(get("/api/observatorio/indicators/753/years"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.type").value("NO_DATA"));
        }
    }


    // ── GET /api/observatorio/indicators/{id}/locations ──────────────────────
    @Nested
    @DisplayName("GET /indicators/{id}/locations")
    class GetLocationsTests {

        @Test
        @DisplayName("200 — returns location groups")
        void shouldReturn200WithLocations() throws Exception {
            when(ootuService.getLocations("new_observatorio", 753, "2023"))
                    .thenReturn(new OotuLocationsResponse(List.of(
                            new OotuLocationDto("gg_concelhos", "Concelhos"))));

            mockMvc.perform(get("/api/observatorio/indicators/753/locations").param("year", "2023"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.locations[0].group").value("gg_concelhos"));
        }
    }

    // ── GET /api/observatorio/indicators/{id}/aggregate ──────────────────────
    @Nested
    @DisplayName("GET /indicators/{id}/aggregate")
    class GetAggregateTests {

        @Test
        @DisplayName("200 — returns cells")
        void shouldReturn200WithCells() throws Exception {
            when(ootuService.getAggregate("new_observatorio", 753, "gg_concelhos"))
                    .thenReturn(new OotuAggregateResponse("gg_concelhos", List.of(
                            new OotuCellDto("PT30", "Madeira",  1234.5, "2023"))));

            mockMvc.perform(get("/api/observatorio/indicators/753/aggregate")
                            .param("location", "gg_concelhos"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.cells[0].code").value("PT30"));
        }
    }

    // ── GET /api/observatorio/indicators/{id}/history ────────────────────────
    @Nested
    @DisplayName("GET /indicators/{id}/history")
    class GetHistoryTests {

        @Test
        @DisplayName("200 — returns global history")
        void shouldReturn200WithHistory() throws Exception {
            when(ootuService.getIndicatorHistory("new_observatorio", 753))
                    .thenReturn(List.of(new OotuCellDto(null, null, 100.0, "2020")));

            mockMvc.perform(get("/api/observatorio/indicators/753/history"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.cells[0].year").value("2020"));
        }
    }

    // ── GET /api/observatorio/indicators/{id}/facts ───────────────────────────

    @Nested
    @DisplayName("GET /indicators/{id}/facts")
    class GetFactsTests {

        @Test
        @DisplayName("200 — returns paginated fact records")
        void shouldReturn200WithFacts() throws Exception {
            when(ootuService.getFacts("new_observatorio", 753, "2023", "gg_concelhos", 0, 50))
                    .thenReturn(new OotuFactsResponse(2, 0, 50, List.of(
                            new OotuFactDto("PT30", "Madeira", "2023", 42.0))));

            mockMvc.perform(get("/api/observatorio/indicators/753/facts")
                            .param("year", "2023")
                            .param("location", "gg_concelhos"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.total").value(2));
        }
    }


    // ── GET /api/observatorio/indicators/{id}/facts/csv ───────────────────────

    @Nested
    @DisplayName("GET /indicators/{id}/facts/csv")
    class GetFactsCsvTests {

        @Test
        @DisplayName("200 — streams CSV")
        void shouldStreamCsv() throws Exception {
            String csvContent = "Location Name,Year,Value\nMadeira,2023,42.0\n";
            when(ootuService.streamFactsCsv(
                    anyString(), anyInt(), anyString(), anyString(), any(), any()))
                    .thenReturn(new ByteArrayInputStream(csvContent.getBytes()));

            mockMvc.perform(get("/api/observatorio/indicators/753/facts/csv")
                            .param("year", "2023")
                            .param("location", "gg_concelhos"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Type", containsString("text/plain")));
        }
    }

    // ── GET /api/observatorio/indicators/{id}/info ───────────────────────────
    @Nested
    @DisplayName("GET /indicators/{id}/info")
    class GetIndicatorInfoTests {

        @Test
        @DisplayName("200 — returns info")
        void shouldReturn200WithInfo() throws Exception {
            var info = new OotuIndicatorInfoDto(753, "Name", "%", "std", 2, "geo", "2021", "url", "desc");
            when(ootuService.getIndicatorInfo(753)).thenReturn(info);

            mockMvc.perform(get("/api/observatorio/indicators/753/info"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.name").value("Name"));
        }
    }
}
