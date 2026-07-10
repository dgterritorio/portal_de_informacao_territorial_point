package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pt.gov.dgt.point.rest.service.MapaSearchService;

import java.util.Map;

/**
 * Admin REST controller for the MAPA/SNIG search pool.
 * Requires admin authentication via Keycloak JWT token.
 */
@Slf4j
@RestController
@PreAuthorize("hasAnyRole('ADMIN', 'EDITOR')")
@RequestMapping("/api/admin/mapa")
@RequiredArgsConstructor
public class MapaAdminController {

    private final MapaSearchService mapaSearchService;

    /**
     * Trigger a manual refresh of the MAPA point pool immediately.
     * The refresh runs asynchronously — this endpoint returns 202 Accepted right away
     * so the caller is not blocked while ~700 GeoNetwork records are fetched.
     */
    @PostMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refresh() {
        log.info("Manual MAPA pool refresh triggered from backoffice — running async");
        mapaSearchService.refreshPoolAsync();
        return ResponseEntity.accepted().body(Map.of("status", "processing"));
    }
}
