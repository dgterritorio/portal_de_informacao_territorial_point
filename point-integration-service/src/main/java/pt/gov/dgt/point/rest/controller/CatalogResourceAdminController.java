package pt.gov.dgt.point.rest.controller;

import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CatalogResourceDto;
import pt.gov.dgt.point.rest.dto.CatalogVocabularyDto;
import pt.gov.dgt.point.rest.dto.CreateCatalogResourceRequest;
import pt.gov.dgt.point.rest.dto.UpdateCatalogResourceRequest;
import pt.gov.dgt.point.rest.entity.CatalogResource.EstadoRecurso;
import pt.gov.dgt.point.rest.entity.CatalogResource.Idioma;
import pt.gov.dgt.point.rest.service.CatalogResourceService;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/**
 * Admin REST controller for catalog resource management.
 * Requires admin authentication via Keycloak JWT token.
 * Used by the backoffice to manage catalog resources (V15 model).
 */
@Slf4j
@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/api/admin/catalog")
public class CatalogResourceAdminController {

    private static final String USERNAME_UNAVAILABLE = "unknown";

    private final CatalogResourceService service;

    public CatalogResourceAdminController(CatalogResourceService service) {
        this.service = service;
    }

    // =========================================================================
    // List / search
    // =========================================================================

    /**
     * Get all catalog resources with optional state filter, idioma filter, text query, sort and pagination.
     */
    @GetMapping
    public ResponseEntity<Page<CatalogResourceDto>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) EstadoRecurso estado,
            @RequestParam(required = false) Idioma idioma,
            @RequestParam(required = false) String query,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "ASC") String sortDir) {
        log.info("Admin: Getting catalog resources (page: {}, size: {}, estado: {}, idioma: {}, query: {}, sortBy: {}, sortDir: {})",
                page, size, estado, idioma, query,
                sortBy != null ? sortBy.replaceAll("[\\r\\n]", "") : null,
                sortDir != null ? sortDir.replaceAll("[\\r\\n]", "") : null);
        Page<CatalogResourceDto> entries = service.getAll(page, size, estado, idioma, query, sortBy, sortDir);
        return ResponseEntity.ok(entries);
    }

    /**
     * Get catalog resource by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<CatalogResourceDto> getById(@PathVariable Long id) {
        log.info("Admin: Getting catalog resource: {}", id);
        try {
            return ResponseEntity.ok(service.getById(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // =========================================================================
    // CRUD
    // =========================================================================

    /**
     * Create a new catalog resource.
     */
    @PostMapping
    public ResponseEntity<CatalogResourceDto> create(
            Authentication authentication,
            @Valid @RequestBody CreateCatalogResourceRequest request) {
        String username = extractUsername(authentication);
        log.info("Admin: Creating catalog resource: '{}' (by: {})", request.getTitulo(), username);
        try {
            CatalogResourceDto entry = service.create(request, username);
            return ResponseEntity.status(HttpStatus.CREATED).body(entry);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Update an existing catalog resource.
     */
    @PutMapping("/{id}")
    public ResponseEntity<CatalogResourceDto> update(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateCatalogResourceRequest request) {
        String username = extractUsername(authentication);
        log.info("Admin: Updating catalog resource: {} (by: {})", id, username);
        try {
            return ResponseEntity.ok(service.update(id, request, username));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Delete a catalog resource.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            Authentication authentication,
            @PathVariable Long id) {
        String username = extractUsername(authentication);
        log.info("Admin: Deleting catalog resource: {} (by: {})", id, username);
        try {
            service.delete(id, username);
            return ResponseEntity.ok(Map.of("message", "Catalog resource deleted successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * Duplicate a catalog resource — creates a copy with estado=RASCUNHO and title prefixed with "Cópia de ".
     */
    @PostMapping("/{id}/duplicate")
    public ResponseEntity<CatalogResourceDto> duplicate(
            Authentication authentication,
            @PathVariable Long id) {
        String username = extractUsername(authentication);
        log.info("Admin: Duplicating catalog resource: {} (by: {})", id, username);
        try {
            CatalogResourceDto duplicated = service.duplicate(id, username);
            return ResponseEntity.status(HttpStatus.CREATED).body(duplicated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // =========================================================================
    // CSV Export
    // =========================================================================

    /**
     * Export all catalog resources matching the given filters as a CSV file download.
     */
    @GetMapping("/export/csv")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(required = false) EstadoRecurso estado,
            @RequestParam(required = false) Idioma idioma,
            @RequestParam(required = false) String query) {
        log.info("Admin: Exporting catalog resources to CSV (estado: {}, idioma: {}, query: {})",
                estado, idioma, query != null ? query.replaceAll("[\\r\\n]", "") : null);
        byte[] csvBytes = service.exportAllToCsv(estado, idioma, query);

        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
        String filename = "catalog_export_" + timestamp + ".csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .contentLength(csvBytes.length)
                .body(csvBytes);
    }

    // =========================================================================
    // Filter metadata — returns vocabulary DTOs with i18n labels
    // =========================================================================

    /**
     * Get distinct themes for filter dropdowns.
     */
    @GetMapping("/filters/temas")
    public ResponseEntity<List<CatalogVocabularyDto>> getTemas() {
        return ResponseEntity.ok(service.getDistinctTemas());
    }

    /**
     * Get distinct content types with i18n labels for filter dropdowns.
     */
    @GetMapping("/filters/tipos-conteudo")
    public ResponseEntity<List<CatalogVocabularyDto>> getTiposConteudo() {
        return ResponseEntity.ok(service.getDistinctTipoConteudo());
    }

    /**
     * Get distinct source systems with i18n labels for filter dropdowns.
     */
    @GetMapping("/filters/sistemas-fonte")
    public ResponseEntity<List<CatalogVocabularyDto>> getSistemasFonte() {
        return ResponseEntity.ok(service.getDistinctSistemaFonte());
    }

    /**
     * Get distinct target audiences with i18n labels for filter dropdowns.
     */
    @GetMapping("/filters/publicos-alvo")
    public ResponseEntity<List<CatalogVocabularyDto>> getPublicosAlvo() {
        return ResponseEntity.ok(service.getDistinctPublicoAlvo());
    }

    /**
     * Get distinct territorial scopes with i18n labels for filter dropdowns.
     */
    @GetMapping("/filters/ambitos-territoriais")
    public ResponseEntity<List<CatalogVocabularyDto>> getAmbitosTerritoriais() {
        return ResponseEntity.ok(service.getDistinctAmbitoTerritorial());
    }

    // =========================================================================
    // Helper
    // =========================================================================

    private String extractUsername(Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            return authentication.getName();
        }
        return USERNAME_UNAVAILABLE;
    }
}
