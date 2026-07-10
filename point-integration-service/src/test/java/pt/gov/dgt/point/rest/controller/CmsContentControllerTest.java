package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.GenericCmsService;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Unit tests for CmsContentController — the public CMS content delivery endpoint.
 */
@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = CmsContentController.class)
@DisplayName("CmsContentController Tests")
class CmsContentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private GenericCmsService cmsService;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private CmsSlotResponse testResponse;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        testResponse = CmsSlotResponse.builder()
                .slotId("faq")
                .rendererHint("accordion")
                .page(0)
                .size(20)
                .totalItems(2)
                .items(List.of(
                        CmsContentItem.builder()
                                .id("uuid-1")
                                .fields(Map.of("question", "Q1", "answer", "<p>A1</p>"))
                                .build(),
                        CmsContentItem.builder()
                                .id("uuid-2")
                                .fields(Map.of("question", "Q2", "answer", "<p>A2</p>"))
                                .build()
                ))
                .build();
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/content/{slotId} — should return 200 with slot content")
    void shouldReturnSlotContent() throws Exception {
        when(cmsService.fetchSlot("faq", "pt", 0, 20)).thenReturn(testResponse);

        mockMvc.perform(get("/api/cms/content/faq"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotId").value("faq"))
                .andExpect(jsonPath("$.rendererHint").value("accordion"))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items[0].id").value("uuid-1"))
                .andExpect(jsonPath("$.items[0].fields.question").value("Q1"));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/content/{slotId} — should pass query params to service")
    void shouldPassQueryParams() throws Exception {
        when(cmsService.fetchSlot("news", "en", 2, 10)).thenReturn(
                CmsSlotResponse.builder().slotId("news").page(2).size(10).totalItems(0).items(List.of()).build()
        );

        mockMvc.perform(get("/api/cms/content/news")
                        .param("lang", "en")
                        .param("page", "2")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slotId").value("news"))
                .andExpect(jsonPath("$.page").value(2));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/content/{slotId} — should return 404 for unknown slot")
    void shouldReturn404ForUnknownSlot() throws Exception {
        when(cmsService.fetchSlot(eq("nonexistent"), anyString(), anyInt(), anyInt()))
                .thenThrow(new NoSuchElementException("CMS slot not found"));

        mockMvc.perform(get("/api/cms/content/nonexistent"))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/content/{slotId}/{itemId} — should return single item")
    void shouldReturnSingleItem() throws Exception {
        CmsContentItem item = CmsContentItem.builder()
                .id("uuid-1")
                .fields(Map.of("question", "Q1", "answer", "<p>A1</p>"))
                .build();

        when(cmsService.fetchSlotItem("faq", "uuid-1", "pt")).thenReturn(item);

        mockMvc.perform(get("/api/cms/content/faq/uuid-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("uuid-1"))
                .andExpect(jsonPath("$.fields.question").value("Q1"));
    }

    @Test
    @WithAnonymousUser
    @DisplayName("GET /api/cms/content/{slotId}/{itemId} — should return 404 when item not found")
    void shouldReturn404WhenItemNotFound() throws Exception {
        when(cmsService.fetchSlotItem("faq", "bad-id", "pt")).thenReturn(null);

        mockMvc.perform(get("/api/cms/content/faq/bad-id"))
                .andExpect(status().isNotFound());
    }
}

