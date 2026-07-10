package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.*;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestTemplate;

import pt.gov.dgt.point.rest.dto.IntelligtRequest;
import pt.gov.dgt.point.rest.dto.IntelligtResponse;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("IntelligtService Tests")
class IntelligtServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private RestTemplate plainRestTemplate;

    private IntelligtService service;
    private ObjectMapper objectMapper;

    private static final String BASE_URL = "https://test.inteligt.example.com";
    private static final String TOKEN = "test-bearer-token";

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        service = new IntelligtService(restTemplate, objectMapper);
        ReflectionTestUtils.setField(service, "intelligtBaseUrl", BASE_URL);
        ReflectionTestUtils.setField(service, "username", "testuser");
        ReflectionTestUtils.setField(service, "password", "testpass");
        ReflectionTestUtils.setField(service, "program", "/DGT/WebService/Test");
        ReflectionTestUtils.setField(service, "plainRestTemplate", plainRestTemplate);
    }

    /**
     * Pre-populate the token cache so getOrRefreshToken() returns TOKEN
     * without making a real OAuth call.
     */
    private void setCachedToken() {
        ReflectionTestUtils.setField(service, "cachedToken", TOKEN);
        ReflectionTestUtils.setField(service, "tokenExpiresAt", System.currentTimeMillis() + 50 * 60 * 1000L);
    }

    // -- getOrRefreshToken -------------------------------------------------------

    @Test
    @DisplayName("Should obtain OAuth token successfully")
    void shouldObtainOAuthTokenSuccessfully() {
        Map<String, Object> tokenResponse = new HashMap<>();
        tokenResponse.put("access_token", TOKEN);

        when(plainRestTemplate.exchange(
                anyString(), eq(HttpMethod.POST), any(HttpEntity.class), eq(Map.class)
        )).thenReturn(new ResponseEntity<>(tokenResponse, HttpStatus.OK));

        String token = service.getOrRefreshToken();

        assertThat(token).isEqualTo(TOKEN);
    }

    @Test
    @DisplayName("Should throw when username is blank")
    void shouldThrowWhenUsernameIsBlank() {
        ReflectionTestUtils.setField(service, "username", "");

        assertThatThrownBy(() -> service.getOrRefreshToken())
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("INTELLIGT_API_USERNAME");
    }

    @Test
    @DisplayName("Should throw when password is blank")
    void shouldThrowWhenPasswordIsBlank() {
        ReflectionTestUtils.setField(service, "password", "");

        assertThatThrownBy(() -> service.getOrRefreshToken())
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("INTELLIGT_API_PASSWORD");
    }

    @Test
    @DisplayName("Should throw when OAuth response contains no access_token")
    void shouldThrowWhenOAuthResponseHasNoAccessToken() {
        when(plainRestTemplate.exchange(
                anyString(), eq(HttpMethod.POST), any(HttpEntity.class), eq(Map.class)
        )).thenReturn(new ResponseEntity<>(new HashMap<>(), HttpStatus.OK));

        assertThatThrownBy(() -> service.getOrRefreshToken())
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("OAuth authentication failed");
    }

    @Test
    @DisplayName("Should throw when OAuth exchange fails")
    void shouldThrowWhenOAuthExchangeFails() {
        when(plainRestTemplate.exchange(
                anyString(), eq(HttpMethod.POST), any(HttpEntity.class), eq(Map.class)
        )).thenThrow(new RuntimeException("Connection refused"));

        assertThatThrownBy(() -> service.getOrRefreshToken())
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("OAuth authentication failed");
    }

    // -- generateResult -- helpers -------------------------------------------------------

    private void stubCsrfGet() {
        HttpHeaders csrfHeaders = new HttpHeaders();
        csrfHeaders.set("X-CSRF-Token", "test-csrf-token-123");
        csrfHeaders.add(HttpHeaders.SET_COOKIE, "SASWServCSRF=csrf-value-abc; Path=/; HttpOnly");
        csrfHeaders.add(HttpHeaders.SET_COOKIE, "JSESSIONID=session-id-xyz; Path=/SASJobExecution; HttpOnly");
        when(plainRestTemplate.exchange(
                contains("/SASJobExecution/"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok().headers(csrfHeaders).body("page"));
    }

    private void stubPost(String html) {
        when(restTemplate.exchange(
                contains("_program="), eq(HttpMethod.POST), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(html));
    }

    private void stubJsonGet(String urlFragment, String jsonBody) {
        when(restTemplate.exchange(
                contains(urlFragment), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(jsonBody));
    }

    private IntelligtRequest pdmRequest(String municipio) {
        return IntelligtRequest.builder()
                .municipio(municipio)
                .primeiraComponente("Obter PDM consolidado")
                .build();
    }


    // -- generateResult -- main scenarios -------------------------------------------------------

    @Test
    @DisplayName("Should return error response when getOrRefreshToken fails")
    void shouldReturnErrorResponseWhenTokenFails() {
        ReflectionTestUtils.setField(service, "username", "");
        ReflectionTestUtils.setField(service, "cachedToken", null);
        ReflectionTestUtils.setField(service, "tokenExpiresAt", 0L);

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).contains("Failed to process request");
    }

    @Test
    @DisplayName("Should generate result successfully with response.json link")
    void shouldGenerateResultSuccessfully() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Lisboa\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Lisboa");
    }

    @Test
    @DisplayName("Should include PDF URL when primeiraComponente is PDM consolidado and PDF found")
    void shouldIncludePdfUrlWhenPdmConsolidado() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "<a href='/files/abc/pdm.pdf'>pdm.pdf</a>" +
                "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Lisboa\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();
        assertThat(result.isHasPdf()).isTrue();
        assertThat(result.getPdfDownloadUrl()).contains("pdm.pdf");
    }

    @Test
    @DisplayName("Should return error when no result candidates found in HTML")
    void shouldReturnErrorWhenNoCandidatesFound() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><p>No results</p></body></html>");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).contains("Failed to process request");
    }

    @Test
    @DisplayName("Should return error when SAS job error is detected via HTML title")
    void shouldReturnErrorWhenJobErrorDetected() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<a href='/files/run.log'>run.log</a></body></html>");

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"SAS macro failed\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains(".log"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).contains("Failed to process request");
    }

    @Test
    @DisplayName("Should NOT treat job as failed when HTML has 'Job Error(s): 0' but output files exist")
    void shouldNotFalsePositiveWhenJobErrorZeroAndOutputFilesPresent() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body>" +
                 "<p>Job Error(s): 0</p>" +
                 "<a href='/files/abc/response.json'>response.json</a>" +
                 "<a href='/files/abc/pdm.pdf'>pdm.pdf</a>" +
                 "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Lisboa\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Lisboa");
        assertThat(result.isHasPdf()).isTrue();
    }

    @Test
    @DisplayName("Should NOT treat job as failed when HTML title is 'SAS Output' (success page)")
    void shouldNotFailWhenTitleIsSasOutput() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>SAS Output</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "<a href='/files/abc/pdm.pdf'>pdm.pdf</a>" +
                "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Alcochete\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Alcochete");
        assertThat(result.isHasPdf()).isTrue();
    }

    @Test
    @DisplayName("Should extract error message from span.jobexec_message_text in real SAS format")
    void shouldExtractErrorMessageFromJobexecMessageTextSpan() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>Program error. The macro VERIFICA_VAZIO will stop executing.</span>" +
                "</div>" +
                "<a href='/files/abc/run.log'>run.log</a></body></html>";

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"ERROR: macro failed\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains(".log"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).contains("Program error");
        assertThat(result.getError()).contains("VERIFICA_VAZIO");
        assertThat(result.getError()).contains("STAGE");
    }

    @Test
    @DisplayName("Should skip non-JSON candidate and fall back to valid JSON candidate")
    void shouldSkipNonJsonCandidateAndFindValidJson() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body>" +
                "<a href='/files/abc/first.json'>first.json</a>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        when(restTemplate.exchange(
                contains("first.json"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok("<html>not json</html>"));
        when(restTemplate.exchange(
                contains("response.json"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok("{\"municipio\":\"Porto\"}"));

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Porto")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .build();
        IntelligtResponse result = service.generateResult(request);

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Porto");
    }

    @Test
    @DisplayName("Should return error when all candidates return empty bodies")
    void shouldReturnErrorWhenAllCandidatesEmpty() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).contains("Failed to process request");
    }


    // -- generateResult -- segunda componente variants -------------------------

    @Test
    @DisplayName("Should build payload correctly with DateRange segundaComponente (both dates, newline separator)")
    void shouldBuildPayloadWithDateRangeBothDates() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"FARO\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Faro")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .segundaComponente(IntelligtRequest.DateRange.builder()
                        .dataInicio("2024-01-01")
                        .dataFim("2024-12-31")
                        .build())
                .build();

        IntelligtResponse result = service.generateResult(request);
        assertThat(result.getError()).isNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<HttpEntity<String>> captor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                contains("_program="),
                eq(HttpMethod.POST),
                captor.capture(),
                eq(String.class)
        );

        String postBody = captor.getValue().getBody();
        assertThat(postBody).isNotNull();
        assertThat(postBody).contains("\"segunda_componente_questao\":\"Data Inicio: 01/01/2024\\nData Fim: 31/12/2024\"");
        assertThat(postBody).contains("\"municipio\":\"FARO\"");
        assertThat(postBody).contains("\"idtype\":1");
    }

    @Test
    @DisplayName("Should build payload correctly with DateRange -- end date only")
    void shouldBuildPayloadWithDateRangeEndDateOnly() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Braga\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Braga")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .segundaComponente(IntelligtRequest.DateRange.builder()
                        .dataInicio(null)
                        .dataFim("2024-06-30")
                        .build())
                .build();

        IntelligtResponse result = service.generateResult(request);

        assertThat(result.getError()).isNull();
    }

    @Test
    @DisplayName("Should build payload correctly with string date (yyyy-MM-dd) as segundaComponente")
    void shouldBuildPayloadWithStringDate() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Aveiro\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Aveiro")
                .primeiraComponente("Obter PDM consolidado")
                .segundaComponente("2024-06-15")
                .build();

        IntelligtResponse result = service.generateResult(request);

        assertThat(result.getError()).isNull();
    }

    @Test
    @DisplayName("Should build payload correctly with Map segundaComponente (JSON deserialization fallback)")
    void shouldBuildPayloadWithMapSegundaComponente() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Coimbra\"}");

        Map<String, String> dateMap = new HashMap<>();
        dateMap.put("dataInicio", "2024-03-01");
        dateMap.put("dataFim", "2024-03-31");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Coimbra")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .segundaComponente(dateMap)
                .build();

        IntelligtResponse result = service.generateResult(request);

        assertThat(result.getError()).isNull();
    }

    @Test
    @DisplayName("Should detect genuine SAS failure when 'Program error' appears even with output files")
    void shouldDetectGenuineFailureWhenProgramErrorWithOutputFiles() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>Program error.<br />The macro VERIFICA_VAZIO will stop executing.</span>" +
                "</div>" +
                "<div class='jobexec_collection_container'>" +
                "<nav class='jobexec_collection_nav'>" +
                "<a class='jobexec_collection_a' href=\"/files/files/8377d330/content\" target=\"jobexec_frame\">FF0BF521.log</a><br/>" +
                "<a class='jobexec_collection_a' href=\"/files/files/28455b1a/content\" target=\"jobexec_frame\">_webout.html</a><br/>" +
                "<a class='jobexec_collection_a' href=\"/files/files/0d904771/content\" target=\"jobexec_frame\">body</a><br/>" +
                "</nav></div></body></html>";

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"ERROR: The macro VERIFICA_VAZIO will stop executing.\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains("8377d330"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).contains("Program error");
    }

    @Test
    @DisplayName("Should detect genuine SAS failure when 'will stop executing' appears even with output files")
    void shouldDetectGenuineFailureWhenWillStopExecutingWithOutputFiles() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>The macro VERIFICA_VAZIO will stop executing.</span>" +
                "</div>" +
                "<a href='/files/abc/body'>body</a></body></html>";

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).isNotNull();
        assertThat(result.getError()).contains("will stop executing");
    }

    @Test
    @DisplayName("Should extract SAS error message from HTML span tag (real SAS format)")
    void shouldExtractSasErrorMessageFromHtml() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>Program error.<br />The macro VERIFICA_VAZIO will stop executing.</span>" +
                "</div>" +
                "<a href='/files/abc/run.log'>run.log</a></body></html>";

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"ERROR: macro failed\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains(".log"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).contains("Program error");
        assertThat(result.getError()).contains("VERIFICA_VAZIO");
    }

    @Test
    @DisplayName("Should produce user-friendly VERIFICA_VAZIO error message in Portuguese")
    void shouldProduceUserFriendlyVerificaVazioErrorMessage() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>Program error.<br />The macro VERIFICA_VAZIO will stop executing.</span>" +
                "</div>" +
                "<a href='/files/abc/run.log'>run.log</a></body></html>";

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"ERROR: The macro VERIFICA_VAZIO will stop executing.\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains(".log"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Alcochete"));

        assertThat(result.getError()).contains("VERIFICA_VAZIO");
        assertThat(result.getError()).contains("macro");
        assertThat(result.getError()).contains("STAGE");
        assertThat(result.getError()).contains("DGT SAS");
    }

    @Test
    @DisplayName("Should include SAS log in error message for non-VERIFICA_VAZIO failures")
    void shouldIncludeSasLogForGenericFailure() {
        setCachedToken();
        stubCsrfGet();
        String html = "<html><head><title>Job Error</title></head><body>" +
                "<h1 style='display:none' aria-label='Job Error'>Job Error</h1>" +
                "<div class='jobexec_message_rightdiv jobexec_error_heading'>" +
                "Job Error    <br/><br/>" +
                "<span class='jobexec_message_text'>Some other SAS error occurred.</span>" +
                "</div>" +
                "<a href='/files/abc/run.log'>run.log</a></body></html>";

        String logJson = "{\"items\":[{\"type\":\"error\",\"line\":\"ERROR: Data step error in DATA step.\"}],\"count\":1}";
        when(restTemplate.exchange(
                contains(".log"), eq(HttpMethod.GET), any(HttpEntity.class), eq(String.class)
        )).thenReturn(ResponseEntity.ok(logJson));

        stubPost(html);

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).contains("Some other SAS error occurred");
        assertThat(result.getError()).contains("SAS log");
        assertThat(result.getError()).contains("Data step error");
    }

    @Test
    @DisplayName("Should not include PDF when primeiraComponente is not PDM consolidado")
    void shouldNotIncludePdfForNonPdmRequest() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "<a href='/files/abc/pdm.pdf'>pdm.pdf</a>" +
                "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Set\u00fabal\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Set\u00fabal")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .build();

        IntelligtResponse result = service.generateResult(request);

        assertThat(result.getError()).isNull();
        assertThat(result.isHasPdf()).isFalse();
        assertThat(result.getPdfDownloadUrl()).isNull();
    }

    @Test
    @DisplayName("Should forward only SASWServCSRF cookie on POST (not JSESSIONID)")
    void shouldForwardOnlyCsrfCookieOnPost() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Lisboa\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<HttpEntity<String>> captor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                contains("_program="),
                eq(HttpMethod.POST),
                captor.capture(),
                eq(String.class)
        );

        HttpHeaders postHeaders = captor.getValue().getHeaders();
        String cookieHeader = postHeaders.getFirst("Cookie");

        assertThat(cookieHeader).isNotNull();
        assertThat(cookieHeader).contains("SASWServCSRF=csrf-value-abc");
        assertThat(cookieHeader).doesNotContain("JSESSIONID");

        assertThat(postHeaders.getFirst("X-CSRF-Token")).isEqualTo("test-csrf-token-123");
    }

    // -- Full skeleton with empty pesquisa orientada for PDM consolidado ---------------------------

    @Test
    @DisplayName("Should send full skeleton with PDM consolidado primeira and empty segunda (per reference)")
    void shouldSendFullSkeletonWithPdmConsolidadoAndEmptySegunda() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"ALCOCHETE\"}");

        IntelligtRequest request = pdmRequest("Alcochete");
        assertThat(request.getSegundaComponente()).isNull();

        IntelligtResponse result = service.generateResult(request);
        assertThat(result.getError()).isNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<HttpEntity<String>> captor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                contains("_program="),
                eq(HttpMethod.POST),
                captor.capture(),
                eq(String.class)
        );

        String postBody = captor.getValue().getBody();
        assertThat(postBody).isNotNull();

        assertThat(postBody).contains("\"primeira_componente_questao\":\"Obter PDM consolidado\"");
        assertThat(postBody).contains("\"segunda_componente_questao\":\"\"");
        assertThat(postBody).contains("\"idtype\":1");
        assertThat(postBody).contains("\"nome_area\":\"\"");
        assertThat(postBody).contains("\"municipio\":\"ALCOCHETE\"");
        assertThat(postBody).contains("\"resp_s_crus\":\"\"");
        assertThat(postBody).contains("\"resp_s_srup\":\"\"");
    }

    @Test
    @DisplayName("Should send full skeleton with PDM consolidado primeira and user-provided date as segunda")
    void shouldSendFullSkeletonWithPdmConsolidadoAndUserDate() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"LISBOA\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Lisboa")
                .primeiraComponente("Obter PDM consolidado")
                .segundaComponente("2025-12-31")
                .build();

        IntelligtResponse result = service.generateResult(request);
        assertThat(result.getError()).isNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<HttpEntity<String>> captor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                contains("_program="),
                eq(HttpMethod.POST),
                captor.capture(),
                eq(String.class)
        );

        String postBody = captor.getValue().getBody();
        assertThat(postBody).isNotNull();
        assertThat(postBody).contains("\"municipio\":\"LISBOA\"");
        assertThat(postBody).contains("\"idtype\":1");
        assertThat(postBody).contains("\"resp_s_crus\":\"\"");
        assertThat(postBody).contains("\"resp_s_srup\":\"\"");
        assertThat(postBody).contains("\"primeira_componente_questao\":\"Obter PDM consolidado\"");
        assertThat(postBody).contains("\"segunda_componente_questao\":\"31/12/2025\"");
    }

    @Test
    @DisplayName("Should NOT default date for non-PDM-consolidado queries")
    void shouldNotDefaultDateForNonPdmQueries() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body><a href='/files/abc/response.json'>response.json</a></body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Porto\"}");

        IntelligtRequest request = IntelligtRequest.builder()
                .municipio("Porto")
                .primeiraComponente("Obter as din\u00e2micas existentes")
                .build();

        IntelligtResponse result = service.generateResult(request);
        assertThat(result.getError()).isNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<HttpEntity<String>> captor = ArgumentCaptor.forClass(HttpEntity.class);
        verify(restTemplate).exchange(
                contains("_program="),
                eq(HttpMethod.POST),
                captor.capture(),
                eq(String.class)
        );

        String postBody = captor.getValue().getBody();
        assertThat(postBody).isNotNull();
        assertThat(postBody).contains("\"segunda_componente_questao\":\"\"");
    }

    // -- Regression: MLOGIC trace false positive -----------------------------------------

    @Test
    @DisplayName("Should NOT treat job as failed when HTML title is 'SAS Output' but body contains MLOGIC traces with 'will stop executing'")
    void shouldNotFalsePositiveWhenMlogicTracesContainWillStopExecuting() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>SAS Output</title></head><body>" +
                "<p>Job completed successfully.</p>" +
                "<p>MLOGIC(VERIFY): %IF condition NOT %index(&target,%qsubstr(&text,&i,1)) is TRUE</p>" +
                "<p>MLOGIC(VERIFY): %GOTO verfnd (label resolves to VERFND).</p>" +
                "<p>MLOGIC(JESEND): %IF condition (%eval(&_JOBERROR) ne 0) is FALSE</p>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "<a href='/files/abc/pdm.pdf'>pdm.pdf</a>" +
                "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Lisboa\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Lisboa");
        assertThat(result.isHasPdf()).isTrue();
    }

    @Test
    @DisplayName("Should NOT treat job as failed when HTML title is blank but body contains MLOGIC traces with 'will stop executing'")
    void shouldNotFalsePositiveWhenTitleBlankAndMlogicTracesPresent() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><body>" +
                "<p>Job completed.</p>" +
                "<p>MLOGIC(VERIFY): %IF condition NOT %index(&target,%qsubstr(&text,&i,1)) is TRUE</p>" +
                "<p>MLOGIC(JESEND): %IF condition (%eval(&_JOBERROR) ne 0) is FALSE</p>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");
        stubJsonGet("response.json", "{\"municipio\":\"Porto\"}");

        IntelligtResponse result = service.generateResult(pdmRequest("Porto"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("Porto");
    }

    @Test
    @DisplayName("Should sanitize SAS malformed JSON [Sem Resultado] before Jackson parsing")
    void shouldSanitizeSemResultadoInJson() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        String malformedJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [Sem Resultado],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [\"empreendimentos turisticos\"],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\", \"Cap\u00edtulo II\"],\n" +
                "    \"conteudo\": [\"Texto do PDM|par\u00e1grafo 2\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", malformedJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getCrus().getConteudo())
                .containsExactly("Sem Resultado");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks())
                .containsExactly("Cap\u00edtulo I", "Cap\u00edtulo II");
    }

    @Test
    @DisplayName("Should sanitize SAS malformed JSON [Sem Resultados] (plural) before Jackson parsing")
    void shouldSanitizeSemResultadosPluralInJson() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        String malformedJson = "{\n" +
                "  \"municipio\": \"LISBOA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [Sem Resultados],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", malformedJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Lisboa"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("LISBOA");
        assertThat(result.getJsonData().getCrus().getConteudo())
                .containsExactly("Sem Resultados");
    }

    @Test
    @DisplayName("Should sanitize SAS bare unquoted string value in segunda_componente_questao")
    void shouldSanitizeBareUnquotedStringValue() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        String malformedJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [\"Sem Resultado\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": empreendimentos tur\u00edsticos,\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\", \"Cap\u00edtulo II\"],\n" +
                "    \"conteudo\": [\"Texto do PDM|par\u00e1grafo 2\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", malformedJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks())
                .containsExactly("Cap\u00edtulo I", "Cap\u00edtulo II");
        assertThat(result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao())
                .isEqualTo("empreendimentos tur\u00edsticos");
    }

    @Test
    @DisplayName("Should sanitize SAS bare unquoted string inside array brackets")
    void shouldSanitizeBareStringInArray() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        String malformedJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [\"Sem Resultado\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [empreendimentos turisticos],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\", \"Cap\u00edtulo II\"],\n" +
                "    \"conteudo\": [\"Texto do PDM|par\u00e1grafo 2\"],\n" +
                "    \"sinonimos\": [.],\n" +
                "    \"conceitos_associados\": [.]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", malformedJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks())
                .containsExactly("Cap\u00edtulo I", "Cap\u00edtulo II");
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isInstanceOf(java.util.List.class);
        @SuppressWarnings("unchecked")
        java.util.List<String> scqList = (java.util.List<String>) scq;
        assertThat(scqList).containsExactly("empreendimentos turisticos");
        assertThat(result.getJsonData().getPesquisaOrientada().getSinonimos())
                .containsExactly(".");
        assertThat(result.getJsonData().getPesquisaOrientada().getConceitosAssociados())
                .containsExactly(".");
    }

    @Test
    @DisplayName("Should NOT modify already-valid JSON arrays with quoted strings")
    void shouldNotModifyValidJsonArrays() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        String validJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [\"Sem Resultado\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [\"empreendimentos turisticos\"],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\", \"Cap\u00edtulo II\"],\n" +
                "    \"conteudo\": [\"Texto do PDM|par\u00e1grafo 2\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", validJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks())
                .containsExactly("Cap\u00edtulo I", "Cap\u00edtulo II");
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isInstanceOf(java.util.List.class);
        @SuppressWarnings("unchecked")
        java.util.List<String> scqList = (java.util.List<String>) scq;
        assertThat(scqList).containsExactly("empreendimentos turisticos");
        assertThat(result.getJsonData().getPesquisaOrientada().getSinonimos())
                .containsExactly(".");
    }

    @Test
    @DisplayName("Should sanitize SAS conteudo array: split by pipe separator and escape internal ASCII double quotes")
    void shouldSanitizeConteudoArrayWithPipesAndInternalQuotes() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // SAS LIBNAME JSON engine outputs PDM legal text with:
        // 1. "|" as array element separator (instead of comma)
        // 2. Unescaped ASCII double quotes inside string values
        //    (Portuguese legal quotations like "estabelecimentos hoteleiros...")
        // The conteudo fix (runs LAST after other sanitization steps):
        //   - Finds "conteudo": ["..."], lines
        //   - Splits by "|" (pipe between quotes)
        //   - Escapes any internal " in each segment
        //   - Rejoins with ","
        String jsonWithPipesAndQuotes = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [\"empreendimentos turisticos\"],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\", \"Cap\u00edtulo II\"],\n" +
                "    \"conteudo\": [\"Texto do PDM|par\u00e1grafo 2\"|\"Outro texto com \\\"aspas\\\" internas|mais par\u00e1grafos\"|\"Terceiro elemento simples\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", jsonWithPipesAndQuotes);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        // Should succeed — pipes split into separate array elements,
        // internal quotes are escaped
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .hasSize(3)
                .containsExactly(
                        "Texto do PDM|par\u00e1grafo 2",
                        "Outro texto com \"aspas\" internas|mais par\u00e1grafos",
                        "Terceiro elemento simples");
        // Pipe INSIDE a string (between "Texto do PDM" and "parágrafo 2") is preserved
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo().get(0))
                .contains("|");
        // Internal ASCII double quotes are preserved as literal " characters
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo().get(1))
                .contains("\"aspas\"");
    }

    @Test
    @DisplayName("Should sanitize SAS invalid JSON escape sequences like backslash-digit in string values")
    void shouldSanitizeInvalidJsonEscapeSequences() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // SAS outputs PDM legal text with raw backslashes like \1, \2 that are
        // not valid JSON escape sequences. Valid escapes: \" \\ \/ \b \f \n \r \t
        String jsonWithInvalidEscapes = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [\"empreendimentos turisticos\"],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\"],\n" +
                "    \"conteudo\": [\"Texto com \\1 escape inv\u00e1lido|par\u00e1grafo 2\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", jsonWithInvalidEscapes);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        // Should succeed -- invalid escapes are sanitized to double backslash
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        // The conteudo fix only splits by "|" (pipe between quotes), not bare |.
        // This test has | inside a single string, so it stays as 1 element.
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .hasSize(1)
                .first()
                .asString()
                .contains("\\1")  // sanitized \\1 → \\\\1 in JSON → Jackson parses as literal backslash + "1"
                .contains("|");   // bare pipe inside string is preserved
    }

    @Test
    @DisplayName("Should NOT modify valid JSON escape sequences like backslash-n, backslash-t, backslash-quote")
    void shouldNotModifyValidJsonEscapeSequences() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // Valid JSON escapes should pass through unchanged
        String jsonWithValidEscapes = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [\"empreendimentos turisticos\"],\n" +
                "    \"bookmarks\": [\"Cap\u00edtulo I\"],\n" +
                "    \"conteudo\": [\"Texto com \\n newline e \\t tab e \\\" quote\"],\n" +
                "    \"sinonimos\": [\".\"],\n" +
                "    \"conceitos_associados\": [\".\"]\n" +
                "  }\n" +
                "}";
        stubJsonGet("response.json", jsonWithValidEscapes);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        // Should succeed -- valid escapes are NOT doubled
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        // The content should still contain the original valid escapes
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .isNotEmpty()
                .first()
                .asString()
                .contains("\n")    // \\n parsed by Jackson as actual newline
                .contains("\t")    // \\t parsed by Jackson as actual tab
                .contains("\"");   // \\\" parsed by Jackson as actual double-quote
    }

    @Test
    @DisplayName("Should parse real RefPDM response with all SAS malformations simultaneously")
    void shouldParseRealRefPdmResponseWithAllMalformations() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // Real SAS LIBNAME JSON output for ODEMIRA + "Obter referência no PDM" + "empreendimentos turísticos"
        // Contains ALL malformations simultaneously:
        //   1. [Sem Resultado] — bare unquoted string in CRUS.conteudo
        //   2. [empreendimentos turisticos] — bare unquoted string in segunda_componente_questao
        //   3. [.] — bare dot in sinonimos and conceitos_associados
        //   4. \\1 — invalid JSON escape sequences in conteudo text
        //   5. "|" — pipe as array element separator in conteudo (SAS LIBNAME quirk)
        //   6. Internal ASCII " — unescaped double quotes in legal text
        // NOTE: The conteudo array uses SAS pipe-separated format:
        //   "conteudo": ["text1"|"text2"|"text3"]
        // where "|" is the element separator (NOT a JSON comma).
        // Internal ASCII " in legal text (e.g. "estabelecimentos") must be escaped.
        // We use string concatenation with "\"" to produce literal unescaped " in the JSON,
        // matching exactly what SAS LIBNAME engine outputs.
        String realMalformedJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [Sem Resultado],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"SRUP\": {\n" +
                "    \"designacao_servidao\": \" \",\n" +
                "    \"tipologia\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"LIMITES_IGT\": {\n" +
                "    \"designacao_igt\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": [empreendimentos turisticos],\n" +
                "    \"bookmarks\": [\"CAP\\u00cdTULO II - 15\",\" CAP\\u00cdTULO III - SEC\\u00c7\\u00c3O I - 27\",\" CAP\\u00cdTULO III - SEC\\u00c7\\u00c3O II - SUBSEC\\u00c7\\u00c3O II - 43\"],\n" +
                "    \"conteudo\": [\"CAP\\u00cdTULO II - 15 - Espa\\u00e7os tur\\u00edsticos\\1 Texto com " + "\"" + "aspas" + "\"" + " internas \"|\" 2 - Est\\u00e3o inclu\\u00eddas \"|\" CAP\\u00cdTULO III - 27 - Empreendimentos tur\\u00edsticos\\1 Inser\\u00e7\\u00e3o territorial \"|\" _a_ ) Em solo rural: \"|\" _i_ ) Isolados; \"|\" _ii_ ) N\\u00facleos. \"|\" _b_ ) Em solo urbano: \"|\" _i_ ) Per\\u00edmetros urbanos; \"|\" _ii_ ) N\\u00facleos urbanos. \"|\" 2 - Tipos admitidos \"|\" 3 - Requisitos \"|\" _a_ ) Edif\\u00edcios existentes \"|\" _b_ ) \\u00cdndice 0,04 \"|\" _c_ ) M\\u00e1ximo 200 camas \"|\" _d_ ) DL 39/2008 \"|\" _e_ ) Dois pisos \"|\" _f_ ) Impermeabiliza\\u00e7\\u00e3o 0,2 \"|\" _g_ ) Orla costeira. \"|\" 4 - N\\u00facleos desenvolvimento \"|\" 5 - Per\\u00edmetros urbanos \"|\" 6 - N\\u00facleos urbanos \"|\" _a_ ) Concentra\\u00e7\\u00e3o \"|\" _b_ ) Solu\\u00e7\\u00f5es arquitet\\u00f3nicas \"|\" _c_ ) Patrim\\u00f3nio cultural \"|\" 1 - \\u00c1reas Consolidadas \"|\" 2 - Transforma\\u00e7\\u00e3o \"|\" 1 - Sem preju\\u00edzo \"|\" _a_ ) Obras agr\\u00edcolas \"|\" _i_ ) C\\u00e9rcea 6,5m \"|\" _b_ ) Empreendimentos tur\\u00edsticos \"|\" _c_ ) Resid\\u00eancia pr\\u00f3pria \"|\" _d_ ) Qualidade agricultor \"|\" _i_ ) 4ha \"|\" _ii_ ) 500m\\u00b2 \"|\" _iii_ ) Um piso \"|\" _iv_ ) Inalienabilidade \"|\" 2 - Infraestruturas \"|\" 3 - Arquitetura tradicional \"|\" Espa\\u00e7os Tur\\u00edsticos definidos no artigo 15.\\u00ba.\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [.],\n" +
                "    \"conceitos_associados\": [.]\n" +
                "  },\n" +
                "  \"REFINAMENTO\": {\n" +
                "    \"area\": \" \",\n" +
                "    \"categoria\": [ ],\n" +
                "    \"subcategoria\": [ ],\n" +
                "    \"servidao\": [ ],\n" +
                "    \"outros_regimes\": [ ]\n" +
                "  },\n" +
                "  \"imagem\": \" \",\n" +
                "  \"tabela\": \" \",\n" +
                "  \"anexo\": \" \"\n" +
                "}";
        stubJsonGet("response.json", realMalformedJson);

        IntelligtResponse result = service.generateResult(pdmRequest("Odemira"));

        // Should succeed — all malformations are sanitized
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ODEMIRA");

        // CRUS: [Sem Resultado] → ["Sem Resultado"]
        assertThat(result.getJsonData().getCrus()).isNotNull();
        assertThat(result.getJsonData().getCrus().getConteudo())
                .containsExactly("Sem Resultado");

        // PESQUISA_ORIENTADA: all fields populated
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();

        // segunda_componente_questao: [empreendimentos turisticos] → ["empreendimentos turisticos"]
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isInstanceOf(java.util.List.class);
        @SuppressWarnings("unchecked")
        java.util.List<String> scqList = (java.util.List<String>) scq;
        assertThat(scqList).containsExactly("empreendimentos turisticos");

        // bookmarks: should have multiple entries
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks())
                .isNotEmpty()
                .hasSize(3)
                .anyMatch(b -> b.contains("CAP\u00cdTULO II"))
                .anyMatch(b -> b.contains("CAP\u00cdTULO III"));

        // conteudo: pipe-split into multiple elements, invalid escapes sanitized
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .isNotEmpty()
                .hasSizeGreaterThan(10);  // many pipe-separated segments

        // sinonimos: [.] → ["."]
        assertThat(result.getJsonData().getPesquisaOrientada().getSinonimos())
                .containsExactly(".");

        // conceitos_associados: [.] → ["."]
        assertThat(result.getJsonData().getPesquisaOrientada().getConceitosAssociados())
                .containsExactly(".");
    }

    @Test
    @DisplayName("Should preserve proper JSON conteudo arrays (no pipes) for Obter as dinâmicas existentes")
    void shouldPreserveProperJsonConteudoArraysForDinamicasExistentes() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // "Obter as dinâmicas existentes" returns proper JSON arrays (comma-separated,
        // no SAS pipe separators). The fixConteudoPipeArrays() guard must detect this
        // and leave the array untouched — otherwise a 3-element array ["a","b","c"]
        // would be corrupted into a single-element array ["a\", \"b\", \"c"].
        String dinamicasJson = "{\n" +
                "  \"municipio\": \"ALCOCHETE\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"SRUP\": {\n" +
                "    \"designacao_servidao\": \" \",\n" +
                "    \"tipologia\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"LIMITES_IGT\": {\n" +
                "    \"designacao_igt\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter as din\\u00e2micas existentes\",\n" +
                "    \"segunda_componente_questao\": \"Data Inicio: 01/01/2021\\nData Fim: 11/06/2026\",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [\"1\\u00aa ALTERA\\u00c7\\u00c3O, AVISO 17956/2018, 04/12/18\", \"2\\u00aa ALTERA\\u00c7\\u00c3O, AVISO 14820/2020, 28/09/20\", \"3\\u00aa ALTERA\\u00c7\\u00c3O SIMPLIFICADA, AVISO 15747/2024/2, 30/07/24\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"REFINAMENTO\": {\n" +
                "    \"area\": \" \",\n" +
                "    \"categoria\": [ ],\n" +
                "    \"subcategoria\": [ ],\n" +
                "    \"servidao\": [ ],\n" +
                "    \"outros_regimes\": [ ]\n" +
                "  },\n" +
                "  \"imagem\": \" \",\n" +
                "  \"tabela\": \" \",\n" +
                "  \"anexo\": \" \"\n" +
                "}";
        stubJsonGet("response.json", dinamicasJson);

        IntelligtResponse result = service.generateResult(dinamicasRequest("Alcochete"));

        // Should succeed — proper JSON arrays pass through unchanged
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ALCOCHETE");

        // PESQUISA_ORIENTADA: conteudo must have exactly 3 elements (not corrupted into 1)
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .isNotEmpty()
                .hasSize(3)
                .containsExactly(
                        "1\u00aa ALTERA\u00c7\u00c3O, AVISO 17956/2018, 04/12/18",
                        "2\u00aa ALTERA\u00c7\u00c3O, AVISO 14820/2020, 28/09/20",
                        "3\u00aa ALTERA\u00c7\u00c3O SIMPLIFICADA, AVISO 15747/2024/2, 30/07/24"
                );

        // segunda_componente_questao: should be a string (not array) for dinâmicas
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isInstanceOf(String.class);
        assertThat((String) scq).contains("Data Inicio:");
        assertThat((String) scq).contains("Data Fim:");
    }

    @Test
    @DisplayName("Should return full dinâmicas response with empty CRUS/SRUP/LIMITES_IGT and populated PESQUISA_ORIENTADA")
    void shouldReturnFullDinamicasResponseWithEmptySectionsAndPopulatedPesquisaOrientada() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // Simulate a complete SAS response for "Obter as dinâmicas existentes".
        // Per INTELIGT.md, CRUS, SRUP, and LIMITES_IGT are all empty (Campo Vazio)
        // for dinâmicas queries. Only PESQUISA_ORIENTADA has data.
        // The conteudo is a proper JSON array (comma-separated, no SAS pipes).
        String dinamicasFullJson = "{\n" +
                "  \"municipio\": \"ALCOCHETE\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"SRUP\": {\n" +
                "    \"designacao_servidao\": \" \",\n" +
                "    \"tipologia\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"LIMITES_IGT\": {\n" +
                "    \"designacao_igt\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter as din\\u00e2micas existentes\",\n" +
                "    \"segunda_componente_questao\": \"Data Inicio: 01/01/2021\\nData Fim: 11/06/2026\",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [\"1\\u00aa ALTERA\\u00c7\\u00c3O, AVISO 17956/2018, 04/12/18\", \"2\\u00aa ALTERA\\u00c7\\u00c3O, AVISO 14820/2020, 28/09/20\", \"3\\u00aa ALTERA\\u00c7\\u00c3O SIMPLIFICADA, AVISO 15747/2024/2, 30/07/24\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"REFINAMENTO\": {\n" +
                "    \"area\": \" \",\n" +
                "    \"categoria\": [ ],\n" +
                "    \"subcategoria\": [ ],\n" +
                "    \"servidao\": [ ],\n" +
                "    \"outros_regimes\": [ ]\n" +
                "  },\n" +
                "  \"imagem\": \" \",\n" +
                "  \"tabela\": \" \",\n" +
                "  \"anexo\": \" \"\n" +
                "}";
        stubJsonGet("response.json", dinamicasFullJson);

        IntelligtResponse result = service.generateResult(dinamicasRequest("Alcochete"));

        // -- Top-level assertions --
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ALCOCHETE");

        // -- CRUS: present but all content fields empty (expected per INTELIGT.md) --
        assertThat(result.getJsonData().getCrus()).isNotNull();
        assertThat(result.getJsonData().getCrus().getDesignacaoPlano()).isEqualTo(" ");
        assertThat(result.getJsonData().getCrus().getBookmarks()).isEmpty();
        assertThat(result.getJsonData().getCrus().getConteudo()).isEmpty();
        assertThat(result.getJsonData().getCrus().getSimplificacao()).isEmpty();
        assertThat(result.getJsonData().getCrus().getSinonimos()).isEmpty();
        assertThat(result.getJsonData().getCrus().getConceitosAssociados()).isEmpty();

        // -- SRUP: present but all content fields empty (expected per INTELIGT.md) --
        assertThat(result.getJsonData().getSrup()).isNotNull();
        assertThat(result.getJsonData().getSrup().getDesignacaoServidao()).isEqualTo(" ");
        assertThat(result.getJsonData().getSrup().getTipologia()).isEqualTo(" ");
        assertThat(result.getJsonData().getSrup().getBookmarks()).isEmpty();
        assertThat(result.getJsonData().getSrup().getConteudo()).isEmpty();
        assertThat(result.getJsonData().getSrup().getSimplificacao()).isEmpty();
        assertThat(result.getJsonData().getSrup().getSinonimos()).isEmpty();
        assertThat(result.getJsonData().getSrup().getConceitosAssociados()).isEmpty();

        // -- LIMITES_IGT: present but all content fields empty (expected per INTELIGT.md) --
        assertThat(result.getJsonData().getLimitesIgt()).isNotNull();
        assertThat(result.getJsonData().getLimitesIgt().getDesignacaoIgt()).isEqualTo(" ");
        assertThat(result.getJsonData().getLimitesIgt().getBookmarks()).isEmpty();
        assertThat(result.getJsonData().getLimitesIgt().getConteudo()).isEmpty();
        assertThat(result.getJsonData().getLimitesIgt().getSimplificacao()).isEmpty();
        assertThat(result.getJsonData().getLimitesIgt().getSinonimos()).isEmpty();
        assertThat(result.getJsonData().getLimitesIgt().getConceitosAssociados()).isEmpty();

        // -- PESQUISA_ORIENTADA: the only section with data --
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getPrimeiraComponenteQuestao())
                .isEqualTo("Obter as dinâmicas existentes");

        // segunda_componente_questao: string with newline-separated date labels
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isInstanceOf(String.class);
        assertThat((String) scq).contains("Data Inicio: 01/01/2021");
        assertThat((String) scq).contains("Data Fim: 11/06/2026");

        // bookmarks: empty for dinâmicas (no PDM article references)
        assertThat(result.getJsonData().getPesquisaOrientada().getBookmarks()).isEmpty();

        // conteudo: proper JSON array preserved with exactly 3 entries
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .isNotEmpty()
                .hasSize(3)
                .containsExactly(
                        "1ª ALTERAÇÃO, AVISO 17956/2018, 04/12/18",
                        "2ª ALTERAÇÃO, AVISO 14820/2020, 28/09/20",
                        "3ª ALTERAÇÃO SIMPLIFICADA, AVISO 15747/2024/2, 30/07/24"
                );

        assertThat(result.getJsonData().getPesquisaOrientada().getSimplificacao()).isEmpty();
        assertThat(result.getJsonData().getPesquisaOrientada().getSinonimos()).isEmpty();
        assertThat(result.getJsonData().getPesquisaOrientada().getConceitosAssociados()).isEmpty();

        // -- REFINAMENTO: present but empty --
        assertThat(result.getJsonData().getRefinamento()).isNotNull();
        assertThat(result.getJsonData().getRefinamento().getArea()).isEqualTo(" ");
        assertThat(result.getJsonData().getRefinamento().getCategoria()).isEmpty();
        assertThat(result.getJsonData().getRefinamento().getSubcategoria()).isEmpty();
        assertThat(result.getJsonData().getRefinamento().getServidao()).isEmpty();
        assertThat(result.getJsonData().getRefinamento().getOutrosRegimes()).isEmpty();

        // -- No PDF for dinâmicas --
        assertThat(result.isHasPdf()).isFalse();
    }

    private IntelligtRequest dinamicasRequest(String municipio) {
        return IntelligtRequest.builder()
                .municipio(municipio)
                .primeiraComponente("Obter as dinâmicas existentes")
                .segundaComponente(IntelligtRequest.DateRange.builder()
                        .dataInicio("01/01/2021")
                        .dataFim("11/06/2026")
                        .build())
                .build();
    }

    private IntelligtRequest refPdmRequest(String municipio, String keyword) {
        return IntelligtRequest.builder()
                .municipio(municipio)
                .primeiraComponente("Obter referência no PDM")
                .segundaComponente(keyword)
                .build();
    }

    // -- formatSegundaComponente: keyword pass-through for RefPDM -----------------------------------

    @Test
    @DisplayName("Should pass keyword string unchanged for 'Obter referência no PDM' (not date-converted)")
    void shouldPassKeywordUnchangedForRefPdm() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // The reference SAS response for ODEMIRA + "empreendimentos turísticos"
        String refPdmJson = "{\n" +
                "  \"municipio\": \"ODEMIRA\",\n" +
                "  \"CRUS\": { \"designacao_plano\": \" \", \"bookmarks\": [], \"conteudo\": [\"Sem Resultado\"], \"simplificacao\": [], \"sinonimos\": [], \"conceitos_associados\": [] },\n" +
                "  \"SRUP\": { \"designacao_servidao\": \" \", \"tipologia\": \" \", \"bookmarks\": [], \"conteudo\": [], \"simplificacao\": [], \"sinonimos\": [], \"conceitos_associados\": [] },\n" +
                "  \"LIMITES_IGT\": { \"designacao_igt\": \" \", \"bookmarks\": [], \"conteudo\": [], \"simplificacao\": [], \"sinonimos\": [], \"conceitos_associados\": [] },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter refer\\u00eancia no PDM\",\n" +
                "    \"segunda_componente_questao\": \"empreendimentos tur\\u00edsticos\",\n" +
                "    \"bookmarks\": [\"CAP\\u00cdTULO II - 15\"],\n" +
                "    \"conteudo\": [\"Texto de teste\"],\n" +
                "    \"simplificacao\": [],\n" +
                "    \"sinonimos\": [],\n" +
                "    \"conceitos_associados\": []\n" +
                "  },\n" +
                "  \"REFINAMENTO\": { \"area\": \" \", \"categoria\": [], \"subcategoria\": [], \"servidao\": [], \"outros_regimes\": [] },\n" +
                "  \"imagem\": \" \",\n" +
                "  \"tabela\": \" \",\n" +
                "  \"anexo\": \" \"\n" +
                "}";
        stubJsonGet("response.json", refPdmJson);

        // Capture the POST body to verify the keyword was NOT date-converted
        org.mockito.ArgumentCaptor<HttpEntity> postCaptor = org.mockito.ArgumentCaptor.forClass(HttpEntity.class);

        IntelligtResponse result = service.generateResult(
                refPdmRequest("ODEMIRA", "empreendimentos turísticos"));

        // Verify the keyword is in the payload unchanged (not date-converted)
        verify(restTemplate).exchange(
                contains("_program="), eq(HttpMethod.POST), postCaptor.capture(), eq(String.class));
        String payload = (String) postCaptor.getValue().getBody();
        // The keyword must appear in the payload as-is (possibly with Unicode escapes).
        // Crucially, it must NOT be date-converted (e.g. "01/01/2024").
        assertThat(payload).contains("segunda_componente_questao");
        assertThat(payload).contains("empreendimentos");
        assertThat(payload).doesNotContain("Data Inicio:");

        // Verify response parsed successfully
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getPrimeiraComponenteQuestao())
                .isEqualTo("Obter referência no PDM");
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .containsExactly("Texto de teste");
    }

    @Test
    @DisplayName("Should parse real dinâmicas SAS response with multi-line bare value and pipe-separated conteudo")
    void shouldParseRealDinamicasSasResponseWithAllMalformations() {
        setCachedToken();
        stubCsrfGet();
        stubPost("<html><head><title>Results</title></head><body>" +
                "<a href='/files/abc/response.json'>response.json</a>" +
                "</body></html>");

        // Real SAS response for ALCOCHETE + "Obter as dinâmicas existentes" + date range.
        // Contains:
        //   1. [Sem Resultado] — bare unquoted in CRUS.conteudo
        //   2. [data inicio: 01/01/2021\ndata fim: 11/06/2026] — bare multi-line value in array
        //   3. "text1"|"text2"|"text3" — pipe-separated conteudo
        //   4. [.] — bare dot in sinonimos/conceitos_associados
        // The multi-line segunda_componente_questao is the NEW malformation: SAS echoes
        // back the newline-separated date range as a bare value with a real newline.
        String realDinamicasJson = "{\n" +
                "  \"municipio\": \"ALCOCHETE\",\n" +
                "  \"CRUS\": {\n" +
                "    \"designacao_plano\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [Sem Resultado],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"SRUP\": {\n" +
                "    \"designacao_servidao\": \" \",\n" +
                "    \"tipologia\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"LIMITES_IGT\": {\n" +
                "    \"designacao_igt\": \" \",\n" +
                "    \"bookmarks\": [ ],\n" +
                "    \"conteudo\": [ ],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [ ],\n" +
                "    \"conceitos_associados\": [ ]\n" +
                "  },\n" +
                "  \"PESQUISA_ORIENTADA\": {\n" +
                "    \"primeira_componente_questao\": \"Obter as din\\u00e2micas existentes\",\n" +
                // CRITICAL: real SAS output has a bare multi-line value with a real newline
                "    \"segunda_componente_questao\": [data inicio: 01/01/2021\n" +
                "data fim: 11/06/2026],\n" +
                "    \"bookmarks\": [ ],\n" +
                // Pipe-separated conteudo (same format as RefPDM)
                "    \"conteudo\": [\"3\\u00aa ALTERA\\u00c7\\u00c3O SIMPLIFICADA - AVISO 15747/2024/2 - 30/07/2024 \"|\" SUSPENS\\u00c3O NOS TERMOS DO RJIGT - N.\\u00ba 3 DO ART.\\u00ba 199.\\u00ba - DL 117/2024 - 30/12/2024 \"|\" EXCE\\u00c7\\u00c3O \\u00c0 SUSPENS\\u00c3O NOS TERMOS DO RJIGT - N.\\u00ba 3 DO ART.\\u00ba 199.\\u00ba - DECL 39/2025/2 - 20/03/2025\"],\n" +
                "    \"simplificacao\": [ ],\n" +
                "    \"sinonimos\": [.],\n" +
                "    \"conceitos_associados\": [.]\n" +
                "  },\n" +
                "  \"REFINAMENTO\": {\n" +
                "    \"area\": \" \",\n" +
                "    \"categoria\": [ ],\n" +
                "    \"subcategoria\": [ ],\n" +
                "    \"servidao\": [ ],\n" +
                "    \"outros_regimes\": [ ]\n" +
                "  },\n" +
                "  \"imagem\": \" \",\n" +
                "  \"tabela\": \" \",\n" +
                "  \"anexo\": \" \"\n" +
                "}";
        stubJsonGet("response.json", realDinamicasJson);

        IntelligtResponse result = service.generateResult(dinamicasRequest("Alcochete"));

        // Should succeed — all malformations are sanitized
        assertThat(result.getError()).isNull();
        assertThat(result.getJsonData()).isNotNull();
        assertThat(result.getJsonData().getMunicipio()).isEqualTo("ALCOCHETE");

        // PESQUISA_ORIENTADA must be present with data
        assertThat(result.getJsonData().getPesquisaOrientada()).isNotNull();
        assertThat(result.getJsonData().getPesquisaOrientada().getPrimeiraComponenteQuestao())
                .contains("micas existentes");

        // segunda_componente_questao: bare multi-line value → quoted string with \n
        Object scq = result.getJsonData().getPesquisaOrientada().getSegundaComponenteQuestao();
        assertThat(scq).isNotNull();
        // It should contain both date parts
        String scqStr = scq instanceof java.util.List ? ((java.util.List<?>) scq).get(0).toString() : scq.toString();
        assertThat(scqStr).contains("data inicio");
        assertThat(scqStr).contains("data fim");

        // conteudo: pipe-separated → 3 elements
        assertThat(result.getJsonData().getPesquisaOrientada().getConteudo())
                .isNotEmpty()
                .hasSize(3);

        // sinonimos/conceitos: [.] → ["."]
        assertThat(result.getJsonData().getPesquisaOrientada().getSinonimos())
                .containsExactly(".");
        assertThat(result.getJsonData().getPesquisaOrientada().getConceitosAssociados())
                .containsExactly(".");

        // CRUS: [Sem Resultado] → ["Sem Resultado"]
        assertThat(result.getJsonData().getCrus().getConteudo())
                .containsExactly("Sem Resultado");
    }
}