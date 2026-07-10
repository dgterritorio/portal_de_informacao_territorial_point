package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import pt.gov.dgt.point.rest.config.TestSecurityConfig;
import pt.gov.dgt.point.rest.dto.IntelligtRequest;
import pt.gov.dgt.point.rest.dto.IntelligtResponse;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;
import pt.gov.dgt.point.rest.service.ApiMetricService;
import pt.gov.dgt.point.rest.service.IntelligtService;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import(TestSecurityConfig.class)
@WebMvcTest(controllers = IntelligtController.class)
@DisplayName("IntelligtController Tests")
class IntelligtControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private IntelligtService intelligtService;

    @MockitoBean
    private ApiMetricService apiMetricService;

    @MockitoBean
    private SecurityMetricsService securityMetricsService;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.ApiMetricsInterceptor apiMetricsInterceptor;

    @MockitoBean
    private pt.gov.dgt.point.rest.interceptor.SecurityMetricsInterceptor securityMetricsInterceptor;

    private IntelligtRequest validRequest;
    private IntelligtResponse successResponse;

    @BeforeEach
    void setUp() throws Exception {
        when(apiMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);
        when(securityMetricsInterceptor.preHandle(any(), any(), any())).thenReturn(true);

        validRequest = IntelligtRequest.builder()
                .municipio("Lisboa")
                .primeiraComponente("Obter PDM consolidado")
                .build();

        successResponse = IntelligtResponse.builder()
                .jsonData(new IntelligtResponse.IntelligtJsonData())
                .hasPdf(false)
                .build();
    }

    @Test
    @DisplayName("Should return health status UP")
    void shouldReturnHealthStatus() throws Exception {
        mockMvc.perform(get("/api/intelligt/health"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("InteliGT API Integration"));

        verifyNoInteractions(intelligtService);
    }

    @Test
    @DisplayName("Should generate result successfully for valid request")
    void shouldGenerateResultSuccessfully() throws Exception {
        when(intelligtService.generateResult(any(IntelligtRequest.class))).thenReturn(successResponse);

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasPdf").value(false));

        verify(intelligtService, times(1)).generateResult(any(IntelligtRequest.class));
    }

    @Test
    @DisplayName("Should return 200 with PDF info when hasPdf is true")
    void shouldReturnResponseWithPdfLink() throws Exception {
        IntelligtResponse pdfResponse = IntelligtResponse.builder()
                .jsonData(new IntelligtResponse.IntelligtJsonData())
                .pdfDownloadUrl("https://inteligt.example.com/files/pdm.pdf")
                .hasPdf(true)
                .build();

        when(intelligtService.generateResult(any(IntelligtRequest.class))).thenReturn(pdfResponse);

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasPdf").value(true))
                .andExpect(jsonPath("$.pdfDownloadUrl").value("https://inteligt.example.com/files/pdm.pdf"));
    }

    @Test
    @DisplayName("Should return bad request when municipio is null")
    void shouldReturnBadRequestWhenMunicipioIsNull() throws Exception {
        IntelligtRequest request = IntelligtRequest.builder()
                .municipio(null)
                .primeiraComponente("Obter PDM consolidado")
                .build();

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andDo(print())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Município é obrigatório"));

        verifyNoInteractions(intelligtService);
    }

    @Test
    @DisplayName("Should return bad request when municipio is blank")
    void shouldReturnBadRequestWhenMunicipioIsBlank() throws Exception {
        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("   ")
                .primeiraComponente("Obter PDM consolidado")
                .build();

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andDo(print())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Município é obrigatório"));

        verifyNoInteractions(intelligtService);
    }

    @Test
    @DisplayName("Should return bad request when primeiraComponente is null")
    void shouldReturnBadRequestWhenPrimeiraComponenteIsNull() throws Exception {
        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Lisboa")
                .primeiraComponente(null)
                .build();

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andDo(print())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Primeira componente da questão é obrigatória"));

        verifyNoInteractions(intelligtService);
    }

    @Test
    @DisplayName("Should return bad request when primeiraComponente is blank")
    void shouldReturnBadRequestWhenPrimeiraComponenteIsBlank() throws Exception {
        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Lisboa")
                .primeiraComponente("  ")
                .build();

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andDo(print())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Primeira componente da questão é obrigatória"));

        verifyNoInteractions(intelligtService);
    }

    @Test
    @DisplayName("Should return 200 with error field when service response contains error")
    void shouldReturnOkWithErrorFieldWhenResponseHasError() throws Exception {
        IntelligtResponse errorResponse = IntelligtResponse.builder()
                .error("Failed to process request: OAuth failed")
                .build();

        when(intelligtService.generateResult(any(IntelligtRequest.class))).thenReturn(errorResponse);

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.error").value("Failed to process request: OAuth failed"));

        verify(intelligtService, times(1)).generateResult(any(IntelligtRequest.class));
    }

    @Test
    @DisplayName("Should return 500 when service throws an exception")
    void shouldReturnInternalServerErrorWhenServiceThrows() throws Exception {
        when(intelligtService.generateResult(any(IntelligtRequest.class)))
                .thenThrow(new RuntimeException("Unexpected service failure"));

        mockMvc.perform(post("/api/intelligt/generate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validRequest)))
                .andDo(print())
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error").value("Failed to process InteliGT request"))
                .andExpect(jsonPath("$.message").value("Unexpected service failure"));

        verify(intelligtService, times(1)).generateResult(any(IntelligtRequest.class));
    }
}
