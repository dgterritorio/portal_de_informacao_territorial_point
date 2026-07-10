package pt.gov.dgt.point.rest.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.MapaSearchService;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = MapaAdminController.class)
@DisplayName("MapaAdminController Tests")
class MapaAdminControllerTest {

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
    @WithAnonymousUser
    @DisplayName("POST /api/admin/mapa/refresh — returns 403 for anonymous user")
    void refresh_anonymousUser_returnsForbidden() throws Exception {
        mockMvc.perform(post("/api/admin/mapa/refresh"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "VIEWER")
    @DisplayName("POST /api/admin/mapa/refresh — returns 403 for VIEWER role")
    void refresh_viewerRole_returnsForbidden() throws Exception {
        mockMvc.perform(post("/api/admin/mapa/refresh"))
            .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    @DisplayName("POST /api/admin/mapa/refresh — triggers async refresh and returns 202 for ADMIN")
    void refresh_adminRole_triggersRefreshAndReturns202() throws Exception {
        mockMvc.perform(post("/api/admin/mapa/refresh"))
            .andExpect(status().isAccepted())
            .andExpect(jsonPath("$.status").value("processing"));

        verify(mapaSearchService).refreshPoolAsync();
    }

    @Test
    @WithMockUser(roles = "EDITOR")
    @DisplayName("POST /api/admin/mapa/refresh — triggers async refresh and returns 202 for EDITOR")
    void refresh_editorRole_triggersRefreshAndReturns202() throws Exception {
        mockMvc.perform(post("/api/admin/mapa/refresh"))
            .andExpect(status().isAccepted());

        verify(mapaSearchService).refreshPoolAsync();
    }
}
