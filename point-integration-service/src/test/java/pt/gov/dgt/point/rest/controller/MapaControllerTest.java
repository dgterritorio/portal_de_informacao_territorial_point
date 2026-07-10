package pt.gov.dgt.point.rest.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.MapaPointItem;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.MapaSearchService;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = MapaController.class)
@DisplayName("MapaController Tests")
class MapaControllerTest {

    @Autowired MockMvc mockMvc;

    @MockitoBean MapaSearchService mapaSearchService;
    @MockitoBean ApiMetricService apiMetricService;
    @MockitoBean SecurityMetricsService securityMetricsService;
    @MockitoBean pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;
    @MockitoBean pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
    }

    @Test
    @DisplayName("GET /api/mapa/search returns 200 with results")
    void search_returnsResults() throws Exception {
        var item = new MapaPointItem("uuid1", "Carta Administrativa", "Descrição", null,
            "https://snig.test/rndg/srv/por/catalog.search#/metadata/uuid1",
            List.of("boundaries"), new double[]{-9.5, 36.8, -6.1, 42.2});
        when(mapaSearchService.searchPool("carta", 20)).thenReturn(List.of(item));

        mockMvc.perform(get("/api/mapa/search").param("q", "carta"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value("uuid1"))
            .andExpect(jsonPath("$[0].title").value("Carta Administrativa"))
            .andExpect(jsonPath("$[0].topicCats[0]").value("boundaries"));
    }

    @Test
    @DisplayName("GET /api/mapa/search returns empty list for short query")
    void search_shortQuery_returnsEmpty() throws Exception {
        mockMvc.perform(get("/api/mapa/search").param("q", "a"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$").isArray())
            .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("GET /api/mapa/search respects custom limit")
    void search_customLimit() throws Exception {
        when(mapaSearchService.searchPool("point", 5)).thenReturn(List.of());
        mockMvc.perform(get("/api/mapa/search").param("q", "point").param("limit", "5"))
            .andExpect(status().isOk());
    }
}
