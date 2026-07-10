package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.client.HttpClientErrorException;
import pt.gov.dgt.point.rest.dto.IntelligtRequest;
import pt.gov.dgt.point.rest.dto.IntelligtResponse;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service for interacting with the InteliGT API.
 * Handles OAuth authentication, request construction, and response parsing.
 */
@Service
@Slf4j
public class IntelligtService {

    @Value("${intelligt.api.base-url:https://inteligt.dgterritorio.gov.pt}")
    private String intelligtBaseUrl;

    @Value("${intelligt.api.username:}")
    private String username;

    @Value("${intelligt.api.password:}")
    private String password;

    @Value("${intelligt.api.program:/DGT/WebService/Pesquisa_Externa}")
    private String program;

    /**
     * Shared RestTemplate (Apache HttpClient 5, SSL trust-all).
     * Used for the main InteliGT API calls after the token is obtained.
     */
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    /**
     * Plain RestTemplate â€” no Apache HttpClient, no auth-retry interceptors.
     * Used exclusively for the OAuth token request to prevent Apache HttpClient 5
     * from stripping the Authorization header on its internal auth-retry cycle,
     * which causes SASLogon to return "Invalid basic authentication token".
     */
    private final RestTemplate plainRestTemplate;

    /**
     * Cached OAuth token and its expiration timestamp.
     * Tokens are cached for 50 minutes (SAS tokens last 1 hour, so this gives
     * a 10-minute safety margin). Managed directly instead of @Cacheable so
     * we can control the TTL and avoid first-request failures on expiry.
     */
    private volatile String cachedToken;
    private volatile long tokenExpiresAt = 0;

    /** Token lifetime in milliseconds â€” 50 minutes (SAS tokens last 60 min). */
    private static final long TOKEN_LIFETIME_MS = 50 * 60 * 1000L;

    public IntelligtService(RestTemplate restTemplate, ObjectMapper objectMapper) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.plainRestTemplate = new RestTemplate(); // default SimpleClientHttpRequestFactory
    }

    /**
     * Main entry point for generating InteliGT results.
     * Orchestrates the complete flow: auth â†’ POST â†’ parse â†’ GET JSON â†’ GET PDF
     *
     * <p>If the first attempt fails with a 403 (expired OAuth token), the cached token
     * is evicted and the entire flow is retried once with a fresh token.</p>
     */
    public IntelligtResponse generateResult(IntelligtRequest request) {
        try {
            return doGenerateResult(request);
        } catch (Exception e) {
            // If the error is a 403, the cached OAuth token may have expired.
            // Clear the cache and retry once with a fresh token.
            if (isAuthError(e)) {
                log.warn("InteliGT request failed with auth error ({}), clearing token cache and retrying",
                        e.getMessage());
                clearTokenCache();
                try {
                    return doGenerateResult(request);
                } catch (Exception retryEx) {
                    log.error("InteliGT request failed on retry", retryEx);
                    return IntelligtResponse.builder()
                            .error("Failed to process request: " + retryEx.getMessage())
                            .build();
                }
            }
            log.error("Error processing InteliGT request", e);
            return IntelligtResponse.builder()
                    .error("Failed to process request: " + e.getMessage())
                    .build();
        }
    }

    /**
     * Check if the exception indicates an authentication/authorization failure (401/403).
     */
    private boolean isAuthError(Exception e) {
        Throwable cause = e;
        while (cause != null) {
            if (cause instanceof org.springframework.web.client.HttpClientErrorException httpEx) {
                int status = httpEx.getStatusCode().value();
                return status == 401 || status == 403;
            }
            cause = cause.getCause();
        }
        // Also check for 403/401 in the error message (e.g. from SAS HTML responses)
        String msg = e.getMessage();
        if (msg != null && (msg.contains("403") || msg.contains("401") || msg.contains("Forbidden") || msg.contains("Unauthorized"))) {
            return true;
        }
        return false;
    }

    /**
     * Determine whether the SAS job actually failed by inspecting the HTML response.
     *
     * <p>SAS Viya uses the HTML {@code <title>} element as the primary status indicator:</p>
     * <ul>
     *   <li>{@code <title>Job Error</title>} — genuine failure (e.g. VERIFICA_VAZIO rejection)</li>
     *   <li>{@code <title>SAS Output</title>} or similar — success</li>
     * </ul>
     *
     * <p>The title element is set by the SAS Job Execution service itself and is the
     * only reliable indicator. Previous versions also checked for "Program error" or
     * "will stop executing" strings anywhere in the HTML body, but this caused false
     * positives: the %JESEND framework macro's internal MLOGIC traces (from %VERIFY,
     * %QCMPRES utility macros) contain "will stop executing" even when _JOBERROR=0
     * (job succeeded). The SAS program also redirects its actual output to a
     * server-side file via proc printto, so the JES log visible to us only contains
     * framework-level entries — not the program's real error messages.</p>
     *
     * @param html the HTML response from the SAS Job Execution service
     * @return {@code true} if the job genuinely failed
     */
    private boolean isSasJobFailed(String html) {
        // The HTML <title> element is set by SAS JES itself:
        //   "Job Error"  → genuine failure
        //   "SAS Output" → success
        //   anything else or blank → assume success
        try {
            Document doc = Jsoup.parse(html);
            String title = doc.title();
            if (title != null && title.toLowerCase().contains("job error")) {
                log.info("SAS HTML title indicates job failure: '{}'", title);
                return true;
            }
            if (title != null && !title.isBlank()) {
                log.debug("SAS HTML title indicates success: '{}'", title);
                return false;
            }
        } catch (Exception e) {
            log.debug("Could not parse HTML title: {}", e.getMessage());
        }

        // Title is missing or unparseable — assume success.
        // We do NOT scan the HTML body for "program error" / "will stop executing"
        // because the %JESEND MLOGIC traces in the JES log contain those strings
        // even when _JOBERROR=0 (job succeeded), causing false positives.
        return false;
    }

    /**
     * Extract the SAS error message from the HTML response.
     *
     * <p>SAS Viya renders error details in several possible locations:</p>
     * <ul>
     *   <li>{@code <h2>} tags (older SAS versions)</li>
     *   <li>{@code <h1>} tags with {@code aria-label='Job Error'} (SAS Viya 3.5+)</li>
     *   <li>{@code <span class='jobexec_message_text'>} containing the detailed error
     *       (e.g. "Program error. The macro VERIFICA_VAZIO will stop executing.")</li>
     *   <li>{@code <div class='jobexec_error_heading'>} containing "Job Error" plus details</li>
     * </ul>
     *
     * <p>This method tries each location in priority order and returns the most
     * informative error message found.</p>
     *
     * @param html the HTML response from the SAS Job Execution service
     * @return a human-readable error message, or {@code null} if no error message is found
     */
    private String extractSasErrorMessage(String html) {
        try {
            Document doc = Jsoup.parse(html);

            // Priority 1: Look for the detailed error message in the SAS JES error span.
            // This contains the full error text like "Program error. The macro VERIFICA_VAZIO
            // will stop executing." which is more informative than just "Job Error".
            for (Element span : doc.select("span.jobexec_message_text")) {
                String text = span.text();
                if (!text.isBlank()) {
                    return text.replaceAll("\\s+", " ").trim();
                }
            }

            // Priority 2: Look for h2 tags containing "Job Error" (older SAS versions)
            for (Element h2 : doc.select("h2")) {
                String text = h2.text();
                if (text.toLowerCase().contains("job error")) {
                    return text.replaceAll("\\s+", " ").trim();
                }
            }

            // Priority 3: Look for h1 tags with "Job Error" (SAS Viya 3.5+)
            for (Element h1 : doc.select("h1")) {
                String text = h1.text();
                if (text.toLowerCase().contains("job error")) {
                    return text.replaceAll("\\s+", " ").trim();
                }
            }

            // Priority 4: Look for the error heading div
            for (Element div : doc.select("div.jobexec_error_heading")) {
                String text = div.text();
                if (text.toLowerCase().contains("job error")) {
                    return text.replaceAll("\\s+", " ").trim();
                }
            }

            // Priority 5: Fallback â€” look for any element containing "Job Error"
            for (Element el : doc.select("*")) {
                String text = el.ownText();
                if (text.toLowerCase().contains("job error") && text.length() < 500) {
                    return text.replaceAll("\\s+", " ").trim();
                }
            }
        } catch (Exception e) {
            log.debug("Could not parse HTML for error message: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Build a user-friendly error message from the SAS HTML error and log content.
     *
     * <p>Translates cryptic SAS macro errors into actionable messages:</p>
     * <ul>
     *   <li>{@code VERIFICA_VAZIO} â†’ "The SAS program's validation macro (VERIFICA_VAZIO)
     *       rejected the request. This typically means the STAGE library or CAS connection
     *       required by the SAS program is not available for the current user/context."</li>
     * </ul>
     *
     * @param htmlError the error message extracted from the HTML (may be null)
     * @param sasLog the SAS log content (may be null or blank)
     * @return a human-readable error message
     */
    private String buildUserFriendlyErrorMessage(String htmlError, String sasLog) {
        String baseMsg = (htmlError != null) ? htmlError : "SAS job failed";

        // Detect specific known SAS macro errors and provide actionable guidance
        if (baseMsg.toLowerCase().contains("verifica_vazio") || baseMsg.toLowerCase().contains("verifica vazio")) {
            return "O programa SAS rejeitou o pedido — a macro VERIFICA_VAZIO abortou a execução. "
                    + "Isto pode indicar que: (1) campos obrigatórios estão vazios (ex: data para PDM consolidado), "
                    + "(2) a biblioteca STAGE não está disponível no contexto de computação, ou "
                    + "(3) a ligação CAS necessária pelo programa SAS não está disponível. "
                    + "Contacte a equipa DGT SAS para verificar a configuração do servidor. "
                    + "Detalhes: " + baseMsg;
        }

        // For other errors, include the SAS log if available (truncated to avoid huge responses)
        if (sasLog != null && !sasLog.isBlank()) {
            String truncatedLog = sasLog.length() > 2000 ? sasLog.substring(0, 2000) + "\n...(truncated)" : sasLog;
            return baseMsg + ". SAS log:\n" + truncatedLog;
        }

        return baseMsg;
    }

    /**
     * Clear the cached OAuth token so the next call to {@link #getOrRefreshToken()}
     * will obtain a fresh token from SASLogon.
     */
    public void clearTokenCache() {
        log.info("Clearing cached InteliGT OAuth token");
        cachedToken = null;
        tokenExpiresAt = 0;
    }

    /**
     * Internal implementation of the InteliGT request flow.
     * Called by {@link #generateResult} which handles token-expiry retry.
     */
    private IntelligtResponse doGenerateResult(IntelligtRequest request) {
        try {
            log.info("Processing InteliGT request for municipality: {}", request.getMunicipio());

            // Step 1: Get OAuth token (time-based cache with 50-min TTL)
            String token = getOrRefreshToken();

            // Step 2: Build JSON payload
            String jsonPayload = buildJsonPayload(request);
            log.debug("JSON Payload: {}", jsonPayload);

            // Step 3: POST to InteliGT
            String htmlResponse = postToIntellIgt(token, jsonPayload);

            // Step 3b: If SAS reported a genuine Job Error, extract the error message
            // from the HTML and fetch the .log file for additional detail.
            // NOTE: isSasJobFailed() distinguishes between:
            //   - "Job Error(s): 0" (success â€” zero errors) which has output files
            //   - "Job Error / Program error / will stop executing" (genuine failure)
            //     which may still have output files (e.g. body echoing input JSON)
            if (htmlResponse != null && isSasJobFailed(htmlResponse)) {
                String htmlError = extractSasErrorMessage(htmlResponse);
                String sasLog = fetchSasLog(htmlResponse, token);
                log.error("SAS job failed. HTML error: {}. Log content:\n{}", htmlError, sasLog);
                String errorMsg = buildUserFriendlyErrorMessage(htmlError, sasLog);
                throw new RuntimeException(errorMsg);
            }

            // Step 4: Parse HTML to build a prioritised list of candidate result URLs
            List<String> candidates = findResultCandidateUrls(htmlResponse);
            log.info("Result candidates in priority order: {}", candidates);

            // Step 5: Try each candidate until one yields valid JSON
            IntelligtResponse.IntelligtJsonData jsonData = null;
            String responseJsonUrl = null;
            for (String candidate : candidates) {
                IntelligtResponse.IntelligtJsonData attempt = tryFetchJson(token, candidate);
                if (attempt != null) {
                    jsonData = attempt;
                    responseJsonUrl = candidate;
                    log.info("Successfully parsed JSON from: {}", candidate);
                    break;
                }
            }
            if (jsonData == null) {
                throw new RuntimeException(
                    "No candidate file contained valid JSON. Tried: " + candidates);
            }

            // Step 6: Check for PDF (only for PDM consolidado)
            // The PDF is hosted on the SAS Viya server which requires a Bearer token.
            // Instead of returning the direct InteliGT URL (which would fail with 401
            // when the browser tries to download it), we return a proxy URL that points
            // to our own controller endpoint. The controller will fetch the PDF server-side
            // with the same auth token and stream the bytes back to the client.
            String pdfUrl = null;
            boolean hasPdf = false;
            log.info("Checking for PDF: primeiraComponente='{}', equals check={}",
                    request.getPrimeiraComponente(),
                    "Obter PDM consolidado".equals(request.getPrimeiraComponente()));
            if ("Obter PDM consolidado".equals(request.getPrimeiraComponente())) {
                String pdfRelativePath = parseHtmlForPdf(htmlResponse);
                hasPdf = (pdfRelativePath != null);
                if (hasPdf) {
                    // Build a proxy URL that the browser can use â€” the actual download
                    // goes through our /api/intelligt/download-pdf endpoint which adds
                    // the Bearer token server-side.
                    pdfUrl = "/api/intelligt/download-pdf?path="
                            + URLEncoder.encode(pdfRelativePath, StandardCharsets.UTF_8);
                    log.info("PDF available via proxy URL: {}", pdfUrl);
                }
            }

            // Step 7: Build response
            return IntelligtResponse.builder()
                    .jsonData(jsonData)
                    .pdfDownloadUrl(pdfUrl)
                    .responseJsonUrl(responseJsonUrl)
                    .hasPdf(hasPdf)
                    .build();

        } catch (Exception e) {
            log.error("Error processing InteliGT request", e);
            return IntelligtResponse.builder()
                    .error("Failed to process request: " + e.getMessage())
                    .build();
        }
    }

    /**
     * Get OAuth token from InteliGT (cached for 50 minutes).
     *
     * <p>Uses a time-based cache instead of Spring @Cacheable so the token
     * automatically expires before the SAS server rejects it. This avoids
     * first-request failures caused by stale cached tokens.</p>
     */
    public String getOrRefreshToken() {
        // Return cached token if still valid
        if (cachedToken != null && System.currentTimeMillis() < tokenExpiresAt) {
            log.debug("Reusing cached OAuth token (expires in {}s)",
                    (tokenExpiresAt - System.currentTimeMillis()) / 1000);
            return cachedToken;
        }

        log.info("Obtaining new OAuth token from InteliGT");

        // Fail fast with a clear message rather than letting the remote server
        // reject an empty Basic Auth header with a cryptic 401.
        if (username == null || username.isBlank()) {
            throw new RuntimeException(
                "InteliGT client ID not configured. " +
                "Set the INTELLIGT_API_USERNAME environment variable."
            );
        }
        if (password == null || password.isBlank()) {
            throw new RuntimeException(
                "InteliGT client secret not configured. " +
                "Set the INTELLIGT_API_PASSWORD environment variable."
            );
        }

        try {
            String tokenUrl = intelligtBaseUrl + "/SASLogon/oauth/token";

            // Use the plain RestTemplate (SimpleClientHttpRequestFactory) here.
            // The shared Apache HttpClient 5 RestTemplate has an auth-retry interceptor
            // that strips the Authorization header on its internal 401-retry cycle,
            // causing SASLogon to see a missing/malformed Basic token.
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));
            headers.setBasicAuth(username, password);

            log.info("Requesting OAuth token from {} for client '{}'", tokenUrl, username);

            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("grant_type", "client_credentials");

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = plainRestTemplate.exchange(
                    tokenUrl,
                    HttpMethod.POST,
                    request,
                    Map.class
            );
            
            Map<String, Object> responseBody = response.getBody();
            if (responseBody != null && responseBody.containsKey("access_token")) {
                String token = (String) responseBody.get("access_token");
                // Cache the token with a 50-minute TTL (SAS tokens last 60 min)
                cachedToken = token;
                tokenExpiresAt = System.currentTimeMillis() + TOKEN_LIFETIME_MS;
                log.info("Successfully obtained OAuth token (cached for {}min)", TOKEN_LIFETIME_MS / 60_000);
                return token;
            }
            
            throw new RuntimeException("No access_token in OAuth response");
            
        } catch (Exception e) {
            log.error("Failed to obtain OAuth token", e);
            throw new RuntimeException("OAuth authentication failed: " + e.getMessage(), e);
        }
    }

    /**
     * Build JSON payload according to InteliGT specification.
     *
     * <p>The payload format must exactly match the reference examples in
     * {@code docs/json_reference/} which have been verified to work with the
     * SAS Viya webservice. Key requirements:</p>
     * <ul>
     *   <li>Field order: primeira_componente_questao → segunda_componente_questao
     *       → LIMITES_IGT → municipio → CRUS → SRUP (matches SAS LIBNAME JSON
     *       engine processing order)</li>
     *   <li>{@code municipio} is UPPERCASE (SAS does exact string match)</li>
     *   <li>{@code LIMITES_IGT.idtype} is integer {@code 1} (not empty string —
     *       SAS infers NUMERIC column type)</li>
     *   <li>{@code CRUS} includes {@code resp_s_crus} field</li>
     *   <li>{@code SRUP} includes {@code resp_s_srup} field</li>
     *   <li>Date range separator is newline {@code \n} not space</li>
     *   <li>PDM consolidado sends empty {@code segunda_componente_questao}</li>
     * </ul>
     */
    private String buildJsonPayload(IntelligtRequest request) throws Exception {
        String primeira = request.getPrimeiraComponente();

        // Build payload in the exact field order the SAS LIBNAME JSON engine expects.
        // The engine creates datasets in the order fields appear in the JSON.
        Map<String, Object> payload = new LinkedHashMap<>();

        // 1. primeira_componente_questao
        payload.put("primeira_componente_questao", primeira != null ? primeira : "");

        // 2. segunda_componente_questao
        Object segunda = request.getSegundaComponente();
        boolean hasSegunda = segunda != null &&
                             !(segunda instanceof String str && str.isBlank());
        boolean isPdmConsolidado = "Obter PDM consolidado".equals(primeira);

        String segundaValue;
        if (isPdmConsolidado) {
            // Reference: "segunda_componente_questao": "" (empty string)
            // The SAS program returns the consolidated PDM for the municipality
            // when segunda_componente_questao is empty.
            if (hasSegunda) {
                segundaValue = toSasDate(String.valueOf(segunda));
            } else {
                segundaValue = "";
            }
        } else if (hasSegunda) {
            segundaValue = formatSegundaComponente(request);
        } else {
            segundaValue = "";
        }
        payload.put("segunda_componente_questao", segundaValue);

        // 3. LIMITES_IGT — idtype must be integer 1 (not empty string)
        // SAS LIBNAME JSON engine infers NUMERIC column from integer value.
        // Empty string "" would create a CHAR column, causing type mismatch.
        Map<String, Object> limitesIgt = new LinkedHashMap<>();
        limitesIgt.put("idtype", 1);
        limitesIgt.put("nome_area", "");
        payload.put("LIMITES_IGT", limitesIgt);

        // 4. municipio — UPPERCASE (SAS does exact string match)
        payload.put("municipio", request.getMunicipio() != null
                ? request.getMunicipio().toUpperCase()
                : "");

        // 5. CRUS — includes resp_s_crus field per reference
        Map<String, String> crus = new LinkedHashMap<>();
        crus.put("dtcc", "");
        crus.put("designacao_plano", "");
        crus.put("registro_pdm", "");
        crus.put("situacao_pdm", "");
        crus.put("resp_s_crus", "");
        payload.put("CRUS", crus);

        // 6. SRUP — includes resp_s_srup field per reference
        Map<String, String> srup = new LinkedHashMap<>();
        srup.put("servidao", "");
        srup.put("designacao", "");
        srup.put("tipologia", "");
        srup.put("lei_servidao", "");
        srup.put("data_dr", "");
        srup.put("classificacao", "");
        srup.put("resp_s_srup", "");
        payload.put("SRUP", srup);

        String json = objectMapper.writeValueAsString(payload);
        log.info("InteliGT payload: {}", json);
        return json;
    }

    /**
     * Convert an HTML date string (yyyy-MM-dd) to the Portuguese format expected
     * by the SAS API (dd/mm/yyyy). Returns the value unchanged if it is already
     * in the target format or is blank.
     */
    private String toSasDate(String htmlDate) {
        if (htmlDate == null || htmlDate.isBlank()) return "";
        if (htmlDate.matches("\\d{4}-\\d{2}-\\d{2}")) {
            String[] p = htmlDate.split("-");
            return p[2] + "/" + p[1] + "/" + p[0];
        }
        return htmlDate; // already formatted or unexpected â€” pass through
    }

    /**
     * Format segunda componente as a string the SAS API understands.
     *
     * <p>Date ranges use newline-separated labels per the verified reference
     * payloads in {@code docs/json_reference/}:</p>
     * <pre>
     *   "Data Inicio: dd/MM/yyyy\nData Fim: dd/MM/yyyy"
     * </pre>
     *
     * <p>Single date (string): {@code "dd/MM/yyyy"}<br>
     * Keyword/rules: returned as-is.</p>
     */
    private String formatSegundaComponente(IntelligtRequest request) {
        Object segunda = request.getSegundaComponente();
        String primeira = request.getPrimeiraComponente();

        if (segunda instanceof String str) {
            // Only "Obter PDM consolidado" uses a single date string (yyyy-MM-dd → dd/MM/yyyy).
            // "Obter referência no PDM" and "Existência de regras e condicionantes aplicáveis"
            // use keyword/rules-type strings that must pass through unchanged.
            if ("Obter PDM consolidado".equals(primeira)) {
                return toSasDate(str.trim());
            }
            return str.trim();
        }

        if (segunda instanceof IntelligtRequest.DateRange range) {
            return buildDateRangeString(range.getDataInicio(), range.getDataFim());
        }

        // List — frontend sends ["startDate", "endDate"] (no key labels)
        if (segunda instanceof List<?> list && list.size() >= 2) {
            String dataInicio = list.get(0) != null ? list.get(0).toString() : "";
            String dataFim    = list.get(1) != null ? list.get(1).toString() : "";
            return buildDateRangeString(dataInicio, dataFim);
        }

        // Map — legacy format {dataInicio: "...", dataFim: "..."} for backward compatibility
        if (segunda instanceof Map<?, ?> map) {
            String dataInicio = (String) map.get("dataInicio");
            String dataFim    = (String) map.get("dataFim");
            return buildDateRangeString(dataInicio, dataFim);
        }

        return String.valueOf(segunda);
    }

    /**
     * Build a date range string using newline-separated Portuguese labels
     * per the verified reference payloads in {@code docs/json_reference/}.
     *
     * <p>The reference payload for "Obter as dinâmicas existentes" uses:</p>
     * <pre>
     *   "Data Inicio: dd/MM/yyyy\nData Fim: dd/MM/yyyy"
     * </pre>
     *
     * <p>This is a literal newline character ({@code \n}), not a space.
     * The SAS program parses this string and splits on the newline.</p>
     */
    private String buildDateRangeString(String rawInicio, String rawFim) {
        String inicio = toSasDate(rawInicio != null ? rawInicio : "");
        String fim    = toSasDate(rawFim    != null ? rawFim    : "");
        return "Data Inicio: " + inicio + "\nData Fim: " + fim;
    }

    /**
     * When SAS reports a Job Error, fetch the .log file and extract the actual
     * ERROR/WARNING lines from it.
     *
     * SAS Viya returns log files as a JSON structure:
     *   { "items": [ {"version":1, "type":"error"|"warning"|"normal"|"note", "line":"..."}, ... ],
     *     "count": N, "limit": N, "links": [] }
     *
     * We parse that array and keep only the diagnostic lines so the real SAS
     * error message is visible rather than hundreds of SYMBOLGEN/MLOGIC traces.
     */
    private String fetchSasLog(String html, String token) {
        try {
            // â”€â”€ 1. Find the .log link in the HTML â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            Document doc = Jsoup.parse(html);
            String logHref = null;
            for (Element link : doc.select("a[href]")) {
                String text = link.text();
                String href = link.attr("href");
                if (text.toLowerCase().endsWith(".log") || href.toLowerCase().endsWith(".log")) {
                    logHref = href;
                    break;
                }
            }
            if (logHref == null) return "(log file link not found in HTML)";

            // â”€â”€ 2. Fetch the log file â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            String logUrl = intelligtBaseUrl + logHref;
            log.info("Fetching SAS log from: {}", logUrl);
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            headers.setAccept(Collections.singletonList(MediaType.ALL));
            ResponseEntity<String> resp = restTemplate.exchange(
                    logUrl, HttpMethod.GET, new HttpEntity<>(headers), String.class);
            String body = resp.getBody();
            if (body == null) return "(empty log file)";

            // â”€â”€ 3. Parse SAS Viya JSON log format â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            try {
                com.fasterxml.jackson.databind.JsonNode root = objectMapper.readTree(body);
                com.fasterxml.jackson.databind.JsonNode items = root.path("items");
                if (items.isArray() && !items.isEmpty()) {
                    StringBuilder errors   = new StringBuilder();
                    StringBuilder warnings = new StringBuilder();
                    StringBuilder notes    = new StringBuilder();

                    for (com.fasterxml.jackson.databind.JsonNode item : items) {
                        String type = item.path("type").asText("").toLowerCase();
                        String line = item.path("line").asText("").trim();
                        if (line.isBlank()) continue;

                        switch (type) {
                            case "error"   -> errors.append("ERROR: ").append(line).append("\n");
                            case "warning" -> warnings.append("WARNING: ").append(line).append("\n");
                            // Also catch lines that start with ERROR: / WARNING: regardless of type
                            default -> {
                                if (line.startsWith("ERROR:"))   errors.append(line).append("\n");
                                else if (line.startsWith("WARNING:")) warnings.append(line).append("\n");
                                // include VERIFICA lines for context
                                else if (line.contains("VERIFICA")) notes.append("[note] ").append(line).append("\n");
                            }
                        }
                    }

                    String result = errors.append(warnings).append(notes).toString().trim();
                    if (!result.isBlank()) return result;

                    // No errors found â€” return first 200 non-blank lines as plain text
                    StringBuilder plain = new StringBuilder();
                    int count = 0;
                    for (com.fasterxml.jackson.databind.JsonNode item : items) {
                        String line = item.path("line").asText("").trim();
                        if (!line.isBlank() && ++count <= 200) plain.append(line).append("\n");
                    }
                    return plain.toString();
                }
            } catch (Exception jsonEx) {
                log.debug("SAS log is not JSON, treating as plain text: {}", jsonEx.getMessage());
            }

            // â”€â”€ 4. Fallback: plain text log â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            return body.length() > 4000 ? body.substring(0, 4000) + "\n...(truncated)" : body;

        } catch (Exception e) {
            log.warn("Could not fetch SAS log file", e);
            return "(failed to fetch log: " + e.getMessage() + ")";
        }
    }

    /**
     * Fetch a fresh CSRF token from SAS Viya.
     *
     * SAS Viya web applications (including SASJobExecution) use CSRF protection
     * for state-changing requests (POST/PUT/DELETE). Even when authenticating with
     * a Bearer token, a CSRF token must be included or the server returns 403.
     *
     * Protocol:
     *   GET <any SAS Viya URL>  +  X-CSRF-Token: fetch
     *   â† response header:         X-CSRF-Token: <actual-token>
     *   â† Set-Cookie:              SASWServCSRF=<token>; ...
     *
     * Both the X-CSRF-Token header value and the SASWServCSRF cookie must be
     * sent on the subsequent POST (double-submit cookie pattern).
     *
     * Uses plainRestTemplate (SimpleClientHttpRequestFactory) to avoid Apache
     * HttpClient 5 auth-retry issues. The CSRF cookie is extracted manually from
     * the Set-Cookie response header and returned alongside the token so the
     * caller can set it as an explicit Cookie header on the POST.
     */
    private CsrfResult fetchCsrfToken(String bearerToken) {
        try {
            String url = intelligtBaseUrl + "/SASJobExecution/";
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(bearerToken);
            headers.set("X-CSRF-Token", "fetch");
            headers.setAccept(Collections.singletonList(MediaType.ALL));

            ResponseEntity<String> response = plainRestTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(headers), String.class);

            String csrfToken = response.getHeaders().getFirst("X-CSRF-Token");

            // Extract the CSRF cookie from Set-Cookie headers.
            // SAS Viya sets a cookie named SASWServCSRF that must be sent back
            // on the POST (double-submit cookie pattern). We extract it manually
            // rather than relying on the HTTP client's cookie store, which may
            // not be shared between plainRestTemplate and restTemplate.
            //
            // NOTE: We only forward the SASWServCSRF cookie, NOT other cookies
            // like JSESSIONID. Forwarding JSESSIONID causes a 403 because it
            // creates a session conflict with the Bearer token â€” the SAS Viya
            // server sees the JSESSIONID from the GET session and rejects the
            // POST because the Bearer token belongs to a different user/session.
            String csrfCookie = null;
            List<String> setCookies = response.getHeaders().get("Set-Cookie");
            if (setCookies != null) {
                for (String setCookie : setCookies) {
                    if (setCookie.startsWith("SASWServCSRF=")) {
                        // Extract just the cookie name=value part (before the first semicolon)
                        int semiIdx = setCookie.indexOf(';');
                        csrfCookie = (semiIdx > 0) ? setCookie.substring(0, semiIdx) : setCookie;
                        log.debug("Extracted CSRF cookie: {}", csrfCookie);
                        break;
                    }
                }
            }

            if (csrfToken != null && !csrfToken.isBlank()) {
                log.info("Obtained CSRF token: {}, cookie present: {}", csrfToken, csrfCookie != null);
                return new CsrfResult(csrfToken, csrfCookie);
            }
            log.warn("X-CSRF-Token header not present in GET response â€” proceeding without it");
            return new CsrfResult(null, csrfCookie);
        } catch (Exception e) {
            log.warn("Failed to fetch CSRF token: {} â€” proceeding without it", e.getMessage());
            return new CsrfResult(null, null);
        }
    }

    /**
     * Holds the result of a CSRF token fetch: the X-CSRF-Token header value
     * and the SASWServCSRF cookie extracted from Set-Cookie headers.
     *
     * <p>Only the SASWServCSRF cookie is forwarded on the POST. Other cookies
     * (JSESSIONID, sasloadbalancer) are NOT forwarded because they create a
     * session conflict with the Bearer token, causing a 403 Forbidden response.</p>
     */
    private record CsrfResult(String token, String cookie) {
    }

    /**
     * POST request to InteliGT API.
     * Accept: any â€” we let the server decide the content-type so we always
     * receive the HTML file-listing page regardless of content negotiation.
     *
     * A CSRF token is fetched first via a GET to the same endpoint; SAS Viya
     * returns 403 on POST requests that do not carry a valid X-CSRF-Token header.
     */
    private String postToIntellIgt(String token, String jsonPayload) {
        try {
            // NOTE: Do NOT add &_DEBUG=log to the URL. The SAS program pesquisa_externa.sas
            // runs a VERIFICA_VAZIO validation macro that rejects requests when _DEBUG is
            // set to any non-blank value (including "log"). With _DEBUG=log, the SAS job
            // fails with "Program error â€” The macro VERIFICA_VAZIO will stop executing."
            // Without _DEBUG (blank), the same payload succeeds and returns the expected
            // response.json + PDF. The log is still available via the .log file link in the
            // HTML listing when we need to diagnose failures.
            String url = intelligtBaseUrl + "/SASJobExecution/?_program=" + program;

            // Obtain CSRF token and cookie required by SAS Viya for POST requests.
            // SAS Viya uses a double-submit cookie pattern: the GET returns both an
            // X-CSRF-Token header AND a SASWServCSRF session cookie, and the POST
            // must carry both. We extract the cookie manually from Set-Cookie headers
            // and set it as an explicit Cookie header on the POST.
            // Only the SASWServCSRF cookie is forwarded â€” other cookies like
            // JSESSIONID cause a 403 session conflict with the Bearer token.
            CsrfResult csrf = fetchCsrfToken(token);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setAccept(Collections.singletonList(MediaType.ALL));
            if (csrf.token() != null) {
                headers.set("X-CSRF-Token", csrf.token());
            }
            if (csrf.cookie() != null) {
                headers.set("Cookie", csrf.cookie());
            }

            HttpEntity<String> request = new HttpEntity<>(jsonPayload, headers);

            ResponseEntity<String> response = restTemplate.exchange(
                    url,
                    HttpMethod.POST,
                    request,
                    String.class
            );

            String body = response.getBody();
            // Log the first 1000 chars so we can see the real structure if parsing fails
            log.info("InteliGT POST response (status={}, first 1000 chars): {}",
                    response.getStatusCode(),
                    body != null ? body.substring(0, Math.min(body.length(), 1000)) : "<null>");
            return body;

        } catch (Exception e) {
            log.error("Failed to POST to InteliGT", e);
            throw new RuntimeException("Failed to POST to InteliGT: " + e.getMessage(), e);
        }
    }

    /**
     * Extract all anchor elements from the HTML using several fallback strategies
     * so that minor class-name or markup changes in the SAS response do not break parsing.
     */
    private Elements extractAllLinks(Document doc) {
        // Strategy 1 â€” documented class name
        Elements links = doc.select("a.jobexec_collection_a");
        if (!links.isEmpty()) return links;

        // Strategy 2 â€” any anchor inside the documented nav/container elements
        links = doc.select("nav a, .jobexec_collection_nav a, .jobexec_collection_container a");
        if (!links.isEmpty()) return links;

        // Strategy 3 â€” any anchor whose href starts with /files/
        links = doc.select("a[href^=/files/]");
        if (!links.isEmpty()) return links;

        // Strategy 4 â€” all anchors in the page
        return doc.select("a[href]");
    }

    /**
     * Build a prioritised list of candidate result URLs from the SAS HTML listing.
     *
     * Instead of picking one URL by filename heuristics (which breaks when SAS uses
     * unexpected names), we return ALL plausible candidates ordered by likelihood.
     * The caller then fetches each one and picks the first that yields valid JSON.
     *
     * Priority order:
     *  1. Link named "response.json"   (documented happy path)
     *  2. Any link whose name ends with ".json"  (UUID-named result files)
     *  3. Link named "body"            (SAS Job Execution sometimes stores the JSON
     *                                   response body in a file literally called "body")
     *  4. Any other /files/ link that is not a .log or .html file
     *  5. _webout.html                 (last resort â€” usually HTML, but might be JSON)
     */
    private List<String> findResultCandidateUrls(String html) {
        Document doc = Jsoup.parse(html);
        Elements links = extractAllLinks(doc);

        log.info("InteliGT file listing: {}",
                links.stream().map(l -> "'" + l.text() + "'")
                     .collect(java.util.stream.Collectors.joining(", ")));

        List<String> candidates = new ArrayList<>();

        // 1 & 2 â€” response.json or any .json file
        for (Element link : links) {
            String text = link.text().toLowerCase();
            if (text.contains("response.json") || text.endsWith(".json")) {
                candidates.add(intelligtBaseUrl + link.attr("href"));
            }
        }

        // 3 â€” file literally named "body" or "_body"
        for (Element link : links) {
            String text = link.text().toLowerCase();
            if (text.equals("body") || text.equals("_body")) {
                candidates.add(intelligtBaseUrl + link.attr("href"));
            }
        }

        // 4 â€” any other /files/ link that isn't a log or html
        for (Element link : links) {
            String text = link.text().toLowerCase();
            String href = link.attr("href");
            if (href.startsWith("/files/")
                    && !text.endsWith(".log")
                    && !text.endsWith(".html")
                    && !text.equals("body") && !text.equals("_body")) {
                String url = intelligtBaseUrl + href;
                if (!candidates.contains(url)) candidates.add(url);
            }
        }

        // 5 â€” _webout.html as absolute last resort
        for (Element link : links) {
            if ("_webout.html".equalsIgnoreCase(link.text())) {
                String url = intelligtBaseUrl + link.attr("href");
                if (!candidates.contains(url)) candidates.add(url);
            }
        }

        if (candidates.isEmpty()) {
            log.error("No result candidates found. Full HTML:\n{}", html);
            throw new RuntimeException(
                "No result file found in HTML response. File listing: " +
                links.stream().map(l -> "'" + l.text() + "'")
                     .collect(java.util.stream.Collectors.joining(", ")));
        }
        return candidates;
    }

    /**
     * Parse HTML response to extract the relative PDF download path (if available).
     *
     * <p>Returns only the relative path (e.g. {@code /files/files/â€¦/result.pdf}) so the
     * caller can build a proxy URL. The actual download must go through the server-side
     * proxy endpoint because the SAS Viya server requires a Bearer token.</p>
     */
    private String parseHtmlForPdf(String html) {
        try {
            Document doc = Jsoup.parse(html);
            Elements links = extractAllLinks(doc);

            log.debug("parseHtmlForPdf: examining {} links for PDF", links.size());
            for (Element link : links) {
                String text = link.text();
                String href = link.attr("href");
                log.debug("parseHtmlForPdf: link text='{}', href='{}'", text, href);
                if (text.toLowerCase().endsWith(".pdf") || href.toLowerCase().endsWith(".pdf")) {
                    log.info("Found PDF relative path: {}", href);
                    return href;
                }
            }

            // Also check for links whose text or href contains "pdf" (case-insensitive)
            // but doesn't end with .pdf â€” e.g. "result.pdf" inside a longer path,
            // or a link labelled "PDF" that points to a PDF-generating endpoint.
            for (Element link : links) {
                String text = link.text().toLowerCase();
                String href = link.attr("href").toLowerCase();
                if (text.contains(".pdf") || href.contains(".pdf")) {
                    String resolvedHref = link.attr("href");
                    log.info("Found PDF link (contains .pdf): text='{}', href='{}'", link.text(), resolvedHref);
                    return resolvedHref;
                }
            }

            log.info("No PDF link found in response with {} links. Full HTML (first 3000 chars): {}",
                    links.size(), html != null ? html.substring(0, Math.min(html.length(), 3000)) : "<null>");
            return null;

        } catch (Exception e) {
            log.warn("Failed to parse HTML for PDF link", e);
            return null;
        }
    }

    /**
     * Fetch a PDF file from InteliGT using Bearer token authentication.
     *
     * <p>When the "PDM consolidado" option is selected, the HTML listing contains a
     * link to a PDF file hosted on the SAS Viya server. That server requires a valid
     * OAuth Bearer token â€” a plain browser request (HTML anchor) would receive a 401.
     * This method downloads the PDF server-side with the same token used for all other
     * requests and returns the raw bytes so the controller can stream them to the client.</p>
     *
     * @param pdfRelativeUrl the relative URL path (e.g. {@code /files/files/â€¦/result.pdf})
     *                       as extracted from the HTML listing
     * @return byte array containing the full PDF content
     */
    public byte[] fetchPdf(String pdfRelativeUrl) {
        try {
            return doFetchPdf(pdfRelativeUrl);
        } catch (Exception e) {
            if (isAuthError(e)) {
                log.warn("PDF download failed with auth error ({}), clearing token cache and retrying",
                        e.getMessage());
                clearTokenCache();
                try {
                    return doFetchPdf(pdfRelativeUrl);
                } catch (Exception retryEx) {
                    log.error("PDF download failed on retry", retryEx);
                    throw retryEx;
                }
            }
            throw e;
        }
    }

    /**
     * Internal implementation of PDF download.
     */
    private byte[] doFetchPdf(String pdfRelativeUrl) {
        String token = getOrRefreshToken();
        String fullUrl = intelligtBaseUrl + pdfRelativeUrl;
        log.info("Fetching PDF from {} with Bearer token", fullUrl);

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setAccept(Collections.singletonList(MediaType.APPLICATION_PDF));

        ResponseEntity<byte[]> response = restTemplate.exchange(
                fullUrl, HttpMethod.GET, new HttpEntity<>(headers), byte[].class);

        byte[] body = response.getBody();
        if (body == null || body.length == 0) {
            throw new RuntimeException("Empty PDF response from " + fullUrl);
        }
        log.info("Downloaded PDF ({} bytes) from {}", body.length, fullUrl);
        return body;
    }

    /**
     * Escape literal newlines inside JSON string values.
     *
     * <p>After Step 3 wraps bare multi-line values in quotes (e.g. the SAS
     * date range {@code [data inicio: 01/01/2021\ndata fim: 11/06/2026]}
     * becomes {@code ["data inicio: 01/01/2021\ndata fim: 11/06/2026"]}),
     * the literal newline inside the string is invalid JSON. This method
     * replaces raw newlines that appear inside JSON string values with
     * the escaped sequence {@code \n}.</p>
     *
     * <p>Strategy: scan character by character, track whether we're inside
     * a JSON string (between unescaped {@code "} characters), and replace
     * any raw {@code \n} found inside a string with {@code \n}.</p>
     */
    private String fixNewlinesInQuotedStrings(String json) {
        StringBuilder sb = new StringBuilder(json.length());
        boolean inString = false;
        for (int i = 0; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '"' && (i == 0 || json.charAt(i - 1) != '\\')) {
                inString = !inString;
                sb.append(c);
            } else if (c == '\n' && inString) {
                sb.append("\\n");
            } else if (c == '\r' && inString) {
                sb.append("\\r");
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /**
     * Fix SAS conteudo arrays that use {@code "|"} as element separator instead
     * of JSON commas, and contain unescaped ASCII double quotes inside values.
     *
     * <p>SAS LIBNAME JSON engine outputs PDM legal text like:</p>
     * <pre>
     *   "conteudo": ["CAPÍTULO II - 15 - Espaços turísticos\1 — ..."|" 2 — Estão incluídas..."|"..."]
     * </pre>
     *
     * <p>This method uses bracket-depth tracking (not regex) to reliably find
     * the full array even when content contains internal {@code "} characters
     * from Portuguese legal quotations. It then splits by {@code "|"} (the SAS
     * element separator), escapes any internal {@code "} in each segment, and
     * rebuilds a proper JSON array with commas.</p>
     *
     * @param json the raw JSON string from SAS
     * @return the JSON with conteudo arrays fixed
     */
    private String fixConteudoPipeArrays(String json) {
        // Find all "conteudo": occurrences and fix their arrays
        StringBuilder result = new StringBuilder();
        int pos = 0;
        String key = "\"conteudo\":";

        while (true) {
            int keyIdx = json.indexOf(key, pos);
            if (keyIdx < 0) {
                result.append(json.substring(pos));
                break;
            }

            // Copy everything up to and including "conteudo":
            result.append(json, pos, keyIdx + key.length());

            // Skip whitespace after "conteudo":
            int afterKey = keyIdx + key.length();
            while (afterKey < json.length() && Character.isWhitespace(json.charAt(afterKey))) {
                afterKey++;
            }

            // Expect "["
            if (afterKey >= json.length() || json.charAt(afterKey) != '[') {
                // Not an array — copy as-is and continue
                pos = afterKey;
                continue;
            }

            // Find the matching "]" using bracket-depth tracking
            int bracketStart = afterKey;
            int depth = 0;
            int bracketEnd = -1;
            for (int i = bracketStart; i < json.length(); i++) {
                char c = json.charAt(i);
                if (c == '[') depth++;
                else if (c == ']') {
                    depth--;
                    if (depth == 0) {
                        bracketEnd = i;
                        break;
                    }
                }
            }

            if (bracketEnd < 0) {
                // Unmatched bracket — copy as-is
                result.append(json.substring(bracketStart));
                pos = json.length();
                break;
            }

            // Extract the array content (between [ and ])
            String arrayContent = json.substring(bracketStart + 1, bracketEnd).trim();

            if (arrayContent.isEmpty()) {
                // Empty array — copy as-is
                result.append("[]");
                pos = bracketEnd + 1;
                continue;
            }

            // Guard: only transform arrays that actually use the SAS pipe separator.
            // "Obter as dinâmicas existentes" returns proper JSON arrays (comma-separated,
            // no pipes). Blindly applying pipe-splitting to those would corrupt them:
            // a 3-element array ["a","b","c"] would become a single-element array
            // ["a\", \"b\", \"c"] with escaped quotes embedded in the string.
            if (!arrayContent.contains("\"|\"") && !arrayContent.contains("\" | \"")) {
                // Proper JSON array — copy as-is
                result.append(json, bracketStart, bracketEnd + 1);
                pos = bracketEnd + 1;
                continue;
            }

            // Split by "|" (the SAS element separator).
            // The SAS format is: "text1"|"text2"|"text3"
            // We split on "|" that appears between closing and opening quotes.
            String[] segments = arrayContent.split("\"\\s*\\|\\s*\"");
            StringBuilder fixedArray = new StringBuilder("[");
            for (int i = 0; i < segments.length; i++) {
                String seg = segments[i].trim();
                // Strip leading/trailing " if present (from first/last element)
                if (i == 0 && seg.startsWith("\"")) seg = seg.substring(1);
                if (i == segments.length - 1 && seg.endsWith("\"")) {
                    seg = seg.substring(0, seg.length() - 1);
                }
                // Escape unescaped " inside the content
                seg = seg.replaceAll("(?<!\\\\)\"", "\\\\\"");
                if (i > 0) fixedArray.append(",");
                fixedArray.append("\"").append(seg).append("\"");
            }
            fixedArray.append("]");

            result.append(fixedArray);
            pos = bracketEnd + 1;
        }

        return result.toString();
    }

    /**
     * Attempt to fetch {@code url} and parse it as {@link IntelligtResponse.IntelligtJsonData}.
     *
     * Returns {@code null} (instead of throwing) when the response body is empty,
     * is not valid JSON, or the HTTP request itself fails. This lets the caller
     * iterate through multiple candidate URLs and pick the first one that works.
     */
    private IntelligtResponse.IntelligtJsonData tryFetchJson(String token, String url) {
        String sanitized = null; // declared outside try so catch can log it
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            headers.setAccept(Collections.singletonList(MediaType.ALL));

            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(headers), String.class);

            String body = response.getBody();
            if (body == null || body.isBlank()) {
                log.info("Skipping {} â€” empty body", url);
                return null;
            }

            // Quick sanity check before handing to Jackson so the error is readable
            String trimmed = body.stripLeading();
            if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
                log.info("Skipping {} â€” body does not start with JSON (starts with: {})",
                        url, trimmed.substring(0, Math.min(trimmed.length(), 80)));
                return null;
            }

            // ── SAS JSON Sanitization Pipeline ───────────────────────────────
            // The SAS LIBNAME JSON engine produces multiple malformations that
            // must be fixed in a specific order to avoid destructive interactions:
            //
            //   1. Fix invalid escape sequences (\digit) — safe, no " boundary deps
            //   2. Fix known bare values [Sem Resultado] / [Sem Resultados]
            //   3. Fix bare strings in arrays [bare] → ["bare"]
            //   4. Fix bare string values after : → wrap in quotes
            //   5. Fix conteudo pipe-delimited arrays — bracket-depth tracking,
            //      robust against internal " characters in legal text
            //
            // CRITICAL: Steps 2-4 (regex-based) MUST run BEFORE Step 5 (conteudo fix).
            // If the conteudo fix runs first, it converts pipe-separated arrays into
            // proper JSON arrays with commas. Then Step 4's regex matches ": " patterns
            // inside the already-fixed conteudo strings (e.g. "estabelecimentos hoteleiros
            // associados a temáticas específicas (saúde, desporto, ...)"), corrupting them.
            // By running Steps 2-4 first, the conteudo array is still in its original
            // pipe-separated format where values start with ", so the regex won't match.

            // Step 1: Fix SAS invalid JSON escape sequences in string values.
            // SAS outputs PDM legal text with raw backslashes like "\1", "\2"
            // that are not valid JSON escape sequences.
            // Valid JSON escapes: \" \\ \/ \b \f \n \r \t \\uXXXX
            // Strategy: find backslash NOT followed by a valid escape char,
            // and double it (\1 → \\1, which is a literal backslash + "1").
            sanitized = body.replaceAll(
                    "\\\\(?![\"\\\\/bfnrtu])",
                    "\\\\\\\\");

            // Step 2: Fix known bare unquoted values in arrays.
            sanitized = sanitized
                    .replace("[Sem Resultado]", "[\"Sem Resultado\"]")
                    .replace("[Sem Resultados]", "[\"Sem Resultados\"]");

            // Step 3: Fix SAS bare unquoted strings inside arrays like:
            //   "segunda_componente_questao": [empreendimentos turisticos],
            //   "segunda_componente_questao": [data inicio: 01/01/2021\ndata fim: 11/06/2026],
            //   "sinonimos": [.],
            // Skip already-valid arrays: ["..."] or [123] or empty [ ].
            // Uses (?s) DOTALL flag so [^...] matches newlines too — SAS outputs
            // the date range segunda as a bare multi-line value inside brackets.
            sanitized = sanitized.replaceAll(
                    "(?s)\\[(?!\\s*\"|\\s*\\d|\\s*\\])([^\\[\\]\"]+?)\\]",
                    "[\"$1\"]");
            // Escape literal newlines inside JSON string values created by Step 3.
            // The SAS date range "data inicio: 01/01/2021\ndata fim: 11/06/2026"
            // has a real newline that was bare (outside quotes). Now that Step 3
            // wrapped it in quotes, the newline is inside a JSON string where it
            // must be escaped as \\n. We only target newlines between quotes that
            // are inside arrays (i.e., the values we just quoted in Step 3).
            // General approach: find any literal newline inside a JSON string value
            // and replace with \\n. Since JSON strings cannot contain raw newlines,
            // any raw newline in the sanitized text that is between balanced quotes
            // needs escaping. A simpler reliable approach: replace \n inside ["..."]
            // constructs where the content was just quoted by Step 3.
            sanitized = fixNewlinesInQuotedStrings(sanitized);

            // Step 4: Fix SAS bare unquoted string values like:
            //   "segunda_componente_questao": empreendimentos turísticos,
            // After ": " (mandatory space), if the next char is NOT a JSON
            // literal/quote/bracket, wrap the value in quotes.
            // NOTE: \\s+ (not \\s*) is critical — \\s* backtracks and wraps
            // already-quoted values.
            sanitized = sanitized.replaceAll(
                    "(:\\s+)(?!true|false|null|\\d|\"|\\[|\\{)([^,}\\]\\n]+?)(\\s*[,}\\]\\n])",
                    "$1\"$2\"$3");
            // Handle bare string at very end of JSON (no trailing comma/brace/newline)
            sanitized = sanitized.replaceAll(
                    "(:\\s+)(?!true|false|null|\\d|\"|\\[|\\{)([^,}\\]\\n]+?)(\\s*$)",
                    "$1\"$2\"$3");

            // Step 5: Fix SAS conteudo arrays that use "|" as element separator.
            // SAS outputs PDM legal text with "|" between array elements instead
            // of JSON commas, and unescaped ASCII double quotes inside values.
            // Uses bracket-depth tracking (not regex) to reliably find the full
            // array even when content contains internal " characters.
            // MUST run LAST — after regex-based steps 2-4 — so those regexes
            // don't match ": " patterns inside the already-fixed conteudo strings.
            sanitized = fixConteudoPipeArrays(sanitized);

            log.info("Trying to parse JSON from {} (first 500 chars): {}",
                    url, sanitized.substring(0, Math.min(sanitized.length(), 500)));

            IntelligtResponse.IntelligtJsonData parsed =
                    objectMapper.readValue(sanitized, IntelligtResponse.IntelligtJsonData.class);

            // Log the parsed result to verify Jackson deserialization is correct.
            // This is critical for diagnosing "sections show but are empty" issues
            // where parsing succeeds but @JsonAlias mapping silently drops fields.
            if (parsed != null) {
                log.info("Parsed JSON successfully from {}. municipio={}, pesquisaOrientada={}, crus={}, srup={}, limitesIgt={}",
                        url,
                        parsed.getMunicipio(),
                        parsed.getPesquisaOrientada() != null
                                ? "present(conteudo=" + (parsed.getPesquisaOrientada().getConteudo() != null
                                        ? parsed.getPesquisaOrientada().getConteudo().size() : "null") + ")"
                                : "null",
                        parsed.getCrus() != null ? "present" : "null",
                        parsed.getSrup() != null ? "present" : "null",
                        parsed.getLimitesIgt() != null ? "present" : "null");
            }

            return parsed;

        } catch (Exception e) {
            // Log the full sanitized JSON on parse failure for production debugging.
            if (sanitized != null) {
                log.error("Failed to parse JSON from {}: {}. Full sanitized body ({} chars):\n{}",
                        url, e.getMessage(), sanitized.length(), sanitized);
            } else {
                log.error("Failed to parse JSON from {}: {}", url, e.getMessage());
            }
            return null;
        }
    }
}
