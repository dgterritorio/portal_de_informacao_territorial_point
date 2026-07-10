package pt.gov.dgt.point.rest.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.IntelligtRequest;
import pt.gov.dgt.point.rest.dto.IntelligtResponse;
import pt.gov.dgt.point.rest.service.IntelligtService;

import java.util.HashMap;
import java.util.Map;

/**
 * REST controller for InteliGT API integration.
 * Provides endpoint for generating PDM documents and queries.
 */
@RestController
@RequestMapping("/api/intelligt")
@Slf4j
public class IntelligtController {

    @Autowired
    private IntelligtService intelligtService;

    /**
     * Generate InteliGT result based on guided search parameters.
     * 
     * POST /api/intelligt/generate
     * Body: {
     *   "municipio": "Lisboa",
     *   "primeiraComponente": "Obter PDM consolidado",
     *   "segundaComponente": "01/01/2024" or { "dataInicio": "...", "dataFim": "..." }
     * }
     * 
     * @param request InteliGT request parameters
     * @return InteliGT response with JSON data and optional PDF link
     */
    @PostMapping("/generate")
    public ResponseEntity<?> generateResult(@RequestBody IntelligtRequest request) {
        try {
            log.info("Received InteliGT request for municipality: {}, primeira: {}", 
                    request.getMunicipio(), request.getPrimeiraComponente());

            // Validate required fields
            if (request.getMunicipio() == null || request.getMunicipio().trim().isEmpty()) {
                Map<String, Object> error = new HashMap<>();
                error.put("error", "Município é obrigatório");
                return ResponseEntity.badRequest().body(error);
            }

            if (request.getPrimeiraComponente() == null || request.getPrimeiraComponente().trim().isEmpty()) {
                Map<String, Object> error = new HashMap<>();
                error.put("error", "Primeira componente da questão é obrigatória");
                return ResponseEntity.badRequest().body(error);
            }

            // Process request
            IntelligtResponse response = intelligtService.generateResult(request);

            // Check for errors — return 200 with the error field populated so the
            // frontend can display the SAS error message (e.g. "VERIFICA_VAZIO")
            // instead of showing a generic 500 error page.
            if (response.getError() != null) {
                return ResponseEntity.ok(response);
            }

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error processing InteliGT request", e);
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to process InteliGT request");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    /**
     * Proxy endpoint for downloading PDF files from InteliGT.
     *
     * <p>The SAS Viya server requires a Bearer token for authentication, so a direct
     * browser download (plain HTML anchor) would fail with 401. This endpoint fetches
     * the PDF server-side using the same OAuth token and streams the bytes back to the
     * client with appropriate Content-Disposition and Content-Type headers.</p>
     *
     * @param path the relative path of the PDF on the InteliGT server
     *             (e.g. {@code /files/files/…/result.pdf}), URL-encoded
     * @return the PDF file as application/pdf
     */
    @GetMapping("/download-pdf")
    public ResponseEntity<byte[]> downloadPdf(@RequestParam("path") String path) {
        try {
            log.info("Proxying PDF download for path: {}", path);

            if (path == null || path.isBlank()) {
                return ResponseEntity.badRequest().build();
            }

            // Basic validation: only allow paths that look like SAS Viya file references
            if (!path.startsWith("/files/")) {
                log.warn("Rejected PDF download path (does not start with /files/): {}", path);
                return ResponseEntity.badRequest().build();
            }

            byte[] pdfBytes = intelligtService.fetchPdf(path);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            // Extract filename from path for a nice download experience
            String filename = path.substring(path.lastIndexOf('/') + 1);
            if (!filename.toLowerCase().endsWith(".pdf")) {
                filename = filename + ".pdf";
            }
            headers.set(HttpHeaders.CONTENT_DISPOSITION,
                    "inline; filename=\"" + filename + "\"");

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(pdfBytes);

        } catch (Exception e) {
            log.error("Error proxying PDF download for path: {}", path, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Health check endpoint
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        Map<String, String> status = new HashMap<>();
        status.put("status", "UP");
        status.put("service", "InteliGT API Integration");
        return ResponseEntity.ok(status);
    }
}

